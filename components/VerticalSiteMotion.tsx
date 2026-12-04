'use client';
import { MotionConfig } from 'framer-motion';
import type { ReactNode } from 'react';

/** Keep the existing site composition while respecting system motion preferences. */
export default function VerticalSiteMotion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
