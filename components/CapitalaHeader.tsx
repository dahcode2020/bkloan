'use client';
import React, { useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { RollingNumber } from './RollingNumber';
import { ColoredIcon } from './ColoredIcon';

export const CapitalaHeader: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isButtonHovered, setIsButtonHovered] = useState(false);
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);
  const brandLogoUrl = 'https://cdn.jiro.build/Capitala/All%20SVG/Capitala%20brand%20logo.svg';
  const headerBgImgUrl = 'https://cdn.jiro.build/Capitala/All%20Images/header%20bg.png';
  const videoUrl = 'https://cdn.jiro.build/Capitala/All%20Images/capitala%20header%20video.mp4';
  const rightUpArrowUrl = 'https://cdn.jiro.build/Capitala/All%20SVG/right%20up.svg';
  const menuItems = [
  {"label": "PRÊT & INVESTISSEMENT", "count": "01", "href": "#solutions"},
  {"label": "À PROPOS", "count": "02", "href": "#a-propos"},
  {"label": "SIMULER UN PRÊT", "count": "03", "href": "#simulateur"},
  {"label": "CRÉDIT-BAIL", "count": "04", "href": "#credit-bail"},
  {"label": "VOS QUESTIONS", "count": "05", "href": "#faq"},
];
  return (
    <header className="relative w-full bg-[#FD640F] text-white pt-[24px] pb-[22px] 2xl:px-[64px] xl:px-[48px] lg:px-8 md:px-6 px-4 overflow-hidden min-h-screen flex flex-col justify-between">
      <div className="absolute inset-0 w-full h-full pointer-events-none z-0 bg-cover bg-center bg-no-repeat opacity-90 mix-blend-overlay" style={{ backgroundImage: `url("${headerBgImgUrl}")` }} />
      <div className="relative z-10 w-full flex flex-col justify-between flex-1">
        <nav className="flex items-center justify-between w-full 2xl:mb-[96px] xl:mb-[80px] lg:mb-[64px] mb-[40px]">
          <div className="flex items-center"><Image src={brandLogoUrl} alt="Capitala" width={160} height={32} className="h-[32px] w-auto object-contain" unoptimized referrerPolicy="no-referrer" /></div>
          <button type="button" onClick={() => setIsMenuOpen(true)} aria-label="Ouvrir le menu de navigation" className="flex items-center gap-[8px] bg-transparent text-white border-none cursor-pointer group hover:opacity-90 transition-opacity py-1 px-2 rounded-md focus:outline-none focus:ring-2 focus:ring-white/40">
            <div className="w-[20px] h-[20px] flex flex-col justify-center gap-[4px]">
              <span className="w-full h-[2px] bg-white rounded-full transition-transform group-hover:scale-x-110" /><span className="w-full h-[2px] bg-white rounded-full transition-transform group-hover:scale-x-110" /><span className="w-full h-[2px] bg-white rounded-full transition-transform group-hover:scale-x-110" />
            </div>
            <span className="font-bebas text-[20px] text-white font-normal leading-none tracking-wide">MENU</span>
          </button>
        </nav>
        <AnimatePresence>
          {isMenuOpen && <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} onClick={() => setIsMenuOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 cursor-pointer" />
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 220 }} className="fixed top-0 right-0 bottom-0 w-full sm:w-[480px] bg-[#1A1A1B] text-white z-50 p-8 flex flex-col justify-between shadow-2xl overflow-y-auto border-l border-white/10">
              <div className="flex items-center justify-between w-full border-b border-white/10 pb-6">
                <Image src={brandLogoUrl} alt="Capitala" width={140} height={28} className="h-[28px] w-auto object-contain" unoptimized referrerPolicy="no-referrer" />
                <button type="button" onClick={() => setIsMenuOpen(false)} aria-label="Fermer le menu de navigation" className="w-[40px] h-[40px] flex items-center justify-center rounded-full bg-white/10 hover:bg-[#FD640F] text-white transition-colors cursor-pointer border-none group">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:rotate-90 duration-300"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>
              <div className="flex flex-col gap-6 my-auto py-8">
                {menuItems.map((item, idx) => <motion.div key={item.label} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + idx * 0.05 }}>
                  <a href={item.href} onClick={() => setIsMenuOpen(false)} className="group flex items-center justify-between no-underline py-2 border-b border-white/5 hover:border-[#FD640F] transition-colors">
                    <span className="font-bebas text-[36px] sm:text-[42px] tracking-wide text-white group-hover:text-[#FD640F] transition-colors">{item.label}</span>
                    <div className="flex items-center gap-3"><span className="font-inter text-[14px] text-white/40 group-hover:text-white/70 transition-colors">{item.count}</span><ColoredIcon src={rightUpArrowUrl} color="#FD640F" width={22} height={22} alt="Flèche" className="opacity-0 group-hover:opacity-100 transition-all duration-300 transform -translate-x-2 group-hover:translate-x-0" /></div>
                  </a>
                </motion.div>)}
              </div>
              <div className="pt-6 border-t border-white/10 flex flex-col gap-3 font-inter text-[14px] text-white/60"><div className="flex justify-between items-center"><span>CAPITALA · FINANCEMENT</span><span className="text-[#FD640F] font-semibold">FRANCE & EUROPE</span></div><p className="m-0 text-[13px] text-white/40">Prêteur direct, investisseur et crédit-bailleur, selon le cadre local applicable.</p></div>
            </motion.div>
          </>}
        </AnimatePresence>
        <div className="flex flex-col gap-[24px] w-full">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end w-full gap-6">
            <motion.div initial={{ opacity: 0, y: 35 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.15 }} transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }} className="flex flex-col items-start max-w-[1050px]">
              <motion.h1 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.15 }} transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }} className="font-bebas text-white text-[48px] sm:text-[68px] md:text-[80px] xl:text-[84px] 2xl:text-[96px] font-normal 2xl:leading-[106px] xl:leading-[92px] leading-[1.05] tracking-[-3.84px] uppercase m-0">PRÊT ET INVESTISSEMENT POUR VOS PROJETS</motion.h1>
              <p className="font-inter text-white/70 text-[16px] sm:text-[18px] xl:text-[20px] 2xl:text-[22px] font-medium leading-normal mt-2 sm:mt-1 m-0">Prêt direct. Investissement. Crédit-bail.</p>
            </motion.div>
            <motion.button initial={{ opacity: 0, y: 25, scale: 0.95 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: false, amount: 0.15 }} transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: 0.1 }} type="button" onClick={() => document.getElementById('simulateur')?.scrollIntoView({ behavior: 'smooth' })} onMouseEnter={() => setIsButtonHovered(true)} onMouseLeave={() => setIsButtonHovered(false)} className="flex items-center gap-[16px] pt-[14px] pr-[20px] pb-[12px] pl-[20px] rounded-[8px] bg-white hover:bg-white/95 transition-all duration-300 shadow-sm cursor-pointer border-none shrink-0 group overflow-hidden">
              <span className="font-bebas text-[#FD640F] text-[32px] font-normal leading-[1.15em] tracking-normal relative overflow-hidden inline-block h-[1.15em]"><span className="flex flex-col transition-transform duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1/2"><span className="block whitespace-nowrap h-[1.15em] leading-[1.15em]">SIMULER UN PRÊT</span><span className="block whitespace-nowrap h-[1.15em] leading-[1.15em]">SIMULER UN PRÊT</span></span></span>
              <div className="w-[26px] h-[26px] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:translate-x-1"><svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26" fill="none"><g clipPath="url(#clip0_22150_142)"><path d="M22.3913 14.11L-0.0398496 13.7742M13.1849 23.3164C13.1849 23.3164 14.0869 21.1496 17.1556 18.0808C20.2244 15.012 22.3913 14.11 22.3913 14.11C22.3913 14.11 20.1965 13.1427 17.0344 9.98066C13.8723 6.8186 12.9051 4.6238 12.9051 4.6238" stroke="#FD640F" strokeWidth="2.83562" /></g><defs><clipPath id="clip0_22150_142"><rect width="26" height="26" fill="white" /></clipPath></defs></svg></div>
            </motion.button>
          </div>
          <div className="relative w-full h-[464px] p-6 rounded-[24px] overflow-hidden flex flex-col justify-end items-start border border-white/10 shadow-2xl">
            <motion.video initial={{ opacity: 0, scale: 1.05 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: false, amount: 0.15 }} transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }} src={videoUrl} autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover z-0" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10 z-[1] pointer-events-none" />
            <motion.div initial={{ opacity: 0, y: 35 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.15 }} transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1], delay: 0.15 }} className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 md:gap-[96px] w-full px-[24px] py-[20px] rounded-[20px] bg-[#1A1A1B]/30 backdrop-blur-md border border-white/15 shadow-lg">
              <div className="absolute -top-[14px] left-[24px] inline-flex px-[14px] py-[3px] rounded-[99px] bg-white text-[#1A1A1B] text-[12px] sm:text-[13px] font-semibold tracking-wider uppercase font-inter shadow-sm z-20">FINANCEMENT</div>
              <div className="flex flex-col items-start gap-[6px] flex-1 pt-1 md:pt-0"><h2 className="font-inter text-white text-[22px] sm:text-[26px] xl:text-[28px] 2xl:text-[32px] font-semibold leading-normal tracking-[-0.96px] m-0">Un financement pensé pour votre projet.</h2><p className="font-inter text-white/70 text-[15px] sm:text-[17px] xl:text-[18px] 2xl:text-[20px] font-normal leading-[140%] max-w-[568px] m-0">En France, en Europe et au-delà, chaque demande fait l’objet d’une étude selon les conditions et règles locales.</p></div>
              <motion.button initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: false, amount: 0.15 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.25 }} type="button" className="w-[70px] h-[70px] flex items-center justify-center rounded-full bg-white text-[#1A1A1B] shrink-0 border-none cursor-pointer hover:scale-105 transition-transform duration-300 shadow-md group" aria-label="Découvrir les solutions de financement"><Image src={rightUpArrowUrl} alt="Flèche diagonale" width={40} height={40} className="w-[40px] h-[40px] transition-transform duration-300 group-hover:translate-x-[2px] group-hover:-translate-y-[2px]" unoptimized referrerPolicy="no-referrer" /></motion.button>
            </motion.div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-[24px] w-full">
            <motion.div initial={{ opacity: 0, y: 40, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: false, amount: 0.15 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0 }} onMouseEnter={() => setHoveredCard(1)} onMouseLeave={() => setHoveredCard(null)} className="flex justify-between items-end p-6 rounded-[20px] bg-[#EAE9E9] group cursor-pointer">
              <div className="flex flex-col items-start gap-[2px] flex-1"><div className="font-bebas text-[#1A1A1B] text-[48px] sm:text-[54px] 2xl:text-[62px] font-normal leading-[68px] tracking-[-1.24px]"><RollingNumber value="PRÊT" isHovered={hoveredCard === 1} /></div><div className="font-inter text-[#1A1A1B]/40 text-[16px] sm:text-[18px] 2xl:text-[20px] font-medium leading-[140%] uppercase">FINANCEMENT DE PROJETS</div></div>
              <div className="w-[44px] h-[44px] flex items-center justify-center rounded-full bg-white shrink-0 shadow-sm"><CardArrow stroke="#1A1A1B" /></div>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 40, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: false, amount: 0.15 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 }} onMouseEnter={() => setHoveredCard(2)} onMouseLeave={() => setHoveredCard(null)} className="flex justify-between items-end p-6 rounded-[20px] bg-[#EAE9E9] group cursor-pointer">
              <div className="flex flex-col items-start gap-[2px] flex-1"><div className="font-bebas text-[#1A1A1B] text-[48px] sm:text-[54px] 2xl:text-[62px] font-normal leading-[68px] tracking-[-1.24px]"><RollingNumber value="INVESTIR" isHovered={hoveredCard === 2} /></div><div className="font-inter text-[#1A1A1B]/40 text-[16px] sm:text-[18px] 2xl:text-[20px] font-medium leading-[140%] uppercase">ACCOMPAGNEMENT EN CAPITAL</div></div>
              <div className="flex items-center justify-center gap-[10px] px-[16px] py-[4px] rounded-[99px] bg-[#347E3C] text-white shrink-0"><span className="font-inter text-[18px] font-medium leading-[140%] uppercase text-center">ÉTUDE</span></div>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 40, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: false, amount: 0.15 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.2 }} onMouseEnter={() => setHoveredCard(3)} onMouseLeave={() => setHoveredCard(null)} className="flex justify-between items-end p-6 rounded-[20px] bg-[#1A1A1B] text-white group cursor-pointer">
              <div className="flex flex-col items-start gap-[2px] flex-1"><div className="font-bebas text-white text-[48px] sm:text-[54px] 2xl:text-[62px] font-normal leading-[68px] tracking-[-1.24px]"><RollingNumber value="CRÉDIT-BAIL" isDark isHovered={hoveredCard === 3} /></div><div className="font-inter text-white/70 text-[16px] sm:text-[18px] 2xl:text-[20px] font-medium leading-[140%] uppercase">ÉQUIPEMENTS PROFESSIONNELS</div></div>
              <div className="w-[44px] h-[44px] flex items-center justify-center rounded-full bg-[#FD640F] shrink-0 shadow-sm text-white"><CardArrow stroke="white" /></div>
            </motion.div>
          </div>
        </div>
      </div>
    </header>
  );
};
function CardArrow({ stroke }: { stroke: string }) {
  return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" className="w-[24px] h-[24px] shrink-0"><path d="M17.8455 5.46167L3.05469 20.2525M17.8455 17.7873C17.8455 17.7873 17.0238 15.733 17.0238 11.6245C17.0238 7.51595 17.8455 5.46167 17.8455 5.46167C17.8455 5.46167 15.7912 6.28338 11.6826 6.28338C7.57409 6.28338 5.51982 5.46167 5.51982 5.46167" stroke={stroke} strokeWidth="2.36632" /></svg>;
}
export default CapitalaHeader;
