import sharp from 'sharp';
export const MAX_PHOTO_BYTES=2*1024*1024;
/** Decode and re-encode; discard EXIF/GPS and the original. No SVG, animation or remote URLs. */
export async function normalizePhoto(bytes:Uint8Array,mime:string):Promise<Buffer>{
 if(bytes.length<8||bytes.length>MAX_PHOTO_BYTES||!['image/jpeg','image/png'].includes(mime))throw new Error('invalid_photo');
 if(mime==='image/jpeg'&&!(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)||mime==='image/png'&&![137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n))throw new Error('invalid_photo');
 const input=sharp(bytes,{limitInputPixels:12000000,animated:false,failOn:'warning'}),meta=await input.metadata();
 if(meta.format!==(mime==='image/jpeg'?'jpeg':'png')||(meta.pages||1)>1||!meta.width||!meta.height||meta.width<32||meta.height<32)throw new Error('invalid_photo');
 const result=await input.rotate().resize(320,320,{fit:'cover',withoutEnlargement:true}).webp({quality:80}).toBuffer();
 if(result.length>131072)throw new Error('photo_too_large');return result;
}
