'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAllTemplates, getTemplatesByCategory } from '../../lib/templates';
import { Template } from '../../types/templates';

interface TemplateSelectorProps {
    className?: string;
}

export default function TemplateSelector({ className = '' }: TemplateSelectorProps) {
    const router = useRouter();
    const [templates, setTemplates] = useState<Record<string, Template> | null>(null);
    const [categories, setCategories] = useState<Record<string, string[]> | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadTemplates = async () => {
            try {
                setLoading(true);
                setError(null);

                console.log('📚 [TEMPLATE_SELECTOR] Cargando plantillas desde lib/templates.ts...');

                const allTemplates = getAllTemplates();
                const cats = getTemplatesByCategory();

                if (!allTemplates || Object.keys(allTemplates).length === 0) {
                    throw new Error('No se pudieron cargar las plantillas desde el módulo');
                }

                if (!cats || Object.keys(cats).length === 0) {
                    throw new Error('No se pudieron cargar las categorías de plantillas');
                }

                setTemplates(allTemplates);
                setCategories(cats);

                console.log(`✅ [TEMPLATE_SELECTOR] Plantillas cargadas: ${Object.keys(allTemplates).length} plantillas en ${Object.keys(cats).length} categorías`);

            } catch (err: any) {
                console.error('❌ [TEMPLATE_SELECTOR] Error cargando plantillas:', err);
                setError(err.message || 'Error desconocido');
            } finally {
                setLoading(false);
            }
        };

        loadTemplates();
    }, []);

    const handleSelect = (type: string) => {
        router.push(`/plantillas/crear?type=${type}`);
    };

    if (loading) {
        return (
            <div className={className}>
                <div className="flex flex-col items-center justify-center py-16 space-y-4">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-200 border-t-indigo-600"></div>
                    <div className="text-center">
                        <h3 className="text-lg font-medium text-gray-800">Cargando Plantillas Educativas</h3>
                        <p className="text-sm text-gray-600 mt-2">Inicializando sistema de plantillas Ecosistema 360...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className={className}>
                <div className="flex flex-col items-center justify-center py-16 space-y-6">
                    <div className="text-red-500 text-6xl">⚠️</div>
                    <div className="text-center max-w-md">
                        <h3 className="text-lg font-semibold text-gray-800 mb-2">Error al Cargar Plantillas</h3>
                        <p className="text-sm text-gray-600 mb-4">
                            No se pudieron cargar las plantillas educativas del Ecosistema 360.
                        </p>
                        <p className="text-xs text-gray-500 bg-gray-50 rounded px-3 py-2 font-mono">
                            {error}
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium"
                        >
                            🔄 Reintentar Carga
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (!templates || !categories) {
        return (
            <div className={className}>
                <div className="flex flex-col items-center justify-center py-16 space-y-4">
                    <div className="text-yellow-500 text-6xl">📋</div>
                    <div className="text-center">
                        <h3 className="text-lg font-medium text-gray-800">Plantillas No Disponibles</h3>
                        <p className="text-sm text-gray-600 mt-2">Las plantillas educativas no están disponibles en este momento.</p>
                        <button
                            onClick={() => window.location.reload()}
                            className="mt-4 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors text-sm font-medium"
                        >
                            🔄 Recargar Página
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={className}>
            {/* Header */}
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-800 mb-2">
                    📋 Plantillas Educativas - Ecosistema 360
                </h1>
                <p className="text-gray-600 leading-relaxed">
                    Selecciona una plantilla para crear una entrada estructurada siguiendo la metodología educativa.
                    Cada plantilla implementa principios de <strong>Simbiosis Crítica Humano-IA</strong> y <strong>Andamiaje Decreciente</strong>.
                </p>
            </div>

            {/* Quick Stats with Educational Context */}
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-lg p-4 mb-8">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="font-semibold text-gray-800">Sistema Metodológico Completo</h3>
                        <p className="text-sm text-gray-600">10 plantillas educativas • Metodología universitaria • Evidencias documentadas</p>
                    </div>
                    <div className="text-3xl">🎯</div>
                </div>
            </div>

            {Object.entries(categories).map(([cat, types]) => (
                <div key={cat} className="mb-12">
                    <h2 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-3">
                        <div className="w-1.5 h-6 bg-indigo-600 rounded-full" />
                        {cat}
                        <span className="text-sm font-normal text-gray-500">
                            ({types.length} plantillas)
                        </span>
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {types.map(t => {
                            const data = templates[t];
                            if (!data) return null;
                            return (
                                <div
                                    key={t}
                                    onClick={() => handleSelect(t)}
                                    className="bg-white p-6 rounded-2xl border-2 border-gray-100 hover:border-indigo-600 hover:shadow-xl transition-all cursor-pointer group flex flex-col h-full relative"
                                >
                                    <div className="flex items-start gap-4 flex-1">
                                        <span className="text-3xl block group-hover:scale-110 transition-transform">{data.icon}</span>
                                        <div className="flex-1">
                                            <h3 className="font-black text-gray-900 mb-1 group-hover:text-indigo-600 transition-colors">{data.name}</h3>
                                            <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest mb-3">{data.subtitle}</p>
                                            <p className="text-sm text-gray-500 line-clamp-3">{data.description}</p>
                                        </div>
                                    </div>

                                    <div className="mt-4 pt-4 border-t border-gray-50 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <span className="text-[10px] text-gray-400 font-medium">
                                            Ecosistema 360 • {t.replace('_', ' ')}
                                        </span>
                                        <div className="text-indigo-500">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                            </svg>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}

            {/* Footer with Educational Context */}
            <div className="mt-8 p-6 bg-gray-50 rounded-xl border border-gray-200">
                <div className="text-center max-w-2xl mx-auto">
                    <h4 className="font-bold text-gray-800 mb-3 flex items-center justify-center gap-2">
                        <span>🎓</span> Metodología Ecosistema 360
                    </h4>
                    <p className="text-sm text-gray-600 leading-relaxed">
                        Cada plantilla está diseñada para fomentar la <strong>reflexión crítica</strong>,
                        <strong> documentación estructurada</strong> y la <strong>progresión por competencias</strong>
                        a lo largo del curriculum de 24 meses.
                    </p>
                </div>
            </div>
        </div>
    );
}
