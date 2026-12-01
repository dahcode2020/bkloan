import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatMoney, formatRate, type LoanSimulation } from './loan';

export interface BorrowerIdentity { fullName: string; email: string; }
export interface PdfFonts { regular: string; bold: string; }

export function buildLoanPdf(simulation: LoanSimulation, identity: BorrowerIdentity, fonts: PdfFonts) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.addFileToVFS('NotoSans-Regular.ttf', fonts.regular);
  doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');
  doc.addFileToVFS('NotoSans-Bold.ttf', fonts.bold);
  doc.addFont('NotoSans-Bold.ttf', 'NotoSans', 'bold');
  doc.setFont('NotoSans', 'normal');
  doc.setProperties({ title: 'Capitala — Simulation de prêt', subject: 'Simulation indicative, sans accord de financement', creator: 'Capitala' });
  const money = (cents: number) => formatMoney(cents, simulation.currency).replace(/[\u202f\u00a0]/g, ' ');
  const orange: [number, number, number] = [253, 100, 15];
  const dark: [number, number, number] = [27, 26, 27];
  const styles = { font: 'NotoSans', fontSize: 9, cellPadding: 3, textColor: dark };
  const margin = { left: 14, right: 14, top: 20, bottom: 20 };
  doc.setFillColor(...orange);
  doc.rect(0, 0, 210, 37, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('NotoSans', 'bold');
  doc.setFontSize(20);
  doc.text('CAPITALA', 14, 16);
  doc.setFontSize(12);
  doc.text('Simulation de prêt à mensualités dégressives', 14, 27);
  doc.setTextColor(...dark);
  doc.setFont('NotoSans', 'normal');
  doc.setFontSize(8);
  doc.text(`Éditée le ${new Date().toLocaleDateString('fr-FR')} — Document indicatif et non contractuel`, 14, 44);
  autoTable(doc, {
    startY: 49, margin, theme: 'plain', styles,
    columnStyles: { 0: { cellWidth: 66, fontStyle: 'bold' } },
    body: [
      ['Nom et prénoms', identity.fullName.trim()], ['Email', identity.email.trim()],
      ['Montant souhaité', money(simulation.amountCents)], ['Devise', simulation.currency],
      ['Taux nominal annuel simulé', formatRate(simulation.annualRatePercent)],
      ['Remboursement hors grâce', `${simulation.repaymentMonths} mois`],
      ['Période de grâce', `${simulation.graceMonths} mois, sans paiement ni intérêts`],
      ['Durée totale, grâce comprise', `${simulation.totalMonths} mois`],
      ['Première mensualité après grâce', `${money(simulation.firstPaymentCents)} (mois ${simulation.graceMonths + 1})`],
      ['Dernière mensualité', money(simulation.lastPaymentCents)],
      ['Total des intérêts', money(simulation.totalInterestCents)],
      ['Total à rembourser hors frais', money(simulation.totalRepaymentCents)],
    ],
    alternateRowStyles: { fillColor: [247, 246, 247] },
  });
  // Start the complete schedule on its own page so the assumptions stay with the summary.
  doc.addPage();
  doc.setFont('NotoSans', 'bold');
  doc.setFontSize(14);
  doc.text('Tableau d’amortissement complet', 14, 15);
  doc.setFont('NotoSans', 'normal');
  doc.setFontSize(8);
  const notes = [
    'Capital amorti constant, à un centime près ; intérêts mensuels sur le capital restant dû.',
    'Les mois sont relatifs : mois 1 = premier mois du prêt, sans date de prélèvement fixée.',
    'Grâce sans intérêts ni capitalisation. Arrondis au centime à chaque échéance.',
    'Frais de dossier, assurance, garanties, fiscalité et change non inclus. Ce taux n’est pas un TAEG.',
    'Barème appliqué au montant dans la devise choisie, sans conversion. Aucune acceptation garantie.',
    'Un crédit vous engage et doit être remboursé. Vérifiez vos capacités de remboursement avant de vous engager.',
  ];
  const lines = notes.flatMap(note => doc.splitTextToSize(note, 182) as string[]);
  doc.text(lines, 14, 23);
  autoTable(doc, {
    startY: 26 + lines.length * 4,
    margin, theme: 'striped', styles: { ...styles, fontSize: 7, cellPadding: 2 },
    headStyles: { fillColor: dark, textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['Mois', 'Phase', 'Capital début', 'Capital amorti', 'Intérêts', 'Mensualité', 'Capital restant']],
    body: simulation.rows.map(row => [
      String(row.month), row.phase === 'grace' ? 'Grâce' : 'Remb.', money(row.openingBalanceCents),
      money(row.principalCents), money(row.interestCents), money(row.paymentCents), money(row.closingBalanceCents),
    ]),
    columnStyles: { 0: { cellWidth: 11 }, 1: { cellWidth: 16 }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' } },
    showHead: 'everyPage', rowPageBreak: 'avoid',
  });
  const count = doc.getNumberOfPages();
  for (let page = 1; page <= count; page++) {
    doc.setPage(page);
    doc.setFont('NotoSans', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text('Capitala · Simulation indicative · Sans accord de financement', 14, 287);
    doc.text(`${page} / ${count}`, 196, 287, { align: 'right' });
  }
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
