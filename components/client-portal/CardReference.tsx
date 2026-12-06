import {Layers3} from 'lucide-react';
import type {CardRecord} from '@/lib/communications/model';

/** Visual reference only: no network logo, payment chip or full card number. */
export default function CardReference({card}:{card:CardRecord}){
 const status=card.status==='recorded'?'Fiche enregistrée':card.status==='suspended'?'Fiche suspendue':'Fiche archivée';
 return <div className="hf-card-record">
  <div className="hf-reference-card" aria-label={`Référence carte masquée se terminant par ${card.last4}`}>
   <div className="hf-reference-card-top"><div><span className="hf-card-wordmark">HelvetiaFlow<span aria-hidden="true">.</span></span><small>RÉFÉRENCE DÉCLARÉE</small></div><span className="hf-card-currency">{card.currency}</span></div>
   <div className="hf-card-issuer"><small>ÉMETTEUR RENSEIGNÉ</small><strong>{card.issuer}</strong></div>
   <div className="hf-card-number"><span aria-hidden="true">••••</span><span className="sr-only">Référence masquée, quatre derniers chiffres :</span> {card.last4}</div>
   <div className="hf-reference-card-bottom"><div><small>TITULAIRE</small><span>{card.cardholder}</span></div><div><small>ÉCHÉANCE</small><span>{card.expiry_month}/{card.expiry_year}</span></div><Layers3 size={24} strokeWidth={1.4} aria-hidden="true"/></div>
  </div>
  <div className="hf-card-record-caption"><span className="hf-card-record-type">FICHE INTERNE · SANS ÉMISSION</span><span className={`hf-card-record-status is-${card.status}`}><i aria-hidden="true"/>{status}</span></div>
 </div>;
}
