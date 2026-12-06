import { BRAND, BRAND_COPYRIGHT_LINE } from '@/lib/brand';

export function BrandWordmark({ className = '' }: { className?: string }) {
  return <span className={`inline-block whitespace-nowrap font-inter font-semibold tracking-[-0.06em] leading-none ${className}`}>{BRAND.name}</span>;
}

export function BrandContact({ className = '' }: { className?: string }) {
  return <address className={`not-italic text-sm leading-relaxed ${className}`}>
    <p className="font-semibold">{BRAND.name} — {BRAND.descriptor}</p>
    <p>{BRAND_COPYRIGHT_LINE}</p>
    <p className="mt-1 flex flex-wrap gap-x-2"><span>Tél. :</span>{BRAND.phones.map((phone, index) => <span key={phone.href}>{index > 0 && <span aria-hidden="true" className="mr-2">/</span>}<a href={phone.href} className="underline underline-offset-4 hover:opacity-80 focus-visible:outline-[#FC640F]">{phone.label}</a></span>)}</p>
  </address>;
}
