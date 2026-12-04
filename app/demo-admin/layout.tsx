import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { DemoAccessProvider } from '@/components/demo-admin/DemoAccess';
export const metadata:Metadata={title:'Administration de démonstration — HelvetiaFlow',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';
export default function DemoLayout({children}:{children:ReactNode}) { return <DemoAccessProvider>{children}</DemoAccessProvider>; }
