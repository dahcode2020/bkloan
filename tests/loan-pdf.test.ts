import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildLoanPdf } from '../lib/loan-pdf';
import { calculateLoan } from '../lib/loan';
const fonts = {
  regular: readFileSync('public/fonts/NotoSans-Regular.ttf').toString('base64'),
  bold: readFileSync('public/fonts/NotoSans-Bold.ttf').toString('base64'),
};
test('génère un vrai PDF multipage avec les polices françaises et l’échéancier complet', () => {
  const simulation = calculateLoan({ amount: 10_000_001, repaymentMonths: 360, currency: 'EUR' });
  const doc = buildLoanPdf(simulation, { fullName: 'Élodie Noël', email: 'elodie@example.fr' }, fonts);
  const bytes = Buffer.from(doc.output('arraybuffer'));
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  assert.ok(doc.getNumberOfPages() > 5);
  assert.ok(bytes.length > 10_000);
  assert.equal(simulation.rows.length, 396);
});
