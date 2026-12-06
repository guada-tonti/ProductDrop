import { COLLECTION_NAV } from './launch';
import { TunnelObjectConfig } from '../types/experience';

/** Figma 156:3872. Stock is demo data; change these values or replace with API data. */
export const CAMPAIGN_EDITIONS = [
  {id:'cruiser-50', name:'CRUISER 50', wall:'#A12B36', ink:'#F0E4CA', floor:'#86AA9A', ceiling:'#F0E4CA', canopy:'#BFC3C5', accent:'#262A33', lines:['LONG LIVE','ROCK &','ROLL'], secondary:['SHAKE, RATTLE & ROLL','TURN UP THE JUKEBOX'], total:100, sold:53},
  {id:'orbit-60', name:'ORBIT 60', wall:'#1F3548', ink:'#EDCEA1', floor:'#65ADD7', ceiling:'#ECD2AA', canopy:'#AA3226', accent:'#EBAE20', lines:['THE','EAGLE','HAS','LANDED'], secondary:['ONE GIANT LEAP','JULY 20, 1969'], total:100, sold:53},
  {id:'groove-70', name:'GROOVE 70', wall:'#E4A529', ink:'#F0D8B0', floor:'#C65C28', ceiling:'#35736C', canopy:'#583323', accent:'#35736C', lines:['BOOGIE','ALL','NIGHT'], secondary:['FEEL THE GROOVE','KEEP ON DANCING'], total:100, sold:53},
  {id:'volt-80', name:'VOLT 80', wall:'#F31579', ink:'#CEF52C', floor:'#7938AA', ceiling:'#171522', canopy:'#133DC6', accent:'#133DC6', lines:['INSERT','COIN TO','PLAY'], secondary:['PLAYER ONE READY','NEXT LEVEL'], total:100, sold:53},
  {id:'rebel-90', name:'REBEL 90', wall:'#35757D', ink:'#E9E5DC', floor:'#AE282D', ceiling:'#E9E5DC', canopy:'#939393', accent:'#262626', lines:['RULE','THE','STREETS'], secondary:['ABOVE THE RIM','NO RULES. NO LIMITS.'], total:100, sold:53},
  {id:'cyber-00', name:'CYBER 00', wall:'#8CC9E4', ink:'#F1F3F5', floor:'#344D63', ceiling:'#CBD0D6', canopy:'#DC91B2', accent:'#DC91B2', lines:['WELCOME','TO THE','FUTURE'], secondary:['SYSTEM ONLINE','THE FUTURE IS LOADING'], total:100, sold:53},
] as const;
export type CampaignEdition = typeof CAMPAIGN_EDITIONS[number];

export function editionStock(total: number, sold: number) {
  const capacity = Math.max(0, Math.floor(Number.isFinite(total) ? total : 0));
  const purchased = Math.max(0, Math.min(capacity, Math.floor(Number.isFinite(sold) ? sold : 0)));
  return { total:capacity, sold:purchased, left:capacity-purchased,
    soldRatio:capacity ? purchased/capacity : 0, leftRatio:capacity ? (capacity-purchased)/capacity : 0 };
}

/** Temporary photography only. Future GLBs can use the same InteractiveObject. */
export const CAMPAIGN_PRODUCTS: TunnelObjectConfig[] = CAMPAIGN_EDITIONS.flatMap((edition,index) => index===1 ? [] : [{
  id:edition.id, segmentId:edition.id, assetKind:'product-image' as const,
  imageUrl:`${import.meta.env.BASE_URL}campaign/products/${edition.id}.webp`,
  name:edition.name, shortTag:edition.name, year:edition.name.slice(-2)+'s', category:'KAMPUS / IC26 DROP',
  description:edition.lines.join(' '),
  culturalNote:edition.secondary.join(' · '),
  specs:[{label:'EDICIÓN',value:'IC26 DROP / FIRST EDITION'},{label:'DISPONIBLES',value:String(editionStock(edition.total,edition.sold).left)+' / '+edition.total}],
  position:[0,-0.05,COLLECTION_NAV[index].cameraZ-7] as [number,number,number],
  rotation:[0,0,0] as [number,number,number],scale:2.028,
  inspectScale:0.9,inspectDistance:3.8,inspectRotation:[0,0,0] as [number,number,number],
  inspectOffset:[-0.55,0.05,0] as [number,number,number],accentColor:edition.wall,
}]);
