'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { normalizeEmail } from '../admin/security';
import { createClientAuthClient, requireClient } from './auth';
import { clientCookieWriteOptions, clientRegistrationPolicyReady, getClientAuthConfig } from './auth-config';
import { isConfirmedClient, safeCaptchaToken, validClientCredentials } from './security';
export interface ClientActionState { error?: string; success?: string; }
const unavailable = "Le service de connexion client n’est pas encore configuré. / The client sign-in service is not configured yet.";

export async function signInClient(_previous: ClientActionState, form: FormData): Promise<ClientActionState> {
  const config = getClientAuthConfig(); const client = await createClientAuthClient();
  if (!config || !client) return { error: unavailable };
  const email = normalizeEmail(String(form.get('email') || ''));
  const password = String(form.get('password') || '');
  const captchaToken = safeCaptchaToken(form.get('captchaToken'));
  const generic = "Connexion impossible. Vérifiez votre email, sa confirmation et votre mot de passe, ou réessayez plus tard. / Sign-in failed. Check your email, email confirmation and password, or try again later.";
  if (!email || email.length > 254 || !password || password.length > 1024 || (config.captchaSiteKey && !captchaToken)) return { error: generic };
  // The identity provider verifies Turnstile server-side. Never consume the same
  // single-use token locally first; native CAPTCHA must be enabled at the provider.
  try {
    const { data, error } = await client.auth.signInWithPassword({ email, password, options: { captchaToken } });
    if (error || !isConfirmedClient(data.user)) {
      if (data.session) await client.auth.signOut({ scope: 'local' });
      return { error: generic };
    }
  } catch { return { error: generic }; }
  redirect('/espace-client/compte');
}

export async function registerClient(_previous: ClientActionState, form: FormData): Promise<ClientActionState> {
  const config = getClientAuthConfig();
  if (!config || !config.signupEnabled) return { error: "L’inscription publique n’est pas encore activée. / Public registration is not enabled yet." };
  const email = normalizeEmail(String(form.get('email') || ''));
  const password = String(form.get('password') || '');
  const captchaToken = safeCaptchaToken(form.get('captchaToken'));
  const fullName=String(form.get('full_name')||'').trim();const country=String(form.get('country')||'FR');
  if(fullName.length<2||fullName.length>150||!['LV','FR','ES','DE','IT','BE','CH'].includes(country))return {error:"Renseignez le nom et choisissez un format de référence interne autorisé. / Enter a name and select an allowed internal reference format."};
  if (!validClientCredentials(email, password) || password !== form.get('confirmation')) return { error: "Indiquez un email valide, un mot de passe de 12 à 128 caractères et une confirmation identique. / Enter a valid email address, a password of 12 to 128 characters and a matching confirmation." };
  if (form.get('acknowledgement') !== 'on') return { error: "Veuillez confirmer avoir compris la portée de ce compte d’accès. / Please confirm that you understand the scope of this access account." };
  if (!captchaToken) return { error: "Veuillez terminer la vérification anti-robot. / Please complete the anti-bot verification." };
  if (!await clientRegistrationPolicyReady(config)) return { error: "L’inscription est indisponible : la confirmation email et les paramètres du service doivent être validés par le propriétaire. / Registration is unavailable: the owner must verify email confirmation and the service settings." };
  const client = await createClientAuthClient();
  try {
    const { data, error } = await client!.auth.signUp({ email, password, options: { emailRedirectTo: `${config.siteUrl}/espace-client/auth/retour`, captchaToken, data:{full_name:fullName,country} } });
    if (data.session) { await client!.auth.signOut({ scope: 'local' }); return { error: "L’inscription doit nécessiter une confirmation email. Contactez le propriétaire du site. / Registration must require email confirmation. Contact the website owner." }; }
    if (error) return { error: "Impossible de traiter cette inscription. Réessayez plus tard ou utilisez la récupération de mot de passe si vous disposez déjà d’un compte. / Unable to process registration. Try again later or use password recovery if you already have an account." };
  } catch { return { error: "Le service d’inscription est momentanément indisponible. / The registration service is temporarily unavailable." }; }
  return { success: "Si cette adresse peut être inscrite, un email de confirmation vous sera envoyé. Consultez vos courriers indésirables et ouvrez le lien dans ce même navigateur. Aucun droit administrateur n’est créé. / If this address can be registered, a confirmation email will be sent. Check your spam folder and open the link in this browser. No administrator rights are created." };
}

export async function requestClientRecovery(_previous: ClientActionState, form: FormData): Promise<ClientActionState> {
  const config = getClientAuthConfig(); const client = await createClientAuthClient();
  if (!config || !client) return { error: unavailable };
  const email = normalizeEmail(String(form.get('email') || ''));
  const captchaToken = safeCaptchaToken(form.get('captchaToken'));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || (config.captchaSiteKey && !captchaToken)) return { error: "Renseignez un email valide et terminez la vérification anti-robot si elle est affichée. / Enter a valid email address and complete the anti-bot verification if displayed." };
  try { await client.auth.resetPasswordForEmail(email, { redirectTo: `${config.siteUrl}/espace-client/auth/retour?flow=recovery`, captchaToken }); } catch { /* Deliberately generic. */ }
  return { success: "Si cette adresse possède un compte et si l’envoi est disponible, un lien de récupération vous sera envoyé. Ouvrez-le dans ce même navigateur. / If this address has an account and delivery is available, a recovery link will be sent. Open it in this browser." };
}

export async function signOutClient() {
  const config = getClientAuthConfig();
  try { await (await createClientAuthClient())?.auth.signOut({ scope: 'local' }); } catch { /* Clear the scoped browser session even during provider failure. */ }
  if (config) { const jar = await cookies(); for (const cookie of jar.getAll()) if (cookie.name === config.cookieName || cookie.name.startsWith(`${config.cookieName}.`) || cookie.name.startsWith(`${config.cookieName}-`)) jar.set(cookie.name, '', clientCookieWriteOptions(config, { maxAge: 0 })); }
  redirect('/espace-client#connexion');
}

export async function updateClientPassword(_previous: ClientActionState, form: FormData): Promise<ClientActionState> {
  await requireClient();
  const password = String(form.get('password') || '');
  if (password.length < 12 || password.length > 128 || password !== form.get('confirmation')) return { error: "Choisissez un mot de passe de 12 à 128 caractères et une confirmation identique. / Choose a password of 12 to 128 characters and a matching confirmation." };
  const client = await createClientAuthClient();
  try {
    const { data: assurance, error: assuranceError } = await client!.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assuranceError || (assurance?.nextLevel === 'aal2' && assurance.currentLevel !== 'aal2')) return { error: "Validez votre second facteur dans la rubrique Sécurité avant de modifier le mot de passe. / Verify your second factor in Security before changing your password." };
    const { error } = await client!.auth.updateUser({ password });
    if (error) return { error: "Modification impossible. Le lien ou la politique du mot de passe doit être vérifié. / Unable to update. Check the link or the password policy." };
    await client!.auth.signOut({ scope: 'global' });
  } catch { return { error: "Le service est momentanément indisponible. / The service is temporarily unavailable." }; }
  redirect('/espace-client?password=updated#connexion');
}
