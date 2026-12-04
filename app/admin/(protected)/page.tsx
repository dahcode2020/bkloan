import GroupWorkspace from '@/components/group-finance/GroupWorkspace';
import { readGroupFinance } from '@/lib/group-finance/data';
import { requireAdmin } from '@/lib/admin/auth';
export default async function AdminOverview({ searchParams }: { searchParams: Promise<{ workspace?: string }> }) {
  const identity = await requireAdmin();
  const page = await readGroupFinance((await searchParams).workspace);
  return <GroupWorkspace section="" page={page} actorId={identity.id} />;
}
