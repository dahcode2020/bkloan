'use client';
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
export default function Footer({ className }: { className?: string }) {
  const brandLogoUrl = 'https://cdn.jiro.build/Capitala/All%20SVG/Capitala%20brand%20logo.svg';
  return <footer id="informations" className={'w-full bg-[#1B1A1B] text-white font-inter border-t border-white/10 selection:bg-[#FC640F] selection:text-white overflow-hidden ' + (className || '')}>
    <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-white/10">
      <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-white/10 p-6 sm:p-8 lg:p-10 xl:px-[64px] flex flex-col justify-between min-h-[300px]">
        <motion.div initial={{ opacity: 0, y: -30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6 }} className="flex items-center justify-between font-bebas text-[18px] tracking-wider uppercase mb-12 sm:mb-16 text-white/80"><span>SOLUTIONS</span><span className="w-2.5 h-2.5 bg-[#FC640F] inline-block rounded-xs" /></motion.div>
        <div className="grid grid-cols-2 gap-6 sm:gap-10 text-sm sm:text-base font-medium leading-relaxed overflow-hidden">
          <motion.div initial={{ opacity: 0, x: -40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.1 }} className="flex flex-col space-y-2 text-white/70">
            <Link href="/demande" className="inline-flex w-fit items-center gap-2 rounded-lg bg-[#FC640F] px-4 py-3 font-bebas text-[22px] leading-tight text-white hover:bg-white hover:text-[#1B1A1B] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Faire une demande <span aria-hidden="true">↗</span></Link>
            <a href="#a-propos" className="hover:text-[#FC640F] transition-colors">Notre approche</a><a href="#solutions" className="hover:text-[#FC640F] transition-colors">Nos solutions</a><a href="#expertises" className="hover:text-[#FC640F] transition-colors">Nos expertises</a><a href="#simulateur" className="hover:text-[#FC640F] transition-colors">Simuler un prêt</a>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.2 }} className="flex flex-col space-y-2 text-white/70">
            <a href="#solutions" className="hover:text-[#FC640F] transition-colors">Prêt direct</a><a href="#solutions" className="hover:text-[#FC640F] transition-colors">Investissement</a><a href="#credit-bail" className="hover:text-[#FC640F] transition-colors">Crédit-bail</a><a href="#faq" className="hover:text-[#FC640F] transition-colors">Éligibilité</a>
          </motion.div>
        </div>
      </div>
      <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-white/10 p-6 sm:p-8 lg:p-10 xl:px-[48px] flex flex-col justify-between min-h-[300px]">
        <motion.div initial={{ opacity: 0, y: -30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.1 }} className="flex items-center justify-between font-bebas text-[18px] tracking-wider uppercase mb-12 sm:mb-16 text-white/80"><span>INFORMATIONS</span><span className="w-2.5 h-2.5 bg-[#FC640F] inline-block rounded-xs" /></motion.div>
        <motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.25 }} className="flex flex-col space-y-2 text-sm sm:text-base font-medium leading-relaxed text-white/70">
          <a href="#informations" className="hover:text-[#FC640F] transition-colors">Identité légale : à compléter</a><a href="#informations" className="hover:text-[#FC640F] transition-colors">Statut et agréments : à vérifier</a><a href="#faq" className="hover:text-[#FC640F] transition-colors">Conditions et risques</a><a href="#faq" className="hover:text-[#FC640F] transition-colors">Questions fréquentes</a>
        </motion.div>
      </div>
      <div className="lg:col-span-3 p-6 sm:p-8 lg:p-10 flex flex-col justify-between min-h-[300px]">
        <motion.div initial={{ opacity: 0, y: -30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.15 }} className="flex items-center justify-between font-bebas text-[18px] tracking-wider uppercase mb-12 sm:mb-16 text-white/80"><span>CAPITALA</span><span className="w-2.5 h-2.5 bg-[#FC640F] inline-block rounded-xs" /></motion.div>
        <div className="flex flex-col justify-between h-full">
          <motion.div initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.3 }} className="flex flex-col space-y-2 text-white/70">
            <a href="#a-propos" className="text-sm sm:text-base font-medium hover:text-[#FC640F] transition-colors">France · Europe</a><a href="#faq" className="text-sm sm:text-base font-medium hover:text-[#FC640F] transition-colors">Autres marchés sous conditions</a>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.35 }} className="pt-8 text-sm sm:text-base font-medium"><span className="opacity-70 text-white/60">EN</span> <span className="opacity-30">|</span> <span className="font-bold text-[#FC640F]">FR</span></motion.div>
        </div>
      </div>
    </div>
    <div className="w-full px-4 sm:px-8 py-8 sm:py-12 md:py-16 overflow-hidden flex items-center justify-center"><motion.div initial={{ opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.3 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] as const }} className="flex items-center justify-center max-w-full"><Image src={brandLogoUrl} alt="Capitala" width={1600} height={500} className="w-auto h-[100px] sm:h-[160px] md:h-[240px] lg:h-[320px] xl:h-[420px] 2xl:h-[500px] object-contain select-none max-w-full" unoptimized referrerPolicy="no-referrer" /></motion.div></div>
    <motion.div initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.1 }} className="w-full border-t border-white/10 px-6 sm:px-8 md:px-[48px] xl:px-[64px] py-4 md:py-5 text-sm font-normal tracking-wider uppercase flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left text-white/50">
      <div>©2026 CAPITALA</div><div><a href="#informations" className="hover:text-white transition-colors">MENTIONS LÉGALES À COMPLÉTER</a></div><div><a href="#informations" className="hover:text-white transition-colors">CONFIDENTIALITÉ À COMPLÉTER</a></div><div>MAQUETTE NON CONTRACTUELLE</div>
    </motion.div>
  </footer>;
}
