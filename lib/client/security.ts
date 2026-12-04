export function isConfirmedClient(user: { email?: string; email_confirmed_at?: string | null } | null): boolean {
  // This identity belongs to the dedicated client tenant. No user-supplied role is trusted.
  return !!user?.email && !!user.email_confirmed_at;
}
export function validClientCredentials(email: string, password: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && password.length >= 12 && password.length <= 128;
}
export function safeCaptchaToken(value: FormDataEntryValue | null): string {
  return typeof value === 'string' && value.length <= 4096 ? value : '';
}
