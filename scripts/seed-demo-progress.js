const Database = require('better-sqlite3');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = path.join(__dirname, '..', 'database', 'sqlite', 'curriculum.db');

async function seedDemoProgress() {
    console.log('🌱 Sembrando datos de progreso para el usuario DEMO...');

    if (!require('fs').existsSync(DB_PATH)) {
        console.error('❌ Base de datos no encontrada en ' + DB_PATH);
        process.exit(1);
    }

    const db = new Database(DB_PATH);

    try {
        // Encontrar al usuario demo
        const demoEmail = 'demo@aicodementor.com';
        const user = db.prepare('SELECT id FROM user_profiles WHERE email = ?').get(demoEmail);

        if (!user) {
            console.error('❌ Usuario demo no encontrado. Ejecuta scripts/create-demo-user.js primero.');
            process.exit(1);
        }

        const userId = user.id;
        console.log(`✅ Usuario encontrado: ${userId}`);

        // Limpiar progreso previo para evitar conflictos en el seeding
        db.prepare('DELETE FROM user_lesson_progress WHERE user_id = ?').run(userId);
        db.prepare('DELETE FROM user_exercise_progress WHERE user_id = ?').run(userId);
        db.prepare('DELETE FROM user_achievements WHERE user_id = ?').run(userId);
        console.log('🧹 Progreso previo limpiado.');

        // Obtener algunas lecciones reales del currículo
        const lessons = db.prepare('SELECT id FROM esquema_diario LIMIT 15').all();

        // Simular progreso de lecciones
        const lessonStmt = db.prepare(`
            INSERT INTO user_lesson_progress (id, user_id, lesson_id, completed, completed_at, progress_percentage, time_spent_seconds)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `);

        console.log('📚 Insertando progreso de lecciones...');
        lessons.forEach((lesson, index) => {
            const isCompleted = index < 8 ? 1 : 0;
            const progress = isCompleted ? 100 : 45;
            const completedAt = isCompleted ? new Date(Date.now() - (15 - index) * 24 * 60 * 60 * 1000).toISOString() : null;

            lessonStmt.run(
                uuidv4(),
                userId,
                lesson.id.toString(),
                isCompleted,
                completedAt,
                progress,
                isCompleted ? 1800 + (index * 60) : 600
            );
        });

        // Simular algunos logros
        const achievements = db.prepare('SELECT id FROM achievements').all();
        const achievementStmt = db.prepare(`
            INSERT INTO user_achievements (id, user_id, achievement_id, unlocked_at)
            VALUES (?, ?, ?, ?)
        `);

        console.log('🏆 Desbloqueando logros iniciales...');
        if (achievements.length > 0) {
            achievementStmt.run(uuidv4(), userId, achievements[0].id, new Date().toISOString());
        }

        console.log('✨ Seeding completado con éxito.');

    } catch (error) {
        console.error('❌ Error durante el seeding:', error);
        process.exit(1);
    } finally {
        db.close();
    }
}

seedDemoProgress();
