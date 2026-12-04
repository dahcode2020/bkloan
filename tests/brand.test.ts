import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { jsPDF } from 'jspdf';
import test from 'node:test';
import { BRAND, BRAND_COPYRIGHT_LINE, BRAND_PHONE_LINE } from '../lib/brand';
import { addBrandPdfFooters } from '../lib/brand-pdf';
import { BrandContact, BrandWordmark } from '../components/BrandIdentity';
import { calculateLoan } from '../lib/loan';
import { buildLoanPdf } from '../lib/loan-pdf';
import { buildApplicationPdf } from '../lib/application-pdf';

test('l’identité et les coordonnées reprennent exactement les informations fournies', () => {
  assert.equal(BRAND.name, 'HelvetiaFlow');
  assert.equal(BRAND.descriptor, 'Filiale Financière Helvetia');
  assert.equal(BRAND_COPYRIGHT_LINE, '© 2026 Helvetia · St. Alban-Anlage 26 · CH-4002 Bâle ·');
  assert.equal(BRAND_PHONE_LINE, '+41 58 280 10 00 / +33 7 48 39 14 29');
  const contact = renderToStaticMarkup(createElement(BrandContact));
  for (const phone of BRAND.phones) { assert.ok(contact.includes(phone.label)); assert.ok(contact.includes(phone.href)); }
  assert.ok(contact.includes(BRAND.address));
  assert.ok(renderToStaticMarkup(createElement(BrandWordmark)).includes(BRAND.name));
});

test('les coordonnées figurent sur chaque page PDF sous la zone réservée aux tableaux', () => {
  const calls: { page: number; text: string; y: number }[] = [];
  let page = 0;
  const fake = {
    getNumberOfPages: () => 3,
    setPage: (value: number) => { page = value; },
    setFont: () => {}, setFontSize: () => {}, setTextColor: () => {},
    text: (text: string, _x: number, y: number) => { calls.push({ page, text, y }); },
  } as unknown as jsPDF;
  addBrandPdfFooters(fake, 'Document indicatif');
  for (let index = 1; index <= 3; index++) {
    const lines = calls.filter(call => call.page === index);
    for (const expected of [BRAND.name, BRAND.descriptor, BRAND_COPYRIGHT_LINE, BRAND_PHONE_LINE, `${index} / 3`]) assert.ok(lines.some(call => call.text.includes(expected)), expected);
    assert.ok(lines.every(call => call.y > 267 && call.y < 297));
  }
});

test('les deux PDF utilisent la nouvelle identité sans ancien créateur', () => {
  const fonts = {
    regular: readFileSync('public/fonts/NotoSans-Regular.ttf').toString('base64'),
    bold: readFileSync('public/fonts/NotoSans-Bold.ttf').toString('base64'),
  };
  const simulation = buildLoanPdf(calculateLoan({ amount: 25000, repaymentMonths: 60, currency: 'EUR' }), { fullName: 'Élodie Noël', email: 'elodie@example.fr' }, fonts);
  const application = buildApplicationPdf({ expertise: 'Prêt', amount: '25000', repaymentMonths: '60', currency: 'EUR' }, fonts);
  for (const pdf of [simulation, application]) {
    const output = pdf.output();
    assert.match(output, /HelvetiaFlow/);
    assert.doesNotMatch(output, /Capitala|CAPITALA/);
    assert.ok(pdf.getNumberOfPages() >= 2);
  }
  assert.equal(BRAND.downloads.application, 'helvetiaflow-demande-financement.pdf');
  assert.equal(BRAND.downloads.simulation, 'helvetiaflow-simulation-pret.pdf');
});

test('l’ancien nom et le logo ne sont plus affichés dans les pages ni les documents', () => {
  for (const path of ['app/layout.tsx', 'app/demande/page.tsx', 'app/espace-client/page.tsx', 'components/CapitalaHeader.tsx', 'components/Footer.tsx', 'components/ApplicationForm.tsx', 'components/AboutUs.tsx', 'components/FAQs.tsx', 'components/FinancingHero.tsx', 'lib/loan-pdf.ts', 'lib/application-pdf.ts']) {
    const text = readFileSync(path, 'utf8').replace(/https:\/\/cdn\.jiro\.build\/Capitala\/[^'"\s]+/g, '').replaceAll('CapitalaHeader', '');
    assert.doesNotMatch(text, /capitala/i, path);
  }
  for (const path of ['components/Footer.tsx', 'components/ApplicationForm.tsx', 'app/espace-client/page.tsx']) assert.match(readFileSync(path, 'utf8'), /<BrandContact/);
});
