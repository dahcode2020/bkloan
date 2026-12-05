/** Pure transport, imported only by server entrypoints; accepts explicit credentials for testability. */
export interface MailTransportConfig {key:string;from:string;replyTo?:string;}
export interface MailPayload {to:string;subject:string;text:string;attachments?:{filename:string;content:string}[];}
export type MailResult={status:'accepted';id:string}|{status:'failed'|'uncertain';retry:boolean;code:string};
export async function sendResend(config:MailTransportConfig,payload:MailPayload,idempotencyKey:string,fetcher:typeof fetch=fetch):Promise<MailResult>{
 try{
  const response=await fetcher('https://api.resend.com/emails',{method:'POST',redirect:'error',headers:{Authorization:`Bearer ${config.key}`,'Content-Type':'application/json','Idempotency-Key':idempotencyKey},body:JSON.stringify({from:config.from,to:[payload.to],subject:payload.subject,text:payload.text,...config.replyTo?{reply_to:config.replyTo}:{},...payload.attachments?{attachments:payload.attachments}:{}}),signal:AbortSignal.timeout(10000),cache:'no-store'});
  if(!response.ok)return {status:'failed',retry:response.status===429||response.status>=500,code:response.status===409?'idempotency_conflict':`http_${response.status}`};
  const body=await response.json();if(typeof body.id!=='string'||!/^[a-zA-Z0-9_-]{1,120}$/.test(body.id))return {status:'uncertain',retry:true,code:'invalid_provider_receipt'};
  return {status:'accepted',id:body.id};
 }catch{return {status:'uncertain',retry:true,code:'provider_unreachable'};}
}
export const validEmail=(value:string)=>value.length<=254&&/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.[A-Za-z]{2,}$/.test(value);
