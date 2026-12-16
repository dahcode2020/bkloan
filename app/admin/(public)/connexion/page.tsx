import { getI18n } from '@/lib/i18n/server';
import { redirect } from 'next/navigation';
import { getAdminIdentity } from '@/lib/admin/auth';
import { getAdminAuthConfig } from '@/lib/admin/auth-config';
import AdminAuthForm from '@/components/admin/AdminAuthForm';
import AdminAuthLayout from '@/components/admin/AdminAuthLayout';
export default async function AdminLogin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
 const { t: tr } = await getI18n();
  if (await getAdminIdentity()) redirect('/admin');
  const configured = !!getAdminAuthConfig();
  const query = await searchParams;
  return <AdminAuthLayout title={tr("Bienvenue dans votre espace")} description={tr("Connectez-vous avec le compte administrateur autorisé pour ce projet.")} configured={configured}>
    {query.password === 'updated' && <p role="status" className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-800">{tr("Mot de passe modifié. Reconnectez-vous.")}</p>}
    {query.recovery === 'invalid' && <p role="alert" className="mb-5 rounded-lg bg-orange-50 p-3 text-sm text-orange-800">{tr("Lien invalide, expiré ou compte non autorisé. Demandez un nouveau lien depuis ce navigateur.")}</p>}
    <AdminAuthForm mode="login" configured={configured} />
  </AdminAuthLayout>;
}
