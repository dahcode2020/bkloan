'use client';
import { BRAND } from '@/lib/brand';
import { useI18n } from '@/components/i18n/LanguageProvider';
import Link from 'next/link';
import PasswordField from '@/components/portal/PasswordField';
import { useActionState } from 'react';
import { requestAdminRecovery, signInAdmin, updateAdminPassword, type AdminActionState } from '@/lib/admin/actions';

export default function AdminAuthForm({ mode, configured }: { mode: 'login' | 'recovery' | 'password'; configured: boolean }) {
 const { t: tr } = useI18n();
  const action = mode === 'login' ? signInAdmin : mode === 'recovery' ? requestAdminRecovery : updateAdminPassword;
  const [state, submit, pending] = useActionState<AdminActionState, FormData>(action, {});
  const input = 'mt-2 block w-full min-w-0 rounded-xl border border-[#DCE0E6] bg-white px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#FD640F]/40';
  return <form action={submit} className="space-y-5">
    <fieldset disabled={!configured || pending} className="space-y-5">
      <legend className="sr-only">{tr(mode === 'login' ? 'Connexion administrateur' : mode === 'recovery' ? 'Récupération du compte' : 'Nouveau mot de passe')}</legend>
      {mode !== 'password' && <label className="block text-sm font-medium">{tr("Adresse email")}<input name="email" type="email" placeholder={BRAND.adminEmail} required maxLength={254} autoComplete="username" className={input} /></label>}
      {mode !== 'recovery' && <PasswordField label={tr(mode === 'password' ? 'Nouveau mot de passe' : 'Mot de passe')} name="password" required minLength={mode === 'password' ? 12 : undefined} maxLength={mode === 'password' ? 128 : 1024} autoComplete={mode === 'password' ? 'new-password' : 'current-password'} className={input}/> }
      {mode === 'password' && <><PasswordField label={tr("Confirmer le mot de passe")} name="confirmation" required minLength={12} maxLength={128} autoComplete="new-password" className={input}/><p className="text-xs leading-relaxed text-[#717784]">{tr("12 à 128 caractères. La révocation des autres sessions sera demandée au fournisseur ; leurs jetons d’accès peuvent rester valides jusqu’à leur expiration.")}</p><p className="text-xs leading-relaxed"><Link href="/admin/securite" className="underline underline-offset-4">{tr("Valider ou activer mon second facteur dans Sécurité")}</Link>{tr(", puis revenir sur cette page. Le lien de récupération ne dispense pas du second facteur.")}</p></>}
      <button type="submit" className="hf-primary-action w-full rounded-xl bg-[#FD640F] px-5 py-3.5 text-sm font-semibold text-[#181A20] transition-colors hover:bg-[#EC5907] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FD640F] disabled:cursor-not-allowed disabled:opacity-40">{tr(pending ? 'Veuillez patienter…' : mode === 'login' ? 'Se connecter' : mode === 'recovery' ? 'Recevoir le lien de récupération' : 'Mettre à jour le mot de passe')}</button>
    </fieldset>
    {state.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{tr(state.error)}</p>}
    {state.success && <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{tr(state.success)}</p>}
    {tr(mode === 'login' ? <Link href="/admin/mot-de-passe-oublie" className="block text-center text-sm text-[#69707D] underline underline-offset-4">{tr("Mot de passe oublié ?")}</Link> : <Link href="/admin/connexion" className="block text-center text-sm text-[#69707D] underline underline-offset-4">{tr("Retour à la connexion")}</Link>)}
  </form>;
}
