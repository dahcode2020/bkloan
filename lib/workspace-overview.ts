/** Presentation-only counts on the loaded snapshot. Never sums unlike currencies. */
export function requestProgress(requests:ReadonlyArray<{status:string}>){
 const completed=requests.filter(request=>request.status==='completed').length;
 return {completed,total:requests.length,percent:requests.length?Math.round(completed*100/requests.length):0};
}
export function monthlyActivity(events:ReadonlyArray<{created_at:string}>,now=new Date(),locale='fr-FR'){
 return Array.from({length:6},(_,i)=>{
  const date=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-5+i,1));
  const key=date.toISOString().slice(0,7);
  return {key,label:date.toLocaleDateString(locale,{month:'short',timeZone:'UTC'}),count:events.filter(event=>event.created_at.startsWith(`${key}-`)).length};
 });
}
