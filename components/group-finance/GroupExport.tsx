'use client';
import { useState } from 'react';
import { formatMinor, label, safeCsvCell, type GroupOperation } from '@/lib/group-finance/model';
export default function GroupExport({ operations, workspace, mode }: { operations: GroupOperation[]; workspace: string; mode: string }) {
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const header = ['Référence','Date','Type','Montant','Statut'];
  const rows = operations.map(operation => [operation.reference,operation.created_at,label(operation.kind),formatMinor(operation.amount_minor_text,operation.currency),label(operation.status)]);
  function csv() {
    const content = '\uFEFF' + [header,...rows].map(row => row.map(safeCsvCell).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
    const anchor = document.createElement('a'); anchor.href=url; anchor.download=`registre-${mode}-operations.csv`; anchor.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function pdf() {
    setBusy(true); setError('');
    try {
      const [{ jsPDF }, { default:autoTable }, { loadPdfFonts }] = await Promise.all([import('jspdf'),import('jspdf-autotable'),import('@/lib/loan-pdf')]);
      const fonts=await loadPdfFonts(); const doc=new jsPDF();
      doc.addFileToVFS('NotoSans-Regular.ttf',fonts.regular);doc.addFont('NotoSans-Regular.ttf','NotoSans','normal');
      doc.addFileToVFS('NotoSans-Bold.ttf',fonts.bold);doc.addFont('NotoSans-Bold.ttf','NotoSans','bold');doc.setFont('NotoSans','normal');
      doc.setFontSize(15);doc.text('Registre privé du groupe',14,19);doc.setFontSize(9);doc.text(doc.splitTextToSize(`${workspace} · ${mode==='sandbox'?'BAC À SABLE — sans valeur réelle':'SUIVI INTERNE — pas un relevé bancaire'}`,180),14,27);
      autoTable(doc,{startY:40,head:[header],body:rows,styles:{font:'NotoSans',fontSize:8},headStyles:{fillColor:[35,36,42]},margin:{bottom:20}});
      for(let page=1;page<=doc.getNumberOfPages();page++){doc.setPage(page);doc.setFontSize(8);doc.text(`Export limité aux lignes chargées · ${page}/${doc.getNumberOfPages()} · document confidentiel non certifié`,14,287);}
      doc.save(`registre-${mode}-operations.pdf`);
    } catch { setError('Export impossible. Réessayez après vérification du chargement des polices.'); } finally { setBusy(false); }
  }
  return <div className="space-y-2"><div className="flex flex-wrap gap-3"><button type="button" disabled={!rows.length||busy} onClick={csv} className="rounded-lg border px-4 py-2 text-xs disabled:opacity-40">Exporter CSV (Excel)</button><button type="button" disabled={!rows.length||busy} onClick={pdf} className="rounded-lg border px-4 py-2 text-xs disabled:opacity-40">{busy?'Préparation…':'Exporter PDF'}</button></div>{error&&<p role="alert" className="text-xs text-red-800">{error}</p>}</div>;
}
