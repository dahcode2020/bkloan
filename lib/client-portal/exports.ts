import type { PortalAccount, PortalTransaction } from './model';
import { formatMinor, safeCsvCell } from '@/lib/group-finance/model';
import { portalLabel } from './model';
import { BRAND } from '@/lib/brand';
import { translator, INTL_LOCALES, type Locale } from '@/lib/i18n/core';
const headers = ['Date', 'Référence', 'Type', 'Compte interne', 'Montant', 'Devise'];
const columnHeaders = (locale: Locale) => headers.map(header => translator(locale)(header));
export function statementRows(items: PortalTransaction[], accounts: PortalAccount[], locale: Locale = 'fr') {
  const tr = translator(locale);
  return items.map(transaction => {
    const account = accounts.find(account => account.id === transaction.account_id);
    return [transaction.created_at.slice(0, 10), transaction.reference, tr(portalLabel(transaction.kind)), account?.number || '—', formatMinor(transaction.amount_minor, account?.currency || '', INTL_LOCALES[locale]).replace(/ [A-Z]{3}$/, ''), account?.currency || ''];
  });
}
export const statementCsv = (rows: string[][], locale: Locale = 'fr') => '\uFEFF' + [columnHeaders(locale), ...rows].map(row => row.map(safeCsvCell).join(';')).join('\r\n');
const xml = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
/** Excel-compatible SpreadsheetML: cells remain strings, never formulas. */
export const statementExcel = (rows: string[][], locale: Locale = 'fr') => '<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="' + xml(translator(locale)('Historique interne')) + '"><Table>' + [columnHeaders(locale), ...rows].map(row => '<Row>' + row.map(cell => '<Cell><Data ss:Type="String">' + xml(cell) + '</Data></Cell>').join('') + '</Row>').join('') + '</Table></Worksheet></Workbook>';
export function downloadText(text: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function downloadStatementPdf(items: PortalTransaction[], accounts: PortalAccount[], name: string, demo: boolean, receipt = false, period = 'Tous les mouvements disponibles', locale: Locale = 'fr') {
  const tr = translator(locale);
  const [{ jsPDF }, { default: autoTable }, { loadPdfFonts }, { addBrandPdfFooters }] = await Promise.all([import('jspdf'), import('jspdf-autotable'), import('@/lib/loan-pdf'), import('@/lib/brand-pdf')]);
  const fonts = await loadPdfFonts();
  const doc = new jsPDF({ compress: true });
  doc.addFileToVFS('NotoSans-Regular.ttf', fonts.regular); doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');
  doc.addFileToVFS('NotoSans-Bold.ttf', fonts.bold); doc.addFont('NotoSans-Bold.ttf', 'NotoSans', 'bold');
  doc.setFont('NotoSans', 'normal');
  const title = tr(receipt ? 'Reçu de mouvement interne' : 'Relevé de gestion interne');
  doc.setProperties({ title, creator: BRAND.name });
  doc.setFontSize(21); doc.text(BRAND.name, 14, 20);
  doc.setFontSize(10); doc.text(tr(BRAND.descriptor), 14, 28);
  doc.setFontSize(14); doc.text(title, 14, 42);
  doc.setFontSize(9);
  const lines = doc.splitTextToSize(tr('{0}{1}. {2}. Edition du {3}. Ce document n’est pas un relevé bancaire ni une preuve de paiement externe.', { 0: demo ? tr('DEMONSTRATION - DONNEES DE DEMONSTRATION.') + ' ' : '', 1: name, 2: tr(period), 3: new Date().toLocaleDateString(INTL_LOCALES[locale]) }), 180);
  doc.text(lines, 14, 51);
  autoTable(doc, { startY: 55 + lines.length * 4, head: [columnHeaders(locale)], body: statementRows(items, accounts, locale).map(row => row.map(cell => cell.replace(/[\u202f\u00a0]/g, ' '))), styles: { font: 'NotoSans', fontSize: 7 }, headStyles: { fillColor: [30, 32, 38] }, margin: { top: 20, bottom: 30 }, rowPageBreak: 'avoid' });
  addBrandPdfFooters(doc, tr(demo ? 'DÉMONSTRATION · Pas une preuve de paiement' : 'Registre interne · Pas un relevé bancaire ni une preuve de paiement'), locale);
  doc.save(`helvetiaflow-${demo ? 'demo-' : ''}${receipt ? 'recu-interne' : 'releve-interne'}.pdf`);
}
