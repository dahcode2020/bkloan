import { notFound } from 'next/navigation';
import AdminWorkspace from '@/components/admin/AdminWorkspace';
import { readAdminProject } from '@/lib/admin/adapter';
import { getAdminSection } from '@/lib/admin/config';
export default async function AdminSection({ params }: { params: Promise<{ section: string }> }) {
  const { snapshot } = await readAdminProject();
  const section = getAdminSection((await params).section);
  if (!section || !section.slug) notFound();
  return <AdminWorkspace section={section.slug} snapshot={snapshot} />;
}
