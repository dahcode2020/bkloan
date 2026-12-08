'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import React, { useState, useRef } from 'react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import Image from 'next/image';
import { BRAND } from '@/lib/brand';
interface FAQItem { id: number; question: string; answer: string; }
const faqData: FAQItem[] = [
  {"id": 1, "question": "Quels projets et quels pays sont concernés ?", "answer": `${BRAND.name} se positionne comme prêteur direct, investisseur et crédit-bailleur. La France est le marché prioritaire ; les projets européens et sur d’autres marchés sont étudiés selon le pays, le profil et les autorisations locales requises. La disponibilité n’est pas universelle.`},
  {"id": 2, "question": "Quelles sont les conditions d’un prêt ?", "answer": "Le montant, la durée, le taux, les frais et les garanties éventuelles dépendent du dossier et sont précisés avant tout engagement. Aucun taux ni accord n’est garanti. Un crédit vous engage et doit être remboursé. Vérifiez vos capacités de remboursement avant de vous engager."},
  {"id": 3, "question": "Quelles pièces fournir et sous quel délai ?", "answer": "Selon le projet : justificatifs d’identité et de domicile, revenus et charges, comptes de l’entreprise, prévisionnel ou devis du bien. Le délai dépend de la complétude et de la complexité du dossier. Cette maquette ne collecte aucun document et ne permet pas de déposer une demande."},
  {"id": 4, "question": "Comment fonctionne le crédit-bail ?", "answer": "Le crédit-bailleur achète un bien professionnel et vous le loue pour une durée contractuelle. Il en reste propriétaire. Une option d’achat peut être exercée selon les modalités prévues au contrat ; les loyers, frais et engagements doivent être examinés avant signature."},
  {"id": 5, "question": "Que faut-il savoir sur l’investissement ?", "answer": "L’investissement consiste à apporter du capital à un projet ou une entreprise selon des modalités négociées : valorisation, gouvernance et horizon de sortie. Il comporte un risque de perte partielle ou totale du capital et d’illiquidité. Aucun rendement ni aucune sortie ne sont garantis. Cette présentation ne constitue pas une offre de placement."},
];
export default function FAQs({ className }: { className?: string }) {
 const { t: tr } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: '-100px' });
  const [activeId, setActiveId] = useState<number | null>(1);
  const toggleFAQ = (id: number) => { setActiveId(prev => prev === id ? null : id); };
  return <section id="faq" ref={containerRef} className={'w-full bg-[#F7F6F7] flex justify-center items-center overflow-x-hidden ' + (className || '')}>
    <div className="w-full px-0 py-[60px] md:py-[100px] lg:py-[120px] flex flex-col items-center gap-[48px] lg:gap-[64px]">
      <div className="w-full px-6 md:px-[48px] xl:px-[64px] flex flex-col items-start gap-[8px]">
        <motion.span initial={{ opacity: 0, y: 15 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="font-sans font-medium text-[16px] sm:text-[22px] leading-normal tracking-[-0.66px] uppercase text-[#1A1A1B]">{tr("VOS QUESTIONS")}</motion.span>
        <div className="w-full flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <motion.h2 initial={{ opacity: 0, y: 20 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.7, delay: 0.1 }} className="font-['Bebas_Neue'] font-normal text-[36px] sm:text-[52px] lg:text-[76px] leading-[95%] tracking-[-1.5px] sm:tracking-[-2.4px] uppercase text-[#1A1A1B] max-w-[700px] text-left">{tr("PRÊT, INVESTISSEMENT : LES RÉPONSES.")}</motion.h2>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.7, delay: 0.2 }} className="font-sans font-normal text-[18px] sm:text-[22px] leading-[140%] tracking-[-0.66px] text-[#1A1A1B]/70 max-w-[480px] text-left">{tr("Les repères pour comprendre nos solutions, préparer votre dossier et connaître vos engagements. Informations indicatives, sans offre de financement.")}</motion.p>
        </div>
      </div>
      <div className="w-full px-6 md:px-[48px] xl:px-[64px] flex flex-col lg:flex-row items-center lg:items-start gap-8 lg:gap-[80px] xl:gap-[120px] justify-between">
        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={isInView ? { opacity: 1, scale: 1 } : {}} transition={{ duration: 0.8, delay: 0.3 }} className="w-full lg:w-[480px] xl:w-[620px] 2xl:w-[720px] flex-1 min-w-0 h-[380px] lg:h-[580px] xl:h-[650px] 2xl:h-[720px] p-2 flex items-center justify-center rounded-[16px] border-[2px] border-[rgba(29,17,54,0.04)] bg-white shadow-[0_0_30px_0_rgba(29,17,54,0.02)] shrink-0">
          <div className="w-full h-full rounded-[12px] border-[2px] border-[rgba(29,17,54,0.01)] overflow-hidden shadow-[0_0_4px_0_rgba(0,0,0,0.06)] bg-[#F0EFF3] relative"><Image src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1200&q=80" alt={tr("Illustration d’un échange autour d’un projet de financement")} fill className="object-cover select-none pointer-events-none" unoptimized /></div>
        </motion.div>
        <div className="w-full lg:w-[520px] xl:w-[660px] 2xl:w-[780px] flex-1 min-w-0 flex flex-col items-start gap-8">
          {faqData.map((item: FAQItem, index: number) => {
            const isActive = activeId === item.id;
            return <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.15 + index * 0.1 }} className="w-full flex flex-col items-start border-b border-[#1A1A1B]/15 pb-[28px] last:border-0">
              <button onClick={() => toggleFAQ(item.id)} className="w-full flex items-center justify-between text-left gap-4 cursor-pointer select-none group py-2">
                <h3 className={`font-['Bebas_Neue'] font-normal text-[22px] sm:text-[28px] md:text-[32px] lg:text-[36px] leading-[120%] tracking-[-0.72px] uppercase transition-colors duration-300 ${isActive ? 'text-[#FC640E]' : 'text-[#1A1A1B] group-hover:text-[#FC640E]'}`}>{tr(item.question)}</h3>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors duration-300 ${isActive ? 'bg-[#FC640E] text-white' : 'bg-[#1A1A1B]/5 text-[#1A1A1B] group-hover:bg-[#FC640E]/10 group-hover:text-[#FC640E]'}`}><motion.svg animate={{ rotate: isActive ? 45 : 0 }} transition={{ duration: 0.3, ease: 'easeInOut' }} className="w-5 h-5 fill-none stroke-current stroke-[2.5]" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" strokeLinecap="round" strokeLinejoin="round" /></motion.svg></div>
              </button>
              <AnimatePresence initial={false}>{isActive && <motion.div key={'answer-' + item.id} initial={{ height: 0, opacity: 0, marginTop: 0 }} animate={{ height: 'auto', opacity: 1, marginTop: 12 }} exit={{ height: 0, opacity: 0, marginTop: 0 }} transition={{ duration: 0.35, ease: 'easeInOut' }} className="overflow-hidden w-full max-w-[560px]"><p className="font-sans font-normal text-[18px] sm:text-[22px] leading-[140%] tracking-[-0.66px] text-[#1A1A1B]/70">{tr(item.answer)}</p></motion.div>}</AnimatePresence>
            </motion.div>;
          })}
        </div>
      </div>
    </div>
  </section>;
}
