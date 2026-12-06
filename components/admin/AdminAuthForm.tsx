'use client';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { requestAdminRecovery, signInAdmin, updateAdminPassword, type AdminActionState } from '@/lib/admin/actions';

export default function AdminAuthForm({ mode, configured }: { mode: 'login' | 'recovery' | 'password'; configured: boolean }) {
  const action = mode === 'login' ? signInAdmin : mode === 'recovery' ? requestAdminRecovery : updateAdminPassword;
  const [state, submit, pending] = useActionState<AdminActionState, FormData>(action, {});
  const [showPassword, setShowPassword] = useState(false);
  const input = 'mt-2 block w-full min-w-0 rounded-xl border border-[#DCE0E6] bg-white px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#FD640F]/40';
  return <form action={submit} className="space-y-5">
    <fieldset disabled={!configured || pending} className="space-y-5">
      <legend className="sr-only">{mode === 'login' ? 'Connexion administrateur' : mode === 'recovery' ? 'Récupération du compte' : 'Nouveau mot de passe'}</legend>
      {mode !== 'password' && <label className="block text-sm font-medium">Adresse email<input name="email" type="email" required maxLength={254} autoComplete="username" className={input} /></label>}
      {mode !== 'recovery' && <>
        <label className="block text-sm font-medium">{mode === 'password' ? 'Nouveau mot de passe' : 'Mot de passe'}<input name="password" type={showPassword ? 'text' : 'password'} required minLength={mode === 'password' ? 12 : undefined} maxLength={mode === 'password' ? 128 : 1024} autoComplete={mode === 'password' ? 'new-password' : 'current-password'} className={input} /></label>
        <button type="button" aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)} className="text-xs underline underline-offset-4">{showPassword ? 'Masquer' : 'Afficher'} le mot de passe</button>
      </>}
      {mode === 'password' && <><label className="block text-sm font-medium">Confirmer le mot de passe<input name="confirmation" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className={input} /></label><p className="text-xs leading-relaxed text-[#717784]">12 à 128 caractères. Les autres sessions seront révoquées par le fournisseur ; leurs jetons d’accès peuvent rester valides jusqu’à leur expiration.</p></>}
      <button type="submit" className="hf-primary-action w-full rounded-xl bg-[#FD640F] px-5 py-3.5 text-sm font-semibold text-[#181A20] transition-colors hover:bg-[#EC5907] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FD640F] disabled:cursor-not-allowed disabled:opacity-40">{pending ? 'Veuillez patienter…' : mode === 'login' ? 'Se connecter' : mode === 'recovery' ? 'Recevoir le lien de récupération' : 'Mettre à jour le mot de passe'}</button>
    </fieldset>
    {state.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
    {state.success && <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{state.success}</p>}
    {mode === 'login' ? <Link href="/admin/mot-de-passe-oublie" className="block text-center text-sm text-[#69707D] underline underline-offset-4">Mot de passe oublié ?</Link> : <Link href="/admin/connexion" className="block text-center text-sm text-[#69707D] underline underline-offset-4">Retour à la connexion</Link>}
  </form>;
}
