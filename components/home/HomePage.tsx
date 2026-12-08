'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import LanguagePicker, { LanguageNotice } from '@/components/i18n/LanguagePicker';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import type { MessageKey } from '@/lib/i18n/messages';

const services = [
  { title: 'Prêt direct', description: 'Un financement à dimensionner selon votre projet, votre situation et votre capacité de remboursement.', tags: ['Projet personnel', 'Développement', 'Trésorerie'], image: '/media/financing-workspace.jpg' },
  { title: 'Investissement', description: 'Une approche du développement fondée sur l’analyse du projet, de sa gouvernance et de ses risques.', tags: ['Capital', 'Croissance', 'Innovation'], image: '/media/financing-investment.jpg' },
  { title: 'Crédit-bail', description: 'Une autre façon d’envisager vos équipements professionnels, selon les conditions prévues au contrat.', tags: ['Équipement', 'Location', 'Option d’achat'], image: '/media/financing-equipment.jpg' },
];
const projects = [
  { title: 'Un projet personnel', type: 'Prêt direct', image: '/media/portal-funding.webp', description: 'Une analyse du besoin, du budget et de la capacité de remboursement.' },
  { title: 'Développer une activité', type: 'Prêt professionnel', image: '/media/financing-workspace.jpg', description: 'Un financement envisagé au regard du cycle et des perspectives de l’entreprise.' },
  { title: 'Donner de l’élan à une entreprise', type: 'Investissement', image: '/media/financing-investment.jpg', description: 'Une réflexion partagée sur la croissance, la gouvernance et les risques.' },
  { title: 'Équiper son activité', type: 'Crédit-bail', image: '/media/financing-equipment.jpg', description: 'Des équipements professionnels financés selon les modalités du contrat.' },
];
const nav: [MessageKey, string][] = [ ['approach', '#a-propos'], ['solutions', '#solutions'], ['projects', '#projets'], ['questions', '#faq'] ];

function Label({ children }: { children: ReactNode }) { return <p className="home-label"><span />{children}</p>; }
function Arrow() { return <span aria-hidden="true">↗</span>; }
function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) { return <div data-home-reveal className={className}>{children}</div>; }

