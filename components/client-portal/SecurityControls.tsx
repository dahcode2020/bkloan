'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import { useActionState, useEffect, useState } from 'react';
import { changeClientEmail, signOutAllClient } from '@/lib/client-portal/security-actions';
import TurnstileField from '@/components/portal/TurnstileField';
export default function SecurityControls({captchaSiteKey}:{captchaSiteKey:string}){
 const { t: tr } = useI18n();
 const [state,submit,pending]=useActionState(changeClientEmail,{});const [revoked,revoke,revoking]=useActionState(signOutAllClient,{});const [token,setToken]=useState('');const [revision,setRevision]=useState(0);
 useEffect(()=>{setToken('');setRevision(r=>r+1);},[state]);
 return <div className="cp-stack"><form action={submit} className="cp-form"><h3>{tr("Modifier mon adresse email")}</h3><p className="cp-muted">{tr("Second facteur, mot de passe actuel et confirmation email requis. Cette modification ne change pas l’identité contrôlée de votre profil.")}</p><fieldset disabled={pending}><label>{tr("Nouvelle adresse email")}<input name="email" type="email" required maxLength={254} autoComplete="email"/></label><label>{tr("Mot de passe actuel")}<input name="current_password" type="password" required maxLength={1024} autoComplete="current-password"/></label><input type="hidden" name="captchaToken" value={token}/>{captchaSiteKey&&<TurnstileField key={revision} siteKey={captchaSiteKey} action="client_email_change" onToken={setToken}/>}<button disabled={pending||!!captchaSiteKey&&!token} className="cp-button">{tr("Demander le changement ↗")}</button></fieldset>{state.error&&<p role="alert" className="cp-error">{tr(state.error)}</p>}{state.success&&<p role="status" className="cp-success">{tr(state.success)}</p>}</form>
 <form action={revoke}><p className="cp-muted">{tr("Cette action vous déconnectera également de ce navigateur.")}</p><button disabled={revoking} className="cp-secondary">{tr("Déconnecter toutes mes sessions")}</button>{revoked.error&&<p role="alert" className="cp-error">{tr(revoked.error)}</p>}</form></div>;
}
