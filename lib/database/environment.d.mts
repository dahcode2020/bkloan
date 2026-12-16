export const OFFICIAL_ADMIN_EMAIL: 'contact@helvetiaflow.com';
export function resolveDatabaseEnvironment(env: Record<string, string | undefined>): { adminUrl: string; adminKey: string; clientUrl: string; clientKey: string; serverKey: string; conflicts: string[] };
export function isDemoEmail(value: string): boolean;
