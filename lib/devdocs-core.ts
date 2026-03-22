import { promises as fs } from 'fs';
import * as path from 'path';
import { logger } from './observability/Logger';
import { contentRetriever } from './rag/ContentRetriever';
import { RerankedResult } from './rag/Reranker';

/**
 * DEVDOCS RETRIEVER - Sistema de Recuperación Autónomo para IRP
 */

export interface DevDocsMasterItem {
    slug: string;
    name: string;
    release?: string;
    mtime?: number;
}

export interface DevDocsEntry {
    name: string;
    path: string;
    type: string;
    fallback?: boolean;
}

export interface DevDocsTechnologyIndex {
    slug: string;
    name: string;
    entries: DevDocsEntry[];
    version: string;
    syncedAt: string;
    syncMethod: string;
    syncMetadata?: {
        syncMethod?: string;
    };
}

export interface DocumentationResult {
    entity: string;
    url: string;
    title: string;
    content: string;
    technology: string;
    retrievedAt: string;
    source: string;
    fallback: boolean;
}

// Cache en memoria para optimizar rendimiento local
interface LocalDataCache {
    masterIndex: DevDocsMasterItem[] | null;
    technologyIndexes: Map<string, { data: DevDocsTechnologyIndex; cachedAt: number }>;
    contentCache: Map<string, string>;
    lastLoaded: number | null;
    ttl: number;
}

const localDataCache: LocalDataCache = {
    masterIndex: null,
    technologyIndexes: new Map(),
    contentCache: new Map(),
    lastLoaded: null,
    ttl: 1000 * 60 * 60 // 1 hora TTL para datos locales
};

// Configuración de datos locales
const LOCAL_CONFIG = {
    dataDir: path.join(__dirname, '..', 'data', 'devdocs'),
    masterIndexPath: path.join(__dirname, '..', 'data', 'devdocs', 'master', 'docs.json'),
    technologiesDir: path.join(__dirname, '..', 'data', 'devdocs', 'technologies'),
    contentDir: path.join(__dirname, '..', 'data', 'devdocs', 'content'),
    fallbackUrl: 'https://devdocs.io', // Solo para URLs de referencia, NO para peticiones
};

/**
 * Obtiene el índice maestro desde archivo local
 */
export async function getMasterIndex(): Promise<DevDocsMasterItem[]> {
    if (localDataCache.masterIndex && localDataCache.lastLoaded) {
        const cacheAge = Date.now() - localDataCache.lastLoaded;
        if (cacheAge < localDataCache.ttl) {
            return localDataCache.masterIndex;
        }
    }

    try {
        const indexContent = await fs.readFile(LOCAL_CONFIG.masterIndexPath, 'utf8');
        const indexData = JSON.parse(indexContent);

        if (!Array.isArray(indexData)) {
            throw new Error('DEVDOCS-RETRIEVER-FORMAT: Índice maestro local no es un array válido');
        }

        localDataCache.masterIndex = indexData as DevDocsMasterItem[];
        localDataCache.lastLoaded = Date.now();

        return localDataCache.masterIndex;
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error reading master index';
        logger.error('[DEVDOCS-RETRIEVER] Error leyendo índice maestro local', { error: errorMessage });
        throw error;
    }
}

/**
 * Encuentra tecnología y carga su índice desde archivos locales
 */