function Header() {
  const { t } = useLanguage();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [intro, setIntro] = useState(false);
  const hero = useRef<HTMLElement>(null);
  const mark = useRef<SVGSVGElement>(null);
  const [point, setPoint] = useState({ x: 500, y: 100, visible: false });
  const id = useId().replace(/:/g, '');
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      setIntro(true);
      const timer = window.setTimeout(() => setIntro(false), 1500);
      return () => window.clearTimeout(timer);
    }
  }, []);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 30);
      if (y < 120) setHidden(false);
      else if (Math.abs(y - last) > 6) { setHidden(y > last); last = y; }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return <>
    {intro && <div className="home-loader" aria-hidden="true"><span>HelvetiaFlow</span><small>Financer vos idées. Investir dans demain.</small></div>}
    <header className={`home-nav ${scrolled || menu ? 'is-scrolled' : ''} ${hidden && !menu ? 'is-hidden' : ''}`}>
      <a href="#top" className="home-logo" aria-label="HelvetiaFlow, retour en haut">Helvetia<span>Flow</span><i>.</i></a>
      <nav className="home-desktop-nav" aria-label="Navigation principale">{nav.map(([label, href]) => <a key={href} href={href}>{t(label)}</a>)}<Link href="/espace-client">{t('clientSpace')}</Link><LanguagePicker /><Link className="home-button home-button-small" href="/demande">{t('apply')} <Arrow /></Link></nav>
      <button type="button" className="home-menu-toggle" aria-expanded={menu} aria-controls="home-mobile-menu" onClick={() => setMenu(!menu)}>{menu ? t('close') : 'Menu'} <span aria-hidden="true">{menu ? '×' : '☰'}</span></button>
      {menu && <nav id="home-mobile-menu" className="home-mobile-menu" aria-label="Navigation mobile">{nav.map(([label, href]) => <a key={href} href={href} onClick={() => setMenu(false)}>{t(label)}<Arrow /></a>)}<Link href="/espace-client" onClick={() => setMenu(false)}>{t('clientSpace')} <Arrow /></Link><Link href="/demande" onClick={() => setMenu(false)}>{t('apply')} <Arrow /></Link><LanguagePicker /></nav>}
    </header>
    <section id="top" ref={hero} className="home-hero" onPointerMove={event => {
      if (event.pointerType !== 'mouse' || !mark.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const rect = mark.current.getBoundingClientRect();
      setPoint({ x: (event.clientX - rect.left) / rect.width * 1000, y: (event.clientY - rect.top) / rect.height * 180, visible: true });
    }} onPointerLeave={() => setPoint(p => ({ ...p, visible: false }))}>
      <div className="home-hero-bg" />
      <div className="home-hero-wash" />
      <svg ref={mark} viewBox="0 0 1000 180" className="home-hero-word" aria-hidden="true">
        <defs><radialGradient id={`gradient-${id}`}><stop offset="0%" stopColor="white" /><stop offset="100%" stopColor="black" /></radialGradient><mask id={`mask-${id}`}><circle cx={point.x} cy={point.y} r={point.visible ? 115 : 0} fill={`url(#gradient-${id})`} /></mask></defs>
        <text x="500" y="133" textAnchor="middle" textLength="960" lengthAdjust="spacingAndGlyphs">HELVETIAFLOW</text>
        <text x="500" y="133" textAnchor="middle" textLength="960" lengthAdjust="spacingAndGlyphs" className="home-hero-word-accent" mask={`url(#mask-${id})`}>HELVETIAFLOW</text>
      </svg>
      <div className="home-hero-content">
        <div className="home-hero-copy"><Label>{t('heroLabel')}</Label><h1>{t('heroTitle')}<br /><em>{t('heroTitle2')}</em></h1><p>{t('heroDescription')}</p><a className="home-text-link" href="#solutions">{t('discoverSolutions')} <Arrow /></a></div>
        <div className="home-hero-card"><img src="/media/financing-investment.jpg" alt="" /><div><span>{t('heroCardTitle')}</span><p>{t('heroCardText')}</p><Link href="/demande" className="home-button">{t('apply')} <Arrow /></Link></div></div>
      </div>
      <div className="home-hero-bottom"><span>{t('directLoan')} <i /> {t('investment')} <i /> {t('leasing')}</span><span>{t('market')}</span></div>
    </section>
  </>;
}

function Audience() { return <section className="home-audience"><div className="home-wrap"><Reveal><Label>À qui nous nous adressons</Label><div className="home-audience-heading"><h2>Des projets différents.<br /><span>Une même attention.</span></h2><p>Particuliers et professionnels : chaque demande commence par l’écoute et l’étude de votre situation.</p></div></Reveal><div className="home-audience-grid">{['Particuliers', 'Entrepreneurs', 'Entreprises', 'Porteurs de projets'].map((item, i) => <Reveal key={item}><span className="home-audience-number">0{i + 1}</span><p>{item}</p><Arrow /></Reveal>)}</div><div className="home-audience-bottom"><span>Prêt direct</span><span>Investissement</span><span>Crédit-bail</span><span>Étude personnalisée</span></div></div></section>; }

