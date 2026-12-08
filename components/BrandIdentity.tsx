'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import { BRAND, BRAND_COPYRIGHT_LINE } from '@/lib/brand';

export function BrandWordmark({ className = '' }: { className?: string }) {

  return <span className={`inline-block whitespace-nowrap font-inter font-semibold tracking-[-0.06em] leading-none ${className}`}>{BRAND.name}</span>;
}

export function BrandContact({ className = '' }: { className?: string }) {
 const { t: tr } = useI18n();
  return <address className={`not-italic text-sm leading-relaxed ${className}`}>
    <p className="font-semibold">{BRAND.name} — {tr(BRAND.descriptor)}</p>
    <p>{tr(BRAND_COPYRIGHT_LINE)}</p>
    <p className="mt-1 flex flex-wrap gap-x-2"><span>{tr("Tél. :")}</span>{BRAND.phones.map((phone, index) => <span key={phone.href}>{index > 0 && <span aria-hidden="true" className="mr-2">/</span>}<a href={phone.href} className="underline underline-offset-4 hover:opacity-80 focus-visible:outline-[#FC640F]">{phone.label}</a></span>)}</p>
  </address>;
}
