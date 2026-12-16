import { Worker } from 'node:worker_threads';
import { join } from 'node:path';

export const MAX_DOCUMENT_BYTES = 3 * 1024 * 1024;
const PDF_REJECTED = 'PDF invalide, chiffré, trop complexe ou non pris en charge. Fournissez un PDF statique non protégé ou une image PNG/JPEG.';
const PDF_ACTIVE = 'Ce PDF contient des fonctions actives ou des éléments intégrés non autorisés.';
// Bound concurrency across module reloads/parallel server actions in the same process. No document bytes retained here.
const slots = globalThis as typeof globalThis & { __helvetiaPdfInspections?: number };

async function inspectPdf(bytes: Uint8Array): Promise<string | null> {
  if ((slots.__helvetiaPdfInspections || 0) >= 2) return 'Le contrôle des PDF est occupé. Réessayez plus tard.';
  slots.__helvetiaPdfInspections = (slots.__helvetiaPdfInspections || 0) + 1;
  try {
    return await new Promise(resolve => {
      let done = false;
      let worker: Worker | undefined;
      const finish = (result: string | null) => {
        if (done) return;
        done = true; clearTimeout(timer);
        if (worker) void worker.terminate().then(() => resolve(result), () => resolve(PDF_REJECTED));
        else resolve(result);
      };
      const timer = setTimeout(() => finish(PDF_REJECTED), 5000);
      try {
        worker = new Worker(join(process.cwd(), 'lib/communications/pdf-inspector.cjs'), {
          workerData: bytes,
          resourceLimits: { maxOldGenerationSizeMb: 96, stackSizeMb: 4 },
          // Never forward parser diagnostics or document contents into server logs.
          stdout: true, stderr: true,
        });
        worker.stdout?.resume(); worker.stderr?.resume();
        worker.once('message', verdict => finish(verdict === 'accepted' ? null : verdict === 'active' ? PDF_ACTIVE : PDF_REJECTED));
        worker.once('error', () => finish(PDF_REJECTED));
        worker.once('exit', () => finish(PDF_REJECTED));
      } catch { finish(PDF_REJECTED); }
    });
  } finally { slots.__helvetiaPdfInspections = Math.max(0, (slots.__helvetiaPdfInspections || 1) - 1); }
}

/** Structural PDF inspection is an additional gate, never a replacement for the mandatory external scanner. */
export async function validateDocument(name: string, mime: string, bytes: Uint8Array): Promise<string | null> {
  if (bytes.length < 8 || bytes.length > MAX_DOCUMENT_BYTES || name.length < 5 || name.length > 120 || /[\\/\x00-\x1f\x7f]/.test(name) || name.trim() !== name) return 'Nom ou taille invalide (3 Mo maximum).';
  const extension = name.split('.').pop()?.toLowerCase();
  const matches = mime === 'application/pdf' && extension === 'pdf' && String.fromCharCode(...bytes.subarray(0, 5)) === '%PDF-'
    || mime === 'image/png' && extension === 'png' && [137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => bytes[i] === n)
    || mime === 'image/jpeg' && ['jpg', 'jpeg'].includes(extension || '') && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (!matches) return 'Seuls les PDF, PNG et JPEG cohérents avec leur contenu sont acceptés.';
  return mime === 'application/pdf' ? inspectPdf(bytes) : null;
}
