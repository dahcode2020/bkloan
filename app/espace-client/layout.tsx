import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './portal.css';
import './client-workspace.css';
export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
export default function ClientPortalLayout({ children }: { children: ReactNode }) { return children; }
