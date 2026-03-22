/**
 * Embedding Service
 * Genera y gestiona embeddings para búsqueda semántica.
 * 
 * NOTA: Usa la API de Gemini para embeddings.
 */
import db from '../db';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { cacheService } from '../cache/CacheService';
import { logger } from '../observability/Logger';

export interface PomodoroSearchResult {
    semanaId: number;
    dia: number;
    pomodoroIndex: number;
    text: string;
    similarity: number;
    [key: string]: any;
}

export class EmbeddingService {
    private genAI: GoogleGenerativeAI;
    private model: any;
    public dimension: number;
    public cacheEnabled: boolean;
    public cacheTTL: number;

    constructor() {
        if (!process.env.GEMINI_API_KEY) {
            logger.warn('[EmbeddingService] GEMINI_API_KEY no detectada.');
        }
        this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
        this.model = this.genAI.getGenerativeModel({ model: 'text-embedding-004' });
        this.dimension = 768; // Dimensión del embedding de Gemini
        this.cacheEnabled = true;
        this.cacheTTL = 3600; // 1 hora
    }

    /**
     * Genera un embedding para un texto (con cache).
     * @param text 
     * @returns Vector de embedding
     */
    async embed(text: string): Promise<number[]> {
        try {
            // Generar cache key basada en hash del texto
            const cacheKey = `embedding:${this._hashText(text)}`;

            // Intentar obtener de cache
            if (this.cacheEnabled) {
                const cached = cacheService.get<number[]>(cacheKey);
                if (cached) {
                    return cached;
                }
            }

            // Generar embedding
            const result = await this.model.embedContent(text);
            const embedding = result.embedding.values;

            // Guardar en cache
            if (this.cacheEnabled) {
                cacheService.set(cacheKey, embedding, this.cacheTTL);
            }

            return embedding;
        } catch (error: any) {
            logger.error('[EmbeddingService] Error generando embedding:', { error: error.message });
            throw error;
        }
    }

    /**
     * Genera un hash simple del texto para cache key.
     */
    private _hashText(text: string): string {
        let hash = 0;
        for (let i = 0; i < text.length; i++) {
            const char = text.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return Math.abs(hash).toString(36);
    }

    /**
     * Genera embeddings para múltiples textos (batch).
     * @param texts 
     * @returns 
     */
    async embedBatch(texts: string[]): Promise<number[][]> {
        const embeddings: number[][] = [];
        for (const text of texts) {
            const emb = await this.embed(text);
            embeddings.push(emb);
        }
        return embeddings;
    }

    /**
     * Indexa todos los pomodoros del currículo.
     * Crea una tabla de embeddings si no existe.
     */
    async indexCurriculum(): Promise<{ indexed: number; skipped: number }> {
        logger.info('🔄 [EmbeddingService] Iniciando carga de embeddings de curriculum_rag_v3.json...');

        // Crear tabla de embeddings si no existe
        db.exec(`
            CREATE TABLE IF NOT EXISTS pomodoro_embeddings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                semana_id INTEGER NOT NULL,
                dia INTEGER NOT NULL,
                pomodoro_index INTEGER NOT NULL,
                text_content TEXT NOT NULL,
                embedding TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(semana_id, dia, pomodoro_index)
            );
            CREATE INDEX IF NOT EXISTS idx_pomodoro_embeddings_semana ON pomodoro_embeddings(semana_id);
        `);

        let indexed = 0;
        let skipped = 0;

        try {
            const fs = require('fs');
            const path = require('path');
            const ragDataPath = path.join(process.cwd(), 'data', 'curriculum_rag_v3.json');

            if (!fs.existsSync(ragDataPath)) {
                logger.warn(`[EmbeddingService] Archivo de datos RAG no encontrado en: ${ragDataPath}`);
                return { indexed: 0, skipped: 0 };
            }

            const ragData = JSON.parse(fs.readFileSync(ragDataPath, 'utf8'));

            db.exec('BEGIN TRANSACTION');

            for (const item of ragData) {
                // Verificar si ya está indexado
                const existing = db.get(
                    'SELECT 1 FROM pomodoro_embeddings WHERE semana_id = ? AND dia = ? AND pomodoro_index = ?',
                    [item.metadata.semana, item.metadata.dia, item.metadata.pomodoro_index]
                );

                if (existing) {
                    skipped++;
                    continue;
                }

                db.run(`
                    INSERT INTO pomodoro_embeddings (semana_id, dia, pomodoro_index, text_content, embedding)
                    VALUES (?, ?, ?, ?, ?)
                `, [
                    item.metadata.semana,
                    item.metadata.dia,
                    item.metadata.pomodoro_index,
                    item.content,
                    JSON.stringify(item.embedding)
                ]);

                indexed++;
            }

            db.exec('COMMIT');
            logger.info(`🏁 [EmbeddingService] Carga completa: ${indexed} nuevos, ${skipped} existentes.`);
        } catch (error: any) {
            db.exec('ROLLBACK');
            logger.error(`❌ [EmbeddingService] Error cargando embeddings pre-calculados:`, error.message);
        }

        return { indexed, skipped };
    }

    /**
     * Busca pomodoros similares a una query.
     * @param query 
     * @param limit 
     * @returns 
     */
    async searchSimilar(query: string, limit: number = 5): Promise<PomodoroSearchResult[]> {
        const queryEmbedding = await this.embed(query);

        // Obtener todos los embeddings
        const allEmbeddings = db.query('SELECT * FROM pomodoro_embeddings', []) as any[];

        // Calcular similitud coseno
        const results = allEmbeddings.map((row: any) => {
            const embedding = JSON.parse(row.embedding);
            const similarity = this._cosineSimilarity(queryEmbedding, embedding);
            return { ...row, similarity };
        });

        // Ordenar por similitud y retornar top N
        results.sort((a, b) => b.similarity - a.similarity);
        return results.slice(0, limit).map(r => ({
            semanaId: r.semana_id,
            dia: r.dia,
            pomodoroIndex: r.pomodoro_index,
            text: r.text_content,
            similarity: Math.round(r.similarity * 100) / 100
        }));
    }

    /**
     * Calcula similitud coseno entre dos vectores.
     */
    private _cosineSimilarity(a: number[], b: number[]): number {
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;

        for (let i = 0; i < a.length; i++) {
            dotProduct += a[i] * b[i];
            normA += a[i] * a[i];
            normB += b[i] * b[i];
        }

        if (normA === 0 || normB === 0) return 0;
        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    }

    private _sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Exportar singleton
export const embeddingService = new EmbeddingService();
