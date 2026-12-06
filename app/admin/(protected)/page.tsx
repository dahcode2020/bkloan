import PlatformAdminWorkspace from '@/components/platform-admin/PlatformAdminWorkspace';
import { platformBridgeEnabled, readPlatformAdmin } from '@/lib/platform-admin/bridge';
import GroupWorkspace from '@/components/group-finance/GroupWorkspace';
import { readGroupFinance } from '@/lib/group-finance/data';
import { requireAdmin } from '@/lib/admin/auth';
export default async function AdminOverview({ searchParams }: { searchParams: Promise<{ workspace?: string }> }) {
  const identity = await requireAdmin();
  if(platformBridgeEnabled())return <PlatformAdminWorkspace section="" page={await readPlatformAdmin()}/>;
  const page = await readGroupFinance((await searchParams).workspace);
  return <GroupWorkspace section="" page={page} actorId={identity.id} />;
}
