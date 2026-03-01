import { NextRequest, NextResponse } from 'next/server';
import AuthLocal from '@/lib/auth-local';
import { z } from 'zod';

const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
    display_name: z.string().optional()
});

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const validation = registerSchema.safeParse(body);
        if (!validation.success) return NextResponse.json({ error: 'Datos inválidos: email válido y contraseña mínimo 6 caracteres' }, { status: 400 });

        const { email, password, display_name } = validation.data;
        const result = await AuthLocal.registerUser(email, password, display_name || '');

        if ('error' in result && result.error) {
            return NextResponse.json(result, { status: 409 });
        }

        const successResult = result as { token: string; refreshToken: string; user: Record<string, unknown> };

        const isSecure = process.env.NODE_ENV === 'production' && !process.env.E2E_TEST_MODE;
        const response = NextResponse.json({ user: successResult.user, session: successResult });
        response.cookies.set('ai-code-mentor-auth', successResult.token, { httpOnly: true, secure: isSecure, path: '/', sameSite: 'lax' });
        response.cookies.set('ai-code-mentor-refresh', successResult.refreshToken, { httpOnly: true, secure: isSecure, path: '/', sameSite: 'lax' });

        return response;
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
