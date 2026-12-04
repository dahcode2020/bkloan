import type { Metadata } from 'next';
import LegalDocument from '@/components/LegalDocument';
import { BRAND } from '@/lib/brand';
import { TERMS_OF_USE } from '@/lib/legal';

export const metadata: Metadata = {
  title: `Conditions d’utilisation — ${BRAND.name}`,
  description: 'Projet de conditions d’utilisation du site, du simulateur et du formulaire préparatoire. Document à compléter et à faire valider.',
  robots: { index: false, follow: false },
};
export default function TermsPage() { return <LegalDocument document={TERMS_OF_USE} />; }
