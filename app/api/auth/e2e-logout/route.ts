import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

/**
 * ENDPOINT DE RESETEO DE ESTADO E2E (SERVER-SIDE)
 * MISIÓN 262 - SOLUCIÓN A POLUCIÓN DE ESTADO DEL SERVIDOR
 * MIGRADO A NEXT.JS 15 APP ROUTER PARA GAMMA
 */
export async function GET(req: NextRequest) {
    return handleLogout(req);
}

export async function POST(req: NextRequest) {
    return handleLogout(req);
}

async function handleLogout(req: NextRequest) {
    if (process.env.NEXT_PUBLIC_E2E_TEST_MODE !== 'true') {
        console.warn('[M-262] ⚠️  Intento de acceso a e2e-logout sin modo E2E habilitado');
        return NextResponse.json({
            success: false,
            error: 'Forbidden',
            message: 'Este endpoint solo está disponible en modo E2E',
            code: 'E2E_MODE_DISABLED',
            metadata: {
                timestamp: new Date().toISOString(),
                mission: 'M-262'
            }
        }, { status: 403 });
    }

    try {
        console.log('[M-262] 🔄 Iniciando reseteo de estado E2E del servidor...');

        const cookieStore = await cookies();
        const cookiesToClear = [
            'sb-access-token',
            'sb-refresh-token',
            'next-auth.session-token',
            'supabase-auth-token',
            'ai-code-mentor-auth'
        ];

        cookiesToClear.forEach(cookieName => {
            cookieStore.delete(cookieName);
        });

        console.log('[M-262] ✅ Cookies de sesión limpiadas:', cookiesToClear.join(', '));

        return NextResponse.json({
            success: true,
            message: 'Estado de autenticación E2E reseteado exitosamente',
            metadata: {
                timestamp: new Date().toISOString(),
                mission: 'M-262',
                resetType: 'full',
                cookiesCleared: cookiesToClear,
                e2eMode: process.env.NEXT_PUBLIC_E2E_TEST_MODE
            }
        });

    } catch (error: unknown) {
        console.error('[M-262] ❌ Error reseteando estado E2E:', error);

        const message = error instanceof Error ? error.message : String(error);
        return NextResponse.json({
            success: false,
            error: 'Internal Server Error',
            message: 'Error reseteando estado de autenticación E2E',
            code: 'E2E_RESET_FAILED',
            metadata: {
                timestamp: new Date().toISOString(),
                mission: 'M-262',
                errorMessage: message
            }
        }, { status: 500 });
    }
}
