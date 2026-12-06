import { notFound } from 'next/navigation';
import { getAdminSection } from '@/lib/admin/config';
import DemoAdminView from '@/components/demo-admin/DemoAdminView';
export default async function DemoPage({params}:{params:Promise<{section?:string[]}>}) {
  const segments=(await params).section || [];
  if(segments.length>1 || !getAdminSection(segments[0] || '')) notFound();
  return <DemoAdminView section={segments[0] || ''}/>;
}
