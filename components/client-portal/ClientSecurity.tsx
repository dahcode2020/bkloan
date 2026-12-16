import { createClientAuthClient, requireClient } from '@/lib/client/auth';
import { getClientAuthConfig } from '@/lib/client/auth-config';
import ClientSecurityContent from './ClientSecurityContent';
export default async function ClientSecurity(){
 const user=await requireClient();const client=await createClientAuthClient();let factor:string|undefined;let assurance='Indisponible';
 try{const factors=await client!.auth.mfa.listFactors();const level=await client!.auth.mfa.getAuthenticatorAssuranceLevel();factor=factors.data?.totp.find(f=>f.status==='verified')?.id;assurance=level.data?.currentLevel||assurance;}catch{/* Remain unavailable. */}
 return <ClientSecurityContent email={user.email} factor={factor} assurance={assurance} captchaSiteKey={getClientAuthConfig()?.captchaSiteKey||''}/>;
}
