import Link from 'next/link';
import { createClientAuthClient, requireClient } from '@/lib/client/auth';
import { getClientAuthConfig } from '@/lib/client/auth-config';
import ClientMfa from './ClientMfa';
import SecurityControls from './SecurityControls';
export default async function ClientSecurity(){
 const user=await requireClient();const client=await createClientAuthClient();let factor:string|undefined;let assurance='Indisponible';
 try{const factors=await client!.auth.mfa.listFactors();const level=await client!.auth.mfa.getAuthenticatorAssuranceLevel();factor=factors.data?.totp.find(f=>f.status==='verified')?.id;assurance=level.data?.currentLevel||assurance;}catch{/* Remain unavailable. */}
 return <div className="cp-stack"><ClientMfa verifiedFactor={factor} assurance={assurance}/><section className="cp-panel"><h2>Accès & sessions</h2><p className="cp-muted">Email confirmé : {user.email}. Cette session est vérifiée auprès du service d’identité. La liste détaillée des appareils et la révocation appareil par appareil ne sont pas encore raccordées.</p><Link className="cp-link" href="/espace-client/reinitialisation">Modifier mon mot de passe ↗</Link><p className="cp-muted">Après révocation globale, les jetons déjà émis peuvent rester valides jusqu’à leur expiration. Le blocage de profil interdit immédiatement les nouvelles demandes dans ce portail.</p><SecurityControls captchaSiteKey={getClientAuthConfig()?.captchaSiteKey||''}/></section></div>;
}
