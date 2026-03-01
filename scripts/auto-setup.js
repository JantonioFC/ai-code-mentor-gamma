/**
 * SCRIPT: AUTO-SETUP (LOCAL FIRST)
 * 
 * Este script automatiza el setup de la base de datos LOCAL (SQLite).
 * Ya no depende de Supabase.
 * 
 * Uso: Se ejecuta automáticamente con `npm run dev`
 */

const fs = require('fs');
const path = require('path');
const { initDatabase } = require('./init-sqlite'); // Reutilizamos la lógica de init

// Colores para consola
const c = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m',
    dim: '\x1b[2m'
};
const log = (msg, color = 'reset') => console.log(`${c[color]}${msg}${c.reset}`);

async function autoSetup() {
    console.log('');
    log('╔══════════════════════════════════════════════════════════╗', 'cyan');
    log('║           🔧 AUTO-SETUP - AI CODE MENTOR (LOCAL)         ║', 'cyan');
    log('╚══════════════════════════════════════════════════════════╝', 'cyan');

    // 1. Backup preventivo (opcional, no bloquea el setup si falla)
    log('🗄️  [SQLITE] Comprobando base de datos local...', 'dim');
    try {
        const backupService = require('../lib/db/BackupService');
        const bkInstance = backupService.backupService || backupService;
        if (fs.existsSync(path.join(process.cwd(), 'database', 'sqlite', 'curriculum.db'))) {
            log('🛡️  [BACKUP] Realizando respaldo preventivo...', 'dim');
            await (bkInstance.runBackup ? bkInstance.runBackup() : Promise.resolve());
        }
    } catch (e) {
        log(`⚠️  Backup omitido (no crítico): ${e.message}`, 'yellow');
    }

    // 2. Inicializar SQLite (Esquema + Datos)
    try {
        initDatabase();
    } catch (e) {
        log(`⚠️  Error inicializando SQLite: ${e.message}`, 'yellow');
    }

    // 3. Ejecutar migraciones para asegurar esquema actualizado
    try {
        log('🚀 [MIGRATIONS] Comprobando actualizaciones de esquema...', 'dim');
        const migrate = require('../lib/db/migrate');
        migrate();
    } catch (e) {
        log(`⚠️  Error en migraciones: ${e.message}`, 'yellow');
    }

    log('\n╔══════════════════════════════════════════════════════════╗', 'cyan');
    log('║              🚀 SETUP COMPLETADO                         ║', 'cyan');
    log('╚══════════════════════════════════════════════════════════╝\n', 'cyan');
}

// Ejecutar
autoSetup().catch(err => {
    log(`⚠️  Error: ${err.message}`, 'yellow');
});
