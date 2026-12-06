export interface TrackingStep{percent:number;label:string;reason:string;notice:string;}
export interface TrackingSummary{request_id:string;percent:number;current_step:number;steps:TrackingStep[];completed_at:string|null;started_at:string|null;request_status:string;payment_recorded:boolean;payment_reversed:boolean;payment_recorded_at:string|null;}
// Client projection deliberately excludes the plan, ordinal and future thresholds.
export type ClientTrackingSummary=Omit<TrackingSummary,'steps'|'current_step'>&{reason:string;notice:string};
export interface ClientTrackingDetail extends ClientTrackingSummary{messages:TrackingMessage[];code:TrackingCode|null;private_code?:string;}
export interface TrackingCode{id:string;channel:'platform'|'email';delivery_status:string;expires_at:string|null;attempts:number;used:boolean;}
export interface TrackingMessage{id:string;author_kind:'client'|'admin'|'system';body:string;created_at:string;}
export interface TrackingDetail extends TrackingSummary{messages:TrackingMessage[];code:TrackingCode|null;private_code?:string;}
export function parseTrackingSteps(value:unknown):TrackingStep[]|null{
 if(!Array.isArray(value)||value.length<1||value.length>8)return null;let previous=0;const result:TrackingStep[]=[];
 for(const row of value){if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(k=>!['percent','label','reason','notice'].includes(k)))return null;
  const {percent,label,reason,notice}=row;if(!Number.isInteger(percent)||percent<=previous||percent>99||typeof label!=='string'||label.trim().length<3||label.length>100||typeof reason!=='string'||reason.trim().length<3||reason.length>500||typeof notice!=='string'||notice.length>1000||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(label+reason+notice))return null;
  result.push({percent,label:label.trim(),reason:reason.trim(),notice:notice.trim()});previous=percent;
 }return result;
}
