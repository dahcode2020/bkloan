'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { useInView } from 'framer-motion';
import { useLoanClientReady, useLoanReducedMotion } from '@/lib/use-reduced-motion';
import { CAROUSEL_INTERVAL_MS, FINANCING_SLIDES, nextSlide } from '@/lib/financing-slides';

export default function FinancingHero() {
 const { t: tr } = useI18n();
  const container = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ x: number; y: number } | null>(null);
  const visible = useInView(container, { amount: 0.1 });
  const ready = useLoanClientReady();
  const reducedMotion = useLoanReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [failed, setFailed] = useState<number[]>([]);
  const autoEnabled = ready && !paused && !reducedMotion;
  const autoRunning = autoEnabled && visible && pageVisible && !hovered && !focused;
  const slide = FINANCING_SLIDES[active];

  useEffect(() => {
    const sync = () => setPageVisible(document.visibilityState === 'visible');
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
  useEffect(() => {
    if (!autoRunning) return;
    const timer = window.setTimeout(() => setActive(index => nextSlide(index)), CAROUSEL_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [autoRunning, active]);

  function navigate(index: number) { setActive(index); setPaused(true); }
  function startGesture(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' || (event.target as HTMLElement).closest('a, button')) return;
    gesture.current = { x: event.clientX, y: event.clientY };
  }
  function endGesture(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    gesture.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) navigate(nextSlide(active, dx < 0 ? 1 : -1));
  }
  const controlClass = 'inline-flex h-11 min-w-[44px] items-center justify-center rounded-full border border-white/40 bg-black/30 text-white backdrop-blur-md transition-colors hover:bg-white hover:text-[#1B1A1B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:opacity-40';

  return <div ref={container} data-testid="financing-hero" role="region" aria-roledescription={tr("carrousel")} aria-label={tr("Nos solutions de financement en images")} tabIndex={0}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}
    onKeyDown={event => {
      if (!ready) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); navigate(nextSlide(active, event.key === 'ArrowRight' ? 1 : -1)); }
    }}
    onPointerDown={startGesture} onPointerUp={endGesture} onPointerCancel={() => { gesture.current = null; }}
    className="relative isolate w-full h-[90svh] min-h-[640px] sm:min-h-[680px] lg:min-h-[640px] rounded-[28px] overflow-hidden bg-[#1B1A1B] shadow-2xl touch-pan-y focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
    {FINANCING_SLIDES.map((item, index) => <div key={item.src} role="group" aria-roledescription={tr("diapositive")} aria-label={tr(`${index + 1} sur ${FINANCING_SLIDES.length} — ${tr(item.category)}`)} aria-hidden={index !== active} className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${index === active ? 'opacity-100 z-0' : 'opacity-0 -z-10 pointer-events-none'}`}>
      <Image src={failed.includes(index) ? FINANCING_SLIDES[0].src : item.src} alt={tr(failed.includes(index) ? FINANCING_SLIDES[0].alt : item.alt)} fill priority={index === 0} sizes="100vw" unoptimized draggable={false} style={{ objectPosition: item.position }} onError={() => setFailed(previous => previous.includes(index) ? previous : [...previous, index])} className="h-full w-full object-cover select-none" />
    </div>)}
    <div aria-hidden="true" className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-t from-black/90 via-transparent to-black/30" />
    <div className="absolute top-5 left-5 right-5 sm:top-8 sm:left-8 sm:right-8 z-20 flex flex-wrap items-center justify-between gap-3">
      <span title={tr(`Scènes fictives générées par IA, ne représentant pas une équipe réelle de ${BRAND.name}.`)} className="rounded-full border border-white/20 bg-black/30 px-3 py-2 font-inter text-[11px] sm:text-xs text-white/90 backdrop-blur-md">{tr("Visuels générés · Illustrations")}</span>
      <button type="button" disabled={!ready || reducedMotion} onClick={() => {
        if (paused) { setPaused(false); setHovered(false); setFocused(false); }
        else setPaused(true);
      }} aria-label={tr(reducedMotion ? 'Défilement automatique désactivé — animations réduites' : paused ? 'Activer le défilement automatique' : 'Mettre le carrousel en pause')} className={`${controlClass} gap-2 px-4 font-inter text-xs`}><span aria-hidden="true">{tr(paused || reducedMotion ? '▷' : 'Ⅱ')}</span>{tr(reducedMotion ? 'Mode manuel' : paused ? 'Lecture auto' : 'Pause')}</button>
    </div>
    <div className="absolute bottom-0 left-0 right-0 z-20 p-5 pb-6 sm:p-8 lg:p-10 xl:p-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 lg:gap-12">
        <div className="max-w-[820px]" aria-live={autoEnabled ? 'off' : 'polite'} aria-atomic="true">
          <p className="mb-3 font-inter text-xs sm:text-sm font-medium uppercase tracking-wider text-white/85">{tr(slide.category)}</p>
          <h2 className="font-bebas text-[40px] sm:text-[52px] lg:text-[64px] uppercase font-normal leading-[1.02] tracking-[-1.5px] sm:tracking-[-2.5px] text-white">{tr(slide.title)}</h2>
          <p className="mt-3 max-w-[680px] font-inter text-[15px] sm:text-[17px] lg:text-[19px] leading-[140%] text-white/85">{tr(slide.description)}</p>
        </div>
        <Link href="/demande" aria-label={tr("Faire une demande pour votre projet")} className="inline-flex w-fit shrink-0 items-center gap-3 rounded-full bg-white px-5 py-3 font-bebas text-[22px] text-[#1B1A1B] transition-colors hover:bg-[#FD640F] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">{tr("Faire une demande ")}<span aria-hidden="true">↗</span></Link>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/25 pt-4">
        <div className="flex items-center gap-1" role="group" aria-label={tr("Choisir une photo")}>{FINANCING_SLIDES.map((item, index) => <button key={item.src} type="button" disabled={!ready} onClick={() => navigate(index)} aria-label={tr(`Afficher la photo ${index + 1} : ${tr(item.category)}`)} aria-current={index === active ? 'true' : undefined} className="flex h-11 min-w-[44px] items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"><span aria-hidden="true" className={`block h-[3px] rounded-full transition-all motion-reduce:transition-none ${index === active ? 'w-10 bg-white' : 'w-5 bg-white/45'}`} /></button>)}</div>
        <div className="flex items-center gap-3"><span aria-hidden="true" className="font-inter text-xs tracking-wider text-white/80">0{active + 1} / 0{FINANCING_SLIDES.length}</span><button type="button" disabled={!ready} onClick={() => navigate(nextSlide(active, -1))} aria-label={tr("Photo précédente")} className={controlClass}><Arrow left /></button><button type="button" disabled={!ready} onClick={() => navigate(nextSlide(active))} aria-label={tr("Photo suivante")} className={controlClass}><Arrow /></button></div>
      </div>
    </div>
  </div>;
}
function Arrow({ left = false }: { left?: boolean }) {

  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={left ? 'rotate-180' : ''}><path d="M5 12h14m-6-6 6 6-6 6" /></svg>;
}
