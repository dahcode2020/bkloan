import { getI18n } from '@/lib/i18n/server';
import Link from 'next/link';
import { requireClient } from '@/lib/client/auth';
import ClientAuthForm from '@/components/portal/ClientAuthForm';
export default async function ClientPasswordPage() {
 const { t: tr } = await getI18n();
  await requireClient();
  return <main className="portal-page min-h-screen bg-[#F5F6F8] px-5 py-16 text-[#1B1A1B]"><section className="portal-auth mx-auto max-w-md rounded-2xl bg-white p-7"><h1 className="mb-3 text-2xl font-medium">{tr("Nouveau mot de passe")}</h1><p className="mb-7 text-sm leading-relaxed text-[#74777F]">{tr("Définissez un mot de passe unique. Les jetons déjà délivrés peuvent rester valides jusqu’à leur expiration après révocation des sessions.")}</p><ClientAuthForm configured signupEnabled={false} initialMode="password" /><Link href="/espace-client/compte/securite" className="mt-6 inline-block text-xs underline">{tr("Valider mon second facteur / revenir à la sécurité ↗")}</Link></section></main>;
}
