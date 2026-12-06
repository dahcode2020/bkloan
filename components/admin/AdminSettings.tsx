'use client';
import { useState, type FormEvent } from 'react';

export default function AdminSettings({ initial }: { initial: { name: string; descriptor: string; address: string; phones: string } }) {
  const [draft, setDraft] = useState(initial);
  const [message, setMessage] = useState('');
  const fields = [{ key: 'name', label: 'Nom du projet' }, { key: 'descriptor', label: 'Dénomination descriptive' }, { key: 'address', label: 'Adresse publique' }, { key: 'phones', label: 'Téléphones publics' }] as const;
  function exportDraft(event: FormEvent) {
    event.preventDefault();
    if (fields.some(field => !draft[field.key].trim() || draft[field.key].length > 300)) { setMessage('Renseignez tous les champs (300 caractères maximum).'); return; }
    const publicConfig = { schemaVersion: 1, publicIdentity: Object.fromEntries(Object.entries(draft).map(([key, value]) => [key, value.trim()])), requestStorageEnabled: false };
    const url = URL.createObjectURL(new Blob([JSON.stringify(publicConfig, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'configuration-publique-brouillon.json'; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage('Brouillon exporté. Il n’a pas été enregistré ni publié sur le site.');
  }
  return <section className="rounded-2xl border border-black/5 bg-white p-6 sm:p-8">
    <h2 className="text-lg font-semibold">Identité publique du projet</h2><p className="mb-6 mt-2 max-w-2xl text-sm leading-relaxed text-[#777D88]">Préparez une configuration réutilisable. L’export JSON est local ; l’adaptateur de publication n’est pas connecté et aucune modification n’est appliquée au site.</p>
    <form onSubmit={exportDraft} className="space-y-5"><div className="grid gap-5 md:grid-cols-2">{fields.map(field => <label key={field.key} className="block text-sm font-medium">{field.label}<input value={draft[field.key]} required maxLength={300} onChange={event => { setDraft(value => ({ ...value, [field.key]: event.target.value })); setMessage(''); }} className="mt-2 block w-full min-w-0 rounded-xl border border-[#E1E4E9] px-4 py-3 text-base font-normal focus:outline-none focus:ring-2 focus:ring-[#FD640F]/35" /></label>)}</div>
      <div className="flex flex-wrap gap-3"><button type="submit" className="rounded-xl bg-[#181A20] px-5 py-3 text-sm font-medium text-white hover:bg-[#343842]">Exporter le brouillon JSON</button><button type="button" onClick={() => { setDraft(initial); setMessage('Valeurs du projet restaurées, sans publication.'); }} className="rounded-xl border border-black/10 px-5 py-3 text-sm hover:bg-black/5">Restaurer les valeurs du projet</button></div>
    </form><p role="status" className="mt-4 text-sm text-[#65705F]">{message}</p>
  </section>;
}
