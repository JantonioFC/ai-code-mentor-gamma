/**
 * Query Expander
 * Expande la búsqueda del usuario (sinónimos o usando LLM) para mejorar
 * la recuperación de contexto (recall).
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { cacheService } from '../cache/CacheService';
import { logger } from '../observability/Logger';

export interface ExpansionResult {
    original: string;
    expanded: string[];
    isLLMExpanded: boolean;
}

export class QueryExpander {
    private localSynonyms: Record<string, string[]>;
    private genAI: GoogleGenerativeAI;

    constructor() {
        this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
        this.localSynonyms = {
            'bucle': ['loop', 'cilo', 'iteración', 'for', 'while', 'do while'],
            'arreglo': ['array', 'lista', 'vector', 'colección'],
            'función': ['metodo', 'rutina', 'procedimiento', 'callback', 'arrow function'],
            'objeto': ['diccionario', 'mapa', 'hash', 'json', 'struct'],
            'clase': ['prototipo', 'oop', 'poo', 'objeto', 'instancia'],
            'html': ['dom', 'etiqueta', 'marcado', 'estructura web'],
            'css': ['estilo', 'diseño', 'cascada', 'flexbox', 'grid'],
            'react': ['componente', 'estado', 'props', 'hook', 'jsx'],
            'backend': ['servidor', 'api', 'node', 'express', 'base de datos'],
            'frontend': ['cliente', 'ui', 'ux', 'navegador', 'browser'],
            'async': ['asíncrono', 'promesa', 'promise', 'await', 'callback']
        };
    }

    /**
     * Expande una query buscando sinónimos o usando LLM para queries complejas.
     */
    async expandQuery(query: string, useLLM: boolean = false): Promise<ExpansionResult> {
        if (!query || query.trim().length === 0) {
            return { original: query, expanded: [], isLLMExpanded: false };
        }

        const normalizedQuery = query.toLowerCase().trim();
        const words = normalizedQuery.split(/\s+/);
        const expansions = new Set<string>();

        for (const word of words) {
            if (this.localSynonyms[word]) {
                for (const syn of this.localSynonyms[word]) {
                    expansions.add(syn);
                }
            }
        }

        let isLLMExpanded = false;

        if (useLLM) {
            try {
                const llmExpansions = await this._expandWithLLM(query);
                for (const syn of llmExpansions) {
                    expansions.add(syn);
                }
                isLLMExpanded = true;
            } catch (error: any) {
                logger.warn('[QueryExpander] Falló la expansión por LLM. Usando solo local.', { error: error.message });
            }
        }

        return {
            original: query,
            expanded: Array.from(expansions),
            isLLMExpanded
        };
    }

    private async _expandWithLLM(query: string): Promise<string[]> {
        const cacheKey = `query-expansion:${query}`;
        return cacheService.getOrSet(cacheKey, async () => {
            const prompt = `Escribe 3 variaciones o sinónimos de la siguiente consulta de programación separados por coma: "${query}"`;
            try {
                const model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
                const response = await model.generateContent(prompt);
                const text = response.response.text();

                if (text) {
                    return text.split(',')
                        .map((s: string) => s.trim().toLowerCase())
                        .filter((s: string) => s.length > 0 && s !== query.toLowerCase());
                }
                return [];
            } catch (error: any) {
                logger.error('[QueryExpander] Error generando expansión LLM', { error: error.message });
                throw error;
            }
        }, 86400);
    }

    buildFtsQuery(expansionResult: ExpansionResult): string {
        return [expansionResult.original, ...expansionResult.expanded]
            .map(t => `"${t.replace(/"/g, '""')}"`)
            .join(' OR ');
    }
}

export const queryExpander = new QueryExpander();
