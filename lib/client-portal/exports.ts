import type { PortalAccount, PortalTransaction } from './model';
import { formatMinor, safeCsvCell } from '@/lib/group-finance/model';
import { portalLabel } from './model';
import { BRAND } from '@/lib/brand';
const headers=['Date','Référence','Type','Compte interne','Montant','Devise'];
export function statementRows(items:PortalTransaction[],accounts:PortalAccount[]){return items.map(t=>{const a=accounts.find(a=>a.id===t.account_id);return[t.created_at.slice(0,10),t.reference,portalLabel(t.kind),a?.number||'—',formatMinor(t.amount_minor,a?.currency||'').replace(/ [A-Z]{3}$/, ''),a?.currency||''];});}
export const statementCsv=(rows:string[][])=>'\uFEFF'+[headers,...rows].map(row=>row.map(safeCsvCell).join(';')).join('\r\n');
const xml=(s:string)=>s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
/** Excel-compatible SpreadsheetML, all cells explicitly strings (no formulas). Not an XLSX file. */
export const statementExcel=(rows:string[][])=>'<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Historique interne"><Table>'+[headers,...rows].map(r=>'<Row>'+r.map(c=>'<Cell><Data ss:Type="String">'+xml(c)+'</Data></Cell>').join('')+'</Row>').join('')+'</Table></Worksheet></Workbook>';
export function downloadText(text:string,name:string,type:string){const url=URL.createObjectURL(new Blob([text],{type}));const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export async function downloadStatementPdf(items:PortalTransaction[],accounts:PortalAccount[],name:string,demo:boolean,receipt=false,period='Tous les mouvements disponibles'){
 const [{jsPDF},{default:autoTable},{loadPdfFonts},{addBrandPdfFooters}]=await Promise.all([import('jspdf'),import('jspdf-autotable'),import('@/lib/loan-pdf'),import('@/lib/brand-pdf')]);
 const fonts=await loadPdfFonts();
 const doc=new jsPDF({compress:true});doc.addFileToVFS('NotoSans-Regular.ttf',fonts.regular);doc.addFont('NotoSans-Regular.ttf','NotoSans','normal');doc.addFileToVFS('NotoSans-Bold.ttf',fonts.bold);doc.addFont('NotoSans-Bold.ttf','NotoSans','bold');doc.setFont('NotoSans','normal');doc.setProperties({title:receipt?'Reçu de mouvement interne':'Relevé de gestion interne',creator:BRAND.name});doc.setFontSize(21);doc.text(BRAND.name,14,20);doc.setFontSize(10);doc.text(BRAND.descriptor,14,28);
 doc.setFontSize(14);doc.text(receipt?'Reçu de mouvement interne':'Relevé de gestion interne',14,42);
 doc.setFontSize(9);const lines=doc.splitTextToSize(`${demo?'DEMONSTRATION - DONNEES FICTIVES. ':''}${name}. ${period}. Edition du ${new Date().toISOString().slice(0,10)}. Ce document n’est pas un relevé bancaire ni une preuve de paiement externe.`,180);doc.text(lines,14,51);
 autoTable(doc,{startY:55+lines.length*4,head:[headers],body:statementRows(items,accounts).map(row=>row.map(cell=>cell.replace(/[\u202f\u00a0]/g,' '))),styles:{font:'NotoSans',fontSize:7},headStyles:{fillColor:[30,32,38]},margin:{top:20,bottom:30},rowPageBreak:'avoid'});
 addBrandPdfFooters(doc,demo?'DÉMONSTRATION FICTIVE · Pas une preuve de paiement':'Registre interne · Pas un relevé bancaire ni une preuve de paiement');
 doc.save(`helvetiaflow-${demo?'demo-':''}${receipt?'recu-interne':'releve-interne'}.pdf`);
}
