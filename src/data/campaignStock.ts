import { useSyncExternalStore } from 'react';
import { CAMPAIGN_EDITIONS, editionStock } from './campaign';
export type EditionStock = ReturnType<typeof editionStock>;
const values=new Map<string,EditionStock>(CAMPAIGN_EDITIONS.map(e=>[e.id,editionStock(e.total,e.sold)]));
const listeners=new Set<()=>void>();
const subscribe=(listener:()=>void)=>{listeners.add(listener);return ()=>{listeners.delete(listener);};};
/** API integration point. Only a changed edition updates its stock texture. */
export function updateCampaignStock(id:string,total:number,sold:number) {
  if(!values.has(id))throw new Error(`Unknown collection model: ${id}`);
  const next=editionStock(total,sold),previous=values.get(id)!;
  if(next.total===previous.total && next.sold===previous.sold)return;
  values.set(id,next);listeners.forEach(notify=>notify());
}
export function useCampaignStock(id:string) {
  return useSyncExternalStore(subscribe,()=>values.get(id)!);
}
