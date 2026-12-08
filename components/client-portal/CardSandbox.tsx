'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

// Public, fictional fixtures only. No real card details are collected or stored.
const BANKS = [
  { id: 'horizon', name: 'Banque Horizon · exemple', initials: 'BH' },
  { id: 'rivage', name: 'Banque Rivage · exemple', initials: 'BR' },
  { id: 'alpine', name: 'Banque Alpine · exemple', initials: 'BA' },
] as const;

export default function CardSandbox({ demo }: { demo: boolean }) {
  const [open, setOpen] = useState(false);
  const [bank, setBank] = useState<string>(BANKS[0].id);
  const [savedBank, setSavedBank] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const deadline = useRef(0);
  const selected = BANKS.find(item => item.id === savedBank);

  useEffect(() => {
    if (!revealed) return;
    const hide = () => { deadline.current = 0; setRevealed(false); };
    const timeout = window.setTimeout(hide, Math.max(0, deadline.current - Date.now()));
    const onVisibility = () => { if (document.hidden || Date.now() >= deadline.current) hide(); };
    window.addEventListener('blur', hide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => { window.clearTimeout(timeout); window.removeEventListener('blur', hide); document.removeEventListener('visibilitychange', onVisibility); };
  }, [revealed]);

  if (!demo) return <section className="cp-panel cp-card-sandbox" aria-labelledby="card-sandbox-title">
    <div><p className="cp-eyebrow">ASSOCIATION DE CARTE</p><h2 id="card-sandbox-title">Associer votre carte</h2><p className="cp-muted">L’association réelle n’est pas encore disponible. Un coffre Skyflow et ses contrôles de sécurité doivent d’abord être configurés et validés.</p></div>
    <button type="button" className="cp-button" disabled>Associer une carte · bientôt disponible</button>
    <p className="cp-muted">Ne saisissez jamais de numéro complet, de cryptogramme ou de code PIN dans cet espace. <Link href="/espace-client/demo/cartes" className="cp-link">Voir la démonstration ↗</Link></p>
  </section>;

  return <section className="cp-panel cp-card-sandbox" aria-labelledby="card-sandbox-title">
    <div><p className="cp-eyebrow">DÉMONSTRATION · DONNÉES DE DÉMONSTRATION</p><h2 id="card-sandbox-title">Associer une carte</h2><p className="cp-muted">Aucune carte réelle n’est enregistrée et Skyflow n’est pas connecté. Ne saisissez aucune donnée bancaire réelle. Les banques et leurs emblèmes ci-dessous sont des exemples.</p></div>
    {!savedBank && <button type="button" className="cp-button" aria-expanded={open} aria-controls="card-sandbox-form" onClick={() => setOpen(value => !value)}>{open ? 'Fermer' : 'Associer une carte de démonstration'} <span aria-hidden="true">↗</span></button>}
    {open && !savedBank && <form id="card-sandbox-form" className="cp-card-sandbox-form" onSubmit={event => { event.preventDefault(); setSavedBank(bank); setOpen(false); }}>
      <label htmlFor="card-sandbox-bank">Banque émettrice de démonstration</label>
      <select id="card-sandbox-bank" value={bank} onChange={event => setBank(event.target.value)}>{BANKS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      <p className="cp-muted">Un exemple prédéfini sera affiché. Cette simulation ne collecte pas de numéro de carte.</p>
      <button type="submit" className="cp-button">Ajouter l’exemple</button>
    </form>}
    {selected && <div className="cp-sandbox-card-wrap">
      <div className="cp-sandbox-card" aria-label={`Carte de démonstration : ${selected.name}`}>
        <div className="cp-sandbox-card-head"><span className="cp-sandbox-emblem" aria-label="Emblème de démonstration">{selected.initials}</span><strong>{selected.name}</strong><span>EXEMPLE</span></div>
        <p className="cp-sandbox-number" aria-live="polite">{revealed ? 'XXXX XXXX XXXX 4242' : '•••• •••• •••• 4242'}</p>
        <div className="cp-sandbox-card-foot"><span>TITULAIRE<br /><strong>CAMILLE EXEMPLE</strong></span><span>ÉCHÉANCE DE DÉMONSTRATION<br /><strong>12/29</strong></span></div>
      </div>
      <div className="cp-sandbox-actions"><button type="button" className="cp-button" onClick={() => { if (revealed) { deadline.current = 0; setRevealed(false); } else { deadline.current = Date.now() + 60_000; setRevealed(true); } }}>{revealed ? 'Masquer l’exemple' : 'Afficher l’exemple · 1 minute'}</button><button type="button" className="cp-link" onClick={() => { deadline.current = 0; setRevealed(false); setSavedBank(null); }}>Retirer l’exemple</button></div>
      <p className="cp-muted" role="status">{revealed ? 'Exemple affiché pour une minute maximum ; masqué si vous quittez l’onglet.' : 'Exemple masqué. Aucune information bancaire réelle.'} Toute modification disparaît à la fermeture ou à l’actualisation.</p>
    </div>}
  </section>;
}
