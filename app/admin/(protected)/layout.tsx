import type { ReactNode } from 'react';
import { requireAdmin } from '@/lib/admin/auth';
import AdminShell from '@/components/admin/AdminShell';
export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  const identity = await requireAdmin();
  return <AdminShell email={identity.email}>{children}</AdminShell>;
}
