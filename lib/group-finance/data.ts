import 'server-only';
import { createAdminAuthClient, requireAdmin } from '@/lib/admin/auth';
import { UUID, type GroupPageData, type GroupSnapshot, type GroupSpace } from './model';

export async function readGroupFinance(requested?: string, query = ''): Promise<GroupPageData> {
  await requireAdmin();
  if (process.env.GROUP_FINANCE_ENABLED !== 'true') return { spaces: [], state: 'disabled' };
  const client = await createAdminAuthClient();
  if (!client) return { spaces: [], state: 'unavailable' };
  try {
    const { data, error } = await client.rpc('group_workspaces');
    if (error || !Array.isArray(data)) return { spaces: [], state: 'unavailable' };
    const spaces = data.filter((space: GroupSpace) => UUID.test(space.id) && ['sandbox','internal'].includes(space.mode)) as GroupSpace[];
    if (!spaces.length) return { spaces, state: 'no-membership' };
    const selected = requested ? spaces.find(space => space.id === requested) : spaces.find(space => space.mode === 'sandbox') || spaces[0];
    if (!selected) return { spaces, state: 'forbidden' };
    const { data: snapshot, error: failure } = await client.rpc('group_snapshot', { p_workspace: selected.id, p_query: query.slice(0,100) });
    if (failure) return { spaces, selected, state: failure.message?.includes('group_mfa_required') ? 'mfa' : 'unavailable' };
    if (!snapshot || snapshot.workspace?.id !== selected.id || !snapshot.metrics || !['owner','operator','reviewer','auditor'].includes(snapshot.role) || !['clients','accounts','operations','balances','monthly','audit','members','notices'].every(key => Array.isArray(snapshot[key]))) return { spaces, selected, state: 'unavailable' };
    return { spaces, selected, snapshot: snapshot as GroupSnapshot, state: 'ready' };
  } catch { return { spaces: [], state: 'unavailable' }; }
}
