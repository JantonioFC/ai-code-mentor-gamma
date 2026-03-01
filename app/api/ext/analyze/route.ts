import { NextRequest, NextResponse } from 'next/server';
import AuthLocal from '@/lib/auth-local';
import { geminiRouter } from '@/lib/ai/router/GeminiRouter';
import { promptFactory } from '@/lib/prompts/factory/PromptFactory';
import { getUserFriendlyMessage } from '@/lib/utils/errorHandler';

export const dynamic = 'force-dynamic';

interface AnalyzeRequestBody {
    code: string;
    language?: string;
    intent?: 'explain' | 'refactor' | 'review' | 'test';
    filePath?: string;
    projectContext?: string;
    messages?: Array<{ role: 'model' | 'user'; content: string }>;
}

interface AnalyzeResponse {
    success: boolean;
    analysis: string | Record<string, unknown>;
    metadata: {
        model: string;
        intent: string;
        usage: Record<string, unknown>;
    };
}

interface ErrorResponse {
    error: string;
    message: string;
}

/**
 * POST /api/ext/analyze
 * 
 * Endpoint principal para la extensión de VS Code.
 * Requiere autenticación via PAT (Bearer Token).
 */
export async function POST(request: NextRequest): Promise<NextResponse<AnalyzeResponse | ErrorResponse>> {
    try {
        // 1. Autenticación (PAT)
        const authHeader = request.headers.get('authorization');
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return NextResponse.json({ error: 'unauthorized', message: 'Token requerido' }, { status: 401 });
        }

        const token = authHeader.split(' ')[1];
        // @ts-ignore
        const authResult = AuthLocal.verifyPAT(token);

        if (!authResult.isValid) {
            return NextResponse.json({ error: 'unauthorized', message: 'Token inválido o expirado' }, { status: 401 });
        }

        // 2. Parsear Request
        const body = await request.json() as AnalyzeRequestBody;
        const {
            code,
            language = 'javascript',
            intent = 'explain', // explain, refactor, review, test
            filePath,
            projectContext
        } = body;

        if (!code || !code.trim()) {
            return NextResponse.json({ error: 'bad_request', message: 'Código requerido' }, { status: 400 });
        }

        if (code.length > 50000) {
            return NextResponse.json({ error: 'bad_request', message: 'Código excede 50k caracteres' }, { status: 400 });
        }

        // 3. Configurar Análisis
        // Asumimos 'fase-5' (Mentor Senior) para usuarios de VS Code por defecto
        const phase = 'fase-5';

        // Mapear intent a analysisType
        const intentMap: Record<string, string> = {
            'explain': 'explanation',
            'refactor': 'refactoring',
            'review': 'code_review',
            'test': 'unit_testing'
        };
        const analysisType = intentMap[intent] || 'general';

        if (!authResult.user) {
            return NextResponse.json({ error: 'unauthorized', message: 'Usuario no encontrado' }, { status: 401 });
        }

        console.log(`[Ext API] Análisis (${intent}) para usuario ${authResult.user.email} (${authResult.patLabel})`);

        // 4. Inicializar Router IA
        // @ts-ignore
        await geminiRouter.initialize();

        // 5. Construir Prompt
        // @ts-ignore
        const promptData = promptFactory.buildPrompt({
            phase,
            language,
            analysisType,
            code
        });

        // 6. Ejecutar Prompt en Gemini (con fallback y retry del router)
        // Inyectamos contexto de archivo si existe
        let systemPrompt = promptData.system;
        if (filePath) {
            systemPrompt += `\n\nContexto del archivo: ${filePath}`;
        }

        // @ts-ignore
        const result = await geminiRouter.analyze({
            code,
            language,
            phase,
            analysisType,
            systemPrompt: systemPrompt,
            userPrompt: promptData.user,
            messages: body.messages // Pasar mensajes si existen
        });

        // 7. Responder
        return NextResponse.json({
            success: true,
            analysis: result.analysis, // Markdown
            metadata: {
                model: result.metadata.model,
                intent: intent || 'explain',
                usage: { totalTokens: result.metadata.tokensUsed }
            }
        });

    } catch (error: unknown) {
        console.error('[Ext API] Error:', error);
        const userMessage = error instanceof Error ? getUserFriendlyMessage(error) : String(error);

        return NextResponse.json(
            { error: 'internal_server_error', message: userMessage },
            { status: 500 }
        );
    }
}
