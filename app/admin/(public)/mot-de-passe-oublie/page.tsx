import AdminAuthForm from '@/components/admin/AdminAuthForm';
import AdminAuthLayout from '@/components/admin/AdminAuthLayout';
import { getAdminAuthConfig } from '@/lib/admin/auth-config';
export default function ForgotAdminPassword() {
  const configured = !!getAdminAuthConfig();
  return <AdminAuthLayout title="Récupérer votre accès" description="Demandez un lien de récupération pour votre compte autorisé. Il doit être ouvert dans le même navigateur." configured={configured}><AdminAuthForm mode="recovery" configured={configured} /></AdminAuthLayout>;
}
