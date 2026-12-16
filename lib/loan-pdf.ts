import { translator, INTL_LOCALES, type Locale } from './i18n/core';
import { BRAND } from './brand';
import { addBrandPdfFooters } from './brand-pdf';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatMoney, formatRate, type LoanSimulation } from './loan';

export interface BorrowerIdentity { fullName: string; email: string; }
export interface PdfFonts { regular: string; bold: string; }

export function buildLoanPdf(simulation: LoanSimulation, identity: BorrowerIdentity, fonts: PdfFonts, locale: Locale = 'fr') {
  const tr = translator(locale);
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.addFileToVFS('NotoSans-Regular.ttf', fonts.regular);
  doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');
  doc.addFileToVFS('NotoSans-Bold.ttf', fonts.bold);
  doc.addFont('NotoSans-Bold.ttf', 'NotoSans', 'bold');
  doc.setFont('NotoSans', 'normal');
  doc.setProperties({ title: tr(`${BRAND.name} — Simulation de prêt`), subject: tr('Simulation indicative, sans accord de financement'), creator: BRAND.name });
  const money = (cents: number) => formatMoney(cents, simulation.currency, INTL_LOCALES[locale]).replace(/[\u202f\u00a0]/g, ' ');
  const orange: [number, number, number] = [253, 100, 15];
  const dark: [number, number, number] = [27, 26, 27];
  const styles = { font: 'NotoSans', fontSize: 9, cellPadding: 3, textColor: dark };
  const margin = { left: 14, right: 14, top: 20, bottom: 30 };
  doc.setFillColor(...orange);
  doc.rect(0, 0, 210, 37, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('NotoSans', 'bold');
  doc.setFontSize(20);
  doc.text(BRAND.name, 14, 16);
  doc.setFontSize(locale === 'de' ? 10 : 12);
  doc.text(tr('Simulation de prêt à mensualités dégressives'), 14, 27);
  doc.setTextColor(...dark);
  doc.setFont('NotoSans', 'normal');
  doc.setFontSize(8);
  doc.text(tr(`Éditée le ${new Date().toLocaleDateString(INTL_LOCALES[locale])} — Document indicatif et non contractuel`), 14, 44);
  autoTable(doc, {
    startY: 49, margin, theme: 'plain', styles,
    columnStyles: { 0: { cellWidth: 66, fontStyle: 'bold' } },
    body: [
      [tr('Nom et prénoms'), identity.fullName.trim()], [tr('Email'), identity.email.trim()],
      [tr('Montant souhaité'), money(simulation.amountCents)], [tr('Devise'), simulation.currency],
      [tr('Taux nominal annuel simulé'), formatRate(simulation.annualRatePercent, INTL_LOCALES[locale])],
      [tr('Remboursement hors grâce'), tr(`${simulation.repaymentMonths} mois`)],
      [tr('Période de grâce'), tr(`${simulation.graceMonths} mois, sans paiement ni intérêts`)],
      [tr('Durée totale, grâce comprise'), tr(`${simulation.totalMonths} mois`)],
      [tr('Première mensualité après grâce'), tr(`${money(simulation.firstPaymentCents)} (mois ${simulation.graceMonths + 1})`)],
      [tr('Dernière mensualité'), money(simulation.lastPaymentCents)],
      [tr('Total des intérêts'), money(simulation.totalInterestCents)],
      [tr('Total à rembourser hors frais'), money(simulation.totalRepaymentCents)],
    ],
    alternateRowStyles: { fillColor: [247, 246, 247] },
  });
  // Start the complete schedule on its own page so the assumptions stay with the summary.
  doc.addPage();
  doc.setFont('NotoSans', 'bold');
  doc.setFontSize(14);
  doc.text(tr('Tableau d’amortissement complet'), 14, 15);
  doc.setFont('NotoSans', 'normal');
  doc.setFontSize(8);
  const notes = [
    tr('Capital amorti constant, à un centime près ; intérêts mensuels sur le capital restant dû.'),
    tr('Les mois sont relatifs : mois 1 = premier mois du prêt, sans date de prélèvement fixée.'),
    tr('Grâce sans intérêts ni capitalisation. Arrondis au centime à chaque échéance.'),
    tr('Frais de dossier, assurance, garanties, fiscalité et change non inclus. Ce taux n’est pas un TAEG.'),
    tr('Barème appliqué au montant dans la devise choisie, sans conversion. Aucune acceptation garantie.'),
    tr('Un crédit vous engage et doit être remboursé. Vérifiez vos capacités de remboursement avant de vous engager.'),
  ];
  const lines = notes.flatMap(note => doc.splitTextToSize(note, 182) as string[]);
  doc.text(lines, 14, 23);
  autoTable(doc, {
    startY: 26 + lines.length * 4,
    margin, theme: 'striped', styles: { ...styles, fontSize: 7, cellPadding: 2 },
    headStyles: { fillColor: dark, textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [[tr('Mois'), tr('Phase'), tr('Capital début'), tr('Capital amorti'), tr('Intérêts'), tr('Mensualité'), tr('Capital restant')]],
    body: simulation.rows.map(row => [
      String(row.month), row.phase === 'grace' ? tr('Grâce') : tr('Remb.'), money(row.openingBalanceCents),
      money(row.principalCents), money(row.interestCents), money(row.paymentCents), money(row.closingBalanceCents),
    ]),
    columnStyles: { 0: { cellWidth: locale === 'fr' ? 11 : 14 }, 1: { cellWidth: locale === 'fr' ? 16 : 23 }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' } },
    showHead: 'everyPage', rowPageBreak: 'avoid',
  });
  addBrandPdfFooters(doc, tr('Simulation indicative · Sans accord de financement'), locale);
  return doc;
}

export async function loadPdfFonts(): Promise<PdfFonts> {
  const load = async (name: string) => {
    const response = await fetch(`/fonts/${name}.ttf`);
    if (!response.ok) throw new Error('Chargement de la police PDF impossible.');
    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 8192) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
    }
    return btoa(binary);
  };
  const [regular, bold] = await Promise.all([load('NotoSans-Regular'), load('NotoSans-Bold')]);
  return { regular, bold };
}