function About() { return <section id="a-propos" className="home-about"><div className="home-wrap home-about-grid"><div><Reveal><Label>Notre approche</Label><h2>Financer vos idées, c’est d’abord <span>comprendre votre projet.</span></h2><p className="home-about-intro">Prêt direct, investissement ou crédit-bail : chaque solution repose sur une étude du projet, des risques et du cadre applicable, en France et sur les marchés éligibles.</p></Reveal><div className="home-promises">{['Une étude de votre situation', 'Des besoins clairement définis', 'Une analyse de faisabilité', 'Une attention portée aux risques', 'Des conditions adaptées au dossier', 'Un cadre applicable à chaque projet'].map((item, i) => <div key={item}><span>0{i + 1}</span>{item}</div>)}</div><a href="#processus" className="home-button">Découvrir notre démarche <Arrow /></a></div><Reveal className="home-about-aside"><div className="home-about-image"><img src="/media/financing-workspace.jpg" alt="Illustration d’une discussion autour d’un projet de financement" /><span>Visuel généré · Illustration</span></div><h3>Un regard sur votre avenir.</h3><p>Chaque projet est unique. Notre démarche commence par une compréhension de vos objectifs et de votre situation.</p></Reveal></div></section>; }

function Services() {
  const [active, setActive] = useState(0);
  const service = services[active];
  return <section id="solutions" className="home-services"><span id="credit-bail" /><span id="expertises" /><div className="home-wrap home-services-grid"><Reveal className="home-services-visual"><div className="home-service-photo">{services.map((s, i) => <img key={s.title} src={s.image} alt="" className={i === active ? 'is-active' : ''} />)}<div className="home-service-caption" aria-live="polite"><p>{service.description}</p><div>{service.tags.map(tag => <span key={tag}>{tag}</span>)}</div></div></div><small>Visuels générés · Illustrations</small></Reveal><div className="home-services-content"><Reveal><Label>Nos solutions</Label><h2>Une ambition, plusieurs façons de la financer.</h2><p>Disponibilité selon votre profil, le pays et le cadre réglementaire applicable. Un investissement peut entraîner une perte en capital et une immobilisation des fonds.</p></Reveal><div className="home-service-rows">{services.map((s, i) => <button type="button" key={s.title} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)} aria-pressed={active === i} className={active === i ? 'is-active' : ''}><span>0{i + 1}</span><strong>{s.title}</strong><i><Arrow /></i></button>)}</div><a href="#simulateur" className="home-text-link">Simuler un prêt <Arrow /></a></div></div></section>;
}

function Projects() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.projectIndex));
    }), { rootMargin: '-40% 0px -40% 0px', threshold: 0 });
    document.querySelectorAll('[data-project-index]').forEach(figure => observer.observe(figure));
    return () => observer.disconnect();
  }, []);
  return <section id="projets" className="home-projects"><div className="home-wrap home-projects-grid"><div className="home-project-list">{projects.map((p, i) => <figure id={`home-project-${i}`} data-project-index={i} key={p.title} onMouseEnter={() => setActive(i)}><img src={p.image} alt="" loading="lazy" /><figcaption><span>{p.type} · Exemple illustratif</span><strong>{p.title}</strong></figcaption></figure>)}</div><div className="home-project-sidebar"><Label>Vos projets</Label><h2>À chaque idée, son chemin.</h2><p>Des exemples pour explorer les possibilités. Ils ne décrivent aucune opération réalisée et ne constituent pas une promesse de financement.</p><div className="home-project-index">{projects.map((p, i) => <a className={active === i ? 'is-active' : ''} key={p.title} href={`#home-project-${i}`} onClick={() => setActive(i)}><span>{p.title}</span><small>0{i + 1}</small></a>)}</div></div></div></section>;
}

function Examples() { return <section className="home-examples"><div className="home-wrap home-examples-grid"><div className="home-examples-intro"><Label>Des pistes adaptées</Label><h2>Vos besoins concrets, au cœur de la réflexion.</h2><p>Chaque situation mérite une analyse. Voici quelques pistes à envisager, à titre indicatif.</p></div><div className="home-example-cards">{projects.map((p, i) => <Reveal key={p.title} className={`home-example-card card-${i}`}><div className="home-example-image"><img src={p.image} alt="" loading="lazy" /></div><span>{p.type} · Exemple illustratif</span><h3>{p.title}</h3><p>{p.description}</p><a href="#processus">Voir les étapes <Arrow /></a></Reveal>)}</div></div></section>; }

