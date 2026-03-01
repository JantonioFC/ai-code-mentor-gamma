import TemplatesClient from './TemplatesClient';
import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Plantillas Educativas - AI Code Mentor',
    description: 'Centro de plantillas educativas del Ecosistema 360',
};

/**
 * Plantillas Page (App Router)
 * Server Component that acts as the entry point for /plantillas
 */
export default function PlantillasPage() {
    return <TemplatesClient />;
}
