export const KYC_DOCUMENTS=[['identity','Pièce d’identité'],['proof_of_address','Justificatif de domicile'],['partnership_agreement','Contrat de partenariat']] as const;
// Kinds from existing dossiers retain their original meaning in the audit history.
export const kycDocumentLabel=(kind:string)=>KYC_DOCUMENTS.find(([key])=>key===kind)?.[1] ?? ({acceptance:'Lettre d’acceptation de crédit (ancien dossier)',partner_contract:'Contrat de prêt d’une structure partenaire (ancien dossier)'} as Record<string,string>)[kind] ?? 'Type de document inconnu';
export const isLegacyKycCase=(files:{kind:string}[])=>files.some(file=>file.kind==='acceptance'||file.kind==='partner_contract');
export const MAX_KYC_TOTAL_BYTES=3*1024*1024;
export interface KycCase{id:string;user_id?:string;client_name?:string;status:string;files:{kind:string;name:string}[];created_at:string;response:string|null;profile_current:boolean;}
export const kycCaseLabel=(status:string)=>({processing:'Transmission en cours',pending_review:'En attente de validation KYC',approved:'Dossier validé manuellement',rejected:'Dossier refusé — nouvelles pièces requises',failed:'Échec de transmission',uncertain:'Transmission incertaine — vérification requise',superseded:'Dossier remplacé après modification du profil'} as Record<string,string>)[status]||status;
