import AdminWorkspace from '@/components/admin/AdminWorkspace';
import { readAdminProject } from '@/lib/admin/adapter';
export default async function AdminOverview() {
  const { snapshot } = await readAdminProject();
  return <AdminWorkspace section="" snapshot={snapshot} />;
}
