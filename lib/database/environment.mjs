/** Pure deployment mapping. Call only with a server environment; never serialize the result to React. */
export const OFFICIAL_ADMIN_EMAIL = 'contact@helvetiaflow.com';
export function resolveDatabaseEnvironment(env) {
  const conflicts = [];
  function read(bolt, legacy, url = false) {
    const current = (env[bolt] || '').trim(), previous = (env[legacy] || '').trim();
    const comparable = value => url ? value.replace(/\/$/, '') : value;
    if (current && previous && comparable(current) !== comparable(previous)) conflicts.push(bolt);
    return current || previous;
  }
  const adminUrl = read('BOLT_ADMIN_API_URL', 'ADMIN_SUPABASE_URL', true);
  const adminKey = read('BOLT_ADMIN_PUBLISHABLE_KEY', 'ADMIN_SUPABASE_PUBLISHABLE_KEY');
  const clientUrl = read('BOLT_CLIENT_API_URL', 'CLIENT_SUPABASE_URL', true);
  const clientKey = read('BOLT_CLIENT_PUBLISHABLE_KEY', 'CLIENT_SUPABASE_PUBLISHABLE_KEY');
  const serverKey = read('BOLT_CLIENT_SERVER_KEY', 'CLIENT_PORTAL_SERVER_KEY');
  return { adminUrl, adminKey, clientUrl, clientKey, serverKey, conflicts };
}
export function isDemoEmail(value) {
  const domain = String(value).trim().toLowerCase().split('@')[1] || '';
  return /(?:^|\.)(?:test|invalid)$/.test(domain) || /^(?:example\.(?:com|net|org|fr)|exemple\.fr)$/.test(domain);
}