export async function getTechnologyIndex(technology: string): Promise<DevDocsTechnologyIndex> {
    if (!technology || typeof technology !== 'string' || technology.trim().length === 0) {
        throw new Error('DEVDOCS-RETRIEVER-INPUT: Tecnología debe ser una cadena no vacía');
    }

    const normalizedTech = technology.trim();

    if (localDataCache.technologyIndexes.has(normalizedTech)) {
        const cached = localDataCache.technologyIndexes.get(normalizedTech)!;
        if (Date.now() - cached.cachedAt < localDataCache.ttl) {
            return cached.data;
        }
    }

    const masterIndex = await getMasterIndex();
    const matchedDoc = findTechnologyInIndex(masterIndex, normalizedTech);

    if (!matchedDoc) {
        throw new Error(`DEVDOCS-RETRIEVER-NOT-FOUND: Tecnología "${normalizedTech}" no encontrada.`);
    }

    const techIndexPath = path.join(LOCAL_CONFIG.technologiesDir, `${matchedDoc.slug}.json`);

    try {
        const techContent = await fs.readFile(techIndexPath, 'utf8');
        const techIndex = JSON.parse(techContent) as DevDocsTechnologyIndex;

        const result: DevDocsTechnologyIndex = {
            slug: techIndex.slug || matchedDoc.slug,
            name: techIndex.name || matchedDoc.name,
            entries: techIndex.entries || [],
            version: techIndex.version || 'latest',
            syncedAt: techIndex.syncedAt || new Date().toISOString(),
            syncMethod: techIndex.syncMetadata?.syncMethod || 'official'
        };

        localDataCache.technologyIndexes.set(normalizedTech, {
            data: result,
            cachedAt: Date.now()
        });

        return result;
    } catch (error) {
        const fallbackIndex = generateFallbackTechnologyIndex(matchedDoc, normalizedTech);
        localDataCache.technologyIndexes.set(normalizedTech, {
            data: fallbackIndex,
            cachedAt: Date.now()
        });
        return fallbackIndex;
    }
}

/**
 * Función principal - Recupera documentación desde archivos locales
 */
export async function retrieveDocumentationForCode(codeSnippet: string, technology: string | null = null): Promise<DocumentationResult[]> {
    if (codeSnippet === undefined || codeSnippet === null || typeof codeSnippet !== 'string' || codeSnippet.trim().length === 0) {
        throw new Error('DEVDOCS-RETRIEVER-CODE-INPUT: Código debe ser una cadena no vacía');
    }

    const normalizedCode = codeSnippet.trim();

    try {
        // 1. Try RAG first
        logger.info(`[DEVDOCS-RETRIEVER] Intentando RAG para snippet de código...`);
        const query = technology ? `Tecnología: ${technology}. Código: ${normalizedCode}` : normalizedCode;
        const ragResults = await contentRetriever.retrieve(query, { useLLMExpansion: true, limit: 3 });

        if (ragResults && ragResults.length > 0) {
            logger.info(`[DEVDOCS-RETRIEVER] RAG encontró ${ragResults.length} resultados.`);
            return ragResults.map((result: RerankedResult, index: number) => ({
                entity: `RAG Result ${index + 1}`,
                url: '#',
                title: `Semana ${result.semanaId} - Día ${result.dia} (P${result.pomodoroIndex})`,
                content: result.text,
                technology: technology || 'Mixto',
                retrievedAt: new Date().toISOString(),
                source: 'rag-engine',
                fallback: false
            }));
        }
    } catch (error: any) {
        logger.warn(`[DEVDOCS-RETRIEVER] Error en RAG, cambiando a fallback estático: ${error.message}`);
    }

    logger.info(`[DEVDOCS-RETRIEVER] Usando fallback estático de DevDocs`);
    const detectedTechnology = technology || detectTechnologyFromCode(normalizedCode);
    const entities = identifyCodeEntities(normalizedCode, detectedTechnology);

    if (entities.length === 0) return [];

    const techIndex = await getTechnologyIndex(detectedTechnology);
    const documentationResults: DocumentationResult[] = [];
    const maxEntities = Math.min(entities.length, 5);

    for (let i = 0; i < maxEntities; i++) {
        const entity = entities[i];
        try {
            const docEntry = findEntityInTechnologyIndex(entity, techIndex);
            let docContent: string;
            let source: string;
            let isFallback = false;

            if (docEntry) {
                docContent = await fetchLocalEntityDocumentation(entity, techIndex.slug);
                source = docEntry.fallback ? 'fallback-generated' : 'local-file';
                isFallback = docEntry.fallback || false;
            } else {
                docContent = generateFallbackDocumentation(entity, techIndex.slug);
                source = 'fallback-generated';
                isFallback = true;
            }

            documentationResults.push({
                entity,
                url: `${LOCAL_CONFIG.fallbackUrl}/${techIndex.slug}/${docEntry?.path || entity.toLowerCase()}`,
                title: docEntry?.name || entity,
                content: docContent,
                technology: techIndex.name,
                retrievedAt: new Date().toISOString(),
                source,
                fallback: isFallback
            });
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error retrieving entity docs';
            logger.warn(`[DEVDOCS-RETRIEVER] Error for ${entity}`, { error: errorMessage });
        }
    }

    return documentationResults;
}

