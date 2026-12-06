import { createAdminAuthClient, requireAdmin } from '@/lib/admin/auth';
import AdminMfa from '@/components/admin/AdminMfa';
export default async function AdminSecurityPage() {
  await requireAdmin();
  const client = await createAdminAuthClient();
  let assurance = 'indisponible'; let verifiedFactor: string | undefined;
  try {
    const [level, factors] = await Promise.all([client!.auth.mfa.getAuthenticatorAssuranceLevel(), client!.auth.mfa.listFactors()]);
    if (!level.error) assurance = level.data.currentLevel || 'aal1';
    if (!factors.error) verifiedFactor = factors.data.totp.find(factor => factor.status === 'verified')?.id;
  } catch { /* Remain unavailable rather than claim that MFA is active. */ }
  return <AdminMfa assurance={assurance} verifiedFactor={verifiedFactor} />;
}
