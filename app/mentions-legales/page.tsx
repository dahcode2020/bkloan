import { getI18n } from '@/lib/i18n/server';
import type { Metadata } from 'next';
import LegalDocument from '@/components/LegalDocument';
import { BRAND } from '@/lib/brand';
import { LEGAL_NOTICES } from '@/lib/legal';

export async function generateMetadata(): Promise<Metadata> {
  const { t: tr } = await getI18n();
  return {
  title: tr(`Mentions légales — ${BRAND.name}`),
  description: tr('Projet de mentions légales : identité, activité, hébergement, données personnelles et contacts. Informations restant à compléter et à valider.'),
  robots: { index: false, follow: false },
};
}
export default function LegalNoticesPage() { return <LegalDocument document={LEGAL_NOTICES} />; }
