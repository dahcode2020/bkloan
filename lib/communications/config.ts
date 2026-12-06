import 'server-only';
import {validSiteUrl} from '@/lib/admin/security';
import {validEmail,type MailTransportConfig} from './transport';
export function getMailConfig():(MailTransportConfig&{siteUrl:string})|null{
 const key=process.env.RESEND_API_KEY?.trim()||'',from=process.env.RESEND_FROM_EMAIL?.trim()||'',replyTo=process.env.RESEND_REPLY_TO_EMAIL?.trim()||'';
 const siteUrl=validSiteUrl(process.env.CLIENT_SITE_URL||'',true);
 if(!/^re_[A-Za-z0-9_-]{10,}$/.test(key)||!validEmail(from)||(replyTo&&!validEmail(replyTo))||!siteUrl)return null;
 return {key,from,replyTo:replyTo||undefined,siteUrl};
}
export function mailEnabled(){return process.env.RESEND_DELIVERY_ENABLED==='true';}
export function getDocumentConfig(){
 const recipient=process.env.DOCUMENTS_RECIPIENT_EMAIL?.trim()||'',scannerToken=process.env.DOCUMENTS_SCANNER_TOKEN?.trim()||'';let scannerUrl:URL;
 try{scannerUrl=new URL(process.env.DOCUMENTS_SCANNER_URL||'');}catch{return null;}
 if(!validEmail(recipient)||scannerToken.length<32||scannerUrl.protocol!=='https:'||scannerUrl.username||scannerUrl.password||scannerUrl.search||scannerUrl.hash)return null;
 return {recipient,scannerToken,scannerUrl:scannerUrl.href};
}
export function communicationsStatus(){return {email_configured:!!getMailConfig(),email_enabled:mailEnabled(),documents_ready:process.env.DOCUMENTS_UPLOAD_ENABLED==='true'&&mailEnabled()&&!!getMailConfig()&&!!getDocumentConfig()};}
export function verificationStatus(){return {kyc_ready:process.env.CLIENT_KYC_UPLOAD_ENABLED==='true'&&mailEnabled()&&!!getMailConfig()&&!!getDocumentConfig(),photo_ready:process.env.CLIENT_AVATAR_UPLOAD_ENABLED==='true'};}
