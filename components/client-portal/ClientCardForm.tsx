'use client';
import { useActionState, useEffect, useState, useSyncExternalStore } from 'react';
import { associateClientCard, type CardActionState } from '@/lib/client-portal/card-actions';
import { CARD_CURRENCIES } from '@/lib/client-portal/cards';
import { useI18n } from '@/components/i18n/LanguageProvider';
export default function ClientCardForm({ enabled, demo, cardholder }: { enabled: boolean; demo: boolean; cardholder: string }) {
  const { t: tr } = useI18n();
  const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [key, setKey] = useState('');
  const local = async (): Promise<CardActionState> => ({ error: 'Démonstration en lecture seule : aucune donnée enregistrée.' });
  const [state, submit, pending] = useActionState(demo ? local : associateClientCard, {});
  useEffect(() => { setKey(crypto.randomUUID()); }, []);
  useEffect(() => { if (state.success) setKey(crypto.randomUUID()); }, [state]);
  return <section className="cp-panel"><form action={submit} className="cp-form" autoComplete="off">
    <h3>{tr('Associer ma carte personnelle')}</h3>
    <p className="cp-muted">{tr('Seuls les quatre derniers chiffres sont demandés. Ne saisissez jamais le numéro complet, le cryptogramme ou le code PIN. Aucun débit ni paiement n’est possible avec cette fiche.')}</p>
    <p className="cp-muted">{tr('Titulaire issu de votre profil vérifié :')} <strong>{cardholder}</strong></p>
    <input type="hidden" name="request_id" value={key}/>
    <fieldset disabled={!hydrated || !key || !enabled || demo || pending}>
      <label>{tr('Banque ou émetteur de la carte')} *<input name="issuer" type="text" required minLength={2} maxLength={100} autoComplete="off"/></label>
      <label>{tr('Quatre derniers chiffres uniquement')} *<input name="last4" type="text" inputMode="numeric" pattern="[0-9]{4}" minLength={4} maxLength={4} required autoComplete="off"/></label>
      <div className="hf-card-form-expiry"><label>{tr('Mois d’expiration')} *<select name="expiry_month" required defaultValue=""><option value="" disabled>{tr('Mois')}</option>{Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0')).map(month => <option key={month} value={month}>{month}</option>)}</select></label>
      <label>{tr('Année d’expiration')} *<input name="expiry_year" type="text" inputMode="numeric" pattern="20[0-9]{2}" minLength={4} maxLength={4} required autoComplete="off"/></label></div>
      <label>{tr('Devise')} *<select name="currency" required defaultValue="EUR">{CARD_CURRENCIES.map(currency => <option key={currency} value={currency}>{currency}</option>)}</select></label>
      <button type="submit" className="cp-button">{tr(pending ? 'Association en cours…' : 'Associer ma carte')}</button>
    </fieldset>
    {demo && <p className="cp-muted">{tr('Démonstration : formulaire désactivé, aucune transmission.')}</p>}
    {!demo && !enabled && <p className="cp-muted">{tr('Association disponible après activation du profil, vérification d’identité, second facteur et raccordement du service.')}</p>}
    {state.error && <p role="alert" className="cp-error">{tr(state.error)}</p>}
    {state.success && <p role="status" className="cp-success">{tr(state.success)}</p>}
  </form></section>;
}
