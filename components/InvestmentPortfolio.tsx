'use client';
import React, { useRef, useState, useEffect } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import Image from 'next/image';
interface CardData { id: number; title: string; image: string; layoutType: 1 | 2 | 3 | 4; }
const cardsData: CardData[] = [
  { id: 1, title: "PRÊT — PROJETS PROFESSIONNELS", image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80', layoutType: 1 },
  { id: 2, title: "PRÊT — DÉVELOPPEMENT D’ACTIVITÉ", image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80', layoutType: 2 },
  { id: 3, title: "PRÊT — BESOINS DE TRÉSORERIE", image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&q=80', layoutType: 3 },
  { id: 4, title: "PRÊT — PROJETS PERSONNELS", image: 'https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?auto=format&fit=crop&w=1200&q=80', layoutType: 4 },
  { id: 5, title: "PRÊT — CRÉATION D’ENTREPRISE", image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80', layoutType: 1 },
  { id: 6, title: "PRÊT — REPRISE D’ACTIVITÉ", image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80', layoutType: 2 },
  { id: 7, title: "PRÊT — CROISSANCE EXTERNE", image: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=80', layoutType: 3 },
  { id: 8, title: "PRÊT — TRANSITION ÉNERGÉTIQUE", image: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=800&q=80', layoutType: 4 },
  { id: 9, title: "INVESTISSEMENT — CAPITAL DÉVELOPPEMENT", image: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=800&q=80', layoutType: 1 },
  { id: 10, title: "INVESTISSEMENT — PROJETS D’ENTREPRISE", image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80', layoutType: 2 },
  { id: 11, title: "INVESTISSEMENT — INNOVATION", image: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=800&q=80', layoutType: 3 },
  { id: 12, title: "INVESTISSEMENT — TRANSITION DURABLE", image: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=800&q=80', layoutType: 4 },
  { id: 13, title: "INVESTISSEMENT — EXPANSION EUROPÉENNE", image: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=80', layoutType: 1 },
  { id: 14, title: "INVESTISSEMENT — PROJETS À LONG TERME", image: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=800&q=80', layoutType: 2 },
  { id: 15, title: "CRÉDIT-BAIL — MATÉRIEL INDUSTRIEL", image: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=800&q=80', layoutType: 3 },
  { id: 16, title: "CRÉDIT-BAIL — VÉHICULES PROFESSIONNELS", image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80', layoutType: 4 },
  { id: 17, title: "CRÉDIT-BAIL — ÉQUIPEMENTS MÉDICAUX", image: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80', layoutType: 1 },
  { id: 18, title: "CRÉDIT-BAIL — MATÉRIEL INFORMATIQUE", image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80', layoutType: 2 },
  { id: 19, title: "CRÉDIT-BAIL — ÉQUIPEMENTS ÉNERGÉTIQUES", image: 'https://images.unsplash.com/photo-1466611653911-95081537e5b7?auto=format&fit=crop&w=1200&q=80', layoutType: 3 },
  { id: 20, title: "CRÉDIT-BAIL — OUTILS DE PRODUCTION", image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80', layoutType: 4 },
];
export function InvestmentPortfolio() {
  const subheadingText = 'Prêt direct, investissement et crédit-bail : des pistes pour financer vos projets personnels ou professionnels. Les exemples ci-dessous sont indicatifs, sans promesse de financement. Disponibilité selon votre profil, le pays et le cadre réglementaire applicable.';
  const words = subheadingText.split(' ');
  const headingLines = [{ lineId: 1, hasIndent: true, words: [
    { text: 'PRÊT', color: 'text-white' }, { text: 'ET INVESTISSEMENT', color: 'text-white' },
    { text: 'POUR', color: 'text-white/50' }, { text: 'VOS PROJETS,', color: 'text-white' },
    { text: 'PUIS LE', color: 'text-white' }, { text: 'CRÉDIT-BAIL', color: 'text-white' },
    { text: 'POUR', color: 'text-white' }, { text: 'ÉQUIPER', color: 'text-white' },
    { text: 'ET', color: 'text-white' }, { text: 'DÉVELOPPER', color: 'text-white/50' },
    { text: 'VOTRE ACTIVITÉ.', color: 'text-white' },
  ] }];
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollDistance, setScrollDistance] = useState(0);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });
  useEffect(() => {
    const calculateDistance = () => {
      if (trackRef.current) {
        const trackWidth = trackRef.current.scrollWidth;
        const windowWidth = window.innerWidth;
        const rightOffset = windowWidth >= 1600 ? 64 : 48;
        const leftPadding = windowWidth >= 1600 ? 64 : 48;
        const distance = trackWidth - windowWidth + rightOffset + leftPadding;
        setScrollDistance(distance > 0 ? distance : 0);
      }
    };
    calculateDistance();
    const timer = setTimeout(calculateDistance, 500);
    window.addEventListener('resize', calculateDistance);
    return () => { clearTimeout(timer); window.removeEventListener('resize', calculateDistance); };
  }, []);
  const x = useTransform(scrollYProgress, [0, 1], [0, -scrollDistance]);
  return <section id="solutions" className="w-full bg-[#1B1A1B]">
    <div className="relative w-full bg-[#1B1A1B] text-white pt-[80px] pb-[64px] px-4 md:px-6 lg:px-8 xl:px-[48px] 2xl:px-[64px] overflow-hidden">
      <div className="w-full flex flex-col lg:flex-row justify-between items-start gap-8 lg:gap-12">
        <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, ease: 'easeOut' }} className="flex-shrink-0 pt-1"><h2 className="font-sans font-medium text-[18px] sm:text-[20px] md:text-[22px] leading-normal tracking-[-0.66px] uppercase text-white">NOS SOLUTIONS</h2></motion.div>
        <div className="flex flex-col items-start lg:items-end w-full lg:w-[850px] max-w-[850px] flex-shrink-0 gap-[48px]">
          <div className="flex flex-col items-start lg:items-start w-full gap-[24px]">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: false, amount: 0.2 }} variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.04, delayChildren: 0.1 } } }} className="w-full font-['Bebas_Neue'] font-normal text-[36px] sm:text-[46px] md:text-[56px] leading-[42px] sm:leading-[50px] md:leading-[60px] tracking-[-1.12px] uppercase text-left">
              {headingLines.map(line => <div key={line.lineId} className="flex flex-wrap items-center">{line.hasIndent && <span className="inline-block w-[50px] sm:w-[80px] md:w-[110px] h-[1px] shrink-0" aria-hidden="true" />}{line.words.map((item, wIdx) => <motion.span key={wIdx} variants={{ hidden: { opacity: 0, x: -18 }, visible: { opacity: 1, x: 0 } }} transition={{ duration: 0.35, ease: 'easeOut' }} className={`inline-block mr-[0.25em] ${item.color}`}>{item.text}</motion.span>)}</div>)}
            </motion.div>
            <div className="w-full lg:w-[476px] max-w-[476px] self-start"><motion.p initial="hidden" whileInView="visible" viewport={{ once: false, amount: 0.2 }} variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.015, delayChildren: 0.3 } } }} className="font-sans font-normal text-[18px] sm:text-[20px] md:text-[22px] leading-[140%] text-white/70 flex flex-wrap">{words.map((word, idx) => <span key={idx} className="overflow-hidden inline-block mr-[0.28em] py-[1px]"><motion.span variants={{ hidden: { y: '100%', opacity: 0 }, visible: { y: '0%', opacity: 1 } }} transition={{ duration: 0.5, ease: [0.215, 0.61, 0.355, 1] }} className="inline-block">{word}</motion.span></span>)}</motion.p></div>
          </div>
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.5 }} className="self-end">
            <a href="#processus" className="inline-flex items-center gap-[12px] group text-white font-sans font-medium text-[18px] sm:text-[20px] md:text-[22px] leading-normal tracking-[-0.66px] uppercase underline decoration-1 underline-offset-4 hover:text-[#FC640F] transition-colors duration-300">
              <span className="relative overflow-hidden inline-block h-[1.25em] leading-[1.25em]"><span className="flex flex-col transition-transform duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1/2"><span className="block whitespace-nowrap h-[1.25em] leading-[1.25em]">ÉTUDIER MON PROJET</span><span className="block whitespace-nowrap h-[1.25em] leading-[1.25em]">ÉTUDIER MON PROJET</span></span></span>
              <div className="w-[24px] h-[24px] flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:translate-x-1"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FC640F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="12" x2="20" y2="12" /><polyline points="13 5 20 12 13 19" /></svg></div>
            </a>
          </motion.div>
        </div>
      </div>
    </div>
    <div ref={sectionRef} className="relative h-[200vh] w-full max-w-full bg-[#1B1A1B]">
      <div className="sticky top-0 h-screen max-h-screen w-full max-w-full overflow-hidden bg-[#1B1A1B] py-[32px] sm:py-[48px] flex flex-col justify-center items-start">
        <motion.div ref={trackRef} style={{ x }} className="flex items-center gap-[64px] md:gap-[80px] xl:gap-[96px] w-max px-[48px] xl:px-[64px] h-auto overflow-hidden py-2">
          {cardsData.map(card => {
            if (card.layoutType === 1) return <div key={card.id} className="flex flex-col items-start gap-[16px] w-[460px] sm:w-[540px] md:w-[650px] flex-shrink-0 self-start mt-[10px] sm:mt-[24px]"><div className="relative w-full h-[260px] sm:h-[320px] md:h-[380px] max-h-[42vh] rounded-[16px] overflow-hidden bg-white/5"><Image src={card.image} alt={card.title} fill sizes="650px" className="object-cover transition-transform duration-500 hover:scale-105" referrerPolicy="no-referrer" unoptimized /></div><h3 className="font-['Bebas_Neue'] font-normal text-[20px] sm:text-[22px] leading-normal uppercase text-white tracking-wide">{card.title}</h3></div>;
            if (card.layoutType === 2) return <div key={card.id} className="flex flex-col items-start gap-[16px] w-[320px] sm:w-[370px] md:w-[430px] flex-shrink-0 self-start mt-[40px] sm:mt-[64px]"><div className="relative w-full h-[200px] sm:h-[240px] md:h-[290px] max-h-[32vh] rounded-[16px] overflow-hidden bg-white/5"><Image src={card.image} alt={card.title} fill sizes="430px" className="object-cover transition-transform duration-500 hover:scale-105" referrerPolicy="no-referrer" unoptimized /></div><h3 className="font-['Bebas_Neue'] font-normal text-[20px] sm:text-[22px] leading-normal uppercase text-white tracking-wide">{card.title}</h3></div>;
            if (card.layoutType === 3) return <div key={card.id} className="flex flex-col items-start gap-[16px] w-[320px] sm:w-[370px] md:w-[430px] flex-shrink-0 self-end mb-[16px] sm:mb-[32px]"><div className="relative w-full h-[170px] sm:h-[200px] md:h-[240px] max-h-[28vh] rounded-[16px] overflow-hidden bg-white/5"><Image src={card.image} alt={card.title} fill sizes="430px" className="object-cover transition-transform duration-500 hover:scale-105" referrerPolicy="no-referrer" unoptimized /></div><h3 className="font-['Bebas_Neue'] font-normal text-[20px] sm:text-[22px] leading-normal uppercase text-white tracking-wide">{card.title}</h3></div>;
            return <div key={card.id} className="flex flex-col items-start gap-[16px] w-[460px] sm:w-[540px] md:w-[650px] flex-shrink-0 self-center"><div className="relative w-full h-[260px] sm:h-[320px] md:h-[380px] max-h-[42vh] rounded-[16px] overflow-hidden bg-white/5"><Image src={card.image} alt={card.title} fill sizes="650px" className="object-cover transition-transform duration-500 hover:scale-105" referrerPolicy="no-referrer" unoptimized /></div><h3 className="font-['Bebas_Neue'] font-normal text-[20px] sm:text-[22px] leading-normal uppercase text-white tracking-wide">{card.title}</h3></div>;
          })}
        </motion.div>
      </div>
    </div>
  </section>;
}
export default InvestmentPortfolio;
