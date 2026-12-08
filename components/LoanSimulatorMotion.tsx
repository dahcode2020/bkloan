'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, animate, motion } from 'framer-motion';
import { useLoanReducedMotion } from '@/lib/use-reduced-motion';
import { formatMoney, type Currency } from '@/lib/loan';

/** Only the displayed copy animates. Calculations, the PDF and assistive text use exact cents. */
export function AnimatedLoanAmount({ cents, currency }: { cents: number; currency: Currency }) {
 const { t: tr, intlLocale } = useI18n();
  const reducedMotion = useLoanReducedMotion();
  const displayedValue = useRef(cents);
  const output = useRef<HTMLSpanElement>(null);
  const previousCurrency = useRef(currency);

  useEffect(() => {
    const setDisplay = (value: number) => {
      displayedValue.current = value;
      if (output.current) output.current.textContent = formatMoney(Math.round(value), currency, intlLocale);
    };
    if (reducedMotion || previousCurrency.current !== currency) {
      previousCurrency.current = currency;
      setDisplay(cents);
      return;
    }
    const controls = animate(displayedValue.current, cents, {
      duration: 0.4,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: setDisplay,
      onComplete: () => setDisplay(cents),
    });
    // Rapid edits always retarget from the current value, without overlapping animations.
    return () => controls.stop();
  }, [cents, currency, reducedMotion, intlLocale]);

  return <>
    <span ref={output} aria-hidden="true" className="tabular-nums">{tr(formatMoney(displayedValue.current, currency, intlLocale))}</span>
    <span className="sr-only">{tr(formatMoney(cents, currency, intlLocale))}</span>
  </>;
}

/** Button-based disclosure keeps keyboard/ARIA semantics while allowing the closing animation. */
export function LoanDisclosure({ title, defaultOpen = false, className, summaryClassName, children }: {
  title: string;
  defaultOpen?: boolean;
  className: string;
  summaryClassName: string;
  children: ReactNode;
}) {
 const { t: tr } = useI18n();
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const reducedMotion = useLoanReducedMotion();
  return <div className={className}>
    <button id={`${id}-trigger`} type="button" aria-expanded={open} aria-controls={`${id}-panel`} onClick={() => setOpen(value => !value)} className={`flex w-full items-center gap-3 text-left ${summaryClassName}`}>
      <motion.svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true" className="shrink-0" initial={false} animate={{ rotate: open ? 90 : 0 }} transition={{ duration: reducedMotion ? 0 : 0.2 }}><path d="M4 1 12 7 4 13Z" /></motion.svg>
      <span>{tr(title)}</span>
    </button>
    <div id={`${id}-panel`} role="region" aria-labelledby={`${id}-trigger`} inert={!open}>
      <AnimatePresence initial={false}>
        {open && <motion.div key="content" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
          {children}
        </motion.div>}
      </AnimatePresence>
    </div>
  </div>;
}
