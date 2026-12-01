'use client';
import React from 'react';
import { motion } from 'framer-motion';

interface RollingNumberProps {
  value: string;
  isDark?: boolean;
  isHovered?: boolean;
  className?: string;
}
export const RollingNumber: React.FC<RollingNumberProps> = ({ value, isHovered = false, className = '' }) => {
  const chars = value.split('');
  const digitIndices: number[] = [];
  chars.forEach((char, index) => { if (/\d/.test(char)) digitIndices.push(index); });
  const totalDigits = digitIndices.length;
  return (
    <div className={`inline-flex items-center select-none ${className}`}>
      {chars.map((char, index) => {
        const isDigit = /\d/.test(char);
        if (!isDigit) return <span key={index} className="inline-block">{char}</span>;
        const digitPos = digitIndices.indexOf(index);
        const isLeftDigit = digitPos < totalDigits / 2;
        const targetDigit = parseInt(char, 10);
        const sequenceLength = 6;
        const digitList: number[] = [];
        if (isLeftDigit) {
          for (let i = sequenceLength - 1; i >= 0; i--) digitList.push((targetDigit + i * 3) % 10);
          digitList[digitList.length - 1] = targetDigit;
        } else {
          for (let i = 0; i < sequenceLength; i++) digitList.push((targetDigit + (sequenceLength - i) * 3) % 10);
          digitList[digitList.length - 1] = targetDigit;
        }
        const initialY = isLeftDigit ? '-83.33%' : '0%';
        const animateY = isLeftDigit ? '0%' : '-83.33%';
        return (
          <div key={`${index}-${isHovered ? 'hover' : 'idle'}`} className="inline-block relative overflow-hidden h-[68px] leading-[68px]" style={{ width: char === '1' ? '0.23em' : '0.35em' }}>
            <motion.div initial={{ y: initialY }} whileInView={{ y: animateY }} viewport={{ once: false, margin: '-20px' }} transition={{ duration: 0.8 + digitPos * 0.15, ease: [0.16, 1, 0.3, 1], delay: digitPos * 0.08 }} className="flex flex-col items-center absolute top-0 left-0 right-0">
              {digitList.map((d, dIdx) => <div key={dIdx} className="h-[68px] leading-[68px] flex items-center justify-center">{d}</div>)}
            </motion.div>
          </div>
        );
      })}
    </div>
  );
};
