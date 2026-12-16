import 'server-only';
import {inspectResendEnvironment} from './settings.mjs';
import {validEmail,type MailTransportConfig} from './transport';
export function getMailConfig():(MailTransportConfig&{siteUrl:string})|null{
 return inspectResendEnvironment(process.env).config;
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
