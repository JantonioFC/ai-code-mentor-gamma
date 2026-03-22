import { NextRequest, NextResponse } from 'next/server';
import { getServerAuth } from '@/lib/auth/serverAuth';
import db from '@/lib/db';

/**
 * MISIÓN 268 - FASE 2: ENDPOINT DE LIMPIEZA DE ESTADO E2E
 * MIGRADO A NEXT.JS 15 APP ROUTER PARA GAMMA
 */
export async function POST(req: NextRequest) {
    try {
        const { userId, user } = await getServerAuth();
        const email = user?.email;

        const ciUserEmail = process.env.TEST_USER_EMAIL || process.env.CI_USER_EMAIL;

        if (email !== ciUserEmail) {
            console.log(`⛔ [M-268 Cleanup] Acceso denegado: ${email} no es el usuario de CI`);
            return NextResponse.json({
                success: false,
                message: 'Forbidden: No es el usuario de CI'
            }, { status: 403 });
        }

        console.log(`🧹 [M-268 Cleanup] Iniciando limpieza de estado para: ${userId} (${email})`);

        // Clean sandbox_generations
        const sandboxResult = db.run('DELETE FROM sandbox_generations WHERE user_id = ?', [userId]);
        const sandboxCount = sandboxResult.changes;

        console.log(`✅ [M-268 Cleanup] ${sandboxCount || 0} registros eliminados de sandbox_generations`);

        // Clean est_progress
        const progressResult = db.run('DELETE FROM est_progress WHERE user_id = ?', [userId]);
        const progressCount = progressResult.changes;

        console.log(`✅ [M-268 Cleanup] ${progressCount || 0} registros eliminados de est_progress`);

        return NextResponse.json({
            success: true,
            message: 'Estado de E2E limpiado',
            metadata: {
                userId,
                userEmail: email,
                deletedRecords: {
                    sandboxGenerations: sandboxCount || 0,
                    estProgress: progressCount || 0
                },
                timestamp: new Date().toISOString()
            }
        });

    } catch (error: unknown) {
        // getServerAuth might throw if not authenticated
        if (error instanceof Error && error.message.includes('No authentication token found')) {
            return NextResponse.json({
                success: false,
                message: 'Unauthorized',
            }, { status: 401 });
        }

        const message = error instanceof Error ? error.message : String(error);
        console.error('❌ [M-268 Cleanup] Error limpiando estado:', message);

        return NextResponse.json({
            success: false,
            message: message,
            metadata: {
                timestamp: new Date().toISOString()
            }
        }, { status: 500 });
    }
}
