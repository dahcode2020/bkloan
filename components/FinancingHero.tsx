'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useInView } from 'framer-motion';
import { useLoanClientReady, useLoanReducedMotion } from '@/lib/use-reduced-motion';

/** A locally rendered camera move over an AI-generated illustration, not live footage. */
export default function FinancingHero() {
  const container = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const visible = useInView(container, { amount: 0.05 });
  const ready = useLoanClientReady();
  const reducedMotion = useLoanReducedMotion();
  const [intent, setIntent] = useState<'auto' | 'playing' | 'paused'>('auto');
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const shouldLoad = ready && !failed && (!reducedMotion || intent !== 'auto');
  const shouldPlay = shouldLoad && intent !== 'paused' && (!reducedMotion || intent === 'playing');

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    function syncPlayback() {
      if (!element) return;
      if (shouldPlay && visible && document.visibilityState === 'visible') {
        // Autoplay can be blocked. The poster stays visible and the play control remains usable.
        void element.play().catch(() => setPlaying(false));
      } else element.pause();
    }
    syncPlayback();
    document.addEventListener('visibilitychange', syncPlayback);
    return () => { document.removeEventListener('visibilitychange', syncPlayback); element.pause(); };
  }, [shouldLoad, shouldPlay, visible, intent]);

  function togglePlayback() {
    if (playing) {
      setIntent('paused');
      video.current?.pause();
    } else {
      setIntent('playing');
      // Retry directly in the user gesture when the video is already mounted.
      void video.current?.play().catch(() => setPlaying(false));
    }
  }

  return <div ref={container} data-testid="financing-hero" className="relative isolate w-full min-h-[600px] sm:min-h-[620px] lg:min-h-[640px] p-5 sm:p-8 lg:p-10 rounded-[28px] overflow-hidden flex flex-col justify-between gap-16 border border-white/10 shadow-2xl bg-[#1B1A1B]">
    <Image src="/media/financing-workspace.jpg" alt="Illustration générée : des entrepreneurs et une conseillère étudient un dossier de financement dans un bureau contemporain." fill priority sizes="100vw" unoptimized className="absolute inset-0 -z-20 h-full w-full object-cover object-[50%_35%]" />
    {shouldLoad && <video ref={video} src="/media/financing-workspace.mp4" poster="/media/financing-workspace.jpg" loop muted playsInline preload="metadata" aria-hidden="true" tabIndex={-1} onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => { setFailed(true); setPlaying(false); }} className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_35%]" />}
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-black/60 via-black/10 to-black/20" />
    <div className="flex flex-wrap items-start justify-between gap-3">
      <span aria-label="Illustration générée et animée" title="Scène de travail fictive : image générée avec mouvement de caméra, ne représentant pas une équipe réelle de Capitala." className="rounded-full border border-white/20 bg-black/40 px-3 py-2 font-inter text-[11px] sm:text-xs text-white/90 backdrop-blur-md">Visuel généré · animé</span>
      <button type="button" disabled={!ready || failed} onClick={togglePlayback} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/30 bg-black/40 px-4 py-2 font-inter text-xs text-white backdrop-blur-md hover:bg-black/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:opacity-60" aria-label={failed ? 'Animation indisponible — image affichée' : playing ? 'Mettre l’animation en pause' : 'Lire l’animation'}>
        <span aria-hidden="true">{playing ? 'Ⅱ' : '▷'}</span>{failed ? 'Image fixe' : playing ? 'Pause' : 'Lire l’animation'}
      </button>
    </div>
    <div className="relative w-full rounded-[20px] border border-white/20 bg-[#1B1A1B]/55 p-5 pt-7 sm:p-8 lg:p-10 backdrop-blur-md shadow-lg">
      <span className="absolute -top-[14px] left-5 sm:left-8 rounded-full bg-white px-4 py-1 font-inter text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#1B1A1B]">Financement</span>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 lg:gap-12">
        <div className="max-w-[920px]">
          <h2 className="font-bebas text-[42px] sm:text-[52px] lg:text-[64px] font-normal uppercase leading-[1.02] tracking-[-1.5px] sm:tracking-[-2.5px] text-white m-0">Un financement pensé<br className="hidden sm:block" /> pour votre projet.</h2>
          <p className="mt-4 max-w-[720px] font-inter text-[17px] sm:text-[19px] lg:text-[22px] leading-[140%] text-white/85">En France, en Europe et au-delà, chaque demande fait l’objet d’une étude selon les conditions et règles locales.</p>
        </div>
        <Link href="/demande" aria-label="Faire une demande pour votre projet" className="flex h-[64px] w-[64px] lg:h-[76px] lg:w-[76px] shrink-0 items-center justify-center rounded-full bg-white text-[#1B1A1B] shadow-md hover:bg-[#FD640F] hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
          <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 19 19 5M5 5h14v14" /></svg>
        </Link>
      </div>
    </div>
  </div>;
}
