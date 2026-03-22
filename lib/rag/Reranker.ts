import { GoogleGenerativeAI } from '@google/generative-ai';
import { logger } from '../observability/Logger';
import { PomodoroSearchResult } from './EmbeddingService';

export interface RerankedResult extends PomodoroSearchResult {
    score: number;
    reasoning?: string;
}

export class Reranker {
    private genAI: GoogleGenerativeAI;

    constructor() {
        this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
    }

    rerankHeuristic(query: string, results: PomodoroSearchResult[]): RerankedResult[] {
        if (!results || results.length === 0) return [];

        const normalizedQuery = query.toLowerCase().trim();
        const keywords = normalizedQuery.split(/\s+/);

        return results.map(result => {
            const lowerText = result.text.toLowerCase();
            let exactMatches = 0;
            let partialMatches = 0;

            keywords.forEach(kw => {
                if (lowerText.includes(kw)) {
                    if (lowerText.includes(` ${kw} `) || lowerText.startsWith(`${kw} `) || lowerText.endsWith(` ${kw}`)) {
                        exactMatches++;
                    } else {
                        partialMatches++;
                    }
                }
            });

            let score = (result.similarity * 50) + (exactMatches * 20) + (partialMatches * 5);

            if (lowerText.includes(normalizedQuery)) {
                score += 30;
            }

            score = Math.min(100, Math.max(0, score));

            return {
                ...result,
                score
            };
        }).sort((a, b) => b.score - a.score);
    }

    async rerankLLM(query: string, results: PomodoroSearchResult[], topK: number = 3): Promise<RerankedResult[]> {
        if (!results || results.length === 0) return [];
        if (results.length <= topK) return results.map(r => ({ ...r, score: r.similarity * 100 }));

        const documentsContext = results.map((r, i) => `[DOCUMENT_${i}]\n${r.text}\n`).join('\n---\n');

        const prompt = `Eres un evaluador de relevancia de búsqueda. Determina qué DOCUMENTOS responden mejor a la CONSULTA.
CONSULTA: "${query}"
DOCUMENTOS:
${documentsContext}
Devuelve tu análisis como un JSON Array: [{ "id": "DOCUMENT_0", "score": 90, "reasoning": "..." }]`;

        try {
            const model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
            const response = await model.generateContent(prompt);
            const text = response.response.text();

            if (text) {
                const jsonText = this._extractJSON(text);
                const scoresMap = JSON.parse(jsonText);
                const finalResults: RerankedResult[] = [];

                for (const evaluation of scoresMap) {
                    const matchId = evaluation.id.replace('DOCUMENT_', '');
                    const originalResult = results[parseInt(matchId)];

                    if (originalResult) {
                        finalResults.push({
                            ...originalResult,
                            score: evaluation.score || (originalResult.similarity * 100),
                            reasoning: evaluation.reasoning || ''
                        });
                    }
                }

                return finalResults.sort((a, b) => b.score - a.score).slice(0, topK);
            }
        } catch (error: any) {
            logger.error('[Reranker] Falló Rerank por LLM, cambiando a heurística.', { error: error.message });
        }

        return this.rerankHeuristic(query, results).slice(0, topK);
    }

    private _extractJSON(text: string): string {
        const start = text.indexOf('[');
        const end = text.lastIndexOf(']');
        if (start !== -1 && end !== -1 && end > start) {
            return text.substring(start, end + 1);
        }
        return text;
    }
}

export const reranker = new Reranker();
