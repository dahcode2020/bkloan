'use client';
import Link from 'next/link';
import { useI18n } from '@/components/i18n/LanguageProvider';
import ClientMfa from './ClientMfa';
import SecurityControls from './SecurityControls';
/** Authentication remains server-side; only presentation follows the live language context. */
export default function ClientSecurityContent({ email, factor, assurance, captchaSiteKey }: { email?: string; factor?: string; assurance: string; captchaSiteKey: string }) {
  const { t: tr } = useI18n();
  return <div className="cp-stack"><ClientMfa verifiedFactor={factor} assurance={assurance}/><section className="cp-panel"><h2>{tr('Accès & sessions')}</h2><p className="cp-muted">{tr('Email confirmé : ')}{email}{tr('. Cette session est vérifiée auprès du service d’identité. La liste détaillée des appareils et la révocation appareil par appareil ne sont pas encore raccordées.')}</p><Link className="cp-link" href="/espace-client/reinitialisation">{tr('Modifier mon mot de passe ↗')}</Link><p className="cp-muted">{tr('Après révocation globale, les jetons déjà émis peuvent rester valides jusqu’à leur expiration. Le blocage de profil interdit immédiatement les nouvelles demandes dans ce portail.')}</p><SecurityControls captchaSiteKey={captchaSiteKey}/></section></div>;
}
