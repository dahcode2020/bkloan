import { getI18n } from '@/lib/i18n/server';
import { requireAdmin } from '@/lib/admin/auth';
import AdminAuthForm from '@/components/admin/AdminAuthForm';
import AdminAuthLayout from '@/components/admin/AdminAuthLayout';
export default async function ResetAdminPassword() {
 const { t: tr } = await getI18n();
  await requireAdmin();
  return <AdminAuthLayout title={tr("Nouveau mot de passe")} description={tr("Définissez un mot de passe robuste et unique pour votre compte administrateur.")} configured><AdminAuthForm mode="password" configured /></AdminAuthLayout>;
}
