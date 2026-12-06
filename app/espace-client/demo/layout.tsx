import type { ReactNode } from 'react';
import { ClientDemoProvider } from '@/components/client-portal/ClientDemo';
export default function ClientDemoLayout({children}:{children:ReactNode}){return <ClientDemoProvider>{children}</ClientDemoProvider>;}
