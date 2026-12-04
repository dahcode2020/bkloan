import type { Metadata } from 'next';
import LegalDocument from '@/components/LegalDocument';
import { BRAND } from '@/lib/brand';
import { LEGAL_NOTICES } from '@/lib/legal';

export const metadata: Metadata = {
  title: `Mentions légales — ${BRAND.name}`,
  description: 'Projet de mentions légales : identité, activité, hébergement, données personnelles et contacts. Informations restant à compléter et à valider.',
  robots: { index: false, follow: false },
};
export default function LegalNoticesPage() { return <LegalDocument document={LEGAL_NOTICES} />; }
