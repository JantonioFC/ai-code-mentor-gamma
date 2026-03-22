/**
 * Content Retriever
 * Orquestador principal del motor RAG.
 * Combina expansión de consultas, búsqueda vectorial (embeddings)
 * y re-ranking heurístico/LLM para encontrar el mejor contexto en el currículo.
 */

import db from '../db';
import { embeddingService, PomodoroSearchResult } from './EmbeddingService';
import { queryExpander } from './QueryExpander';
import { reranker, RerankedResult } from './Reranker';
import { logger } from '../observability/Logger';

export interface RetrievalOptions {
    limit?: number;
    useLLMExpansion?: boolean;
    useLLMReranking?: boolean;
    hybridSearch?: boolean;
}

export class ContentRetriever {
    constructor() { }

    /**
     * Obtiene el contexto específico de un Pomodoro.
     */
    getPomodoroContext(semanaId: number, dia: number, pomodoroIndex: number): string | null {
        try {
            const result = db.get(
                'SELECT pomodoros FROM esquema_diario WHERE semana_id = ? AND dia = ?',
                [semanaId, dia]
            ) as any;

            if (result && result.pomodoros) {
                const pomodoros = JSON.parse(result.pomodoros);
                return pomodoros[pomodoroIndex] || null;
            }
            return null;
        } catch (error: any) {
            logger.error('[ContentRetriever] Error obteniendo contexto de pomodoro', { error: error.message });
            return null;
        }
    }

    /**
     * Búsqueda avanzada híbrida (RAG Completo).
     * 1. Expande la query.
     * 2. Busca por embeddings (Similitud Coseno).
     * 3. Busca por texto exacto (Opcional FTS).
     * 4. Rerankea los resultados combinados.
     */
    async retrieve(query: string, options: RetrievalOptions = {}): Promise<RerankedResult[]> {
        const t0 = performance.now();
        const limit = options.limit || 3;

        logger.info(`🔍 [ContentRetriever] Búsqueda RAG Avanzada: "${query}"`);

        // 1. Expansión de Query
        const expansion = await queryExpander.expandQuery(query, options.useLLMExpansion);
        logger.debug(`[ContentRetriever] Queries expandidas: [${expansion.expanded.join(', ')}]`);

        // 2. Búsqueda Vectorial (Embeddings)
        let vectorResults: PomodoroSearchResult[] = [];
        try {
            // Buscamos usamos la query original que captura mejor el intent semántico
            vectorResults = await embeddingService.searchSimilar(query, limit * 2);
        } catch (error: any) {
            logger.error('[ContentRetriever] Falló la búsqueda vectorial. Verificando si hay embeddings.', { error: error.message });
            // Fallback: tratar de indexar on-the-fly (peligroso en producción web, pero útil en fallback)
            // await embeddingService.indexCurriculum();
        }

        // 3. Búsqueda Exacta / SQL LIKE (Híbrida)
        const sqlResults = this._searchKeyword(expansion.expanded, limit);

        // 4. Combinar y Deduplicar
        const combined = this._deduplicate([...vectorResults, ...sqlResults]);

        // 5. Reranking
        let finalResults: RerankedResult[] = [];
        if (options.useLLMReranking && combined.length > 0) {
            logger.debug('[ContentRetriever] Ejecutando Rerank vía LLM...');
            finalResults = await reranker.rerankLLM(query, combined, limit);
        } else {
            logger.debug('[ContentRetriever] Ejecutando Rerank Heurístico (Rápido)...');
            // Mock de la funcion original heurística (se espera PomodoroSearchResult)
            // Hacemos cast y enriquecemos con score basado en su similitud base y texto exacto
            const rerankedList = combined.map(r => ({ ...r, score: (r.similarity || 0.5) * 100 }));
            finalResults = rerankedList.sort((a, b) => b.score - a.score).slice(0, limit);
        }

        const t1 = performance.now();
        logger.info(`✅ [ContentRetriever] RAG finalizado en ${Math.round(t1 - t0)}ms. Resultados: ${finalResults.length}`);

        return finalResults;
    }

    /**
     * Búsqueda de palabra clave por SQL LIKE como fallback rápido.
     */
    private _searchKeyword(keywords: string[], limit: number): PomodoroSearchResult[] {
        if (keywords.length === 0) return [];

        try {
            // Construir consulta LIKE dinámica para SQLite normal
            // (Si usáramos FTS5 sería MATCH)
            const conditions = keywords.map(() => 'text_content LIKE ?').join(' OR ');
            const params = keywords.map(kw => `%${kw}%`);

            const rows = db.query(`
                SELECT semana_id, dia, pomodoro_index, text_content 
                FROM pomodoro_embeddings 
                WHERE ${conditions}
                LIMIT ?
            `, [...params, limit * 2]) as any[];

            return rows.map((r: any) => ({
                semanaId: r.semana_id,
                dia: r.dia,
                pomodoroIndex: r.pomodoro_index,
                text: r.text_content,
                similarity: 0.6 // Base similarity for text match
            }));
        } catch (error: any) {
            logger.warn('[ContentRetriever] SQL Keyword Search Falló.', { error: error.message });
            return [];
        }
    }

    /**
     * Elimina duplicados basados en S/D/P.
     */
    private _deduplicate(results: PomodoroSearchResult[]): PomodoroSearchResult[] {
        const seen = new Set<string>();
        return results.filter(r => {
            const key = `${r.semanaId}-${r.dia}-${r.pomodoroIndex}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }

    /**
     * Helper: Construye el string de contexto para inyectar en el Prompt Principal de Gamma.
     */
    buildPromptContext(results: RerankedResult[]): string {
        if (!results || results.length === 0) {
            return "No se encontró contexto específico en el currículo para esta consulta.";
        }

        let context = "CONTEXTO EXTRAIDO DEL CURRÍCULO OFICIAL:\n";
        context += "========================================\n\n";

        results.forEach((r, i) => {
            context += `[FRAGMENTO ${i + 1}] (Semana ${r.semanaId}, Día ${r.dia}, Pomodoro ${r.pomodoroIndex})\n`;
            context += `${r.text}\n\n`;
        });

        context += "========================================\n";
        context += "Utiliza ESTE contexto preferentemente sobre tu conocimiento general si hay conflicto.\n";

        return context;
    }
}

// Export singleton
export const contentRetriever = new ContentRetriever();
