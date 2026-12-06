import { notFound } from 'next/navigation';
import { CLIENT_SECTIONS } from '@/lib/client-portal/model';
import ClientDemo from '@/components/client-portal/ClientDemo';
export default async function ClientDemoPage({params}:{params:Promise<{section?:string[]}>}){const {section=[]}=await params;if(section.length>1||!CLIENT_SECTIONS.some(s=>s[0]===(section[0]||'')))notFound();return <ClientDemo section={section[0]||''}/>;}
