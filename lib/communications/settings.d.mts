export const DEFAULT_RESEND_FROM: string;
export const DEFAULT_RESEND_REPLY_TO: string;
export function validMailAddress(value: string): boolean;
export function inspectResendEnvironment(env: Record<string, string | undefined>): {
  config: { key: string; from: string; replyTo?: string; siteUrl: string } | null;
  report: { offlineOnly: boolean; providerVerified: boolean; dnsVerified: boolean; emailSent: boolean; sendingOptIn: boolean; standby: boolean; configurationComplete: boolean; checks: { id: string; status: string }[] };
};
