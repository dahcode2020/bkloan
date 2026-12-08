'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import { isFictionalCard, CARD_APPEARANCES } from '@/lib/client-portal/cards';
import {Layers3} from 'lucide-react';
import type {CardRecord} from '@/lib/communications/model';

/** Supplied card design; full synthetic details only when explicitly revealed. No real PAN. */
export default function CardReference({card,details=false}:{card:CardRecord;details?:boolean}){
 const { t: tr } = useI18n();
 const fictional=isFictionalCard(card);
 const appearance=(CARD_APPEARANCES as readonly string[]).includes(card.appearance||'')?card.appearance:'charcoal';
 const status=card.status==='recorded'?'Fiche enregistrée':card.status==='suspended'?'Fiche suspendue':'Fiche archivée';
 return <div className="hf-card-record">
  <div className="hf-reference-card" data-appearance={appearance} aria-label={tr(`Référence carte masquée se terminant par ${card.last4}`)}>
   <div className="hf-reference-card-top"><div><span className="hf-card-wordmark">{tr("HelvetiaFlow")}<span aria-hidden="true">.</span></span><small>{tr(fictional?'CARTE DE SIMULATION · SANS PAIEMENT':'RÉFÉRENCE DÉCLARÉE')}</small></div><span className="hf-card-currency">{tr(card.currency)}</span></div>
   <div className="hf-card-issuer"><small>{tr("ÉMETTEUR RENSEIGNÉ")}</small><strong>{card.issuer}</strong></div>
   {fictional&&details?<div className="hf-card-number is-fictional"><span className="sr-only">{tr('Numéro de simulation complet')}</span>{card.fictional_number!.match(/.{4}/g)!.join(' ')}</div>:<div className="hf-card-number"><span aria-hidden="true">••••</span><span className="sr-only">{tr("Référence masquée, quatre derniers chiffres :")}</span> {card.last4}</div>}
   <div className="hf-reference-card-bottom"><div><small>{tr("TITULAIRE")}</small><span>{card.cardholder}</span></div><div><small>{tr("ÉCHÉANCE")}</small><span>{tr(card.expiry_month)}/{tr(card.expiry_year)}</span></div><Layers3 size={24} strokeWidth={1.4} aria-hidden="true"/></div>
  </div>
  {fictional&&details&&<p className="hf-card-fictional-cvv"><span>{tr('CVV de simulation')}</span> <strong>{card.fictional_cvv}</strong></p>}
  <div className="hf-card-record-caption"><span className="hf-card-record-type">{tr("FICHE INTERNE · SANS ÉMISSION")}</span><span className={`hf-card-record-status is-${card.status}`}><i aria-hidden="true"/>{tr(status)}</span></div>
 </div>;
}
