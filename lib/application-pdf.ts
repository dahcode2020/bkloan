import { jsPDF } from 'jspdf';
import autoTable, { type RowInput } from 'jspdf-autotable';
import { applicationSections, CERTIFICATION, CREDIT_NOTICE, type ApplicationValues } from './application';
import type { PdfFonts } from './loan-pdf';

export function buildApplicationPdf(values: ApplicationValues, fonts: PdfFonts) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.addFileToVFS('NotoSans-Regular.ttf', fonts.regular);
  doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');
  doc.addFileToVFS('NotoSans-Bold.ttf', fonts.bold);
  doc.addFont('NotoSans-Bold.ttf', 'NotoSans', 'bold');
  doc.setFont('NotoSans', 'bold');
  doc.setFontSize(21);
  doc.setTextColor(253, 100, 15);
  doc.text('CAPITALA', 14, 19);
  doc.setTextColor(27, 26, 27);
  doc.setFontSize(14);
  doc.text('Demande de financement', 14, 28);
  doc.setProperties({ title: 'Capitala — Demande de financement', creator: 'Capitala', subject: 'Dossier confidentiel — sans accord de financement' });
  const body: RowInput[] = applicationSections(values).flatMap(section => [
    [{ content: section.title, colSpan: 2, styles: { fillColor: [27, 26, 27] as [number, number, number], textColor: 255, fontStyle: 'bold' as const } }],
    ...section.rows.map(row => row.map(value => value.replace(/[\u202f\u00a0]/g, ' '))),
  ]);
  body.push([{ content: `${CERTIFICATION}\nDéclaration acceptée par le demandeur. Cette case ne constitue pas une signature électronique certifiée.\n\n${CREDIT_NOTICE}\n\nDocument généré localement. Il n’a pas été envoyé à Capitala.`, colSpan: 2, styles: { fillColor: [247, 247, 247], textColor: 27, fontStyle: 'normal' } }]);
  autoTable(doc, { startY: 35, margin: { top: 15, bottom: 20, left: 14, right: 14 }, body, theme: 'grid', styles: { font: 'NotoSans', fontSize: 9, cellPadding: 3, overflow: 'linebreak' }, columnStyles: { 0: { cellWidth: 75 } }, rowPageBreak: 'avoid' });
  for (let page = 1; page <= doc.getNumberOfPages(); page++) {
    doc.setPage(page);
    doc.setFont('NotoSans', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text('Confidentiel — à conserver et transmettre avec précaution', 14, 287);
    doc.text(`${page} / ${doc.getNumberOfPages()}`, 196, 287, { align: 'right' });
  }
  return doc;
}