/**
 * FUNCIONES AUXILIARES
 */

function findTechnologyInIndex(masterIndex: DevDocsMasterItem[], technology: string): DevDocsMasterItem | undefined {
    const normalizedSearch = technology.toLowerCase();
    let match = masterIndex.find(doc => doc.name.toLowerCase() === normalizedSearch);
    if (match) return match;
    return masterIndex.find(doc => doc.name.toLowerCase().includes(normalizedSearch));
}

function detectTechnologyFromCode(code: string): string {
    if (/\bconst\b|\blet\b|\bvar\b/.test(code)) return 'JavaScript';
    if (/\bdef\b|\bclass\b|import\s/.test(code)) return 'Python';
    return 'JavaScript';
}

function identifyCodeEntities(code: string, technology: string): string[] {
    const entities = new Set<string>();
    if (technology === 'JavaScript') {
        const arrayMethods = code.match(/\.(map|filter|reduce|forEach|find|some|every)\(/g);
        arrayMethods?.forEach(m => entities.add(`Array.prototype.${m.slice(1, -1)}`));
    } else if (technology === 'Python') {
        const builtins = code.match(/\b(len|range|enumerate|zip|list|dict)\(/g);
        builtins?.forEach(b => entities.add(b.slice(0, -1)));
    }
    return Array.from(entities);
}

function findEntityInTechnologyIndex(entity: string, techIndex: DevDocsTechnologyIndex): DevDocsEntry | undefined {
    return techIndex.entries.find((entry: DevDocsEntry) => entry.name === entity || entry.name.includes(entity));
}

async function fetchLocalEntityDocumentation(entity: string, technologySlug: string): Promise<string> {
    const safeEntityName = entity.replace(/[^a-zA-Z0-9.-]/g, '_');
    const contentPath = path.join(LOCAL_CONFIG.contentDir, technologySlug, `${safeEntityName}.md`);

    try {
        const contentFile = await fs.readFile(contentPath, 'utf8');
        const contentData = JSON.parse(contentFile) as { content?: string };
        return contentData.content || generateFallbackDocumentation(entity, technologySlug);
    } catch {
        return generateFallbackDocumentation(entity, technologySlug);
    }
}

function generateFallbackDocumentation(entity: string, technologySlug: string): string {
    const fallbackTemplates: Record<string, Record<string, string>> = {
        'javascript': {
            'Array.prototype.map': 'El método map() crea un nuevo array con los resultados de la llamada a la función indicada aplicados a cada uno de sus elementos.',
            'Array.prototype.filter': 'El método filter() crea un nuevo array con todos los elementos que cumplan la condición implementada por la función dada.',
            'Array.prototype.reduce': 'El método reduce() ejecuta una función reductora sobre cada elemento de un array, devolviendo como resultado un único valor.',
            'Array.prototype.forEach': 'El método forEach() ejecuta la función indicada una vez por cada elemento del array.',
            'console.log': 'El método console.log() muestra un mensaje en la consola web (o del intérprete JavaScript).',
            'document.getElementById': 'El método getElementById() devuelve una referencia al elemento cuyo ID coincide con la cadena especificada.',
            'Promise': 'El objeto Promise representa la eventual finalización (o falla) de una operación asíncrona y su valor resultante.',
            'async/await': 'La sintaxis async/await permite escribir código asíncrono que se ve y se comporta más como código síncrono.',
            'Object.keys': 'El método Object.keys() devuelve un array de las propiedades names de un objeto.',
            'JSON.parse': 'El método JSON.parse() analiza una cadena de texto como JSON y construye el valor JavaScript descrito por dicha cadena.'
        },
        'python': {
            'len': 'La función len() devuelve la longitud (número de elementos) de un objeto.',
            'range': 'La función range() devuelve una secuencia de números, comenzando desde 0 por defecto.',
            'print': 'La función print() imprime el texto especificado en la pantalla.',
            'list': 'Una lista es una colección que es ordenada y modificable. Permite miembros duplicados.',
            'dict': 'Un diccionario es una colección que es ordenada, modificable y no permite duplicados.',
            'str.split': 'El método split() divide una cadena en una lista usando un separador especificado.',
            'str.join': 'El método join() toma todos los elementos de un iterable y los un en una cadena.',
            'open': 'La función open() abre un archivo y devuelve el objeto archivo correspondiente.',
            'enumerate': 'La función enumerate() devuelve un objeto enumerate, que contiene pares de (contador, valor).',
            'zip': 'La función zip() devuelve un objeto zip, que es un iterador de tuplas.'
        },
        'react': {
            'useState': 'El Hook useState permite agregar estado local React a componentes funcionales.',
            'useEffect': 'El Hook useEffect permite realizar efectos secundarios en componentes funcionales.',
            'Component': 'La clase Component es la clase base para componentes React definidos como clases ES6.',
            'createElement': 'React.createElement() crea y devuelve un nuevo elemento React del tipo dado.',
            'Fragment': 'React.Fragment permite agrupar una lista de hijos sin agregar nodos extra al DOM.'
        },
        'html': {
            'div': 'El elemento HTML <div> es un contenedor genérico para contenido de flujo.',
            'span': 'El elemento HTML <span> es un contenedor genérico en línea para contenido de frases.',
            'img': 'El elemento HTML <img> incrusta una imagen en el documento.',
            'a': 'El elemento HTML <a> crea un hipervínculo a páginas web, archivos, direcciones de email, ubicaciones en la misma página, o cualquier otra cosa que una URL pueda direccionar.',
            'form': 'El elemento HTML <form> representa una sección de documento que contiene controles interactivos para enviar información.'
        },
        'css': {
            'display': 'La propiedad CSS display establece si un elemento se trata como un bloque o elemento en línea.',
            'color': 'La propiedad CSS color establece el color del texto y decoraciones de texto.',
            'margin': 'La propiedad CSS margin establece el área de margen en los cuatro lados de un elemento.',
            'padding': 'La propiedad CSS padding establece el área de relleno en los cuatro lados de un elemento.',
            'background': 'La propiedad CSS background es una forma abreviada para establecer valores de fondo individuales.'
        }
    };

    const techTemplates = fallbackTemplates[technologySlug] || {};
    const specificDoc = techTemplates[entity];

    if (specificDoc) {
        return `### ${entity}\n\n${specificDoc}\n\n**🔄 Fuente:** Documentación básica fallback - Funcionalidad limitada pero operacional\n\n**🔗 Referencia Oficial:** https://devdocs.io/${technologySlug}/${entity.toLowerCase().replace(/[^a-zA-Z0-9]/g, '-')}\n\n**ℹ️ Nota:** Para documentación completa, ejecute: \`node scripts/sync-devdocs.js --tech ${technologySlug}\``;
    }

    return `### ${entity}\n\nEntidad de **${technologySlug}** identificada en el código del estudiante.\n\n**🔄 Estado:** Modo fallback activo - documentación específica no disponible localmente.\n\n**🔗 Referencia Oficial:** https://devdocs.io/${technologySlug}/\n\n**📚 Recomendaciones para el estudiante:**\n- Consulte la documentación oficial en el enlace anterior\n- Revise ejemplos de uso de esta entidad en proyectos similares\n- Practique con ejemplos básicos para comprender su funcionamiento\n\n**⚙️ Tipo:** Función/Método/Entidad de ${technologySlug}\n\n**🔍 Para administradores:** Ejecute \`node scripts/sync-devdocs.js --tech ${technologySlug}\` para sincronizar documentación completa.`;
}

export function generateFallbackTechnologyIndex(matchedDoc: DevDocsMasterItem, technologyName: string): DevDocsTechnologyIndex {
    const commonEntitiesByTech: Record<string, { name: string, path: string, type: string }[]> = {
        'javascript': [
            { name: 'Array.prototype.map', path: 'global_objects/array/map', type: 'method' },
            { name: 'Array.prototype.filter', path: 'global_objects/array/filter', type: 'method' },
            { name: 'Array.prototype.reduce', path: 'global_objects/array/reduce', type: 'method' },
            { name: 'Array.prototype.forEach', path: 'global_objects/array/foreach', type: 'method' },
            { name: 'console.log', path: 'api/console/log', type: 'method' },
            { name: 'document.getElementById', path: 'api/document/getelementbyid', type: 'method' },
            { name: 'Promise', path: 'global_objects/promise', type: 'object' },
            { name: 'async/await', path: 'statements/async_function', type: 'statement' },
            { name: 'Object.keys', path: 'global_objects/object/keys', type: 'method' },
            { name: 'JSON.parse', path: 'global_objects/json/parse', type: 'method' }
        ],
        'python': [
            { name: 'len', path: 'library/functions/len', type: 'builtin' },
            { name: 'range', path: 'library/functions/range', type: 'builtin' },
            { name: 'print', path: 'library/functions/print', type: 'builtin' },
            { name: 'list', path: 'library/stdtypes/list', type: 'type' },
            { name: 'dict', path: 'library/stdtypes/dict', type: 'type' },
            { name: 'str.split', path: 'library/stdtypes/str/split', type: 'method' },
            { name: 'str.join', path: 'library/stdtypes/str/join', type: 'method' },
            { name: 'open', path: 'library/functions/open', type: 'builtin' },
            { name: 'enumerate', path: 'library/functions/enumerate', type: 'builtin' },
            { name: 'zip', path: 'library/functions/zip', type: 'builtin' }
        ],
        'react': [
            { name: 'useState', path: 'reference/react/usestate', type: 'hook' },
            { name: 'useEffect', path: 'reference/react/useeffect', type: 'hook' },
            { name: 'Component', path: 'reference/react/component', type: 'class' },
            { name: 'createElement', path: 'reference/react/createelement', type: 'function' },
            { name: 'Fragment', path: 'reference/react/fragment', type: 'component' }
        ],
        'html': [
            { name: 'div', path: 'element/div', type: 'element' },
            { name: 'span', path: 'element/span', type: 'element' },
            { name: 'img', path: 'element/img', type: 'element' },
            { name: 'a', path: 'element/a', type: 'element' },
            { name: 'form', path: 'element/form', type: 'element' }
        ],
        'css': [
            { name: 'display', path: 'display', type: 'property' },
            { name: 'color', path: 'color', type: 'property' },
            { name: 'margin', path: 'margin', type: 'property' },
            { name: 'padding', path: 'padding', type: 'property' },
            { name: 'background', path: 'background', type: 'property' }
        ]
    };

    const techType = detectTechnologyType(matchedDoc.slug, matchedDoc.name);
    const commonEntities = commonEntitiesByTech[techType] || [];

    const fallbackEntries: DevDocsEntry[] = commonEntities.map(entity => ({
        name: entity.name,
        path: entity.path,
        type: entity.type || 'unknown',
        fallback: true
    }));

    fallbackEntries.push({
        name: `${matchedDoc.name || technologyName} Documentation`,
        path: 'index',
        type: 'documentation',
        fallback: true
    });

    return {
        slug: matchedDoc.slug,
        name: matchedDoc.name || technologyName,
        entries: fallbackEntries,
        version: 'fallback',
        syncedAt: new Date().toISOString(),
        syncMethod: 'fallback'
    };
}

export function detectTechnologyType(slug: string, name: string): string {
    const sn = (slug + name).toLowerCase();
    if (sn.includes('javascript')) return 'javascript';
    if (sn.includes('python')) return 'python';
    return 'generic';
}
