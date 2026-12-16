// Offline checks only. Do not log configuration values, URLs, emails or key fragments.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveDatabaseEnvironment, OFFICIAL_ADMIN_EMAIL, isDemoEmail } from '../../lib/database/environment.mjs';

function httpsOrigin(value) {
  try {
    const url = new URL(value || '');
    return url.protocol === 'https:' && !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash ? url.origin : null;
  } catch { return null; }
}
function keyRole(key) {
  try { return JSON.parse(Buffer.from((key || '').split('.')[1], 'base64url').toString()).role; } catch { return null; }
}
function publishable(key) { return /^sb_publishable_[a-zA-Z0-9_-]{10,}$/.test(key || '') || keyRole(key) === 'anon'; }
function elevated(key) { return /^sb_secret_[a-zA-Z0-9_-]{10,}$/.test(key || '') || keyRole(key) === 'service_role'; }

export function checkDatabaseConfig(env) {
  const checks = [];
  const add = (id, ok) => checks.push({ id, status: ok ? 'ok' : 'blocked' });
  const database = resolveDatabaseEnvironment(env);
  add('database_aliases_consistent', database.conflicts.length === 0);
  const admin = httpsOrigin(database.adminUrl);
  const client = httpsOrigin(database.clientUrl);
  add('admin_api_https', !!admin);
  add('client_api_https', !!client);
  add('distinct_identity_projects', !!admin && !!client && admin !== client);
  add('admin_publishable_key', publishable(database.adminKey));
  add('client_publishable_key', publishable(database.clientKey));
  add('admin_site_https', !!httpsOrigin(env.ADMIN_SITE_URL));
  add('client_site_https', !!httpsOrigin(env.CLIENT_SITE_URL));
  const emails = (env.ADMIN_ALLOWED_EMAILS || '').split(',').map(value => value.trim()).filter(Boolean);
  add('admin_exact_email_allowlist', emails.length > 0 && emails.every(value => /^[^\s@*,]+@[^\s@*,]+\.[^\s@*,]+$/.test(value)));
  add('official_admin_allowlisted', emails.some(value => value.toLowerCase() === OFFICIAL_ADMIN_EMAIL));
  add('no_demo_admin_identity', !emails.some(isDemoEmail));
  add('client_portal_opt_in', env.CLIENT_PORTAL_ENABLED === 'true');
  add('admin_bridge_opt_in', env.ADMIN_CLIENT_BRIDGE_ENABLED === 'true');
  add('client_server_key', elevated(database.serverKey));
  if (env.CLIENT_SIGNUP_ENABLED === 'true') add('signup_captcha_site_key', (env.CLIENT_CAPTCHA_SITE_KEY || '').trim().length > 10);
  if (env.WITHDRAWAL_TRACKING_ENABLED === 'true') add('withdrawal_secret_length', (env.WITHDRAWAL_CODE_SECRET || '').trim().length >= 32);
  add('no_elevated_browser_keys', !Object.entries(env).some(([name, value]) => /^(NEXT_PUBLIC_|VITE_)/.test(name) && elevated(value)));
  return { offlineOnly: true, remoteVerified: false, readyForRemoteVerification: checks.every(check => check.status === 'ok'), checks };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = checkDatabaseConfig(process.env);
  console.log(JSON.stringify(report, null, 2));
  console.log('Offline syntax/opt-in checks only, not proof of valid keys, deployed SQL, Auth, MFA or database access.');
  if (!report.readyForRemoteVerification) process.exitCode = 1;
}
