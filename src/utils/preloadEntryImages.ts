import {preloadEntryTexture} from './progressiveTextures';
import {CAMPAIGN_PHOTOS} from '../data/campaignPhoto';
import {CAMPAIGN_PRODUCTS} from '../data/campaign';
/** Runs before fonts/Canvas. Reuses the same assets when the scene mounts. */
export function preloadEntryImages(){
  const firstProduct=CAMPAIGN_PRODUCTS.find(product=>product.segmentId==='cruiser-50');
  const urls=[firstProduct?.imageUrl,...CAMPAIGN_PHOTOS.filter(photo=>photo.sectionIndex===0).map(photo=>photo.url)];
  urls.forEach((url,index)=>{if(url)preloadEntryTexture(url,-100+index);});
}
