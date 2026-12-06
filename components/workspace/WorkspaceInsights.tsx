import {monthlyActivity,requestProgress} from '@/lib/workspace-overview';
import Link from 'next/link';
import {ArrowUpRight,MessageCircle,ShieldCheck,FileCheck2,ChartNoAxesColumn} from 'lucide-react';
import {Card,CardContent,CardHeader,CardTitle} from '@/components/ui/card';
import {Button} from '@/components/ui/button';
import type {PortalSnapshot} from '@/lib/client-portal/model';
import type {PlatformSnapshot} from '@/lib/platform-admin/model';
export default function WorkspaceInsights({client,admin,base}:{client?:PortalSnapshot;admin?:PlatformSnapshot;base:string}){
 const requests=client?.requests||admin?.requests||[];
 const {completed,percent:ratio}=requestProgress(requests);
 const bars=monthlyActivity(client?.transactions||admin?.operations||[]);
 const maximum=Math.max(...bars.map(b=>b.count),1);
 return <aside className="hf-insights" aria-label={admin?'Synthèse du registre':'Synthèse de mon espace'}>
  <Card className="hf-profile-stat"><CardHeader><CardTitle>Votre suivi</CardTitle><span className="hf-subtle">Un aperçu, en toute simplicité.</span></CardHeader><CardContent><div className="hf-progress-ring" role="img" aria-label={`${completed} demande(s) traitée(s) sur ${requests.length}`}><svg viewBox="0 0 132 132" aria-hidden="true"><circle cx="66" cy="66" r="57"/><circle cx="66" cy="66" r="57" strokeDasharray={`${ratio*3.5814} 358.14`}/></svg><div className="hf-ring-center"><FileCheck2 size={30} strokeWidth={1.4}/></div><span>{ratio} %</span></div><h3>{admin?'Les dossiers avancent.':`Bonjour${client?.profile.name?' '+client.profile.name.split(' ')[0]:''} !`}</h3><p>{completed} / {requests.length} demande(s) traitée(s)</p><small>Sur les demandes chargées dans cet espace.</small></CardContent></Card>
  <Card className="hf-activity-widget"><CardHeader><div className="hf-widget-title"><CardTitle>Votre activité</CardTitle><ChartNoAxesColumn size={18} aria-hidden="true"/></div><span className="hf-subtle">{admin?'Écritures':'Mouvements'} par mois</span></CardHeader><CardContent><div className="hf-mini-chart" role="img" aria-label={`${admin?'Écritures':'Mouvements'} des six derniers mois. Détail disponible ci-dessous.`}>{bars.map(b=><div key={b.label}><span style={{height:`${Math.round(b.count/maximum*90)}px`}}/><small>{b.label}</small></div>)}</div><details className="hf-chart-detail"><summary>Voir les nombres exacts</summary>{bars.map(b=><p key={b.label}>{b.label} : {b.count}</p>)}</details></CardContent></Card>
  <Card className="hf-help-widget"><CardHeader><CardTitle>{admin?'Vos outils':'Besoin d’un coup de main ?'}</CardTitle></CardHeader><CardContent><Link className="hf-contact-row" href={`${base}/${admin?'validations':'messages'}`}><span><MessageCircle size={20}/></span><div><strong>{admin?'Dossiers à valider':'Assistance HelvetiaFlow'}</strong><small>{admin?'Revoir les demandes':'Messagerie de votre espace'}</small></div><ArrowUpRight size={16}/></Link><Link className="hf-contact-row" href={`${base}/securite`}><span><ShieldCheck size={20}/></span><div><strong>Sécurité de votre accès</strong><small>Mot de passe et second facteur</small></div><ArrowUpRight size={16}/></Link><Button asChild variant="brand" className="hf-help-cta"><Link href={`${base}/${admin?'journal':'documents'}`}>{admin?'Ouvrir le journal':'Mes documents'}<ArrowUpRight size={16}/></Link></Button></CardContent></Card>
 </aside>;
}
