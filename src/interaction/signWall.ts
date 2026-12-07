import {useSyncExternalStore} from 'react';
export const SIGN_STYLES = [
  {name:'Permanent Marker', font:'"Kampus Permanent Marker", cursive'},
  {name:'jr!hand', font:'"Kampus JR Hand", cursive'},
  {name:'Rock Salt', font:'"Kampus Rock Salt", cursive'},
];
export type WallSignature = {name:string;style:number;x:number;y:number};
const key='kampus-wall-signatures-v1';
let signatures:WallSignature[]=[];
try { const rows=JSON.parse(localStorage.getItem(key)||'[]');
  if(Array.isArray(rows)) signatures=rows.filter(s=>typeof s?.name==='string'&&s.name.length<=32&&Number.isInteger(s.style)&&s.style>=0&&s.style<3&&Number.isFinite(s.x)&&s.x>=.14&&s.x<=.86&&Number.isFinite(s.y)&&s.y>=.08&&s.y<=.92).slice(-80);
} catch { /* Storage can be unavailable; the editor reports failed saves. */ }
let snapshot={open:false,signatures};
const listeners=new Set<()=>void>();
const emit=()=>listeners.forEach(listener=>listener());
export const wallStore={
  subscribe(listener:()=>void){listeners.add(listener);return ()=>{listeners.delete(listener);};},
  getSnapshot:()=>snapshot,
  open(){window.dispatchEvent(new Event('kampus:interaction-click'));snapshot={...snapshot,open:true};emit();},
  close(){snapshot={...snapshot,open:false};emit();},
  removeLast(){
    const next=snapshot.signatures.slice(0,-1);localStorage.setItem(key,JSON.stringify(next));
    snapshot={...snapshot,signatures:next};emit();
  },
  save(signature:WallSignature){
    const next=[...snapshot.signatures,signature].slice(-80);
    localStorage.setItem(key,JSON.stringify(next));
    snapshot={open:false,signatures:next};emit();
  },
};
export const useWall=()=>useSyncExternalStore(wallStore.subscribe,wallStore.getSnapshot);
