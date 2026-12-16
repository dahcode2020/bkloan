'use client';
import { useActionState, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { associateFictionalCard, type CardActionState } from '@/lib/client-portal/card-actions';
import { CARD_CURRENCIES } from '@/lib/client-portal/cards';
import { useI18n } from '@/components/i18n/LanguageProvider';

function Fields({ enabled, demo, cardholder }: { enabled: boolean; demo: boolean; cardholder: string }) {
  const { t: tr } = useI18n();
  const [key, setKey] = useState('');
  const local = async (): Promise<CardActionState> => ({ error: 'Démonstration en lecture seule : aucune donnée enregistrée.' });
  const [state, submit, pending] = useActionState(demo ? local : associateFictionalCard, {});
  useEffect(() => { setKey(crypto.randomUUID()); }, []);
  useEffect(() => { if (state.success) setKey(crypto.randomUUID()); }, [state]);
  return <form action={submit} className="cp-form" autoComplete="off">
    <p className="cp-muted">{tr('Cartes de simulation uniquement. Le numéro doit commencer par 0000 pour ne pas être confondu avec une carte bancaire réelle. Aucun paiement possible.')}</p>
    <p className="cp-muted">{tr('Titulaire issu de votre profil vérifié :')} <strong>{cardholder}</strong></p>
    <input type="hidden" name="request_id" value={key}/>
    <fieldset disabled={!key || !enabled || demo || pending}>
      <label>{tr('Banque ou émetteur de la carte')} *<input name="issuer" type="text" required minLength={2} maxLength={100} autoComplete="off"/></label>
      <label>{tr('Numéro de simulation complet')} *<input name="fictional_number" type="text" inputMode="numeric" pattern="0000[0-9]{12}" minLength={16} maxLength={16} required placeholder="0000000012344242" autoComplete="off"/><small>{tr('16 chiffres commençant par 0000. Ne saisissez pas de vraie carte.')}</small></label>
      <label>{tr('CVV de simulation')} *<input name="fictional_cvv" type="text" inputMode="numeric" pattern="[0-9]{3}" minLength={3} maxLength={3} required placeholder="123" autoComplete="off"/></label>
      <div className="hf-card-form-expiry"><label>{tr('Mois d’expiration')} *<select name="expiry_month" required defaultValue=""><option value="" disabled>{tr('Mois')}</option>{Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0')).map(month => <option key={month} value={month}>{month}</option>)}</select></label>
      <label>{tr('Année d’expiration')} *<input name="expiry_year" type="text" inputMode="numeric" pattern="20[0-9]{2}" minLength={4} maxLength={4} required autoComplete="off"/></label></div>
      <label>{tr('Devise')} *<select name="currency" required defaultValue="EUR">{CARD_CURRENCIES.map(currency => <option key={currency} value={currency}>{currency}</option>)}</select></label>
      <label>{tr('Couleur de la carte')}<select name="appearance" defaultValue="charcoal"><option value="charcoal">{tr('Anthracite')}</option><option value="navy">{tr('Bleu nuit')}</option><option value="forest">{tr('Vert forêt')}</option><option value="plum">{tr('Prune')}</option></select></label>
      <label className="cp-check"><input type="checkbox" name="fictional_confirmation" required/><span>{tr('Je confirme utiliser uniquement des données de simulation.')}</span></label>
      <button type="submit" className="cp-button">{tr(pending ? 'Association en cours…' : 'Associer ma carte')}</button>
    </fieldset>
    {demo && <p className="cp-muted">{tr('Démonstration : formulaire désactivé, aucune transmission.')}</p>}
    {!demo && !enabled && <p className="cp-muted">{tr('Association disponible après activation du profil, vérification d’identité, second facteur et raccordement du service.')}</p>}
    {state.error && <p role="alert" className="cp-error">{tr(state.error)}</p>}
    {state.success && <p role="status" className="cp-success">{tr(state.success)}</p>}
  </form>;
}
export default function ClientCardForm(props: { enabled: boolean; demo: boolean; cardholder: string }) {
  const { t: tr } = useI18n();
  const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null), dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); trigger.current?.focus(); };
  }, [open]);
  return <div className="hf-card-add">
    <button ref={trigger} className="cp-button" type="button" disabled={!hydrated} aria-haspopup="dialog" onClick={() => setOpen(true)}>{tr('Associer une carte')} <span aria-hidden="true">+</span></button>
    {open && <dialog ref={dialog} className="hf-card-detail-dialog hf-card-add-dialog" aria-labelledby={`${id}-title`} onCancel={() => setOpen(false)}>
      <div className="hf-card-detail-head"><h2 id={`${id}-title`}>{tr('Associer une carte de simulation')}</h2><button type="button" className="cp-link" onClick={() => setOpen(false)} autoFocus>{tr('Fermer ✕')}</button></div>
      <Fields {...props}/>
    </dialog>}
  </div>;
}
