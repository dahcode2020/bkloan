'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import {useEffect,useId,useRef,useState} from 'react';
import {useRouter,usePathname} from 'next/navigation';
import {ArrowUpRight,Search} from 'lucide-react';
export interface WorkspaceDestination{label:string;href:string;}
/** Navigation-only local search. No account data, API query, logging or query-string storage. */
export default function WorkspaceSearch({items}:{items:WorkspaceDestination[]}){
 const { t: tr, locale } = useI18n();
 const[query,setQuery]=useState(''),[open,setOpen]=useState(false),[active,setActive]=useState(0);
 const id=useId(),root=useRef<HTMLDivElement>(null),router=useRouter(),pathname=usePathname();
 const results=items.filter(i=>tr(i.label).toLocaleLowerCase(locale).normalize('NFD').replace(/\p{Diacritic}/gu,'').includes(query.trim().toLocaleLowerCase(locale).normalize('NFD').replace(/\p{Diacritic}/gu,''))).slice(0,7);
 useEffect(()=>{setQuery('');setOpen(false);setActive(0);},[pathname]);
 useEffect(()=>{const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[]);
 function choose(index:number){const result=results[index];if(result){setOpen(false);setQuery('');router.push(result.href);}}
 const expanded=open&&!!query.trim();
 return <div className="hf-search" ref={root}>
  <Search size={18} aria-hidden="true"/><label htmlFor={id} className="sr-only">{tr("Rechercher une rubrique")}</label>
  <input id={id} type="search" role="combobox" aria-autocomplete="list" aria-expanded={expanded} aria-controls={`${id}-results`} aria-activedescendant={expanded&&results[active]?`${id}-${active}`:undefined} placeholder={tr("Rechercher dans votre espace…")} maxLength={80} autoComplete="off" value={query} onChange={e=>{setQuery(e.target.value);setOpen(true);setActive(0);}} onFocus={()=>setOpen(true)} onBlur={()=>setOpen(false)} onKeyDown={e=>{if(e.key==='Escape')setOpen(false);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setOpen(true);setActive(i=>Math.max(0,Math.min(results.length-1,i+(e.key==='ArrowDown'?1:-1))));}if(e.key==='Enter'&&expanded){e.preventDefault();choose(active);}}}/>
  <ul id={`${id}-results`} role="listbox" aria-label={tr("Rubriques de votre espace")} hidden={!expanded} className="hf-search-results">{results.map((item,index)=><li id={`${id}-${index}`} key={item.href} role="option" aria-selected={index===active} onPointerDown={e=>e.preventDefault()} onMouseEnter={()=>setActive(index)} onClick={()=>choose(index)}><span>{tr(item.label)}</span><ArrowUpRight size={15} aria-hidden="true"/></li>)}{!results.length&&<li role="presentation" className="hf-search-empty">{tr("Aucune rubrique trouvée.")}</li>}</ul>
 </div>;
}
