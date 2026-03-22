/**
 * Semantic Chunker - Divide texto por límites semánticos
 * En lugar de chunks fijos, divide por oraciones y tópicos.
 */

export interface ChunkMetadata {
    chunkIndex?: number;
    semanaId?: number;
    titulo?: string;
    tematica?: string;
    dia?: number;
    pomodoroIndex?: number;
    concepto?: string;
    type?: 'week_summary' | 'pomodoro' | string;
    [key: string]: any;
}

export interface ChunkResult {
    text: string;
    index: number;
    startPosition?: number;
    endPosition?: number;
    metadata: ChunkMetadata;
    type: 'single' | 'heading' | 'list' | 'code' | 'example' | 'quiz' | 'paragraph' | 'summary' | 'educational' | string;
    context?: {
        before: string;
        after: string;
    };
}

export interface SemanticChunkerOptions {
    maxChunkSize?: number;
    minChunkSize?: number;
    overlapSize?: number;
}

export class SemanticChunker {
    maxChunkSize: number;
    minChunkSize: number;
    overlapSize: number;
    delimiters: RegExp[];

    constructor(options: SemanticChunkerOptions = {}) {
        this.maxChunkSize = options.maxChunkSize || 500; // caracteres
        this.minChunkSize = options.minChunkSize || 100;
        this.overlapSize = options.overlapSize || 50;

        // Delimitadores semánticos por prioridad
        this.delimiters = [
            /\n\n+/,                // Párrafos
            /\.\s+(?=[A-ZÁÉÍÓÚ])/,  // Oraciones (inicio mayúscula)
            /[;:]\s+/,              // Punto y coma, dos puntos
            /,\s+/                  // Comas (último recurso)
        ];
    }

    /**
     * Divide texto en chunks semánticos.
     * @param text - Texto a dividir
     * @param metadata - Metadata a añadir a cada chunk
     * @returns Chunks con texto, metadata e índice
     */
    chunk(text: string, metadata: ChunkMetadata = {}): ChunkResult[] {
        if (!text || text.length <= this.maxChunkSize) {
            return [{
                text,
                index: 0,
                metadata,
                type: 'single'
            }];
        }

        const chunks: ChunkResult[] = [];
        let remaining = text;
        let index = 0;
        let position = 0;

        while (remaining.length > 0) {
            let chunkText: string;
            let splitPoint = this.maxChunkSize;

            if (remaining.length <= this.maxChunkSize) {
                chunkText = remaining;
                remaining = '';
            } else {
                // Buscar el mejor punto de corte semántico
                splitPoint = this._findBestSplitPoint(remaining, this.maxChunkSize);
                chunkText = remaining.substring(0, splitPoint).trim();

                // Aplicar overlap para contexto
                const overlapStart = Math.max(0, splitPoint - this.overlapSize);
                remaining = remaining.substring(overlapStart).trim();
            }

            if (chunkText.length >= this.minChunkSize) {
                chunks.push({
                    text: chunkText,
                    index,
                    startPosition: position,
                    endPosition: position + chunkText.length,
                    metadata: { ...metadata, chunkIndex: index },
                    type: this._detectChunkType(chunkText)
                });
                index++;
            }

            position += splitPoint;
        }

        return chunks;
    }

    /**
     * Encuentra el mejor punto de corte semántico.
     * @private
     */
    private _findBestSplitPoint(text: string, maxLength: number): number {
        const searchWindow = text.substring(0, maxLength);

        // Buscar delimitadores en orden de prioridad
        for (const delimiter of this.delimiters) {
            const matches = [...searchWindow.matchAll(new RegExp(delimiter, 'g'))];

            if (matches.length > 0) {
                // Tomar el último match antes del límite
                const lastMatch = matches[matches.length - 1];
                const splitPoint = (lastMatch.index || 0) + lastMatch[0].length;

                // Asegurar que el chunk no sea muy pequeño
                if (splitPoint >= this.minChunkSize) {
                    return splitPoint;
                }
            }
        }

        // Fallback: cortar en el límite máximo
        return maxLength;
    }

    /**
     * Detecta el tipo de contenido del chunk.
     * @private
     */
    private _detectChunkType(text: string): ChunkResult['type'] {
        const lower = text.toLowerCase();

        if (/^#+\s/.test(text) || /^\*\*/.test(text)) return 'heading';
        if (/^[-*]\s/.test(text) || /^\d+\.\s/.test(text)) return 'list';
        if (/```/.test(text)) return 'code';
        if (lower.includes('ejemplo') || lower.includes('por ejemplo')) return 'example';
        if (lower.includes('quiz') || lower.includes('pregunta')) return 'quiz';

        return 'paragraph';
    }

    /**
     * Chunking especializado para currículo educativo.
     * Divide respetando estructura de semana/día/pomodoro.
     * @param weekData - Datos de una semana
     * @returns Chunks semánticos educativos
     */
    chunkCurriculum(weekData: any): ChunkResult[] {
        const chunks: ChunkResult[] = [];
        let globalIndex = 0;

        const weekMeta: ChunkMetadata = {
            semanaId: weekData.semana,
            titulo: weekData.titulo_semana,
            tematica: weekData.tematica
        };

        // Chunk de resumen de semana
        const weekSummary = `${weekData.titulo_semana}. ${weekData.tematica}. ` +
            `Objetivos: ${(weekData.objetivos || []).join('. ')}`;

        chunks.push({
            text: weekSummary,
            index: globalIndex++,
            metadata: { ...weekMeta, type: 'week_summary' },
            type: 'summary'
        });

        // Chunks por día y pomodoro
        const esquema = weekData.esquema_diario || [];
        for (let dayIdx = 0; dayIdx < esquema.length; dayIdx++) {
            const day = esquema[dayIdx];
            const pomodoros = day.pomodoros || [];

            for (let pomIdx = 0; pomIdx < pomodoros.length; pomIdx++) {
                const pomText = pomodoros[pomIdx];

                // Chunk del pomodoro con contexto
                const contextualText = `Día ${dayIdx + 1}: ${day.concepto}. ` +
                    `Pomodoro ${pomIdx + 1}: ${pomText}`;

                chunks.push({
                    text: contextualText,
                    index: globalIndex++,
                    metadata: {
                        ...weekMeta,
                        dia: dayIdx,
                        pomodoroIndex: pomIdx,
                        concepto: day.concepto,
                        type: 'pomodoro'
                    },
                    type: 'educational'
                });
            }
        }

        return chunks;
    }

    /**
     * Añade contexto de chunks vecinos (windowing).
     * @param chunks 
     * @param windowSize 
     * @returns Chunks con ventana de contexto
     */
    addContextWindow(chunks: ChunkResult[], windowSize: number = 1): ChunkResult[] {
        return chunks.map((chunk, i) => {
            const prevChunks = chunks.slice(Math.max(0, i - windowSize), i);
            const nextChunks = chunks.slice(i + 1, i + 1 + windowSize);

            return {
                ...chunk,
                context: {
                    before: prevChunks.map(c => c.text.substring(0, 100)).join(' '),
                    after: nextChunks.map(c => c.text.substring(0, 100)).join(' ')
                }
            };
        });
    }
}

// Exportar singleton
export const semanticChunker = new SemanticChunker();
