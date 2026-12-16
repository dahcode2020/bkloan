export const NOTIFICATION_EVENTS=[
 ['welcome','Profil créé','Création du profil interne, sans activation automatique.'],
 ['profile_changed','Coordonnées modifiées','Mise à jour des informations personnelles.'],
 ['kyc_status','Statut d’identité','Évolution du contrôle manuel d’identité.'],
 ['account_status','Statut du compte','Activation, blocage ou clôture interne.'],
 ['deposit_requested','Dépôt demandé','Demande de dépôt en attente de décision.'],
 ['deposit_approved','Dépôt approuvé','Crédit interne après décision.'],
 ['deposit_rejected','Dépôt rejeté','Refus de la demande de dépôt.'],
 ['withdrawal_posted','Retrait consigné','Retrait externe consigné manuellement ou ancien mouvement interne ; pas une preuve bancaire.'],
 ['transfer_posted','Virement interne','Mouvement interne reçu ou envoyé.'],
 ['operation_reversed','Opération annulée','Contre-écriture de correction.'],
 ['external_credit','Crédit extérieur consigné','Entrée déclarée manuellement, non certifiée bancaire.'],
 ['request_submitted','Demande enregistrée','Retrait externe, ouverture, clôture, profil, assistance ou réclamation.'],
 ['request_processed','Demande traitée','Traitement d’un dossier non financier.'],
 ['request_rejected','Demande rejetée','Refus d’un dossier non financier.'],
 ['request_cancelled','Demande annulée','Annulation d’une demande en attente.'],
 ['credit_requested','Étude de crédit demandée','Nouvelle demande d’étude interne.'],
 ['credit_decision','Décision sur une étude de crédit','Montant retenu ou refus, sans contrat ni versement.'],
 ['card_assigned','Fiche carte associée','Nouvelle référence masquée associée au profil.'],
 ['card_updated','Fiche carte modifiée','Suspension ou archivage de la fiche, pas de la carte bancaire.'],
 ['notice_published','Notice d’information','Nouvelle information ou consigne distincte.'],
 ['fee_notice','Notice de frais proposés','Notice distincte, sans débit ni déblocage contre paiement.'],
 ['message_received','Réponse de l’équipe','Nouveau message privé.'],
 ['document_accepted','Document accepté par le service email','Email de document accepté par Resend, pas une preuve de lecture.'],
 ['document_failed','Transmission du document non confirmée','Échec ou résultat incertain de l’envoi.'],
 ['general','Autre information interne','Événements internes non spécialisés.'],
] as const;
export type NotificationEvent=typeof NOTIFICATION_EVENTS[number][0];
export interface NotificationPolicy {event:string;in_app:boolean;email:boolean;}
export interface CardRecord {fictional_number?:string|null;fictional_cvv?:string|null;appearance?:string;source?:'admin'|'client';id:string;user_id:string;client_name?:string;cardholder:string;issuer:string;mode:'internal_record'|'existing_reference';last4:string;expiry_month:string;expiry_year:string;currency:string;status:'recorded'|'suspended'|'archived';created_at:string;}
export interface CreditDecision {request_id:string;requested_minor:string;approved_minor:string|null;currency:string;decision:'approved'|'rejected';response:string;created_at:string;}
export interface DeliveryStatus {id:string;event:string;status:string;attempts:number;created_at:string;}
export interface ClientDocument {id:string;file_name:string;status:string;created_at:string;}
export const notificationLabel=(event:string)=>NOTIFICATION_EVENTS.find(e=>e[0]===event)?.[1]||'Information de votre espace';
