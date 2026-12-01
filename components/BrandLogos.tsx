'use client';
import React from 'react';
import Image from 'next/image';
function PlanetEyeLogo() {
  return <svg viewBox="0 0 44 32" className="h-[32px] w-auto fill-white shrink-0"><path d="M22 6C12 6 3.5 12 0 16C3.5 20 12 26 22 26C32 26 40.5 20 44 16C40.5 12 32 6 22 6ZM22 22C18.6863 22 16 19.3137 16 16C16 12.6863 18.6863 10 22 10C25.3137 10 28 12.6863 28 16C28 19.3137 25.3137 22 22 22ZM22 13C20.3431 13 19 14.3431 19 16C19 17.6569 20.3431 19 22 19C23.6569 19 25 17.6569 25 16C25 14.3431 23.6569 13 22 13Z" /><path d="M4 16C10 8 34 8 40 16" stroke="white" strokeWidth="2.5" fill="none" strokeLinecap="round" /></svg>;
}
function InfinityMeshLogo() {
  return <svg viewBox="0 0 90 32" className="h-[32px] w-auto fill-none stroke-white shrink-0"><path d="M20 16C20 9.37258 25.3726 4 32 4C38.6274 4 44 9.37258 44 16C44 22.6274 49.3726 28 56 28C62.6274 28 68 22.6274 68 16C68 9.37258 62.6274 4 56 4C49.3726 4 44 9.37258 44 16C44 22.6274 38.6274 28 32 28C25.3726 28 20 22.6274 20 16Z" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function NGeometricLogo() { return <svg viewBox="0 0 32 32" className="h-[32px] w-auto fill-white shrink-0"><path d="M4 4H12V18.5L20 4H28V28H20V13.5L12 28H4V4Z" /></svg>; }
function LujuLogo() { return <svg viewBox="0 0 96 32" className="h-[32px] w-auto fill-white shrink-0"><text x="0" y="25" fontFamily="'Geist', sans-serif" fontSize="30" fontWeight="900" fontStyle="italic" letterSpacing="-1.5">PRÊT</text><text x="80" y="12" fontFamily="'Geist', sans-serif" fontSize="8" fontWeight="600"></text></svg>; }
function LabyrinthLogo() { return <svg viewBox="0 0 48 32" className="h-[32px] w-auto fill-none stroke-white shrink-0" strokeWidth="2.5"><rect x="2" y="2" width="44" height="28" rx="14" /><rect x="8" y="7" width="32" height="18" rx="9" /><rect x="14" y="12" width="20" height="8" rx="4" /></svg>; }
function SoundwaveLogo() { return <svg viewBox="0 0 40 32" className="h-[32px] w-auto fill-white shrink-0"><rect x="2" y="12" width="3" height="8" rx="1.5" /><rect x="8" y="7" width="3" height="18" rx="1.5" /><rect x="14" y="3" width="3" height="26" rx="1.5" /><rect x="20" y="0" width="4" height="32" rx="2" /><rect x="27" y="3" width="3" height="26" rx="1.5" /><rect x="33" y="7" width="3" height="18" rx="1.5" /><rect x="39" y="12" width="1" height="8" rx="0.5" /></svg>; }
function LoqoLogo() { return <svg viewBox="0 0 90 32" className="h-[32px] w-auto fill-white shrink-0"><text x="0" y="25" fontFamily="'Geist', sans-serif" fontSize="28" fontWeight="800" letterSpacing="-0.5">BAIL</text><circle cx="82" cy="8" r="2" /></svg>; }
function SaturnOrbitLogo() { return <svg viewBox="0 0 40 32" className="h-[32px] w-auto fill-white shrink-0"><circle cx="20" cy="16" r="8" /><path d="M2 16C6 8 34 8 38 16C34 24 6 24 2 16Z" fill="none" stroke="white" strokeWidth="2.5" /></svg>; }
const logoComponents = [PlanetEyeLogo, InfinityMeshLogo, NGeometricLogo, LujuLogo, LabyrinthLogo, SoundwaveLogo, LoqoLogo, SaturnOrbitLogo];
export default function BrandLogos() {
  const repeatedLogos = [...logoComponents, ...logoComponents, ...logoComponents, ...logoComponents];
  const topLineUrl = 'https://cdn.jiro.build/Nathaniel/All%20Images/top%20line.png';
  const bottomLineUrl = 'https://cdn.jiro.build/Nathaniel/All%20Images/bottom%20line.png';
  return <section aria-label="Bandeau graphique décoratif, sans référence à des partenaires" className="w-full bg-[#0B0A0B] overflow-hidden flex flex-col select-none py-0">
    <style>{`
      @keyframes horizontalScroll { 0% { transform: translateX(0%); } 100% { transform: translateX(-50%); } }
      @keyframes horizontalScrollReverse { 0% { transform: translateX(-50%); } 100% { transform: translateX(0%); } }
      .animate-marquee-left { animation: horizontalScroll 55s linear infinite; }
      .animate-marquee-left:hover { animation-play-state: paused; }
      .animate-line-marquee-left { animation: horizontalScroll 300s linear infinite; }
      .animate-line-marquee-right { animation: horizontalScrollReverse 300s linear infinite; }
    `}</style>
    <div className="w-full h-[24px] overflow-hidden flex relative opacity-80"><div className="flex w-max animate-line-marquee-left shrink-0">{[1, 2, 3, 4, 5, 6].map(i => <Image key={`top-${i}`} src={topLineUrl} alt="Motif décoratif supérieur" width={1200} height={24} className="h-[24px] w-auto object-cover shrink-0" unoptimized referrerPolicy="no-referrer" />)}</div></div>
    <div className="my-[24px] w-full overflow-hidden flex relative group"><div className="flex items-center gap-[40px] w-max animate-marquee-left group-hover:[animation-play-state:paused] shrink-0">{repeatedLogos.map((LogoComponent, idx) => <div key={idx} className="opacity-70 hover:opacity-100 transition-opacity duration-200 cursor-pointer flex items-center justify-center shrink-0"><LogoComponent /></div>)}</div></div>
    <div className="w-full h-[24px] overflow-hidden flex relative opacity-80"><div className="flex w-max animate-line-marquee-right shrink-0">{[1, 2, 3, 4, 5, 6].map(i => <Image key={`bottom-${i}`} src={bottomLineUrl} alt="Motif décoratif inférieur" width={1200} height={24} className="h-[24px] w-auto object-cover shrink-0" unoptimized referrerPolicy="no-referrer" />)}</div></div>
  </section>;
}
