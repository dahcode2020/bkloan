'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import { CARD_REVEAL_MS, cardRevealSeconds, isFictionalCard } from '@/lib/client-portal/cards';
import type { CardRecord } from '@/lib/communications/model';
import { useI18n } from '@/components/i18n/LanguageProvider';
import CardReference from './CardReference';

export default function ClientCardPreview({ card, context='client' }: { card: CardRecord;context?:'client'|'admin' }) {
  const { t: tr } = useI18n();
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(60);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (deadline === null) return;
    const element = dialog.current;
    element?.showModal();
    function tick() {
      const seconds = cardRevealSeconds(deadline!, Date.now());
      setRemaining(seconds);
      if (seconds === 0) { setExpired(true); setDeadline(null); }
    }
    const interval = window.setInterval(tick, 250);
    const timeout = window.setTimeout(tick, Math.max(0, deadline - Date.now()));
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    tick();
    return () => {
      window.clearInterval(interval); window.clearTimeout(timeout);
      document.removeEventListener('visibilitychange', tick); window.removeEventListener('focus', tick);
      element?.close();
      trigger.current?.focus();
    };
  }, [deadline]);
  return <section className="cp-panel hf-card-preview">
    <div className="hf-card-preview-visual">
      <CardReference card={card}/>
      <button ref={trigger} type="button" className="hf-card-preview-trigger" aria-haspopup="dialog" aria-label={tr('Afficher la carte se terminant par {0} pendant 60 secondes', { 0: card.last4 })} onClick={() => {
        setExpired(false); setRemaining(60); setDeadline(Date.now() + CARD_REVEAL_MS);
      }}><span className="sr-only">{tr('Voir les informations · 60 s')}</span></button>
    </div>
    <p className="hf-card-preview-open"><Eye size={18} aria-hidden="true"/>{tr('Voir les informations · 60 s')}<span aria-hidden="true">↗</span></p>
    <p className="cp-muted">{tr(isFictionalCard(card)?'Carte fictive ajoutée par le client.':card.source === 'client' ? context==='admin'?'Carte ajoutée par le client.':'Carte personnelle déclarée par vous.' : card.mode === 'existing_reference' ? 'Carte existante déclarée par l’administration.' : 'Fiche interne établie sans émission de carte bancaire.')}{tr(' Cet état n’agit pas chez l’émetteur.')}</p>
    {expired && <p role="status" className="cp-muted">{tr('Les informations ont été masquées après 60 secondes. Cliquez sur l’aperçu pour les consulter à nouveau.')}</p>}
    {deadline !== null && <dialog ref={dialog} className="hf-card-detail-dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-notice`} onCancel={() => setDeadline(null)}>
      <div className="hf-card-detail-head"><h2 id={`${id}-title`}>{tr('Informations de votre carte')}</h2><button type="button" className="cp-link" onClick={() => setDeadline(null)} autoFocus>{tr('Masquer maintenant')}</button></div>
      <p id={`${id}-notice`} className="cp-muted">{tr(isFictionalCard(card)?'Données entièrement fictives, visibles pendant 60 secondes. Aucun paiement possible.':'Consultation temporaire de la référence masquée. Aucun numéro complet ni code secret n’est disponible.')}</p>
      <CardReference card={card} details/>
      <p className="hf-card-reveal-countdown" role="timer" aria-live="off">{tr('Masquage automatique dans {0} s', { 0: remaining })}</p>
      <progress className="hf-card-reveal-progress" max={60} value={remaining} aria-label={tr('Temps de consultation restant')}/>
    </dialog>}
  </section>;
}
