'use client';
import {useEffect,useRef,type ReactNode} from 'react';
import {animate} from 'framer-motion';
/** Content stays visible without JS. Motion is vertical, interruptible and never locks input. */
export default function WorkspaceMain({children,className,id,routeKey}:{children:ReactNode;className?:string;id?:string;routeKey:string}){
 const ref=useRef<HTMLElement>(null);
 useEffect(()=>{
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(!ref.current||preference.matches)return;
  const node=ref.current;
  let cancelled=false;
  const reset=()=>{node.style.transform='';node.style.opacity='';};
  const animation=animate(node,{opacity:[.88,1],y:[6,0]},{type:'spring',bounce:0,duration:.36});
  void animation.then(()=>{if(!cancelled)reset();});
  const stopOnPreference=()=>{if(preference.matches){animation.stop();reset();}};
  preference.addEventListener('change',stopOnPreference);
  return()=>{cancelled=true;animation.stop();reset();preference.removeEventListener('change',stopOnPreference);};
 },[routeKey]);
 return <main ref={ref} id={id} className={className}>{children}</main>;
}
