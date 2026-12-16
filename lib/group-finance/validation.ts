import { CURRENCIES, GROUP_ACTIONS, UUID, parseMinor, type GroupAction } from './model';

export function validateGroupCommand(form: FormData): { workspace: string; requestId: string; action: GroupAction; data: Record<string, string> } | null {
  const get = (key: string) => typeof form.get(key) === 'string' ? String(form.get(key)).trim() : '';
  const workspace = get('workspace'); const requestId = get('request_id'); const action = get('command') as GroupAction;
  if (!UUID.test(workspace) || !UUID.test(requestId) || !GROUP_ACTIONS.includes(action)) return null;
  const reason = get('reason'); if (reason.length < 3 || reason.length > 250) return null;
  const data: Record<string, string> = { reason };
  const text = (key: string, min: number, max: number) => { const value = get(key); if (value.length < min || value.length > max) throw new Error(); data[key] = value; };
  const choice = (key: string, values: readonly string[]) => { const value = get(key); if (!values.includes(value)) throw new Error(); data[key] = value; };
  const uuid = (key: string, optional = false) => { const value = get(key); if ((!optional || value) && !UUID.test(value)) throw new Error(); data[key] = value; };
  const email = () => { text('email', 3, 254); data.email = data.email.toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) throw new Error(); };
  try {
    switch (action) {
      case 'client_create': choice('kind', ['person','business']); text('name',2,150); email(); break;
      case 'client_update': uuid('id'); text('name',2,150); email(); break;
      case 'client_status': uuid('id'); choice('status',['active','suspended','blocked','archived']); break;
      case 'client_kyc': uuid('id'); choice('status',['pending','verified','rejected']); break;
      case 'account_create': uuid('client_id'); choice('kind',['current','business']); choice('currency',CURRENCIES); choice('region',['FR','DE','LV','GB']); break;
      case 'account_status': uuid('id'); choice('status',['active','suspended','blocked','closed']); break;
      case 'operation_request': {
        choice('kind',['deposit','withdrawal','transfer']); choice('currency',CURRENCIES); uuid('source_id',true); uuid('destination_id',true); text('reference',3,160);
        const amount = parseMinor(get('amount')); if (!amount) return null; data.amount_minor = amount;
        if (data.kind === 'deposit' && (data.source_id || !data.destination_id)) return null;
        if (data.kind === 'withdrawal' && (!data.source_id || data.destination_id)) return null;
        if (data.kind === 'transfer' && (!data.source_id || !data.destination_id || data.source_id === data.destination_id)) return null;
        break;
      }
      case 'operation_reverse': case 'operation_approve': case 'operation_reject': uuid('id'); break;
      case 'notice_draft': text('title',3,150); text('body',3,2000); break;
      case 'member_set': email(); choice('role',['operator','reviewer','auditor']); choice('active',['true','false']); break;
    }
    return { workspace, requestId, action, data };
  } catch { return null; }
}
