import { requireAdmin } from '@/lib/admin/auth';
import AdminAuthForm from '@/components/admin/AdminAuthForm';
import AdminAuthLayout from '@/components/admin/AdminAuthLayout';
export default async function ResetAdminPassword() {
  await requireAdmin();
  return <AdminAuthLayout title="Nouveau mot de passe" description="Définissez un mot de passe robuste et unique pour votre compte administrateur." configured><AdminAuthForm mode="password" configured /></AdminAuthLayout>;
}
