import { OFFICIAL_ADMIN_EMAIL } from './database/environment.mjs';
// Identity/contact details supplied by the site owner. No regulatory approval is implied.
export const BRAND = {
  name: 'HelvetiaFlow',
  adminEmail: OFFICIAL_ADMIN_EMAIL,
  descriptor: 'Filiale Financière Helvetia',
  address: 'St. Alban-Anlage 26 · CH-4002 Bâle',
  copyright: '© 2026 Helvetia',
  phones: [
    { label: '+41 58 280 10 00', href: 'tel:+41582801000' },
    { label: '+33 7 48 39 14 29', href: 'tel:+33748391429' },
  ],
  downloads: {
    application: 'helvetiaflow-demande-financement.pdf',
    simulation: 'helvetiaflow-simulation-pret.pdf',
  },
} as const;
export const BRAND_COPYRIGHT_LINE = `${BRAND.copyright} · ${BRAND.address} ·`;
export const BRAND_PHONE_LINE = BRAND.phones.map(phone => phone.label).join(' / ');
