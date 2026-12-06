'use client';
import Link from 'next/link';
import { useState } from 'react';
import AdminAuthForm from '@/components/admin/AdminAuthForm';
import ClientAuthForm from './ClientAuthForm';
export interface PortalAuthSettings { adminConfigured: boolean; clientConfigured: boolean; signupEnabled: boolean; captchaSiteKey: string; }
export default function PortalAuthPanel({ settings, notice }: { settings: PortalAuthSettings; notice?: 'invalid' | 'updated' }) {
  const [access, setAccess] = useState<'client' | 'admin'>('client');
  const configured = access === 'client' ? settings.clientConfigured : settings.adminConfigured;
  return <section id="connexion" aria-labelledby="portal-login-title" className="portal-auth relative scroll-mt-6 rounded-[20px] bg-white p-5 shadow-[0_18px_70px_-25px_rgba(20,20,28,0.2)] sm:p-7">
    <div className="mb-5 flex items-center justify-between gap-3"><p className="portal-label">(01) — Votre accès</p><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg></div>
    <h2 id="portal-login-title" className="mb-2 text-[27px] font-medium leading-tight tracking-[-0.035em]">Heureux de vous retrouver.</h2><p className="mb-6 text-xs leading-relaxed text-[#74777F]">Un point d’entrée. Deux espaces. Des accès distincts.</p>
    <div className="mb-6 grid grid-cols-2 rounded-xl bg-[#F1F2F5] p-1" role="group" aria-label="Type d’accès"><button type="button" onClick={() => setAccess('client')} aria-pressed={access === 'client'} className={`rounded-lg px-3 py-3 text-xs font-medium ${access === 'client' ? 'bg-[#1B1A1B] text-white shadow-sm' : 'text-[#71747B]'}`}>Espace client</button><button type="button" onClick={() => setAccess('admin')} aria-pressed={access === 'admin'} className={`rounded-lg px-3 py-3 text-xs font-medium ${access === 'admin' ? 'bg-[#1B1A1B] text-white shadow-sm' : 'text-[#71747B]'}`}>Administration</button></div>
    {notice === 'invalid' && <p role="alert" className="mb-4 rounded-lg bg-orange-50 p-3 text-xs text-[#924A16]">Le lien est invalide ou expiré. Recommencez depuis ce navigateur.</p>}
    {notice === 'updated' && <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-xs text-green-800">Mot de passe modifié. Vous pouvez vous reconnecter.</p>}
    {!configured && <p role="status" className="mb-5 rounded-lg border border-orange-100 bg-orange-50 p-3 text-xs leading-relaxed text-[#924A16]">{access === 'client' ? 'Connexion client à activer : le service d’identité n’est pas encore raccordé.' : 'Administration verrouillée : le service d’identité et les comptes autorisés ne sont pas encore configurés.'}</p>}
    <div key={access} className="portal-auth-view">{access === 'client' ? <ClientAuthForm configured={settings.clientConfigured} signupEnabled={settings.signupEnabled} captchaSiteKey={settings.captchaSiteKey} /> : <AdminAuthForm configured={settings.adminConfigured} mode="login" />}</div>
    {access === 'client' && <Link href="/espace-client/demo" className="mt-5 block rounded-lg border border-black/10 p-3 text-center text-xs underline underline-offset-4">Explorer la démonstration de l’espace client ↗</Link>}
    {access === 'admin' && <Link href="/demo-admin" className="mt-5 block rounded-lg border border-black/10 p-3 text-center text-xs underline underline-offset-4">Voir la démonstration avec les accès internes ↗</Link>}
    <p className="mt-5 border-t border-black/5 pt-4 text-[10px] leading-relaxed text-[#8A8D94]">Le choix d’un espace n’accorde aucun droit administrateur. Ne communiquez jamais vos codes de sécurité bancaires.</p>
  </section>;
}
