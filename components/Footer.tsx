'use client';
import React from 'react';
import { BrandContact, BrandWordmark } from './BrandIdentity';
import { BRAND, BRAND_COPYRIGHT_LINE } from '@/lib/brand';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
export default function Footer({ className, homeLinks = false }: { className?: string; homeLinks?: boolean }) {
  const reducedMotion = useReducedMotion();
  const sectionHref = (id: string) => `${homeLinks ? '/' : ''}#${id}`;
  return <footer id="informations" className={'w-full bg-[#1B1A1B] text-white font-inter border-t border-white/10 selection:bg-[#FC640F] selection:text-white overflow-hidden ' + (className || '')}>
    <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-white/10">
      <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-white/10 p-6 sm:p-8 lg:p-10 xl:px-[64px] flex flex-col justify-between min-h-[300px]">
        <motion.div initial={reducedMotion ? false : { opacity: 0, y: -30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6 }} className="flex items-center justify-between font-bebas text-[18px] tracking-wider uppercase mb-12 sm:mb-16 text-white/80"><span>SOLUTIONS</span><span className="w-2.5 h-2.5 bg-[#FC640F] inline-block rounded-xs" /></motion.div>
        <div className="grid grid-cols-2 gap-6 sm:gap-10 text-sm sm:text-base font-medium leading-relaxed overflow-hidden">
          <motion.div initial={reducedMotion ? false : { opacity: 0, x: homeLinks ? 0 : -40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.1 }} className="flex flex-col space-y-2 text-white/70">
            <Link href="/demande" className="inline-flex w-fit items-center gap-2 rounded-lg bg-[#FC640F] px-4 py-3 font-bebas text-[22px] leading-tight text-white hover:bg-white hover:text-[#1B1A1B] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Faire une demande <span aria-hidden="true">↗</span></Link>
            <a href={sectionHref('a-propos')} className="hover:text-[#FC640F] transition-colors">Notre approche</a><a href={sectionHref('solutions')} className="hover:text-[#FC640F] transition-colors">Nos solutions</a><a href={sectionHref('expertises')} className="hover:text-[#FC640F] transition-colors">Nos expertises</a><a href={sectionHref('simulateur')} className="hover:text-[#FC640F] transition-colors">Simuler un prêt</a>
          </motion.div>
          <motion.div initial={reducedMotion ? false : { opacity: 0, x: homeLinks ? 0 : 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.2 }} className="flex flex-col space-y-2 text-white/70">
            <a href={sectionHref('solutions')} className="hover:text-[#FC640F] transition-colors">Prêt direct</a><a href={sectionHref('solutions')} className="hover:text-[#FC640F] transition-colors">Investissement</a><a href={sectionHref('credit-bail')} className="hover:text-[#FC640F] transition-colors">Crédit-bail</a><a href={sectionHref('faq')} className="hover:text-[#FC640F] transition-colors">Éligibilité</a>
          </motion.div>
        </div>
      </div>
      <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-white/10 p-6 sm:p-8 lg:p-10 xl:px-[48px] flex flex-col justify-between min-h-[300px]">
        <motion.div initial={reducedMotion ? false : { opacity: 0, y: -30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.1 }} className="flex items-center justify-between font-bebas text-[18px] tracking-wider uppercase mb-12 sm:mb-16 text-white/80"><span>INFORMATIONS</span><span className="w-2.5 h-2.5 bg-[#FC640F] inline-block rounded-xs" /></motion.div>
        <motion.div initial={reducedMotion ? false : { opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.25 }} className="flex flex-col space-y-2 text-sm sm:text-base font-medium leading-relaxed text-white/70">
          <span>{BRAND.descriptor}</span><Link href="/mentions-legales#activites-financieres" className="hover:text-[#FC640F] transition-colors">Statut et agréments : à vérifier</Link><Link href="/conditions-utilisation" className="hover:text-[#FC640F] transition-colors">Conditions d’utilisation</Link><a href={sectionHref('faq')} className="hover:text-[#FC640F] transition-colors">Questions fréquentes</a>
        </motion.div>
      </div>
      <div className="lg:col-span-3 p-6 sm:p-8 lg:p-10 flex flex-col justify-between min-h-[300px]">
        <motion.div initial={reducedMotion ? false : { opacity: 0, y: -30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.15 }} className="flex items-center justify-between font-bebas text-[18px] tracking-wider uppercase mb-12 sm:mb-16 text-white/80"><span>{BRAND.name}</span><span className="w-2.5 h-2.5 bg-[#FC640F] inline-block rounded-xs" /></motion.div>
        <div className="flex flex-col justify-between h-full">
          <motion.div initial={reducedMotion ? false : { opacity: 0, x: homeLinks ? 0 : 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.3 }} className="flex flex-col space-y-2 text-white/70">
            <BrandContact /><a href={sectionHref('faq')} className="text-sm sm:text-base font-medium hover:text-[#FC640F] transition-colors">Autres marchés sous conditions</a>
          </motion.div>
          <motion.div initial={reducedMotion ? false : { opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.35 }} className="pt-8 text-sm sm:text-base font-medium"><span className="opacity-70 text-white/60">EN</span> <span className="opacity-30">|</span> <span className="font-bold text-[#FC640F]">FR</span></motion.div>
        </div>
      </div>
    </div>
    <div className="w-full px-4 sm:px-8 py-8 sm:py-12 md:py-16 overflow-hidden flex items-center justify-center"><motion.div initial={reducedMotion ? false : { opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.3 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] as const }} className="flex items-center justify-center max-w-full"><BrandWordmark className="text-[clamp(36px,12vw,220px)] select-none" /></motion.div></div>
    <motion.div initial={reducedMotion ? false : { opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.1 }} className="w-full border-t border-white/10 px-6 sm:px-8 md:px-[48px] xl:px-[64px] py-4 md:py-5 text-sm font-normal tracking-wider uppercase flex flex-wrap flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left text-white/50">
      <div className="normal-case">{BRAND_COPYRIGHT_LINE}</div><div><Link href="/mentions-legales" className="hover:text-white transition-colors">MENTIONS LÉGALES</Link></div><div><Link href="/conditions-utilisation" className="hover:text-white transition-colors">CONDITIONS D’UTILISATION</Link></div><div><Link href="/mentions-legales#donnees-personnelles" className="hover:text-white transition-colors">DONNÉES PERSONNELLES</Link></div><div>MAQUETTE NON CONTRACTUELLE</div>
    </motion.div>
  </footer>;
}
