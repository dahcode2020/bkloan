import { requireClient } from '@/lib/client/auth';
import { readClientPortal } from '@/lib/client-portal/data';
import ClientWorkspace from '@/components/client-portal/ClientWorkspace';
export default async function ClientAccountPage(){
 const client=await requireClient();const data=await readClientPortal();
 return <ClientWorkspace section="" data={data} email={client.email}/>;
}
