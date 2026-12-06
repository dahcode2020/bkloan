import { notFound } from 'next/navigation';
import { requireClient } from '@/lib/client/auth';
import { readClientPortal } from '@/lib/client-portal/data';
import { CLIENT_SECTIONS } from '@/lib/client-portal/model';
import ClientWorkspace from '@/components/client-portal/ClientWorkspace';
import ClientSecurity from '@/components/client-portal/ClientSecurity';
export const maxDuration=60;
export default async function ClientSectionPage({params}:{params:Promise<{section:string}>}){
 const client=await requireClient();const {section}=await params;
 if(!CLIENT_SECTIONS.some(s=>s[0]===section))notFound();
 return <ClientWorkspace section={section} data={await readClientPortal()} email={client.email} security={section==='securite'?<ClientSecurity/>:undefined}/>;
}
