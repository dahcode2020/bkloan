'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import { useEffect, useRef, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { motion, useInView, useMotionValue } from 'framer-motion';
import { portalScrollProgress, PORTAL_MOTION_QUERY } from '@/lib/portal-motion';

export function usePortalMedia(query: string) {
  return useSyncExternalStore(
    callback => {
      const media = window.matchMedia(query);
      media.addEventListener('change', callback);
      return () => media.removeEventListener('change', callback);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** MotionValues update transforms without rendering the React tree on every scroll. */
export function useVerticalProgress(ref: RefObject<HTMLElement | null>, enabled: boolean, passThrough = false) {
  const progress = useMotionValue(0);
  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const element = ref.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      progress.set(portalScrollProgress(rect.top, rect.height, window.innerHeight, passThrough));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    if (ref.current) observer.observe(ref.current);
    observer.observe(document.body);
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    let disposed = false;
    document.fonts.ready.then(() => { if (!disposed) schedule(); });
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [ref, enabled, passThrough, progress]);
  return progress;
}

export function VerticalReveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {

  const ref = useRef<HTMLDivElement>(null);
  const enabled = usePortalMedia(PORTAL_MOTION_QUERY);
  const visible = useInView(ref, { once: true, margin: '0px 0px -30px 0px' });
  // Server rendering / JS disabled: content remains visible in its natural flow.
  return <motion.div ref={ref} className={className} initial={false}
    animate={enabled && !visible ? { y: 64, opacity: 0 } : { y: 0, opacity: 1 }}
    transition={{ duration: enabled ? 0.85 : 0, delay: enabled && visible ? delay : 0, ease: [0.16, 1, 0.3, 1] }}>
    {children}
  </motion.div>;
}

export function MaskedHeading({ lines, className = '' }: { lines: string[]; className?: string }) {
 const { t: tr } = useI18n();
  return <h1 className={`portal-heading portal-masked-heading ${className}`}>
    {lines.map((line, index) => <span key={line} className="portal-line-mask"><span className="portal-line-enter" style={{ animationDelay: `${100 + index * 130}ms` }}>{tr(line)}</span></span>)}
  </h1>;
}
