'use client';

import { multilingualFormLabel as ml } from '@/lib/i18n/form-labels';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useLoanClientReady, useLoanReducedMotion } from '@/lib/use-reduced-motion';
import { AnimatedLoanAmount, LoanDisclosure } from './LoanSimulatorMotion';
import {
  calculateLoan, formatMoney, formatRate, GRACE_BANDS, MAX_AMOUNT,
  MAX_REPAYMENT_MONTHS, MIN_AMOUNT, RATE_BANDS, validateIdentity, validateLoanInput,
  type Currency,
} from '@/lib/loan';

const inputClass = 'w-full min-w-0 rounded-[12px] border border-[#1B1A1B]/15 bg-white px-4 py-3 text-[16px] text-[#1B1A1B] outline-none transition-[border-color,box-shadow,background-color] duration-200 motion-reduce:transition-none hover:border-[#1B1A1B]/35 focus:border-[#FD640F] focus:ring-2 focus:ring-[#FD640F]/20 disabled:opacity-60';
const labelClass = 'mb-2 block text-[14px] font-medium text-[#1B1A1B]';
const PAGE_SIZE = 12;
const integer = (value: number) => new Intl.NumberFormat('fr-FR').format(value);

export default function LoanSimulator() {
  const reducedMotion = useLoanReducedMotion();
  const clientReady = useLoanClientReady();
  const reveal = {
    initial: reducedMotion ? false as const : { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.12 },
    transition: { duration: reducedMotion ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] as const },
  };
  const feedbackTransition = { duration: reducedMotion ? 0 : 0.2 };
  const buttonMotion = {
    whileHover: reducedMotion ? undefined : { y: -2 },
    whileTap: reducedMotion ? undefined : { scale: 0.98 },
    transition: { duration: reducedMotion ? 0 : 0.15 },
  };
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState('25000');
  const [currency, setCurrency] = useState<Currency>('EUR');
  const [repaymentMonths, setRepaymentMonths] = useState('60');
  const [identityErrors, setIdentityErrors] = useState<{ fullName?: string; email?: string }>({});
  const [page, setPage] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const [exportStatus, setExportStatus] = useState('');
  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const durationRef = useRef<HTMLInputElement>(null);

  const loanInput = useMemo(() => ({ amount: Number(amount), repaymentMonths: Number(repaymentMonths), currency }), [amount, repaymentMonths, currency]);
  const loanError = validateLoanInput(loanInput);
  const simulation = useMemo(() => loanError ? null : calculateLoan(loanInput), [loanError, loanInput]);
  const amountError = validateLoanInput({ ...loanInput, repaymentMonths: 1 });
  const durationError = !Number.isInteger(loanInput.repaymentMonths) || loanInput.repaymentMonths < 1 || loanInput.repaymentMonths > MAX_REPAYMENT_MONTHS;
  const totalPages = simulation ? Math.ceil(simulation.rows.length / PAGE_SIZE) : 0;
  const safePage = Math.min(page, Math.max(0, totalPages - 1));
  const visibleRows = simulation?.rows.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE) ?? [];
  const money = (cents: number) => formatMoney(cents, currency);
  const clearExportMessage = () => { setExportError(''); setExportStatus(''); };

  async function downloadPdf(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearExportMessage();
    const errors = validateIdentity(fullName, email);
    setIdentityErrors(errors);
    if (errors.fullName) { fullNameRef.current?.focus(); return; }
    if (errors.email) { emailRef.current?.focus(); return; }
    if (!simulation) {
      setExportError(loanError || 'Vérifiez les paramètres de la simulation.');
      (amountError ? amountRef : durationRef).current?.focus();
      return;
    }
    setExporting(true);
    try {
      const { buildLoanPdf, loadPdfFonts } = await import('@/lib/loan-pdf');
      const fonts = await loadPdfFonts();
      const doc = buildLoanPdf(simulation, { fullName, email }, fonts);
      doc.save(BRAND.downloads.simulation);
      setExportStatus('PDF généré. Le téléchargement a été lancé dans votre navigateur.');
    } catch {
      setExportError('Le PDF n’a pas pu être généré. Vérifiez votre connexion pour charger les ressources locales, puis réessayez. Vos données ne sont pas transmises.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <MotionConfig reducedMotion="user">
    <section id="simulateur" aria-labelledby="simulateur-title" className="w-full bg-white text-[#1B1A1B] py-[80px] md:py-[96px] px-4 md:px-6 lg:px-8 xl:px-[48px] 2xl:px-[64px] font-inter">
      <motion.div {...reveal} className="mb-[48px] flex flex-col lg:flex-row justify-between items-start gap-8">
        <div>
          <p className="mb-6 text-[18px] sm:text-[22px] font-medium uppercase tracking-[-0.66px]">Simulation de prêt</p>
          <h2 id="simulateur-title" className="font-bebas text-[48px] sm:text-[60px] lg:text-[76px] font-normal leading-[1] tracking-[-2px]">VOTRE PROJET.<br />VOS MENSUALITÉS.</h2>
        </div>
        <p className="max-w-[480px] lg:pt-12 text-[18px] sm:text-[20px] leading-[140%] text-[#1B1A1B]/70">Estimez votre prêt, sa période de grâce et ses mensualités dégressives. Ajustez vos paramètres et téléchargez gratuitement votre échéancier en PDF.</p>
      </motion.div>

      <form onSubmit={downloadPdf} noValidate aria-label="Paramètres et téléchargement de la simulation">
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-6 items-start">
          <motion.div {...reveal} className="min-w-0 rounded-[20px] bg-[#F7F6F7] p-5 sm:p-8">
            <h3 className="mb-6 font-bebas text-[32px] font-normal">VOS INFORMATIONS & VOTRE PRÊT</h3>
            <fieldset disabled={!clientReady || exporting} className="min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <legend className="sr-only">Informations pour personnaliser le PDF et paramètres du prêt</legend>
              <div className="sm:col-span-2">
                <label htmlFor="loan-name" className={labelClass}>{ml('Nom et prénoms')} <span className="font-normal text-[#1B1A1B]/60">· requis pour le PDF</span></label>
                <input ref={fullNameRef} id="loan-name" name="fullName" type="text" autoComplete="name" maxLength={120} required value={fullName} onChange={event => { setFullName(event.target.value); setIdentityErrors(previous => ({ ...previous, fullName: undefined })); clearExportMessage(); }} placeholder="Vos nom et prénoms" className={inputClass} aria-invalid={!!identityErrors.fullName} aria-describedby={identityErrors.fullName ? 'loan-name-error' : undefined} />
                <AnimatePresence initial={false}>{identityErrors.fullName && <motion.p key="loan-name-error" id="loan-name-error" role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={feedbackTransition} className="mt-2 overflow-hidden text-sm text-red-700">{identityErrors.fullName}</motion.p>}</AnimatePresence>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="loan-email" className={labelClass}>{ml('Email')} <span className="font-normal text-[#1B1A1B]/60">· requis pour le PDF</span></label>
                <input ref={emailRef} id="loan-email" name="email" type="email" autoComplete="email" maxLength={254} required value={email} onChange={event => { setEmail(event.target.value); setIdentityErrors(previous => ({ ...previous, email: undefined })); clearExportMessage(); }} placeholder="vous@exemple.fr" className={inputClass} aria-invalid={!!identityErrors.email} aria-describedby={`loan-privacy${identityErrors.email ? ' loan-email-error' : ''}`} />
                <AnimatePresence initial={false}>{identityErrors.email && <motion.p key="loan-email-error" id="loan-email-error" role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={feedbackTransition} className="mt-2 overflow-hidden text-sm text-red-700">{identityErrors.email}</motion.p>}</AnimatePresence>
              </div>
              <div>
                <label htmlFor="loan-amount" className={labelClass}>{ml('Montant souhaité')}</label>
                <input ref={amountRef} id="loan-amount" name="amount" type="number" inputMode="numeric" min={MIN_AMOUNT} max={MAX_AMOUNT} step="1" required value={amount} onChange={event => { setAmount(event.target.value); setPage(0); clearExportMessage(); }} className={inputClass} aria-invalid={!!amountError} aria-describedby="loan-amount-help" />
                <p id="loan-amount-help" className={`mt-2 text-xs leading-relaxed ${amountError ? 'text-red-700' : 'text-[#1B1A1B]/60'}`}>{amountError || 'À partir de 5 000, en unités entières.'}</p>
              </div>
              <div>
                <label htmlFor="loan-currency" className={labelClass}>{ml('Devise')}</label>
                <select id="loan-currency" name="currency" value={currency} onChange={event => { setCurrency(event.target.value as Currency); setPage(0); clearExportMessage(); }} className={inputClass} aria-describedby="loan-currency-help">
                  <option value="EUR">EUR — Euro</option><option value="USD">USD — Dollar américain</option><option value="GBP">GBP — Livre sterling</option><option value="CHF">CHF — Franc suisse</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="loan-duration" className={labelClass}>{ml('Durée de remboursement')} <span className="font-normal text-[#1B1A1B]/60">· hors période de grâce</span></label>
                <div className="flex items-center gap-4">
                  <input type="range" min="1" max={MAX_REPAYMENT_MONTHS} step="1" value={durationError ? 60 : repaymentMonths} onChange={event => { setRepaymentMonths(event.target.value); setPage(0); clearExportMessage(); }} aria-label="Durée de remboursement hors grâce en mois" className="min-w-0 flex-1 accent-[#FD640F] cursor-pointer transition-shadow duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FD640F]" />
                  <div className="flex items-center gap-2"><input ref={durationRef} id="loan-duration" name="repaymentMonths" type="number" min="1" max={MAX_REPAYMENT_MONTHS} step="1" required value={repaymentMonths} onChange={event => { setRepaymentMonths(event.target.value); setPage(0); clearExportMessage(); }} className={`${inputClass} max-w-[100px]`} aria-invalid={durationError} aria-describedby="loan-duration-help" /><span className="text-sm">mois</span></div>
                </div>
                <p id="loan-duration-help" className={`mt-2 text-xs leading-relaxed ${durationError ? 'text-red-700' : 'text-[#1B1A1B]/60'}`}>De 1 à 360 mois hors grâce. Limite de calcul du simulateur, sans garantie de durée accordée.</p>
              </div>
              <div>
                <label htmlFor="loan-rate" className={labelClass}>{ml('Taux nominal annuel')}</label>
                <motion.input key={`rate-${simulation?.annualRatePercent ?? 'invalid'}`} initial={reducedMotion ? false : { backgroundColor: '#fff0e7' }} animate={{ backgroundColor: '#ffffff' }} transition={{ duration: reducedMotion ? 0 : 0.65 }} id="loan-rate" readOnly value={simulation ? formatRate(simulation.annualRatePercent) : '—'} className={`${inputClass} font-semibold`} aria-describedby="loan-method" />
              </div>
              <div>
                <label htmlFor="loan-grace" className={labelClass}>{ml('Période de grâce automatique')}</label>
                <motion.input key={`grace-${simulation?.graceMonths ?? 'invalid'}`} initial={reducedMotion ? false : { backgroundColor: '#fff0e7' }} animate={{ backgroundColor: '#ffffff' }} transition={{ duration: reducedMotion ? 0 : 0.65 }} id="loan-grace" readOnly value={simulation ? `${simulation.graceMonths} mois` : '—'} className={`${inputClass} font-semibold`} aria-describedby="loan-grace-help" />
              </div>
            </fieldset>
            <p id="loan-grace-help" className="mt-5 text-sm leading-relaxed text-[#1B1A1B]/70">Pendant la grâce : <strong className="text-[#1B1A1B]">aucune mensualité, aucun intérêt</strong>. Le capital reste inchangé. Jusqu’à 24 mois, avec une exception à 36 mois au-delà de 10 000 000.</p>
            <p id="loan-currency-help" className="mt-3 text-xs leading-relaxed text-[#1B1A1B]/60">Les seuils du barème s’appliquent au montant dans la devise sélectionnée, sans conversion de change. Les devises proposées ne préjugent pas de la disponibilité d’un prêt.</p>
          </motion.div>

          <motion.div {...reveal} className="min-w-0 rounded-[20px] bg-[#1B1A1B] text-white p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-8"><h3 className="font-bebas text-[32px] font-normal">VOTRE ESTIMATION</h3><span className="rounded-full bg-white/10 px-3 py-1 text-xs uppercase tracking-wide text-white/75">Indicative</span></div>
            <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{simulation ? `Simulation recalculée : taux annuel ${formatRate(simulation.annualRatePercent)}, grâce de ${simulation.graceMonths} mois, première mensualité après grâce de ${money(simulation.firstPaymentCents)}.` : 'Vérifiez le montant et la durée pour calculer votre simulation.'}</div>
            {simulation ? <>
              <p className="text-sm text-white/65">Première mensualité après grâce · mois {simulation.graceMonths + 1}</p>
              <p className="mt-2 font-bebas text-[44px] sm:text-[56px] leading-tight text-[#FD640F] break-words"><AnimatedLoanAmount cents={simulation.firstPaymentCents} currency={currency} /></p>
              <p className="mt-2 text-sm text-white/65">puis dégressive jusqu’à <AnimatedLoanAmount cents={simulation.lastPaymentCents} currency={currency} /></p>
              <dl className="mt-8 divide-y divide-white/15 text-sm sm:text-base">
                {[
                  ['Montant emprunté', <AnimatedLoanAmount key="principal" cents={simulation.amountCents} currency={currency} />],
                  ['Intérêts totaux', <AnimatedLoanAmount key="interest" cents={simulation.totalInterestCents} currency={currency} />],
                  ['Total à rembourser', <AnimatedLoanAmount key="total" cents={simulation.totalRepaymentCents} currency={currency} />],
                  ['Grâce sans intérêts', `${simulation.graceMonths} mois`],
                  ['Remboursement après grâce', `${simulation.repaymentMonths} mois`],
                  ['Durée totale, grâce comprise', `${simulation.totalMonths} mois`],
                ].map(([label, value]) => <div key={String(label)} className="flex flex-wrap justify-between gap-2 py-4"><dt className="text-white/65">{label}</dt><dd className="font-medium break-words">{value}</dd></div>)}
              </dl>
            </> : <p role="status" className="py-8 text-white/75">{loanError} Les résultats et le PDF seront disponibles dès que ces paramètres seront valides.</p>}
            <p id="loan-method" className="mt-5 text-xs leading-relaxed text-white/65">Capital amorti constant à un centime près ; intérêts calculés sur le capital restant dû, au taux annuel divisé par 12. Frais, assurance et garanties non inclus. Le taux affiché n’est pas un TAEG.</p>
            <motion.button {...(!clientReady || exporting || !simulation ? {} : buttonMotion)} type="submit" disabled={!clientReady || exporting || !simulation} aria-busy={exporting} className="mt-6 w-full inline-flex items-center justify-center gap-3 rounded-[8px] bg-[#FD640F] hover:bg-[#e85608] px-5 py-4 text-white font-bebas text-[26px] leading-none transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              <span>{exporting ? 'GÉNÉRATION DU PDF…' : 'TÉLÉCHARGER MON PDF'}</span>
              {exporting ? <motion.svg key="loading" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" animate={{ rotate: reducedMotion ? 0 : 360 }} transition={{ duration: reducedMotion ? 0 : 1, repeat: reducedMotion ? 0 : Infinity, ease: 'linear' }}><circle cx="12" cy="12" r="9" opacity="0.25" /><path d="M12 3a9 9 0 0 1 9 9" strokeLinecap="round" /></motion.svg> : <motion.svg key={exportStatus ? 'success' : 'download'} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" initial={reducedMotion ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={feedbackTransition}>{exportStatus ? <path d="m5 12 4 4L19 6" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />}</motion.svg>}
            </motion.button>
            <p id="loan-privacy" className="mt-4 text-xs leading-relaxed text-white/65">Nom et email servent uniquement à personnaliser le PDF. Aucun envoi par email, aucune transmission ni conservation par le site. Le document est généré dans votre navigateur.</p>
            <div className="mt-6 border-t border-white/15 pt-5">
              <p className="mb-3 text-sm text-white/75">Prêt à préparer votre dossier ?</p>
              <Link href="/demande" className="flex w-full items-center justify-center gap-3 rounded-[8px] border border-white/40 bg-white px-5 py-3 text-center font-bebas text-[24px] leading-tight text-[#1B1A1B] hover:bg-[#FD640F] hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Faire une demande <span aria-hidden="true">↗</span></Link>
              <p className="mt-3 text-xs leading-relaxed text-white/65">Formulaire confidentiel, sans sauvegarde. Les paramètres seront à renseigner sur la page de demande.</p>
            </div>
            <AnimatePresence initial={false}>{exportError && <motion.p key="pdf-error" role="alert" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={feedbackTransition} className="mt-4 text-sm text-orange-200">{exportError}</motion.p>}</AnimatePresence>
            <p role="status" aria-live="polite" className="mt-3 text-sm text-white/80"><AnimatePresence initial={false}>{exportStatus && <motion.span key="pdf-success" className="block" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={feedbackTransition}>{exportStatus}</motion.span>}</AnimatePresence></p>
          </motion.div>
        </div>
      </form>

      <LoanDisclosure defaultOpen title="TABLEAU D’AMORTISSEMENT DÉGRESSIF" className="mt-6 rounded-[20px] border border-[#1B1A1B]/15 p-5 sm:p-8" summaryClassName="cursor-pointer font-bebas text-[28px] sm:text-[32px] focus-visible:outline-[#FD640F]">
        <p className="mt-3 text-sm leading-relaxed text-[#1B1A1B]/65">L’échéancier inclut les mois de grâce à zéro. Les mois sont relatifs au début du prêt, sans date de prélèvement fixée. Le PDF contient toutes les échéances, quelle que soit la page affichée.</p>
        {simulation ? <>
          <div className="mt-6 w-full overflow-x-auto rounded-[12px] border border-[#1B1A1B]/10 focus-visible:outline-[#FD640F]" role="region" aria-label="Échéancier, défilement horizontal si nécessaire" tabIndex={0}>
            <table className="w-full min-w-[800px] border-collapse text-right text-sm">
              <caption className="sr-only">Échéancier de {simulation.totalMonths} mois en {currency}, dont {simulation.graceMonths} mois de grâce sans intérêts. Page {safePage + 1} sur {totalPages}.</caption>
              <thead className="bg-[#1B1A1B] text-white"><tr>{['Mois', 'Phase', 'Capital début', 'Capital amorti', 'Intérêts', 'Mensualité', 'Capital restant'].map(label => <th key={label} scope="col" className="px-4 py-4 font-medium whitespace-nowrap">{label}</th>)}</tr></thead>
              <motion.tbody key={`${safePage}-${currency}`} initial={reducedMotion ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={feedbackTransition}>{visibleRows.map(row => <tr key={row.month} className={row.phase === 'grace' ? 'border-t border-[#1B1A1B]/5 bg-[#FD640F]/5' : 'border-t border-[#1B1A1B]/5 even:bg-[#F7F6F7]'}><th scope="row" className="px-4 py-3 font-medium">{row.month}</th><td className="px-4 py-3 whitespace-nowrap">{row.phase === 'grace' ? 'Grâce' : 'Remboursement'}</td>{[row.openingBalanceCents, row.principalCents, row.interestCents, row.paymentCents, row.closingBalanceCents].map((value, index) => <td key={index} className={`px-4 py-3 whitespace-nowrap tabular-nums ${index === 3 ? 'font-semibold' : ''}`}>{money(value)}</td>)}</tr>)}</motion.tbody>
              <tfoot className="border-t border-[#1B1A1B]/15 bg-[#F7F6F7] font-semibold"><tr><th scope="row" colSpan={3} className="px-4 py-4 text-left">Totaux · échéancier complet</th><td className="px-4 py-4 whitespace-nowrap">{money(simulation.amountCents)}</td><td className="px-4 py-4 whitespace-nowrap">{money(simulation.totalInterestCents)}</td><td className="px-4 py-4 whitespace-nowrap">{money(simulation.totalRepaymentCents)}</td><td className="px-4 py-4 whitespace-nowrap">{money(0)}</td></tr></tfoot>
            </table>
          </div>
          <nav aria-label="Pagination du tableau d’amortissement" className="mt-5 flex flex-wrap items-center justify-between gap-4 text-sm">
            <p aria-live="polite">Mois {safePage * PAGE_SIZE + 1} à {Math.min((safePage + 1) * PAGE_SIZE, simulation.totalMonths)} sur {simulation.totalMonths} · Page {safePage + 1}/{totalPages}</p>
            <div className="flex gap-2">
              <motion.button {...(safePage === 0 ? {} : buttonMotion)} type="button" disabled={safePage === 0} onClick={() => setPage(safePage - 1)} className="rounded-lg border border-[#1B1A1B]/20 px-4 py-2 cursor-pointer hover:border-[#FD640F] disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-[#FD640F]">Précédent</motion.button>
              <motion.button {...(safePage >= totalPages - 1 ? {} : buttonMotion)} type="button" disabled={safePage >= totalPages - 1} onClick={() => setPage(safePage + 1)} className="rounded-lg border border-[#1B1A1B]/20 px-4 py-2 cursor-pointer hover:border-[#FD640F] disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-[#FD640F]">Suivant</motion.button>
            </div>
          </nav>
        </> : <p className="mt-5 text-sm text-[#1B1A1B]/65">Renseignez un montant et une durée valides pour afficher l’échéancier.</p>}
      </LoanDisclosure>

      <LoanDisclosure title="CONSULTER LES BARÈMES ET LES HYPOTHÈSES" className="mt-6 rounded-[20px] bg-[#F7F6F7] p-5 sm:p-8" summaryClassName="cursor-pointer font-bebas text-[26px] focus-visible:outline-[#FD640F]">
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
          <div><h3 className="mb-3 font-semibold">Taux nominaux annuels de simulation</h3><ul className="divide-y divide-[#1B1A1B]/10">{RATE_BANDS.map((band, index) => <li key={index} className="flex justify-between flex-wrap gap-2 py-3"><span>{index === 0 ? '5 000' : integer(RATE_BANDS[index - 1].upTo + 1)}{band.upTo === Infinity ? ' et plus' : ` à ${integer(band.upTo)}`}</span><strong>{formatRate(band.annualRateBps / 100)}</strong></li>)}</ul></div>
          <div><h3 className="mb-3 font-semibold">Grâce automatique, sans intérêts</h3><ul className="divide-y divide-[#1B1A1B]/10">{GRACE_BANDS.map((band, index) => <li key={index} className="flex justify-between flex-wrap gap-2 py-3"><span>{index === 0 ? '5 000' : integer(GRACE_BANDS[index - 1].upTo + 1)}{band.upTo === Infinity ? ' et plus' : ` à ${integer(band.upTo)}`}</span><strong>{band.months} mois</strong></li>)}</ul></div>
        </div>
        <p className="mt-5 text-xs leading-relaxed text-[#1B1A1B]/65">Taux fixes pendant le remboursement simulé. Montants en unités entières de la devise choisie, sans conversion. La grâce s’ajoute à la durée de remboursement. Les calculs sont arrondis au centime ; les éventuels centimes de capital sont répartis sur les premières échéances. Plafond technique de montant : 1 000 000 000 000, sans valeur d’éligibilité commerciale.</p>
      </LoanDisclosure>
      <p className="mt-6 max-w-[1100px] text-xs sm:text-sm leading-relaxed text-[#1B1A1B]/65">Simulation indicative, non contractuelle et sans accord de prêt. Les conditions réelles dépendent de l’étude du dossier et du cadre applicable. Les frais et l’assurance ne sont pas inclus dans le total affiché. <strong className="font-semibold text-[#1B1A1B]">Un crédit vous engage et doit être remboursé. Vérifiez vos capacités de remboursement avant de vous engager.</strong></p>
    </section>
    </MotionConfig>
  );
}
