import { Template, TemplateType } from '../types/templates';

export const TEMPLATES: Record<string, Template> = {
    // 1. REFLEXIÓN DIARIA
    daily_reflection: {
        name: 'Reflexión Diaria',
        subtitle: 'Metacognición • Seguimiento Personal',
        description: 'Reflexión diaria sobre progreso y aprendizaje siguiendo principios de andamiaje decreciente',
        icon: '📝',
        template: `# Mi Reflexión Diaria - {date}\n\n## ¿Qué logré hoy?\n- [Logro específico 1]\n- [Logro específico 2]\n\n## ¿Qué aprendí?\n- **Técnico:** [Concepto/Tecnología nueva]\n- **Metodológico:** [Habilidad desarrollada]\n\n## ¿Qué desafíos enfrenté?\n- [Desafío 1] → **Solución:** [Cómo lo resolví]\n\n## ¿Cómo me siento?\n**Nivel de confianza:** [1-10]\n**Motivación:** [1-10]\n**Energía:** [1-10]\n\n## Plan para mañana\n- [ ] [Tarea prioritaria 1]\n- [ ] [Tarea prioritaria 2]`,
        metadata_fields: {
            estado_animo: 'string',
            horas_estudiadas: 'number',
            nivel_concentracion: 'number',
            nivel_confianza: 'number'
        }
    },

    // 2. REVIEW SEMANAL
    weekly_review: {
        name: 'Revisión Semanal',
        subtitle: 'Evaluación • Progreso Curricular',
        description: 'Evaluación semanal de progreso y metas dentro del curriculum de 24 meses',
        icon: '📊',
        template: `# Revisión Semanal - Semana {week_number}\n**Fechas:** {start_date} a {end_date}\n\n## Objetivos de la Semana\n- [ ] [Objetivo 1] - **Estado:** [Completado/En progreso/Pendiente]\n- [ ] [Objetivo 2] - **Estado:** [Completado/En progreso/Pendiente]\n\n## Logros Destacados\n1. [Logro más significativo]\n2. [Segundo logro importante]\n\n## Métricas\n- **Horas dedicadas:** [N] horas\n- **Objetivos completados:** [N]/[Total]\n- **Satisfacción general:** [1-10]\n\n## ¿Qué funcionó bien?\n- [Aspecto positivo 1]\n- [Aspecto positivo 2]\n\n## ¿Qué necesita mejora?\n- [Área de mejora 1] → **Plan:** [Acción específica]\n\n## Metas para próxima semana\n- [ ] [Meta SMART 1]\n- [ ] [Meta SMART 2]`,
        metadata_fields: {
            week_number: 'number',
            goals_completed: 'number',
            goals_total: 'number',
            satisfaction: 'number',
            hours_studied: 'number'
        }
    },

    // 3. DIARIO DE DECISIONES DE INGENIERÍA (DDE)
    dde_entry: {
        name: 'Diario de Decisiones de Ingeniería (DDE)',
        subtitle: 'Simbiosis Crítica Humano-IA • Reflexión Técnica',
        description: 'Documenta decisiones técnicas importantes siguiendo metodología de ingeniería razonada del Ecosistema 360',
        icon: '📋',
        template: `# Decisión #{decision_number}: {decision_title}\n**Fecha:** {date}\n\n## 1. Contexto del Problema\n[Descripción clara del problema a resolver. Por ejemplo: "La aplicación necesita un sistema de caché en memoria para reducir llamadas a la base de datos."]\n\n## 2. Alternativas Consideradas\n### Alternativa A: {option_1}\n**Pros:**\n- [Ventaja 1]\n- [Ventaja 2]\n\n**Contras:**\n- [Desventaja 1]\n- [Desventaja 2]\n\n### Alternativa B: {option_2}\n**Pros:**\n- [Ventaja 1]\n\n**Contras:**\n- [Desventaja 1]\n\n## 3. Decisión Final y Justificación\n**Elegí:** [Alternativa seleccionada]\n\n**Justificación:** [Explica por qué elegiste esta opción basándote en los pros/contras y requisitos del problema]\n\n## 4. Auditoría de Interacción con IA (si aplica)\n[Describe si consultaste IA, qué sugirió, y si seguiste el consejo o no, y por qué]`,
        metadata_fields: {
            decision_complexity: 'string',
            alternatives_considered: 'number',
            ai_consulted: 'boolean',
            implementation_status: 'string'
        }
    },

    // 4. PLAN DE ACCIÓN SEMANAL (PAS)
    weekly_action_plan: {
        name: 'Plan de Acción Semanal (PAS)',
        subtitle: 'Planificación Estructurada • Autogestión',
        description: 'Planificación detallada semanal siguiendo estructura curricular del Ecosistema 360',
        icon: '📅',
        template: `# Plan de Acción Semanal: Semana {week_number}\n**Fechas:** {start_date} a {end_date}\n**Fase:** {phase}\n**Meta Principal:** {main_goal}\n\n## 1. Objetivos Principales\n- [ ] [Objetivo 1 del currículo para esta semana]\n- [ ] [Objetivo 2 del currículo para esta semana]\n- [ ] [Objetivo 3 del currículo para esta semana]\n\n## 2. Desglose de Tareas\n### Lunes:\n- [ ] [Tarea específica 1]\n- [ ] [Tarea específica 2]\n\n### Martes:\n- [ ] [Tarea específica 1]\n\n### Miércoles:\n- [ ] [Tarea específica 1]\n\n### Jueves:\n- [ ] [Tarea específica 1]\n- [ ] [Tarea específica 2]\n\n### Viernes:\n- [ ] [Tarea específica 1]\n\n### Fin de Semana:\n- [ ] [Tarea de consolidación o descanso]\n\n## 3. Reflexión de Fin de Semana\n**Progreso Realizado:** [Marcar checkboxes arriba]\n\n**Desviaciones y Lecciones Aprendidas:**\n> [Escribe tu reflexión sobre lo que funcionó, lo que no, y qué lecciones aprendiste para la siguiente semana]`,
        metadata_fields: {
            week_number: 'number',
            phase: 'string',
            main_objectives: 'number',
            estimated_hours: 'number'
        }
    },

    // 5. HOJA DE RUTA DE COMPETENCIAS (HRC)
    unified_tracking_log: {
        name: 'Hoja de Ruta de Competencias (HRC)',
        subtitle: 'Progresión por Evidencias • Mapeo de Competencias',
        description: 'Dashboard de progreso a largo plazo con competencias granulares y evidencia concreta del Ecosistema 360',
        icon: '🎯',
        template: `# Mi Hoja de Ruta de Competencias - Ecosistema 360\n\n## 1. Tronco Común: Fundamentos\n\n### Rama: Pensamiento Computacional\n#### Nivel 1: Control de Flujo y Estructuras de Datos Básicas\n- [x] Implementar algoritmos usando bucles, condicionales y funciones. ([Evidencia: {evidence_1}]({link_1}))\n- [x] Usar arrays, listas y diccionarios para resolver problemas. ([Evidencia: {evidence_2}]({link_2}))\n\n#### Nivel 2: Algoritmos y Complejidad  \n- [ ] Implementar algoritmos de ordenamiento (ej. Bubble, Merge). ([Evidencia: ...])\n- [ ] Analizar la complejidad Big O de un algoritmo simple. ([Evidencia: DDE del Proyecto X])\n\n#### Nivel 3: Recursividad\n- [x] Resolver un problema simple usando recursividad. ([Evidencia: {evidence_3}]({link_3}))\n\n### Rama: Desarrollo Backend\n#### Nivel 1: Creación de API RESTful\n- [ ] Diseñar y construir endpoints básicos (GET, POST). ([Evidencia: ...])\n- [ ] Manejar peticiones y respuestas HTTP. ([Evidencia: ...])\n\n#### Nivel 2: Autenticación y Autorización\n- [ ] Implementar un sistema de login basado en tokens (JWT). ([Evidencia: ...])\n- [ ] Proteger endpoints específicos para usuarios autenticados. ([Evidencia: ...])\n\n## 2. Log de Proyectos Completados\n\n### {project_name}\n* **Fase:** {curriculum_phase}\n* **Fecha:** {start_date} - {end_date}\n* **Horas:** {hours_dedicated} horas\n* **Tecnologías:** {technologies}\n* **Competencias Desarrolladas:** {competencies_developed}\n* **Evidencia:** {repository_url}\n* **Calificación Personal:** {personal_rating}/10\n\n## 3. Progreso por Fases (24 meses)\n\n### Fase 1: Fundamentos de Programación y Metodología (Meses 1-6)\n**Estado:** [En progreso/Completada]\n**Competencias Desbloqueadas:** {phase_1_competencies}/[Total]\n\n### Fase 2: Desarrollo Web Frontend (Meses 7-11)  \n**Estado:** [Pendiente/En progreso/Completada]\n**Competencias Desbloqueadas:** {phase_2_competencies}/[Total]\n\n[Continúa para todas las 6 fases...]`,
        metadata_fields: {
            current_phase: 'string',
            competencies_unlocked: 'number',
            evidence_links: 'string',
            phase_progress: 'string',
            total_hours: 'number'
        }
    },

    // 6. CHECKLIST PRE-COMMIT
    quality_checklist_precommit: {
        name: 'Lista de Verificación Pre-Commit',
        subtitle: 'Control de Calidad • Buenas Prácticas',
        description: 'Verificación antes de hacer commit siguiendo estándares profesionales',
        icon: '✅',
        template: `# Lista de Verificación Pre-Commit - {date}\n\n## Funcionalidad\n- [ ] El código funciona como se espera\n- [ ] No hay \`print()\` o \`console.log()\` de depuración\n- [ ] Las variables/funciones tienen nombres descriptivos\n- [ ] Las funciones tienen un solo propósito\n\n## Calidad de Código\n- [ ] No hay código comentado\n- [ ] Los comentarios explican el "por qué"\n- [ ] Apliqué principios DRY y KISS\n\n## Testing y Validación\n- [ ] Escribí tests para la nueva funcionalidad\n- [ ] Todos los tests pasan\n- [ ] La cobertura de tests no disminuyó\n\n## Documentación\n- [ ] Actualicé la documentación relevante (README, DDE)\n- [ ] El mensaje de commit sigue formato de Commits Semánticos\n- [ ] El commit es un cambio lógico y atómico\n\n## Seguridad y Herramientas\n- [ ] No estoy incluyendo archivos sensibles\n- [ ] Ejecuté el linter y el formateador\n\n**Items completados:** {completed}/{total}\n**Calificación:** {completion_rate}%`,
        metadata_fields: {
            items_checked: 'number',
            items_total: 'number',
            completion_rate: 'number',
            checklist_type: 'string'
        }
    },

    // 7. CHECKLIST PROYECTO COMPLETO
    quality_checklist_project: {
        name: 'Lista de Verificación de Proyecto Completo',
        subtitle: 'Finalización Profesional • Estándares de Calidad',
        description: 'Verificación final del proyecto siguiendo estándares profesionales del ecosistema',
        icon: '🏆',
        template: `# Lista de Verificación de Proyecto Completo - {project_name}\n\n## Requisitos Funcionales\n- [ ] Cumple todos los requisitos funcionales\n- [ ] Maneja errores de forma elegante\n- [ ] Tiene validación de entradas\n- [ ] La arquitectura sigue los principios definidos\n\n## Calidad y Testing\n- [ ] Aplica los principios DRY y KISS\n- [ ] Cobertura de tests superior al 80%\n- [ ] Incluye tests unitarios, de integración y E2E (si aplica)\n\n## Documentación\n- [ ] \`README.md\` está completo y profesional\n- [ ] Incluye instrucciones claras de instalación y uso\n- [ ] La documentación técnica está actualizada\n- [ ] Se incluye un archivo \`LICENSE\`\n\n## Deployment y Distribución\n- [ ] Funciona en un ambiente limpio (contenedor)\n- [ ] \`requirements.txt\` o \`package.json\` está actualizado\n- [ ] Las variables de entorno están documentadas\n- [ ] \`.gitignore\` está configurado correctamente\n\n## Finalización\n- [ ] Se completó la reflexión post-proyecto\n- [ ] Se actualizó el Log de Proyectos y la HRC\n\n**Proyecto:** {project_name}\n**Completado:** {completed}/{total} items ({completion_rate}%)`,
        metadata_fields: {
            project_name: 'string',
            items_checked: 'number',
            items_total: 'number',
            completion_rate: 'number'
        }
    },

    // 8. CHECKLIST REVISIÓN SEMANAL
    quality_checklist_weekly: {
        name: 'Lista de Verificación de Revisión Semanal',
        subtitle: 'Autoevaluación • Progreso Continuo',
        description: 'Autoevaluación semanal de progreso y mejora continua',
        icon: '📋',
        template: `# Lista de Verificación de Revisión Semanal - Semana {week_number}\n\n## Cumplimiento de Objetivos\n- [ ] ¿Completé los entregables planeados?\n- [ ] ¿Cumplí el objetivo de horas?\n- [ ] ¿Mi código mejoró respecto a la semana anterior?\n\n## Aprendizaje y Comprensión\n- [ ] ¿Puedo explicar los conceptos nuevos estudiados?\n- [ ] ¿Identifiqué lagunas de conocimiento y tengo un plan?\n\n## Documentación y Seguimiento\n- [ ] ¿Mi DDE y diario de metacognición están al día?\n- [ ] ¿Actualicé mi progreso en HRC?\n\n## Bienestar y Motivación\n- [ ] ¿Cómo están mis niveles de energía y motivación?\n- [ ] ¿Qué ajuste necesito para la próxima semana?\n\n## Reflexión Final\n**Lo que más me enorgullece esta semana:**\n[Tu respuesta]\n\n**Principal área de mejora identificada:**\n[Tu respuesta]\n\n**Ajuste para próxima semana:**\n[Acción específica]\n\n**Completado:** {completed}/{total} items`,
        metadata_fields: {
            week_number: 'number',
            items_checked: 'number',
            items_total: 'number',
            energy_level: 'number',
            motivation_level: 'number'
        }
    },

    // 9. DOCUMENTACIÓN DE PROYECTO
    project_documentation: {
        name: 'Documentación de Proyecto',
        subtitle: 'README Profesional • Presentación',
        description: 'README profesional para proyectos siguiendo estándares de la industria',
        icon: '📖',
        template: `# {project_name}\n\n[![{language} Version](https://img.shields.io/badge/{language}-{version}+-blue.svg)]({language_url})\n[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)\n[![Tests](https://img.shields.io/badge/tests-passing-brightgreen.svg)](tests/)\n\n{project_description}\n\n## 🚀 Demo\n\n[GIF o screenshot del proyecto en acción]\n\n[Link a demo en vivo si aplica]\n\n## 📋 Características\n\n- ✅ [Característica principal 1]\n- ✅ [Característica principal 2]\n- ✅ [Característica principal 3]\n- 🚧 [Característica en desarrollo]\n\n## 🛠️ Tecnologías\n\n- **Lenguaje:** {primary_language}\n- **Framework:** [Si aplica]\n- **Base de Datos:** [Si aplica]\n- **Testing:** [Framework de testing]\n- **Otros:** [Librerías importantes]\n\n## 📦 Instalación\n\n\`\`\`bash\n# Clonar el repositorio\ngit clone {repository_url}\ncd {project_folder}\n\n# Crear entorno virtual (si aplica)\n{setup_commands}\n\n# Instalar dependencias\n{install_command}\n\`\`\`\n\n## 🚀 Uso\n\n\`\`\`bash\n{run_command}\n\`\`\`\n\n## 📚 Documentación\n\n[Enlaces a documentación adicional]\n\n## 🤝 Contribuir\n\n[Instrucciones para contribuir]\n\n## 📄 Licencia\n\nEste proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.`,
        metadata_fields: {
            project_name: 'string',
            sections_completed: 'string',
            documentation_quality: 'string',
            estimated_reading_time: 'string',
            badges_included: 'boolean'
        }
    },

    // 10. DOCUMENTACIÓN TÉCNICA
    technical_documentation: {
        name: 'Documentación Técnica',
        subtitle: 'Arquitectura • Especificaciones Técnicas',
        description: 'Documentación arquitectónica detallada para desarrolladores',
        icon: '🏗️',
        template: `# Documentación Técnica - {project_name}\n\n## 1. Arquitectura\n\n### 1.1. Visión General\n[Diagrama de arquitectura de alto nivel y descripción textual de la estructura general del sistema, sus componentes principales y cómo interactúan entre sí]\n\n### 1.2. Componentes Principales\n\n#### 1.2.1. {component_1}\n* **Responsabilidad:** [Describe su función principal]\n* **Dependencias:** [Otros componentes con los que interactúa]\n* **Interfaz:** [Cómo se comunica - API REST, gRPC, etc.]\n\n#### 1.2.2. {component_2}\n* **Responsabilidad:** [Función principal]\n* **Dependencias:** [Componentes relacionados]\n* **Interfaz:** [Método de comunicación]\n\n### 1.3. Flujo de Datos\n[Describe un flujo de datos importante del sistema]\n\n\`\`\`mermaid\nsequenceDiagram\n    participant Usuario\n    participant Frontend\n    participant API\n    participant Database\n\n    Usuario->>Frontend: Acción\n    Frontend->>API: Request\n    API->>Database: Query\n    Database-->>API: Response\n    API-->>Frontend: Data\n    Frontend-->>Usuario: Result\n\`\`\`\n\n## 2. Base de Datos\n\n### 2.1. Esquema\n[Descripción del esquema de base de datos]\n\n### 2.2. Relaciones\n[Explicación de relaciones entre tablas]\n\n## 3. API Endpoints\n\n### 3.1. Autenticación\n[Endpoints de autenticación]\n\n### 3.2. Recursos Principales\n[Documentación de endpoints principales]\n\n## 4. Configuración y Deployment\n\n### 4.1. Variables de Entorno\n\`\`\`\nENV_VAR_1=valor\nENV_VAR_2=valor\n\`\`\`\n\n### 4.2. Comandos de Deployment\n\`\`\`bash\n{deployment_commands}\n\`\`\``,
        metadata_fields: {
            architecture_sections: 'string',
            detail_level: 'string',
            target_audience: 'string',
            diagrams_included: 'boolean'
        }
    }
};

export const ENTRY_TYPES: TemplateType[] = [
    'daily_reflection',
    'weekly_review',
    'dde_entry',
    'weekly_action_plan',
    'unified_tracking_log',
    'quality_checklist_precommit',
    'quality_checklist_project',
    'quality_checklist_weekly',
    'project_documentation',
    'technical_documentation'
];

export function getTemplate(entryType: string): Template | null {
    return TEMPLATES[entryType] || null;
}

export function getAllTemplates() {
    return TEMPLATES;
}

export function getTemplatesByCategory(): Record<string, string[]> {
    return {
        'Reflexión y Seguimiento': [
            'daily_reflection',
            'weekly_review',
            'weekly_action_plan'
        ],
        'Documentación Educativa': [
            'dde_entry',
            'unified_tracking_log',
            'project_documentation',
            'technical_documentation'
        ],
        'Control de Calidad': [
            'quality_checklist_precommit',
            'quality_checklist_project',
            'quality_checklist_weekly'
        ]
    };
}
