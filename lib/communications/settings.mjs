import { OFFICIAL_ADMIN_EMAIL } from '../database/environment.mjs';

// Pure helpers shared by the server configuration and the offline CLI. Never serialize settings to React.
export const DEFAULT_RESEND_FROM = OFFICIAL_ADMIN_EMAIL;
export const DEFAULT_RESEND_REPLY_TO = OFFICIAL_ADMIN_EMAIL;
export const validMailAddress = value => typeof value === 'string' && value.length <= 254 && /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.[A-Za-z]{2,}$/.test(value);

export function inspectResendEnvironment(env) {
  const key = (env.RESEND_API_KEY || '').trim();
  const from = (env.RESEND_FROM_EMAIL ?? DEFAULT_RESEND_FROM).trim();
  const replyTo = (env.RESEND_REPLY_TO_EMAIL ?? DEFAULT_RESEND_REPLY_TO).trim();
  let siteUrl = null;
  try {
    const url = new URL(env.CLIENT_SITE_URL || '');
    if (url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash && url.pathname === '/') siteUrl = url.origin;
  } catch { /* Missing/invalid origin keeps delivery locked. */ }
  const checks = [
    {id:'resend_api_key',ok:/^re_[A-Za-z0-9_-]{10,}$/.test(key)},
    {id:'resend_sender_mailbox',ok:validMailAddress(from)},
    {id:'resend_reply_to_mailbox',ok:!replyTo || validMailAddress(replyTo)},
    {id:'client_site_https_origin',ok:!!siteUrl},
    {id:'resend_explicit_delivery_switch',ok:env.RESEND_DELIVERY_ENABLED === undefined || ['false','true'].includes(env.RESEND_DELIVERY_ENABLED)},
    {id:'no_resend_browser_key',ok:!Object.entries(env).some(([name,value]) => /^(NEXT_PUBLIC_|VITE_)/.test(name) && !!value && (/^re_[A-Za-z0-9_-]{10,}$/.test(value.trim()) || (!!key && value.includes(key))))},
  ];
  const complete = checks.every(check => check.ok);
  const sendingOptIn = env.RESEND_DELIVERY_ENABLED === 'true';
  return {
    config:complete ? {key,from,replyTo:replyTo || undefined,siteUrl} : null,
    report:{offlineOnly:true,providerVerified:false,dnsVerified:false,emailSent:false,sendingOptIn,standby:!sendingOptIn,configurationComplete:complete,checks:checks.map(({id,ok})=>({id,status:ok?'ok':'blocked'}))},
  };
}
