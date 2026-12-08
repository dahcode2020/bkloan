'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
interface AllocationCardData { id: number; number: string; heading: string; description: string; }
const allocationCards: AllocationCardData[] = [
  {"id": 1, "number": "01", "heading": "UNE ANALYSE AVANT TOUT", "description": "Chaque projet est étudié selon son objet, sa viabilité et le profil du demandeur. Une prise de contact ne constitue pas un accord de financement."},
  {"id": 2, "number": "02", "heading": "UN PRÊT À DIMENSIONNER", "description": "Le montant, la durée et les échéances sont envisagés au regard de la capacité de remboursement, des garanties éventuelles et du coût total du crédit."},
  {"id": 3, "number": "03", "heading": "INVESTIR AVEC DISCERNEMENT", "description": "Chaque investissement repose sur une analyse du projet, de sa gouvernance et de ses risques. Il peut entraîner une perte en capital et une immobilisation des fonds."},
  {"id": 4, "number": "04", "heading": "LE CRÉDIT-BAIL EN PRATIQUE", "description": "Le bailleur acquiert le bien et en conserve la propriété durant la location. Loyers, durée et option d’achat sont précisés au contrat, sous réserve d’acceptation."},
];
export const Allocation: React.FC = () => {
 const { t: tr } = useI18n();
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  useEffect(() => { const timer = setInterval(() => { setCurrentIndex(prev => (prev + 1) % allocationCards.length); }, 5000); return () => clearInterval(timer); }, []);
  const activeCard = allocationCards[currentIndex];
  return <section id="credit-bail" className="relative w-full min-h-[640px] lg:h-screen lg:max-h-[1080px] overflow-hidden bg-black text-white py-10 lg:py-0">
    <video autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover z-0 opacity-90"><source src="https://cdn.jiro.build/Capitala/All%20Images/Allocation%20Bg.mp4" type="video/mp4" /></video>
    <div className="absolute inset-0 bg-black/20 z-0 pointer-events-none" />
    <div className="relative z-10 w-full h-full py-0 lg:py-[48px] px-6 md:px-[48px] xl:px-[64px] flex flex-col lg:flex-row justify-between items-center lg:items-stretch gap-8">
      <motion.div initial={{ opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.3 }} transition={{ duration: 0.8, ease: [0.215, 0.61, 0.355, 1] }} className="w-full lg:w-[790px] max-w-full flex flex-col justify-between items-start flex-shrink-0 self-stretch gap-8 lg:gap-0">
        <div className="pt-2"><h2 className="font-sans font-medium text-[16px] sm:text-[22px] leading-normal tracking-[-0.66px] uppercase text-white">{tr("NOTRE APPROCHE")}</h2></div>
        <div className="flex flex-col items-start gap-[12px] w-full pt-4 lg:pt-0 text-left"><h1 className="font-['Bebas_Neue'] font-normal text-[36px] sm:text-[52px] lg:text-[76px] leading-[100%] lg:leading-[80px] tracking-[-1.5px] sm:tracking-[-3.04px] uppercase text-white text-left">{tr("PRÊTER, INVESTIR ET ÉQUIPER AVEC DISCERNEMENT")}</h1><p className="font-sans font-normal text-[15px] sm:text-[18px] lg:text-[22px] leading-[140%] text-white/90 max-w-[720px] text-left">{tr("Prêt direct, investissement ou crédit-bail : chaque solution repose sur une étude du projet, des risques et du cadre applicable, en France et sur les marchés éligibles.")}</p></div>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 80 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.8, delay: 0.2, ease: [0.215, 0.61, 0.355, 1] }} className="relative lg:absolute bottom-0 z-20 w-full sm:w-[374px] flex-shrink-0 mt-4 lg:mt-0 mx-auto lg:mx-0 lg:right-6 md:lg:right-[48px] xl:lg:right-[64px]">
        <div className="relative w-full bg-white text-[#1B1A1B] p-[24px] rounded-t-[20px] rounded-b-none shadow-2xl flex flex-col justify-between gap-[60px] sm:gap-[120px] overflow-hidden min-h-[320px] sm:min-h-[360px]">
          <div className="absolute right-[-10px] bottom-[-40px] pointer-events-none select-none overflow-hidden z-0"><AnimatePresence mode="wait"><motion.span key={activeCard.number} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.1 }} transition={{ duration: 0.5, ease: 'easeOut' }} className="font-['Bebas_Neue'] font-normal text-[220px] sm:text-[306px] leading-none tracking-[-6.127px] text-[#1B1A1B]/[0.04] block">{tr(activeCard.number)}</motion.span></AnimatePresence></div>
          <div className="relative z-10 flex items-start justify-between gap-[24px] sm:gap-[64px] w-full">
            <AnimatePresence mode="wait"><motion.h3 key={activeCard.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4, ease: 'easeOut' }} className="font-['Bebas_Neue'] font-normal text-[32px] sm:text-[42px] leading-[120%] tracking-[-0.84px] text-[#1B1A1B] uppercase max-w-[240px]">{tr(activeCard.heading)}</motion.h3></AnimatePresence>
            <div className="flex flex-col items-end gap-[3px] pt-1 flex-shrink-0">{allocationCards.map((card, idx) => { const isActive = idx === currentIndex; return <button key={card.id} onClick={() => setCurrentIndex(idx)} aria-label={tr(`Afficher le volet ${card.number}`)} className="cursor-pointer transition-all duration-300 focus:outline-none">{tr(isActive ? <motion.div layoutId="activePill" className="w-[6px] h-[42px] rounded-full bg-[#FC640F]" transition={{ type: 'spring', stiffness: 300, damping: 30 }} /> : <div className="w-[6px] h-[6px] rounded-full bg-[#FC640F]/10 hover:bg-[#FC640F]/40 transition-colors" />)}</button>; })}</div>
          </div>
          <div className="relative z-10 w-full"><AnimatePresence mode="wait"><motion.p key={activeCard.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4, delay: 0.1, ease: 'easeOut' }} className="font-sans font-normal text-[16px] sm:text-[18px] leading-[140%] tracking-[-0.54px] text-[#1B1A1B]/70">{tr(activeCard.description)}</motion.p></AnimatePresence></div>
        </div>
      </motion.div>
    </div>
  </section>;
};
export default Allocation;
