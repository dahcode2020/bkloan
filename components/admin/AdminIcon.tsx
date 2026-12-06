import {LayoutDashboard,WalletCards,ArrowLeftRight,Bell,ClipboardList,Users,PanelsTopLeft,Files,Settings2,type LucideIcon} from 'lucide-react';
const icons:Record<string,LucideIcon>={accounts:WalletCards,transactions:ArrowLeftRight,notifications:Bell,overview:LayoutDashboard,requests:ClipboardList,clients:Users,content:PanelsTopLeft,documents:Files,settings:Settings2};
export default function AdminIcon({name,size=20}:{name:string;size?:number}){const Icon=icons[name]||LayoutDashboard;return <Icon aria-hidden="true" size={size} strokeWidth={1.65}/>;}
