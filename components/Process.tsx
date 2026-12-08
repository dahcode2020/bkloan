'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
interface ProcessStep { id: number; stepNumber: string; title: string; svgUrl: string; description: string; }
const processSteps: ProcessStep[] = [
  {"id": 1, "stepNumber": "1.", "title": "1. DÉPOSER UNE DEMANDE", "svgUrl": "https://cdn.jiro.build/Capitala/All%20SVG/step%2001.svg", "description": "Présentez votre projet, le montant recherché et votre situation. Pièces d’identité, justificatifs financiers et devis peuvent être demandés selon la solution."},
  {"id": 2, "stepNumber": "2.", "title": "2. ÉTUDE DU DOSSIER", "svgUrl": "https://cdn.jiro.build/Capitala/All%20SVG/step%2002.svg", "description": "Nous examinons la faisabilité, la capacité de remboursement ou le potentiel du projet, les risques et les garanties éventuelles. Aucun accord n’est automatique."},
  {"id": 3, "stepNumber": "3.", "title": "3. PROPOSITION ET CONTRAT", "svgUrl": "https://cdn.jiro.build/Capitala/All%20SVG/step%2003.svg", "description": "En cas d’acceptation, une proposition précise les conditions, coûts et engagements. La mise en place dépend des vérifications et de la signature du contrat."},
];
export const Process: React.FC = () => {
 const { t: tr } = useI18n();
  const [activeId, setActiveId] = useState<number | null>(null);
  return <section id="processus" className="w-full bg-white text-[#1B1A1B] py-[96px] px-6 md:px-[48px] xl:px-[64px] overflow-hidden">
    <div className="w-full flex flex-col gap-[86px]">
      <div className="w-full flex flex-col lg:flex-row justify-between items-start gap-8">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.3 }} transition={{ duration: 0.6, ease: 'easeOut' }} className="flex-shrink-0 pt-2"><h2 className="font-sans font-medium text-[22px] leading-normal tracking-[-0.66px] uppercase text-[#1B1A1B]">{tr("VOTRE PARCOURS")}</h2></motion.div>
        <motion.div initial={{ opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.3 }} transition={{ duration: 0.7, ease: [0.215, 0.61, 0.355, 1] }} className="max-w-[900px]">
          <h1 className="font-['Bebas_Neue'] font-normal text-[36px] sm:text-[48px] md:text-[56px] leading-[105%] tracking-[-1.12px] uppercase text-[#1B1A1B] text-left"><span className="flex flex-wrap items-center"><span className="inline-block w-[40px] sm:w-[80px] md:w-[120px] shrink-0" aria-hidden="true" /><span className="text-[#1B1A1B] mr-[0.25em]">{tr("VOTRE PROJET")}</span><span className="text-[#1B1A1B]/40 mr-[0.25em]">{tr("EST ÉTUDIÉ")}</span><span className="text-[#1B1A1B] mr-[0.25em]">{tr("SELON VOS BESOINS,")}</span></span><span className="flex flex-wrap items-center mt-1"><span className="text-[#1B1A1B] mr-[0.25em]">{tr("VOTRE SITUATION ET")}</span><span className="text-[#1B1A1B]/40 mr-[0.25em]">{tr("SA FAISABILITÉ")}</span><span className="text-[#1B1A1B] mr-[0.25em]">{tr("À LONG TERME")}</span></span></h1>
        </motion.div>
      </div>
      <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-start">
        {processSteps.map((step, idx) => {
          const isActive = activeId === step.id;
          const topOffsetClass = idx === 0 ? 'mt-0' : idx === 1 ? 'mt-0 lg:mt-[96px]' : 'mt-0 lg:mt-[192px]';
          return <motion.div key={step.id} initial={{ opacity: 0, y: 80 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.7, delay: idx * 0.2, ease: [0.215, 0.61, 0.355, 1] }} className={`w-full cursor-pointer perspective-1000 ${topOffsetClass}`} onMouseEnter={() => setActiveId(step.id)} onMouseLeave={() => setActiveId(null)}>
            <motion.div className="relative w-full h-[360px] sm:h-[400px] lg:h-[420px] rounded-[12px] cursor-pointer" animate={{ rotateX: isActive ? 180 : 0 }} transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }} style={{ transformStyle: 'preserve-3d' }}>
              <div className="absolute inset-0 w-full h-full p-[28px] sm:p-[36px] lg:p-[40px] flex flex-col justify-center items-center gap-[28px] sm:gap-[40px] bg-[#1B1A1B] text-white rounded-[12px] shadow-lg overflow-hidden" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}>
                <h3 className="font-['Bebas_Neue'] font-normal text-[28px] sm:text-[34px] lg:text-[42px] leading-[120%] tracking-[-0.84px] text-center text-white uppercase">{tr(step.title)}</h3>
                <div className="relative w-[126px] h-[126px] flex items-center justify-center flex-shrink-0"><Image src={step.svgUrl} alt={tr(step.title)} width={126} height={126} className="w-[126px] h-[126px] object-contain" unoptimized /></div>
              </div>
              <div className="absolute inset-0 w-full h-full p-[40px] flex flex-col justify-between items-start gap-[40px] bg-[#FC640F] text-white rounded-[12px] shadow-lg overflow-hidden" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: 'rotateX(180deg)' }}>
                <Image src="https://cdn.jiro.build/Capitala/All%20Images/card%20bg%20absulate.png" alt={tr("Texture décorative")} fill className="object-cover absolute inset-0 z-0 pointer-events-none" unoptimized />
                <h3 className="relative z-10 font-['Bebas_Neue'] font-normal text-[32px] leading-[110%] text-white uppercase">{tr(step.title)}</h3>
                <div className="relative z-10 flex flex-col items-start gap-[22px] w-full mt-auto"><p className="font-sans font-normal text-[18px] sm:text-[22px] leading-[140%] tracking-[-0.66px] text-white">{tr(step.description)}</p><div className="inline-flex items-center gap-[12px]"><span className="font-sans font-medium text-[22px] leading-normal tracking-[-0.66px] text-white uppercase underline decoration-1 underline-offset-4">{tr("LES RÉPONSES")}</span><div className="w-[24px] h-[24px] flex items-center justify-center flex-shrink-0"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M17.7509 5.6582L2.89062 20.0801M17.7509 17.6765C17.7509 17.6765 16.9253 15.6734 16.9253 11.6673C16.9253 7.66125 17.7509 5.6582 17.7509 5.6582C17.7509 5.6582 15.687 6.45942 11.5591 6.45942C7.43126 6.45942 5.36734 5.6582 5.36734 5.6582" stroke="white" strokeWidth="2.6175" /></svg></div></div></div>
              </div>
            </motion.div>
          </motion.div>;
        })}
      </div>
    </div>
  </section>;
};
export default Process;
