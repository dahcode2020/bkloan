'use client';
import { COUNTRIES } from '@/lib/platform-admin/model';
import Link from 'next/link';
import { useActionState, useEffect, useState } from 'react';
import { registerClient, requestClientRecovery, signInClient, updateClientPassword, type ClientActionState } from '@/lib/client/actions';
import TurnstileField from './TurnstileField';

type Mode = 'login' | 'signup' | 'recovery' | 'password';
export default function ClientAuthForm({ configured, signupEnabled, captchaSiteKey = '', initialMode = 'login' }: { configured: boolean; signupEnabled: boolean; captchaSiteKey?: string; initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  return <div>
    {initialMode !== 'password' && <div className="mb-5 flex items-center gap-5 border-b border-black/10 pb-3 text-sm"><button type="button" onClick={() => setMode('login')} aria-pressed={mode === 'login'} className={`min-h-10 ${mode === 'login' ? 'font-semibold text-[#1B1A1B]' : 'text-[#767980]'}`} >Connexion</button><button type="button" onClick={() => setMode('signup')} aria-pressed={mode === 'signup'} className={`min-h-10 ${mode === 'signup' ? 'font-semibold text-[#1B1A1B]' : 'text-[#767980]'}`} >Créer un compte</button></div>}
    {mode === 'recovery' && <h3 className="mb-4 text-lg font-medium">Récupérer mon accès</h3>}
    {mode === 'signup' && <p className="mb-5 text-xs leading-relaxed text-[#6D7077]">Créez un compte d’accès avec confirmation email. Aucun compte bancaire, droit administrateur ou service de paiement n’est ouvert.</p>}
    <AuthFields key={mode} mode={mode} configured={configured && (mode !== 'signup' || signupEnabled)} captchaSiteKey={captchaSiteKey} />
    {mode === 'signup' && !signupEnabled && <p role="status" className="mt-3 text-xs leading-relaxed text-[#924A16]">L’inscription sera disponible après activation du service d’identité, de la confirmation email et de la protection anti-robot.</p>}
    {mode === 'login' && <button type="button" onClick={() => setMode('recovery')} className="mt-3 min-h-10 text-xs underline underline-offset-4">Mot de passe oublié ?</button>}
    {mode === 'recovery' && <button type="button" onClick={() => setMode('login')} className="mt-3 min-h-10 text-xs underline underline-offset-4">Retour à la connexion</button>}
  </div>;
}
function AuthFields({ mode, configured, captchaSiteKey }: { mode: Mode; configured: boolean; captchaSiteKey: string }) {
  const action = mode === 'signup' ? registerClient : mode === 'recovery' ? requestClientRecovery : mode === 'password' ? updateClientPassword : signInClient;
  const [state, submit, pending] = useActionState<ClientActionState, FormData>(action, {});
  const [token, setToken] = useState('');
  const [captchaRevision, setCaptchaRevision] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const needsCaptcha = configured && !!captchaSiteKey && mode !== 'password';
  useEffect(() => { if (state.error || state.success) { setToken(''); setCaptchaRevision(value => value + 1); } }, [state]);
  const input = 'portal-input';
  return <form action={submit} className="portal-auth-view space-y-4">
    <fieldset disabled={!configured || pending} className="min-w-0 space-y-4">
      <legend className="sr-only">{mode === 'signup' ? 'Créer un compte client' : mode === 'recovery' ? 'Récupération du compte client' : mode === 'password' ? 'Nouveau mot de passe client' : 'Connexion client'}</legend>
      {mode === 'signup' && <><label className="block text-xs font-medium">Nom / raison sociale<input name="full_name" required minLength={2} maxLength={150} autoComplete="name" className={input}/></label><label className="block text-xs font-medium">Pays du format d’identifiant interne fictif<select name="country" defaultValue="FR" className={input}>{COUNTRIES.map(c=><option key={c.value} value={c.value}>{c.label}</option>)}</select></label><p className="text-[10px] text-[#8A8D94]">Référence au format IBAN volontairement non routable, aucun compte bancaire ouvert. Les opérations restent bloquées avant activation par un responsable.</p></>}
      {mode !== 'password' && <label className="block text-xs font-medium">Adresse email<input name="email" type="email" autoComplete="username" required maxLength={254} className={input} placeholder="vous@exemple.fr" /></label>}
      {mode !== 'recovery' && <><label className="block text-xs font-medium">{mode === 'password' ? 'Nouveau mot de passe' : 'Mot de passe'}<input name="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' || mode === 'password' ? 'new-password' : 'current-password'} required minLength={mode === 'login' ? undefined : 12} maxLength={mode === 'login' ? 1024 : 128} className={input} /></label><button type="button" aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)} className="min-h-8 text-[11px] underline underline-offset-4">{showPassword ? 'Masquer' : 'Afficher'} le mot de passe</button></>}
      {(mode === 'signup' || mode === 'password') && <><label className="block text-xs font-medium">Confirmer le mot de passe<input name="confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={128} className={input} /></label><p className="text-[11px] text-[#767980]">12 à 128 caractères. Utilisez un mot de passe unique.</p></>}
      {mode === 'signup' && <label className="flex items-start gap-2 text-[11px] leading-relaxed"><input name="acknowledgement" type="checkbox" required className="mt-1 accent-[#FD640F]" /><span>Je comprends qu’il s’agit d’un compte d’accès, sans ouverture de compte bancaire ni transactions activées. J’ai consulté les <Link href="/mentions-legales#donnees-personnelles" target="_blank" rel="noopener noreferrer" className="underline">informations de confidentialité</Link> et les <Link href="/conditions-utilisation" target="_blank" rel="noopener noreferrer" className="underline">conditions d’utilisation</Link>, actuellement en cours de validation.</span></label>}
      <input type="hidden" name="captchaToken" value={token} />
      {needsCaptcha && <TurnstileField key={captchaRevision} siteKey={captchaSiteKey} action={mode === 'signup' ? 'client_signup' : mode === 'recovery' ? 'client_recovery' : 'client_login'} onToken={setToken} />}
      <button type="submit" disabled={!configured || pending || (needsCaptcha && !token)} className="portal-submit">{pending ? 'Veuillez patienter…' : mode === 'signup' ? 'Créer mon compte' : mode === 'recovery' ? 'Recevoir le lien de récupération' : mode === 'password' ? 'Mettre à jour mon mot de passe' : 'Se connecter à mon espace'}<span aria-hidden="true">↗</span></button>
    </fieldset>
    {state.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-800">{state.error}</p>}
    {state.success && <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-xs leading-relaxed text-green-800">{state.success}</p>}
  </form>;
}
