'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { BrandWordmark } from '@/components/BrandIdentity';
import { BRAND } from '@/lib/brand';
import PortalAuthPanel, { type PortalAuthSettings } from './PortalAuthPanel';

// Adapted from the supplied Aerine section: 8-cell grid, staggered vertical card
// rise, rolling labels and corner brackets. No horizontal sweep or wheel hijack.
const CELLS = [
  { kind: 'service', name: 'Votre compte', text: 'Un compte d’accès personnel, distinct des accès administrateurs.', tag: 'Identité', detail: 'Email confirmé', href: '#connexion', icon: 'user' },
  { kind: 'photo', src: '/media/portal-europe.jpg', alt: 'Illustration générée : un bureau contemporain ouvert sur une ville européenne au bord du Rhin.', caption: 'Une perspective européenne', position: '50% 45%' },
  { kind: 'service', name: 'Financement', text: 'Préparez votre projet et simulez vos mensualités avant toute démarche.', tag: 'Prêt direct', detail: 'Estimation indicative', href: '/#simulateur', icon: 'chart' },
  { kind: 'service', name: 'Investissement', text: 'Découvrez notre approche du capital et les risques à examiner.', tag: 'Développement', detail: 'Sans rendement garanti', href: '/#solutions', icon: 'globe' },
  { kind: 'service', name: 'Crédit-bail', text: 'Explorez le financement de vos équipements professionnels.', tag: 'Équipements', detail: 'Selon éligibilité', href: '/#credit-bail', icon: 'building' },
  { kind: 'service', name: 'Vos documents', text: 'Préparez et téléchargez votre demande en PDF dans votre navigateur.', tag: 'Documents', detail: 'Aucune archive serveur', href: '/demande', icon: 'document' },
  { kind: 'photo', src: '/media/portal-finance.jpg', alt: 'Illustration générée : un entrepreneur et une conseillère examinent des documents financiers dans un bureau européen.', caption: 'Le projet avant les chiffres', position: '50% 35%' },
  { kind: 'service', name: 'Administration', text: 'Un espace séparé pour les comptes expressément autorisés.', tag: 'Équipe', detail: 'Accès restreint', href: '#connexion', icon: 'lock' },
] as const;

