import 'server-only';
import {trackingReady} from '@/lib/withdrawal-tracking/config';
import {communicationsStatus,verificationStatus} from '@/lib/communications/config';
import { createClientAuthClient, requireClient } from '@/lib/client/auth';
import type { PortalData, PortalSnapshot } from './model';
export async function readClientPortal():Promise<PortalData>{
  await requireClient();
  if(process.env.CLIENT_PORTAL_ENABLED!=='true')return {state:'disabled'};
  try{
    const client=await createClientAuthClient();
    if(!client)return {state:'unavailable'};
    const {data,error}=await client.rpc('client_portal_snapshot');
    if(error)return {state:error.message.includes('portal_unlinked')?'unlinked':error.message.includes('portal_mfa_required')?'mfa':'unavailable'};
    if(data?.schema_version!==9||!data?.profile||!['accounts','transactions','requests','beneficiaries','notifications','messages','cards','credit_decisions','documents','kyc_cases','withdrawal_tracking'].every(k=>Array.isArray(data[k])))return {state:'unavailable'};
    let selfCardsReady=false;let fictionalCardsReady=false;
    try { const capability=await client.rpc('client_portal_capabilities'); selfCardsReady=!capability.error&&capability.data?.schema_version===9&&capability.data?.self_card_association===true; fictionalCardsReady=selfCardsReady&&capability.data?.self_fictional_cards===true; } catch { /* Optional capability stays disabled on old databases. */ }
    return {state:'ready',selfCardsReady,fictionalCardsReady,trackingReady:trackingReady(),snapshot:data as PortalSnapshot,documentUploadReady:communicationsStatus().documents_ready,verification:verificationStatus()};
  }catch{return {state:'unavailable'};}
}
