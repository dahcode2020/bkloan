// Pure, browser/server-independent loan calculations. All money is stored in cents.
export const CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF'] as const;
export type Currency = (typeof CURRENCIES)[number];
export const MIN_AMOUNT = 5_000;
// Technical bounds keep integer-cent arithmetic exact and the exported schedule manageable.
export const MAX_AMOUNT = 1_000_000_000_000;
export const MAX_REPAYMENT_MONTHS = 360;
export const RATE_BANDS = [
  { upTo: 50_000, annualRateBps: 300 },
  { upTo: 300_000, annualRateBps: 250 },
  { upTo: 1_000_000, annualRateBps: 200 },
  { upTo: 3_000_000, annualRateBps: 150 },
  { upTo: 10_000_000, annualRateBps: 100 },
  { upTo: Infinity, annualRateBps: 100 },
] as const;
export const GRACE_BANDS = [
  { upTo: 10_000, months: 1 },
  { upTo: 100_000, months: 3 },
  { upTo: 400_000, months: 4 },
  { upTo: 800_000, months: 6 },
  { upTo: 2_000_000, months: 12 },
  { upTo: 10_000_000, months: 24 },
  { upTo: Infinity, months: 36 },
] as const;
export interface LoanInput { amount: number; repaymentMonths: number; currency: Currency; }
export interface LoanRow {
  month: number;
  phase: 'grace' | 'repayment';
  openingBalanceCents: number;
  principalCents: number;
  interestCents: number;
  paymentCents: number;
  closingBalanceCents: number;
}
export interface LoanSimulation extends LoanInput {
  annualRatePercent: number;
  graceMonths: number;
  totalMonths: number;
  amountCents: number;
  totalInterestCents: number;
  totalRepaymentCents: number;
  firstPaymentCents: number;
  lastPaymentCents: number;
  rows: LoanRow[];
}
export function validateLoanInput(input: LoanInput): string | null {
  if (!Number.isSafeInteger(input.amount) || input.amount < MIN_AMOUNT || input.amount > MAX_AMOUNT) {
    return 'Indiquez un montant entier entre 5 000 et 1 000 000 000 000 (limite technique du simulateur).';
  }
  if (!Number.isInteger(input.repaymentMonths) || input.repaymentMonths < 1 || input.repaymentMonths > MAX_REPAYMENT_MONTHS) {
    return 'Choisissez une durée de remboursement de 1 à 360 mois, hors période de grâce.';
  }
  if (!CURRENCIES.includes(input.currency)) return 'Choisissez une devise proposée.';
  return null;
}
export function calculateLoan(input: LoanInput): LoanSimulation {
  const error = validateLoanInput(input);
  if (error) throw new Error(error);
  const { amount, repaymentMonths } = input;
  const amountCents = amount * 100;
  const rateBps = RATE_BANDS.find(band => amount <= band.upTo)!.annualRateBps;
  const graceMonths = GRACE_BANDS.find(band => amount <= band.upTo)!.months;
  const rows: LoanRow[] = [];
  for (let month = 1; month <= graceMonths; month++) {
    rows.push({ month, phase: 'grace', openingBalanceCents: amountCents, principalCents: 0, interestCents: 0, paymentCents: 0, closingBalanceCents: amountCents });
  }
  // Distribute residual cents over the first installments instead of creating a balloon payment.
  const basePrincipalCents = Math.floor(amountCents / repaymentMonths);
  const remainingCents = amountCents % repaymentMonths;
  let balanceCents = amountCents;
  let totalInterestCents = 0;
  for (let index = 0; index < repaymentMonths; index++) {
    const principalCents = basePrincipalCents + (index < remainingCents ? 1 : 0);
    // A nominal annual rate, divided by twelve, on the opening principal balance.
    const interestCents = Number((BigInt(balanceCents) * BigInt(rateBps) + BigInt(60_000)) / BigInt(120_000));
    const closingBalanceCents = balanceCents - principalCents;
    rows.push({ month: graceMonths + index + 1, phase: 'repayment', openingBalanceCents: balanceCents, principalCents, interestCents, paymentCents: principalCents + interestCents, closingBalanceCents });
    totalInterestCents += interestCents;
    balanceCents = closingBalanceCents;
  }
  return {
    ...input, annualRatePercent: rateBps / 100, graceMonths,
    totalMonths: graceMonths + repaymentMonths, amountCents, totalInterestCents,
    totalRepaymentCents: amountCents + totalInterestCents,
    firstPaymentCents: rows[graceMonths].paymentCents,
    lastPaymentCents: rows[rows.length - 1].paymentCents, rows,
  };
}
export function formatMoney(cents: number, currency: Currency, locale = 'fr-FR'): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100);
}
export function formatRate(percent: number, locale = 'fr-FR'): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(percent) + ' %';
}
export function validateIdentity(fullName: string, email: string): { fullName?: string; email?: string } {
  const errors: { fullName?: string; email?: string } = {};
  if (fullName.trim().length < 2 || fullName.trim().length > 120 || /[\x00-\x1f\x7f]/.test(fullName)) {
    errors.fullName = 'Indiquez vos nom et prénoms (2 à 120 caractères).';
  }
  if (email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = 'Indiquez une adresse email valide.';
  }
  return errors;
}