function Journey() { return <section id="processus" className="home-journey"><div className="home-wrap"><Reveal><Label>Votre parcours</Label><h2>Un projet se construit<br /><span>étape par étape.</span></h2></Reveal><div className="home-journey-steps">{[['01', 'Présentez votre projet', 'Partagez vos besoins et les premières informations sur votre situation.'], ['02', 'Étude du dossier', 'Votre projet est examiné selon sa faisabilité, les risques et le cadre applicable.'], ['03', 'Une réponse adaptée', 'Les modalités éventuelles sont précisées après étude et sous réserve d’acceptation.']].map(([number, title, text]) => <Reveal key={number}><span>{number}</span><h3>{title}</h3><p>{text}</p></Reveal>)}</div></div></section>; }

function Contact() { return <section id="contact" className="home-contact"><div className="home-wrap home-contact-grid"><div><Label>Parlons de votre projet</Label><h2>Et si nous parlions de <em>demain ?</em></h2><p>Décrivez votre projet et votre situation dans notre formulaire de demande. Chaque dossier fait l’objet d’une étude.</p><div className="home-contact-details"><div><span>Adresse</span><p>{BRAND.address}</p></div><div><span>Téléphone</span>{BRAND.phones.map(phone => <a key={phone.href} href={phone.href}>{phone.label}</a>)}</div></div></div><div className="home-contact-card"><span>Votre prochaine étape</span><h3>Un projet en tête ?</h3><p>Commencez votre demande de financement ou explorez les modalités d’un prêt avec notre simulateur.</p><Link href="/demande" className="home-button">Faire une demande <Arrow /></Link><a href="#simulateur" className="home-text-link">Simuler un prêt <Arrow /></a><small>Une demande ne constitue pas un accord de financement.</small></div></div></section>; }

function Footer() { return <footer id="informations" className="home-footer"><div className="home-wrap"><div className="home-footer-top"><div><h2>Envisageons la suite<br />ensemble.</h2><p>{BRAND.descriptor}</p><Link href="/demande" className="home-button">Faire une demande <Arrow /></Link></div><div><span>Découvrir</span><a href="#a-propos">Notre approche</a><a href="#solutions">Nos solutions</a><a href="#projets">Vos projets</a><a href="#simulateur">Simuler un prêt</a></div><div><span>Informations</span><a href="#faq">Questions fréquentes</a><Link href="/espace-client">Espace client</Link><Link href="/mentions-legales#activites-financieres">Statut et agréments : à vérifier</Link><Link href="/mentions-legales">Mentions légales</Link><Link href="/conditions-utilisation">Conditions d’utilisation</Link><Link href="/mentions-legales#donnees-personnelles">Données personnelles</Link></div></div><div className="home-footer-word" aria-label="HelvetiaFlow">{'HELVETIAFLOW'.split('').map((letter, i) => <span key={i} aria-hidden="true">{letter}</span>)}</div><div className="home-footer-bottom"><span>{BRAND.copyright} · {BRAND.address}</span><span>Maquette non contractuelle</span><a href="#top">Retour en haut ↑</a></div></div></footer>; }

export default function HomePage({ simulator, faq }: { simulator: ReactNode; faq: ReactNode }) {
  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>('.home-page [data-home-reveal]');
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); } }), { threshold: 0.08 });
    elements.forEach(element => { element.classList.add('will-reveal'); observer.observe(element); });
    return () => observer.disconnect();
  }, []);
  return <div className="home-page"><Header /><main><LanguageNotice /><Audience /><About /><Services /><Projects /><Examples /><Journey /><div className="home-existing">{simulator}</div><Contact /><div className="home-existing">{faq}</div></main><Footer /></div>;
}