export default function PortalLanding({ settings, notice }: { settings: PortalAuthSettings; notice?: 'invalid' | 'updated' }) {
  return <main className="portal-page bg-[#E8E9ED] p-2 text-[#1B1A1B]">
    <section className="relative overflow-hidden rounded-[18px] bg-[#FEFFFE] px-5 pb-8 pt-5 sm:px-9 lg:px-12 lg:pb-12">
      <header className="flex flex-wrap items-center justify-between gap-5 border-b border-black/10 pb-5">
        <Link href="/" aria-label={`${BRAND.name} — Accueil`} className="text-[27px] sm:text-[30px]"><BrandWordmark /></Link>
        <nav aria-label="Navigation espace client" className="flex flex-wrap items-center gap-5 text-xs"><Link href="/#a-propos" className="hidden text-[#73767E] hover:text-black sm:inline">Notre approche</Link><a href="#plateforme" className="text-[#73767E] hover:text-black">La plateforme</a><a href="#connexion" className="flex items-center gap-2 rounded-full border border-black/15 px-4 py-2.5 font-medium hover:border-[#FD640F]">Se connecter <Arrow /></a></nav>
      </header>
      <div className="grid items-start gap-10 pb-4 pt-10 sm:pt-14 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12 xl:gap-20">
        <div className="lg:sticky lg:top-8">
          <p className="portal-label mb-6">(01) — Finance. Europe. Connexion.</p>
          <h1 className="portal-heading text-[clamp(48px,5.5vw,88px)]">Vos projets.<br />Votre espace.<br /><span className="text-[#E8580B]">Un lien direct.</span></h1>
          <p className="mb-7 mt-7 max-w-[510px] text-[17px] leading-relaxed text-[#6E7179] sm:text-[19px]">Un point d’entrée pour les clients et les équipes {BRAND.name}. Retrouvez votre accès et découvrez les solutions de financement de vos projets européens.</p>
          <BracketButton href="#plateforme">Découvrir la plateforme</BracketButton>
          <div className="relative mt-9 h-[220px] overflow-hidden rounded-[14px] bg-[#E5E5EC] sm:h-[260px] xl:h-[285px]">
            <Image src="/media/financing-workspace.jpg" alt="Illustration générée : réunion de travail autour d’un dossier de financement." fill priority sizes="(min-width:1024px) 50vw, 100vw" unoptimized className="object-cover object-[50%_38%]" />
            <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider">Vos idées, au cœur de l’échange.</span>
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-[#92959B]">Illustrations générées. Aucun compte bancaire ni service de transaction n’est ouvert par cette page.</p>
        </div>
        <PortalAuthPanel settings={settings} notice={notice} />
      </div>
    </section>
    <PlatformGrid />
    <section className="mt-2 rounded-[18px] bg-[#1B1A1B] px-5 py-12 text-white sm:px-9 lg:px-12 lg:py-16">
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]"><div><p className="portal-label !text-white/45">(03) — Un cadre clair</p><h2 className="mt-5 max-w-[700px] text-[38px] font-medium leading-[1.05] tracking-[-0.035em] sm:text-[56px]">La clarté, avant<br />chaque étape.</h2></div><div className="space-y-5 pt-1 text-sm leading-relaxed text-white/65"><p>L’inscription crée uniquement un compte d’accès numérique après confirmation de votre email. Les paiements, virements, soldes et historiques de transactions ne sont pas activés.</p><p>Les demandes de financement restent préparées localement. Elles ne sont ni synchronisées avec votre compte ni déposées automatiquement auprès d’un établissement.</p><div className="flex flex-wrap gap-5 pt-3"><Link href="/mentions-legales" className="text-xs text-white underline underline-offset-4">Mentions légales</Link><Link href="/conditions-utilisation" className="text-xs text-white underline underline-offset-4">Conditions d’utilisation</Link><Link href="/mentions-legales#donnees-personnelles" className="text-xs text-white underline underline-offset-4">Confidentialité</Link></div></div></div>
    </section>
  </main>;
}

