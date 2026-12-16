// Explicit, read-only API probe. Never logs keys, addresses, URLs, response bodies or customer data.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveDatabaseEnvironment } from '../../lib/database/environment.mjs';
import { checkDatabaseConfig } from './check-config.mjs';
export async function probeBoltConnection(env, fetcher = fetch) {
  const configuration = checkDatabaseConfig(env);
  const required = configuration.checks.filter(check => !['client_portal_opt_in','admin_bridge_opt_in','signup_captcha_site_key','withdrawal_secret_length'].includes(check.id));
  const checks = [];
  const report = () => ({ readOnly: true, writesPerformed: false, remoteDatabaseCertified: false, apiChecksPassed: required.every(check=>check.status==='ok') && checks.length===4 && checks.every(check=>check.status==='ok'), configurationChecks: configuration.checks, checks });
  if (required.some(check=>check.status!=='ok')) return report();
  const database = resolveDatabaseEnvironment(env);
  async function read(origin, path, key) {
    const response = await fetcher(new URL(path, origin), { method:'GET', headers:{apikey:key,Authorization:`Bearer ${key}`,Accept:path==='/rest/v1/'?'application/openapi+json':'application/json'},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10_000) });
    if (!response.ok) return null;
    return await response.json();
  }
  async function check(id, callback) { try { checks.push({id,status:await callback()?'ok':'blocked'}); } catch { checks.push({id,status:'unavailable'}); } }
  await check('admin_auth_api_and_private_signup',async()=>{const data=await read(database.adminUrl,'/auth/v1/settings',database.adminKey);return data?.disable_signup===true&&data?.external?.email===true&&data?.mailer_autoconfirm===false;});
  await check('client_auth_api_and_email_confirmation',async()=>{const data=await read(database.clientUrl,'/auth/v1/settings',database.clientKey);return data?.external?.email===true&&data?.mailer_autoconfirm===false;});
  let paths;
  await check('client_rest_api',async()=>{const data=await read(database.clientUrl,'/rest/v1/',database.serverKey);paths=data?.paths;return !!paths&&typeof paths==='object'&&(typeof data?.swagger==='string'||typeof data?.openapi==='string');});
  await check('client_admin_bridge_rpc_contract',async()=>!!paths&&['/rpc/client_admin_snapshot','/rpc/client_admin_command'].every(path=>Object.hasOwn(paths,path)));
  return report();
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  probeBoltConnection(process.env).then(report => {
    console.log(JSON.stringify(report,null,2));
    console.log('Read-only API checks only. Run the SQL verification on both projects and test confirmed admin login/MFA before enabling production.');
    if(!report.apiChecksPassed) process.exitCode=1;
  }).catch(() => { console.error('Connection diagnostic unavailable. No configuration values logged.'); process.exitCode=1; });
}
