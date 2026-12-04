import { BRAND } from '@/lib/brand';
import type { Metadata } from 'next';
import ApplicationForm from '@/components/ApplicationForm';

export const metadata: Metadata = {
  title: `Faire une demande — ${BRAND.name}`,
  description: 'Préparez votre demande de prêt, d’investissement ou de crédit-bail. Aperçu et PDF générés localement, sans sauvegarde du formulaire.',
  robots: { index: false, follow: false },
};
export default function ApplicationPage() {
  return <ApplicationForm />;
}
