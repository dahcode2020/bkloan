import { getI18n } from '@/lib/i18n/server';
import AdminAuthForm from '@/components/admin/AdminAuthForm';
import AdminAuthLayout from '@/components/admin/AdminAuthLayout';
import { getAdminAuthConfig } from '@/lib/admin/auth-config';
export default async function ForgotAdminPassword() {
 const { t: tr } = await getI18n();
  const configured = !!getAdminAuthConfig();
  return <AdminAuthLayout title={tr("Récupérer votre accès")} description={tr("Demandez un lien de récupération pour votre compte autorisé. Il doit être ouvert dans le même navigateur.")} configured={configured}><AdminAuthForm mode="recovery" configured={configured} /></AdminAuthLayout>;
}
