'use client';
import React from 'react';
import Image from 'next/image';
interface ColoredIconProps {
  src: string;
  color?: string;
  className?: string;
  width?: number | string;
  height?: number | string;
  alt?: string;
}
export const ColoredIcon: React.FC<ColoredIconProps> = ({ src, color, className = '', width = 24, height = 24, alt = 'icon' }) => {
  const w = typeof width === 'number' ? `${width}px` : width;
  const h = typeof height === 'number' ? `${height}px` : height;
  if (color) return <div className={`inline-block shrink-0 ${className}`} style={{ width: w, height: h, backgroundColor: color, WebkitMaskImage: `url("${src}")`, maskImage: `url("${src}")`, WebkitMaskSize: 'contain', maskSize: 'contain', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat', WebkitMaskPosition: 'center', maskPosition: 'center' }} aria-label={alt} />;
  const numW = typeof width === 'number' ? width : parseInt(width as string, 10) || 24;
  const numH = typeof height === 'number' ? height : parseInt(height as string, 10) || 24;
  return <Image src={src} alt={alt} width={numW} height={numH} className={`shrink-0 ${className}`} unoptimized referrerPolicy="no-referrer" />;
};
