'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
interface Investor { id: number; name: string; role: string; avatar: string; description: string; tags: string[]; }
const col1Investors: Investor[] = [
  {"id": 1, "name": "PÔLE PRÊT", "role": "Prêt direct · Illustration", "avatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80", "description": "Comprendre le besoin de financement et examiner la cohérence du montant, de la durée et de l’usage prévu.", "tags": ["• Projet", "• Budget", "• Faisabilité"]},
  {"id": 2, "name": "PÔLE INVESTISSEMENT", "role": "Accompagnement en capital · Illustration", "avatar": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80", "description": "Étudier le modèle économique, la gouvernance et les perspectives du projet avant toute décision d’investissement.", "tags": ["• Capital", "• Stratégie", "• Risques"]},
  {"id": 3, "name": "PÔLE CRÉDIT-BAIL", "role": "Financement des équipements · Illustration", "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80", "description": "Examiner le bien à financer, son usage professionnel, les loyers envisagés et les conditions de l’option d’achat.", "tags": ["• Équipement", "• Loyers", "• Option d’achat"]},
];
const col2Investors: Investor[] = [
  {"id": 4, "name": "ANALYSE FINANCIÈRE", "role": "Lecture du dossier · Illustration", "avatar": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=800&q=80", "description": "Apprécier les revenus, les charges et les flux prévisionnels pour éclairer les conditions de financement.", "tags": ["• Revenus", "• Charges", "• Prévisions"]},
  {"id": 5, "name": "GESTION DES RISQUES", "role": "Évaluation du projet · Illustration", "avatar": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80", "description": "Identifier les risques financiers, opérationnels et sectoriels, sans présenter de financement comme exempt de risque.", "tags": ["• Analyse", "• Vigilance", "• Équilibre"]},
  {"id": 6, "name": "CADRE CONTRACTUEL", "role": "Clarté des engagements · Illustration", "avatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80", "description": "Préciser les coûts, les droits et les obligations de chaque partie dans la documentation contractuelle.", "tags": ["• Conditions", "• Coûts", "• Engagements"]},
];
const col3Investors: Investor[] = [
  {"id": 7, "name": "PROJETS EN FRANCE", "role": "Marché prioritaire · Illustration", "avatar": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=800&q=80", "description": "Examiner les projets en France selon leur nature, le profil du demandeur et les autorisations requises.", "tags": ["• France", "• Éligibilité", "• Cadre local"]},
  {"id": 8, "name": "PROJETS EN EUROPE", "role": "Étude transfrontalière · Illustration", "avatar": "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=800&q=80", "description": "Vérifier les exigences propres au pays concerné avant d’envisager une intervention sur un autre marché européen.", "tags": ["• Europe", "• Pays", "• Réglementation"]},
  {"id": 9, "name": "AUTRES MARCHÉS", "role": "Examen au cas par cas · Illustration", "avatar": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80", "description": "Étudier la possibilité d’accompagner un projet hors d’Europe selon les contraintes juridiques et opérationnelles locales.", "tags": ["• International", "• Étude", "• Conditions"]},
];
const InvestorCardItem: React.FC<{ investor: Investor; widthClass?: string; onHoverChange?: (hovered: boolean) => void; }> = ({ investor, widthClass, onHoverChange }) => {
 const { t: tr } = useI18n();
  const [isHovered, setIsHovered] = useState(false);
  return <div onMouseEnter={() => { setIsHovered(true); if (onHoverChange) onHoverChange(true); }} onMouseLeave={() => { setIsHovered(false); if (onHoverChange) onHoverChange(false); }} onClick={() => setIsHovered(prev => !prev)} className={`relative ${widthClass || 'w-full'} h-[318px] flex-shrink-0 rounded-[12px] overflow-hidden cursor-pointer shadow-md select-none`}>
    <Image src={investor.avatar} alt={tr(`Portrait illustratif — ${investor.name}, ne représente pas un membre de l’équipe`)} fill className="object-cover w-full h-full rounded-[12px]" referrerPolicy="no-referrer" unoptimized />
    <motion.div initial={false} animate={{ clipPath: isHovered ? 'inset(0% 0% 0% 0%)' : 'inset(100% 0% 0% 0%)' }} transition={{ duration: 0.45, ease: [0.25, 1, 0.5, 1] }} className="absolute inset-0 z-20 w-full h-full p-[32px_24px] flex flex-col justify-between items-start bg-[#FD640F] text-white rounded-[12px] overflow-hidden">
      <Image src="https://cdn.jiro.build/Capitala/All%20Images/card%20bg%20absulate.png" alt={tr("Texture décorative")} fill className="object-cover absolute inset-0 z-0 pointer-events-none opacity-90" unoptimized />
      <div className="relative z-10 flex flex-col items-start gap-[4px] w-full"><h3 className="font-['Bebas_Neue'] font-normal text-[32px] leading-[110%] text-white uppercase">{tr(investor.name)}</h3><p className="font-sans font-normal text-[18px] leading-[130%] tracking-[-0.54px] text-white/80">{tr(investor.role)}</p></div>
      <div className="relative z-10 flex flex-col items-start gap-[20px] w-full mt-auto"><p className="font-sans font-normal text-[16px] leading-[130%] tracking-[-0.48px] text-white/80">{tr(investor.description)}</p><div className="flex items-center align-content-center gap-[8px_12px] w-full flex-wrap">{investor.tags.map((tag, idx) => <span key={idx} className="font-sans font-medium text-[13px] sm:text-[14px] leading-none text-white/90 bg-black/10 px-2 py-1 rounded-full backdrop-blur-sm">{tr(tag)}</span>)}</div></div>
    </motion.div>
  </div>;
};
export const Investors: React.FC = () => {
 const { t: tr } = useI18n();
  const [pausedCol, setPausedCol] = useState<number | null>(null);
  return <section id="expertises" className="w-full bg-white text-[#1A1A1B] py-[80px] lg:py-0 pl-0 lg:pl-6 md:lg:pl-[48px] xl:lg:pl-[64px] pr-0 overflow-hidden">
    <div className="w-full flex flex-col lg:flex-row justify-between items-start gap-12 lg:gap-20 xl:gap-28">
      <div className="w-full lg:w-[380px] xl:w-[440px] 2xl:w-[480px] flex-shrink-0 pt-[20px] lg:pt-[120px] lg:pb-[120px] lg:sticky lg:top-[80px] lg:self-start flex flex-col items-start gap-[32px] px-6 md:px-[48px] lg:px-0 mb-[60px] lg:mb-0">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.3 }} transition={{ duration: 0.6, ease: 'easeOut' }}><h2 className="font-sans font-medium text-[22px] leading-normal tracking-[-0.66px] uppercase text-[#1A1A1B]">{tr("NOS EXPERTISES")}</h2></motion.div>
        <motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.3 }} transition={{ duration: 0.7, ease: [0.215, 0.61, 0.355, 1] }}><h1 className="font-['Bebas_Neue'] font-normal text-[56px] sm:text-[68px] lg:text-[76px] leading-[95%] tracking-[-2.4px] uppercase text-[#1A1A1B]">{tr("LE PROJET AU CŒUR DE L’ANALYSE.")}</h1></motion.div>
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.3 }} transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}><p className="font-sans font-normal text-[18px] sm:text-[22px] leading-[140%] tracking-[-0.66px] text-[#1A1A1B]/70 max-w-[480px]">{tr("Prêt, investissement, crédit-bail : découvrez les dimensions d’analyse de votre projet. Les portraits sont illustratifs et ne représentent pas une équipe réelle.")}</p></motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.3 }} transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}><Link href="/demande" aria-label={tr("Faire une demande de financement")} className="bg-[#1A1A1B] hover:bg-[#FD640F] text-white px-[28px] py-[16px] rounded-[8px] inline-flex items-center gap-[12px] font-['Bebas_Neue'] text-[22px] sm:text-[24px] leading-none tracking-[0.5px] uppercase transition-colors duration-300 group cursor-pointer shadow-md overflow-hidden"><span className="relative overflow-hidden inline-block h-[1.15em] leading-[1.15em]"><span className="flex flex-col transition-transform duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1/2"><span className="block whitespace-nowrap h-[1.15em] leading-[1.15em]">{tr("FAIRE UNE DEMANDE")}</span><span className="block whitespace-nowrap h-[1.15em] leading-[1.15em]">{tr("FAIRE UNE DEMANDE")}</span></span></span><svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" className="transition-transform duration-300 group-hover:-translate-y-1"><path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg></Link></motion.div>
      </div>
      <div data-testid="expertise-mobile-grid" className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full min-w-0 lg:hidden px-6 pb-6">
        {[...col1Investors, ...col2Investors, ...col3Investors].map((investor, index) => <motion.div key={investor.id} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.6, delay: index % 2 * 0.08 }} className="min-w-0"><InvestorCardItem investor={investor} /></motion.div>)}
      </div>
      <div className="relative hidden lg:flex flex-1 w-full h-[1180px] xl:h-[1280px] overflow-hidden items-center gap-[16px] lg:gap-[20px] min-w-0">
        <div className="absolute top-0 left-0 right-0 h-[120px] bg-gradient-to-b from-white via-white/90 to-transparent z-10 pointer-events-none" /><div className="absolute bottom-0 left-0 right-0 h-[120px] bg-gradient-to-t from-white via-white/90 to-transparent z-10 pointer-events-none" />
        <div className="w-[280px] sm:w-[320px] lg:w-[340px] xl:w-[380px] 2xl:w-[420px] flex-shrink-0 h-full overflow-hidden flex flex-col gap-[16px]"><div className="expertise-motion-track flex flex-col gap-[16px]" style={{ animation: 'infiniteScrollDown 22s linear infinite', animationPlayState: pausedCol === 1 ? 'paused' : 'running' }}>{[...col1Investors, ...col1Investors, ...col1Investors].map((inv, idx) => <InvestorCardItem key={`col1-${inv.id}-${idx}`} investor={inv} onHoverChange={hovered => setPausedCol(hovered ? 1 : null)} />)}</div></div>
        <div className="w-[280px] sm:w-[320px] lg:w-[340px] xl:w-[380px] 2xl:w-[420px] flex-shrink-0 h-full overflow-hidden flex flex-col gap-[16px]"><div className="expertise-motion-track flex flex-col gap-[16px]" style={{ animation: 'infiniteScrollUp 22s linear infinite', animationPlayState: pausedCol === 2 ? 'paused' : 'running' }}>{[...col2Investors, ...col2Investors, ...col2Investors].map((inv, idx) => <InvestorCardItem key={`col2-${inv.id}-${idx}`} investor={inv} onHoverChange={hovered => setPausedCol(hovered ? 2 : null)} />)}</div></div>
        <div className="w-[280px] sm:w-[320px] lg:w-[340px] xl:w-[380px] 2xl:w-[420px] flex-shrink-0 h-full overflow-hidden flex flex-col gap-[16px]"><div className="expertise-motion-track flex flex-col gap-[16px]" style={{ animation: 'infiniteScrollDown 25s linear infinite', animationPlayState: pausedCol === 3 ? 'paused' : 'running' }}>{[...col3Investors, ...col3Investors, ...col3Investors].map((inv, idx) => <InvestorCardItem key={`col3-${inv.id}-${idx}`} investor={inv} onHoverChange={hovered => setPausedCol(hovered ? 3 : null)} />)}</div></div>
      </div>
    </div>
    <style jsx global>{`
      @keyframes infiniteScrollDown { 0% { transform: translateY(-50%); } 100% { transform: translateY(0%); } }
      @keyframes infiniteScrollUp { 0% { transform: translateY(0%); } 100% { transform: translateY(-50%); } }
      @media (prefers-reduced-motion: reduce) { .expertise-motion-track { animation: none !important; } }
    `}</style>
  </section>;
};
export default Investors;
