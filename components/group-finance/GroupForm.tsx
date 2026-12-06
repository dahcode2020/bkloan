'use client';
import { useActionState, useEffect, useState } from 'react';
import { mutateGroupFinance, type GroupActionState } from '@/lib/group-finance/actions';
import { useReadOnlyPreview } from './ReadOnlyPreview';
import type { GroupAction } from '@/lib/group-finance/model';
export interface GroupField { name: string; label: string; type?: 'text' | 'email' | 'textarea' | 'select' | 'hidden'; value?: string; required?: boolean; maxLength?: number; options?: { value: string; label: string }[]; }
export default function GroupForm({ workspace, command, fields, requestId, title, submitLabel = 'Enregistrer', enabled = true }: { workspace: string; command: GroupAction; fields: GroupField[]; requestId: string; title: string; submitLabel?: string; enabled?: boolean }) {
  const demo = useReadOnlyPreview();
  const readOnlyDemo = async (): Promise<GroupActionState> => ({ error:'Démonstration en lecture seule : aucune action n’a été enregistrée.' });
  const [state, submit, pending] = useActionState<GroupActionState, FormData>(demo ? readOnlyDemo : mutateGroupFinance, {});
  const [key, setKey] = useState(requestId);
  useEffect(() => { if (state.success) setKey(crypto.randomUUID()); }, [state]);
  return <details className="min-w-0 rounded-xl border border-black/10 bg-white"><summary className="cursor-pointer px-4 py-3 text-sm font-medium marker:text-[#E75D14]">{title}</summary><form action={submit} className="space-y-4 border-t border-black/5 p-4">
    <input type="hidden" name="workspace" value={workspace} /><input type="hidden" name="command" value={command} /><input type="hidden" name="request_id" value={key} />
    <fieldset disabled={!enabled || pending || !!demo} className="min-w-0 space-y-4 disabled:opacity-50"><legend className="sr-only">{title}</legend>
      {fields.map(field => field.type === 'hidden' ? <input key={field.name} type="hidden" name={field.name} value={field.value || ''} /> : <label key={field.name} className="block text-xs font-medium text-[#5C6371]">{field.label}{field.required !== false && ' *'}
        {field.type === 'select' ? <select name={field.name} defaultValue={field.value || ''} required={field.required !== false} className="mt-2 block w-full min-w-0 rounded-lg border bg-[#FAFBFC] p-3 text-base"><option value="">Sélectionner</option>{field.options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : field.type === 'textarea' ? <textarea name={field.name} defaultValue={field.value} required={field.required !== false} maxLength={field.maxLength || 2000} rows={3} className="mt-2 block w-full min-w-0 rounded-lg border bg-[#FAFBFC] p-3 text-base" /> : <input name={field.name} type={field.type || 'text'} defaultValue={field.value} required={field.required !== false} maxLength={field.maxLength || 160} inputMode={field.name === 'amount' ? 'decimal' : undefined} autoComplete="off" className="mt-2 block w-full min-w-0 rounded-lg border bg-[#FAFBFC] p-3 text-base" />}
      </label>)}
      <label className="block text-xs font-medium text-[#5C6371]">Motif / référence du contrôle *<input name="reason" required minLength={3} maxLength={250} className="mt-2 block w-full min-w-0 rounded-lg border bg-[#FAFBFC] p-3 text-base" /></label>
      <button type="submit" disabled={!enabled || pending || !!demo} className="hf-primary-action min-h-11 rounded-lg bg-[#1B1A1B] px-4 py-3 text-xs font-semibold text-white hover:bg-[#C64F0D] disabled:opacity-40">{pending ? 'Traitement…' : submitLabel}</button>
    </fieldset>
    {(!!demo || !enabled) && <p className="text-xs text-[#8B919B]">{demo ? 'Démonstration en lecture seule : les actions et validations sont désactivées.' : 'Action indisponible pour votre rôle ou état de connexion.'}</p>}
    {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs leading-relaxed text-red-800">{state.error}</p>}
    {state.success && <p role="status" className="rounded-lg bg-green-50 p-3 text-xs leading-relaxed text-green-800">{state.success}</p>}
  </form></details>;
}
