import { translator, type Locale } from './i18n/core';
import type { jsPDF } from 'jspdf';
import { BRAND, BRAND_COPYRIGHT_LINE, BRAND_PHONE_LINE } from './brand';

/** Shared footer on every page of both downloadable documents. Reserve 30 mm below tables. */
export function addBrandPdfFooters(doc: jsPDF, note: string, locale: Locale = 'fr') {
  const tr = translator(locale);
  const count = doc.getNumberOfPages();
  for (let page = 1; page <= count; page++) {
    doc.setPage(page);
    doc.setFont('NotoSans', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(90);
    doc.text(`${BRAND.name} · ${tr(BRAND.descriptor)}`, 14, 278);
    doc.text(BRAND_COPYRIGHT_LINE, 14, 283);
    doc.text(tr(`Tél. : ${BRAND_PHONE_LINE}`), 14, 288);
    doc.setFontSize(6.5);
    doc.text(tr(note), 14, 293);
    doc.text(`${page} / ${count}`, 196, 293, { align: 'right' });
  }
}