const motionQuery = '(min-width: 1280px) and (min-height: 960px) and (prefers-reduced-motion: no-preference)';
function subscribeMotion(callback: () => void) { const media = window.matchMedia(motionQuery); media.addEventListener('change', callback); return () => media.removeEventListener('change', callback); }
function PlatformGrid() {
  const eligible = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const [keyboard, setKeyboard] = useState(false);
  const animated = eligible && !keyboard;
  const section = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (!animated) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const element = section.current;
      if (!element) return;
      const travel = element.offsetHeight - window.innerHeight;
      setProgress(Math.max(0, Math.min(1, -element.getBoundingClientRect().top / Math.max(1, travel))));
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
    update(); window.addEventListener('scroll', schedule, { passive: true }); window.addEventListener('resize', schedule);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); };
  }, [animated]);
  return <section ref={section} id="plateforme" aria-labelledby="platform-title" data-testid="portal-platform" onFocusCapture={() => setKeyboard(true)} className="relative mt-2 scroll-mt-2" style={animated ? { height: '220svh' } : undefined}>
    <div className={`rounded-[18px] bg-[#FEFFFE] px-5 py-8 sm:px-9 lg:px-12 ${animated ? 'sticky top-2 flex h-[calc(100svh-16px)] flex-col overflow-hidden' : ''}`}>
      <div className="mb-8 grid shrink-0 gap-5 lg:grid-cols-2"><div><p className="portal-label">(02) — La plateforme</p><h2 id="platform-title" className="portal-heading mt-4 text-[42px] sm:text-[56px] xl:text-[64px]">L’essentiel.<br />À portée de main.</h2></div><div className="lg:ml-auto lg:max-w-[470px] lg:pt-8"><p className="text-base leading-relaxed text-[#71747C] sm:text-[18px]">Un accès personnel, des outils de préparation et un cadre explicite. Explorez les points d’entrée de votre espace financier.</p><p className="mt-4 font-mono text-[10px] uppercase tracking-wider text-[#92959B]">Prêt · Investissement · Crédit-bail</p></div></div>
      <div className={`grid min-h-0 gap-4 ${animated ? 'flex-1 grid-cols-4 grid-rows-2' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'}`}>
        {CELLS.map((cell, index) => {
          const local = Math.max(0, Math.min(1, (progress - index * 0.055) / 0.45));
          const eased = 1 - Math.pow(1 - local, 3);
          const motion: CSSProperties = animated ? { transform: `translate3d(0, ${(1 - eased) * 740}px, 0)`, opacity: 0.2 + 0.8 * eased } : {};
          return <div key={index} className={`min-w-0 ${animated ? 'h-full min-h-0' : 'min-h-[255px]'}`} style={motion}>
            {cell.kind === 'photo' ? <div className="group relative h-full min-h-[220px] overflow-hidden rounded-[14px] bg-[#E5E5EC]"><Image src={cell.src} alt={cell.alt} fill sizes="(min-width:1280px) 25vw, (min-width:640px) 50vw, 100vw" unoptimized style={{ objectPosition: cell.position }} className="object-cover transition-transform duration-700 motion-reduce:transition-none motion-safe:group-hover:scale-105" /><span className="absolute bottom-3 left-3 right-3 w-fit rounded-full bg-white/90 px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider">{cell.caption}</span></div> : <Link href={cell.href} className="portal-service group relative flex h-full min-h-[250px] flex-col rounded-[14px] bg-[#F2F4F8] p-5 xl:p-6"><div className="flex items-start justify-between"><span className="portal-service-icon flex h-11 w-11 items-center justify-center rounded-[10px] bg-white"><ServiceIcon name={cell.icon} /></span><span className="font-mono text-[11px] text-black/35">{String(index + 1).padStart(2, '0')}</span></div><h3 className="mt-auto overflow-hidden text-[24px] font-medium leading-[30px] tracking-[-0.035em]"><span className="relative block h-[30px] overflow-hidden"><span className="portal-roll block">{cell.name}</span><span aria-hidden="true" className="portal-roll block">{cell.name}</span></span></h3><p className="mb-4 mt-2 text-[13px] leading-[19px] text-[#72757D]">{cell.text}</p><div className="mt-auto flex flex-wrap items-center justify-between gap-1 border-t border-black/10 pt-3 text-[10px]"><span className="font-medium">{cell.tag}</span><span className="text-black/45">{cell.detail}</span></div><span className="portal-corner absolute right-5 top-[72px] flex h-7 w-7 items-center justify-center rounded-full bg-[#FD640F] opacity-0"><Arrow /></span></Link>}
          </div>;
        })}
      </div>
      <p className="mt-4 shrink-0 text-[9px] text-[#A0A2A9]">Les fonctionnalités présentées dépendent de leur activation. Photos générées à titre illustratif.</p>
    </div>
  </section>;
}
export function BracketButton({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} className="portal-bracket group relative inline-flex min-h-12 items-stretch gap-[3px] text-sm font-medium"><span className="portal-bracket-face relative flex items-center overflow-hidden bg-[#F0F1F5] px-6"><span className="relative z-10">{children}</span></span><span className="portal-bracket-face relative flex w-12 items-center justify-center bg-[#F0F1F5]"><Arrow /></span>{['tl','tr','bl','br'].map(corner => <span key={corner} aria-hidden="true" className={`portal-bracket-${corner} pointer-events-none absolute h-[9px] w-[9px] border-[#1B1A1B]`} />)}</a>;
}
function Arrow() { return <svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 8h11M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
function ServiceIcon({ name }: { name: string }) {
  const paths: Record<string, string> = { user:'M20 21v-2a7 7 0 0 0-14 0v2 M17 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0', chart:'M4 20V4 M4 20h16 M8 15l4-5 3 2 5-8', globe:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M3 12h18 M12 3c-5 5-5 13 0 18 M12 3c5 5 5 13 0 18', building:'M4 21V8l8-5 8 5v13z M9 21v-7h6v7 M8 9h1 M15 9h1', document:'M14 3H6v18h13V8z M14 3v5h5 M9 12h7 M9 16h5', lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3' };
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
