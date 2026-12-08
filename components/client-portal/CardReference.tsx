'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import {Layers3} from 'lucide-react';
import type {CardRecord} from '@/lib/communications/model';

/** Visual reference only: no network logo, payment chip or full card number. */
export default function CardReference({card}:{card:CardRecord}){
 const { t: tr } = useI18n();
 const status=card.status==='recorded'?'Fiche enregistrée':card.status==='suspended'?'Fiche suspendue':'Fiche archivée';
 return <div className="hf-card-record">
  <div className="hf-reference-card" aria-label={tr(`Référence carte masquée se terminant par ${card.last4}`)}>
   <div className="hf-reference-card-top"><div><span className="hf-card-wordmark">{tr("HelvetiaFlow")}<span aria-hidden="true">.</span></span><small>{tr("RÉFÉRENCE DÉCLARÉE")}</small></div><span className="hf-card-currency">{tr(card.currency)}</span></div>
   <div className="hf-card-issuer"><small>{tr("ÉMETTEUR RENSEIGNÉ")}</small><strong>{card.issuer}</strong></div>
   <div className="hf-card-number"><span aria-hidden="true">••••</span><span className="sr-only">{tr("Référence masquée, quatre derniers chiffres :")}</span> {tr(card.last4)}</div>
   <div className="hf-reference-card-bottom"><div><small>{tr("TITULAIRE")}</small><span>{card.cardholder}</span></div><div><small>{tr("ÉCHÉANCE")}</small><span>{tr(card.expiry_month)}/{tr(card.expiry_year)}</span></div><Layers3 size={24} strokeWidth={1.4} aria-hidden="true"/></div>
  </div>
  <div className="hf-card-record-caption"><span className="hf-card-record-type">{tr("FICHE INTERNE · SANS ÉMISSION")}</span><span className={`hf-card-record-status is-${card.status}`}><i aria-hidden="true"/>{tr(status)}</span></div>
 </div>;
}
