import { translator, INTL_LOCALES, type Locale } from './i18n/core';
import { BRAND } from './brand';
import { addBrandPdfFooters } from './brand-pdf';
import { jsPDF } from 'jspdf';
import autoTable, { type RowInput } from 'jspdf-autotable';
import { applicationSections, CERTIFICATION, CREDIT_NOTICE, type ApplicationValues } from './application';
import type { PdfFonts } from './loan-pdf';

export function buildApplicationPdf(values: ApplicationValues, fonts: PdfFonts, locale: Locale = 'fr') {
  const tr = translator(locale);
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.addFileToVFS('NotoSans-Regular.ttf', fonts.regular);
  doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');
  doc.addFileToVFS('NotoSans-Bold.ttf', fonts.bold);
  doc.addFont('NotoSans-Bold.ttf', 'NotoSans', 'bold');
  doc.setFont('NotoSans', 'bold');
  doc.setFontSize(21);
  doc.setTextColor(253, 100, 15);
  doc.text(BRAND.name, 14, 19);
  doc.setTextColor(27, 26, 27);
  doc.setFontSize(14);
  doc.text(tr('Demande de financement'), 14, 28);
  doc.setProperties({ title: tr(`${BRAND.name} — Demande de financement`), creator: BRAND.name, subject: tr('Dossier confidentiel — sans accord de financement') });
  const body: RowInput[] = applicationSections(values, locale).flatMap(section => [
    [{ content: section.title, colSpan: 2, styles: { fillColor: [27, 26, 27] as [number, number, number], textColor: 255, fontStyle: 'bold' as const } }],
    ...section.rows.map(row => row.map(value => value.replace(/[\u202f\u00a0]/g, ' '))),
  ]);
  body.push([{ content: tr(`${tr(CERTIFICATION)}\nDéclaration acceptée par le demandeur. Cette case ne constitue pas une signature électronique certifiée.\n\n${tr(CREDIT_NOTICE)}\n\nDocument généré localement. Il n’a pas été envoyé à ${BRAND.name}.`), colSpan: 2, styles: { fillColor: [247, 247, 247], textColor: 27, fontStyle: 'normal' } }]);
  autoTable(doc, { startY: 35, margin: { top: 15, bottom: 30, left: 14, right: 14 }, body, theme: 'grid', styles: { font: 'NotoSans', fontSize: 9, cellPadding: 3, overflow: 'linebreak' }, columnStyles: { 0: { cellWidth: 75 } }, rowPageBreak: 'avoid' });
  addBrandPdfFooters(doc, tr('Confidentiel — à conserver et transmettre avec précaution'), locale);
  return doc;
}
