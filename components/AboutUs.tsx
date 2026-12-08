'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import { BRAND } from '@/lib/brand';
import Link from 'next/link';
import { motion, useInView } from 'framer-motion';
export { RollingNumber } from './RollingNumber';
interface MetricItemProps { prefix?: string; targetNumber: number; decimals?: number; suffix?: string; label: string; delay: number; displayValue?: string; }
function CountingMetric({ prefix = '', targetNumber, decimals = 0, suffix = '', label, delay, displayValue }: MetricItemProps) {
 const { t: tr, intlLocale } = useI18n();
  const [count, setCount] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { amount: 0.3 });
  const startCounter = useCallback(() => {
    let startTime: number | null = null;
    const duration = 1200;
    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - (1 - progress) * (1 - progress);
      setCount(eased * targetNumber);
      if (progress < 1) requestAnimationFrame(animate); else setCount(targetNumber);
    };
    requestAnimationFrame(animate);
  }, [targetNumber]);
  useEffect(() => {
    if (isInView) { const timer = setTimeout(() => startCounter(), delay * 1000); return () => clearTimeout(timer); }
  }, [isInView, delay, startCounter]);
  const handleMouseEnter = () => { setIsHovered(true); startCounter(); };
  const formattedValue = new Intl.NumberFormat(intlLocale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(decimals > 0 ? count : Math.floor(count));
  return <motion.div ref={ref} onMouseEnter={handleMouseEnter} onMouseLeave={() => setIsHovered(false)} initial={{ opacity: 0, y: 35 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }} className="flex flex-col items-center w-[263px] shrink-0 cursor-pointer group">
    <div className="font-bebas text-[#1B1A1B] text-[68px] sm:text-[76px] font-normal leading-[80px] tracking-[-3.04px] text-center select-none transition-colors duration-300 group-hover:text-[#FC640F]">{displayValue ? <span style={tr(displayValue).length > 8 ? { fontSize: '0.7em' } : undefined}>{tr(displayValue)}</span> : <>{tr(prefix)}{tr(formattedValue)}{tr(suffix)}</>}</div>
    <div className="mt-[2px] w-[263px] h-[1px]"><svg xmlns="http://www.w3.org/2000/svg" width="263" height="1" viewBox="0 0 263 1" fill="none" className="w-full h-[1px]"><path d="M0 0.5H263" stroke="#1B1A1B" strokeDasharray="4 2" strokeOpacity={isHovered ? 0.8 : 0.3} className="transition-all duration-300" /></svg></div>
    <div className="mt-[6px] font-inter text-[#1B1A1B]/70 text-[18px] sm:text-[20px] font-normal leading-[140%] text-center select-none">{tr(label)}</div>
  </motion.div>;
}
export default function AboutUs() {
 const { t: tr } = useI18n();
  const rightArrowWhiteUrl = 'https://cdn.jiro.build/Capitala/All%20SVG/right%20white.svg';
  const rightImgUrl = 'https://cdn.jiro.build/Capitala/All%20Images/right%20img.png';
  const metricsData = [
  {"targetNumber": 3, "displayValue": undefined, "prefix": "", "decimals": 0, "suffix": "", "label": "Solutions complémentaires"},
  {"targetNumber": 0, "displayValue": "FRANCE", "prefix": "", "decimals": 0, "suffix": "", "label": "Marché prioritaire"},
  {"targetNumber": 0, "displayValue": "EUROPE", "prefix": "", "decimals": 0, "suffix": "", "label": "Selon le cadre local"},
  {"targetNumber": 0, "displayValue": "ÉTUDE", "prefix": "", "decimals": 0, "suffix": "", "label": "Au cas par cas"},
];
  return <section id="a-propos" className="relative w-full bg-white text-[#1B1A1B] pt-[80px] pb-[80px] overflow-hidden">
    <div className="w-full px-4 md:px-6 lg:px-8 xl:px-[48px] 2xl:px-[64px] flex flex-col gap-8 lg:gap-12">
      <div className="relative flex flex-col lg:flex-row items-start justify-between gap-12 lg:gap-8 w-full min-h-0 lg:min-h-[640px]">
        <motion.div initial={{ opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="flex flex-col items-start gap-[48px] w-full max-w-[500px] z-10">
          <div className="font-inter text-[#1B1A1B] text-[20px] sm:text-[22px] font-medium tracking-[-0.66px] uppercase">{tr("À PROPOS")}</div>
          <h2 className="font-bebas text-[#1B1A1B] text-[58px] sm:text-[68px] xl:text-[76px] font-normal leading-[1.05] xl:leading-[80px] tracking-[-2.5px] sm:tracking-[-3.04px] m-0">{tr("FINANCER VOS IDÉES.")}<br />{tr("INVESTIR DANS DEMAIN.")}</h2>
          <p className="font-inter text-[#1B1A1B]/70 text-[19px] sm:text-[22px] font-normal leading-[140%] m-0">{BRAND.name}{tr(" intervient comme prêteur direct, investisseur et crédit-bailleur pour accompagner les projets selon leur profil et leur éligibilité.")}</p>
          <Link href="/espace-client" aria-label={tr("Espace client")} className="flex items-center gap-[16px] px-[20px] pt-[14px] pb-[12px] bg-[#1B1A1B] hover:bg-[#FC640F] transition-colors duration-300 rounded-[12px] cursor-pointer border-none group select-none overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FC640F]">
            <span className="font-bebas text-white text-[28px] sm:text-[32px] font-normal leading-[1.15em] tracking-wide relative overflow-hidden inline-block h-[1.15em]"><span className="flex flex-col transition-transform duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1/2"><span className="block whitespace-nowrap h-[1.15em] leading-[1.15em]">{tr("ESPACE CLIENT")}</span><span className="block whitespace-nowrap h-[1.15em] leading-[1.15em]">{tr("ESPACE CLIENT")}</span></span></span>
            <Image src={rightArrowWhiteUrl} alt={tr("Flèche vers la droite")} width={26} height={26} className="w-[26px] h-[26px] shrink-0 transition-transform duration-300 group-hover:-translate-y-1" unoptimized referrerPolicy="no-referrer" />
          </Link>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }} className="w-full lg:w-[788px] h-auto lg:h-[640px] relative rounded-[28px] overflow-hidden shrink-0 self-center lg:self-start lg:mr-[24px]">
          <Image src={rightImgUrl} alt={tr("Illustration de notre approche du financement")} width={788} height={640} className="w-full h-full object-cover rounded-[28px]" unoptimized referrerPolicy="no-referrer" />
        </motion.div>
      </div>
    </div>
    <div className="relative w-full pt-4"><div className="w-full px-4 md:px-6 lg:px-8 xl:px-[48px] 2xl:px-[64px]">
      <div className="w-full relative h-[180px] sm:h-[220px] pointer-events-none">
        <motion.svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 1600 220" preserveAspectRatio="none" fill="none" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: false, amount: 0.1 }} transition={{ duration: 0.8 }} className="w-full h-full overflow-visible">
          <path d="M -300 -20 C -100 20, 100 50, 200 75 C 360 105, 440 125, 600 145 C 760 165, 840 175, 1000 185 C 1160 195, 1240 180, 1400 170 C 1520 162, 1700 140, 1900 120" stroke="#000101" strokeWidth="2" strokeOpacity="0.2" fill="none" />
          {[{ x: 200, y: 75 }, { x: 600, y: 145 }, { x: 1000, y: 185 }, { x: 1400, y: 170 }].map((p, idx) => <motion.line key={p.x} x1={p.x} y1={p.y} x2={p.x} y2="220" stroke="#000101" strokeWidth="1" strokeOpacity="0.15" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.5, delay: 0.3 + idx * 0.1 }} />)}
          {[{ x: 200, y: 75 }, { x: 600, y: 145 }, { x: 1000, y: 185 }, { x: 1400, y: 170 }].map((p, idx) => <motion.circle key={p.x} cx={p.x} cy={p.y} r="7" fill="#FC640F" stroke="#FEFEFE" strokeWidth="2" initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.4, delay: 0.2 + idx * 0.1, ease: 'backOut' }} />)}
        </motion.svg>
      </div>
      <div className="w-full relative pt-2"><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-4 w-full justify-items-center">{metricsData.map((item, idx) => <CountingMetric key={idx} prefix={item.prefix} targetNumber={item.targetNumber} decimals={item.decimals} suffix={item.suffix} label={tr(item.label)} displayValue={item.displayValue} delay={0.4 + idx * 0.1} />)}</div></div>
    </div></div>
  </section>;
}
