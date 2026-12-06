export const MAX_DOCUMENT_BYTES=3*1024*1024;
export function validateDocument(name:string,mime:string,bytes:Uint8Array):string|null{
 if(bytes.length<8||bytes.length>MAX_DOCUMENT_BYTES||name.length<5||name.length>120||/[\\/\x00-\x1f\x7f]/.test(name)||name.trim()!==name)return 'Nom ou taille invalide (3 Mo maximum).';
 const extension=name.split('.').pop()?.toLowerCase();
 const matches=mime==='application/pdf'&&extension==='pdf'&&String.fromCharCode(...bytes.subarray(0,5))==='%PDF-'||mime==='image/png'&&extension==='png'&&[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n)||mime==='image/jpeg'&&['jpg','jpeg'].includes(extension||'')&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 if(!matches)return 'Seuls les PDF, PNG et JPEG cohérents avec leur contenu sont acceptés.';
 if(mime==='application/pdf'){
  const raw=new TextDecoder('latin1').decode(bytes);
  if(/\/(?:JavaScript|JS|OpenAction|AA|Launch|EmbeddedFile|RichMedia|XFA)\b/i.test(raw))return 'Ce PDF contient des fonctions actives ou des éléments intégrés non autorisés.';
 }
 return null;
}
