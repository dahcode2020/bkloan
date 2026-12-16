import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ADMIN_CONFIG } from '@/lib/admin/config';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: `${ADMIN_CONFIG.label} — ${ADMIN_CONFIG.productName}`, robots: { index: false, follow: false, nocache: true } };
export default function AdminRootLayout({ children }: { children: ReactNode }) { return children; }
