export interface RadioSettings {
  musicVolume:number; interferenceVolume:number; transitionWidth:number;
  filterIntensity:number; smoothing:number; interference:boolean; tuningSeconds:number;
}
export const DEFAULT_RADIO_SETTINGS:RadioSettings={musicVolume:.24,interferenceVolume:.18,transitionWidth:6,filterIntensity:.8,smoothing:.22,interference:true,tuningSeconds:2.2};
export function sanitizeSettings(value:RadioSettings):RadioSettings{
  const clamp=(n:number,min:number,max:number,fallback:number)=>Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;
  return {musicVolume:clamp(value.musicVolume,0,.65,.24),interferenceVolume:clamp(value.interferenceVolume,0,.2,.18),transitionWidth:clamp(value.transitionWidth,1,14,6),filterIntensity:clamp(value.filterIntensity,0,1,.8),smoothing:clamp(value.smoothing,.04,1,.22),interference:Boolean(value.interference),tuningSeconds:clamp(value.tuningSeconds,.8,5,2.2)};
}
export interface RadioMix {tracks:{index:number;gain:number}[];noise:number;cutoff:number;weakness:number;nearest:number;}
const smooth=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
/** Outgoing station -> radio only -> incoming station. Never mix two decades. */
export function tuningMix(from:number,to:number,progress:number,settings:RadioSettings):RadioMix{
  const p=Math.max(0,Math.min(1,progress));
  const outgoing=from>=0?1-smooth(p/.25):0,incoming=smooth((p-.65)/.35);
  const weakness=from<0?1-incoming:p<.25?1-outgoing:1-incoming;
  return {tracks:outgoing>.0001?[{index:from,gain:outgoing}]:incoming>.0001?[{index:to,gain:incoming}]:[],noise:settings.interference?weakness:0,weakness,cutoff:18000*(1100/18000)**(settings.interference?weakness*settings.filterIntensity:0),nearest:p<.5&&from>=0?from:to};
}
/** A connector occupies the end of the previous section; header anchors are fully tuned. */
export function radioMix(z:number,starts:readonly number[],settings:RadioSettings):RadioMix{
  let index=0;while(index<starts.length-1&&z<=starts[index+1])index++;
  for(let i=1;i<starts.length;i++){
    const t=(starts[i]+settings.transitionWidth-z)/settings.transitionWidth;
    if(t<=0||t>=1)continue;
    const mix=tuningMix(i-1,i,t,settings);
    return {...mix,nearest:t<.5?i-1:i};
  }
  return {tracks:[{index,gain:1}],noise:0,cutoff:18000,weakness:0,nearest:index};
}
