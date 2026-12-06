import React from 'react';
import { CAMPAIGN_PRODUCTS } from '../../data/campaign';
import { getSegmentAtZ } from '../../data/scenes';
import { useExperience } from '../../store/experienceStore';
import { InteractiveObject } from './InteractiveObject';

/** A bounded residency window follows the physical camera, not the clicked destination.
 * Only the current and adjacent photography is decoded/uploaded. Evicted textures dispose.
 * The original ORBIT GLB lives once, outside this component, in both art directions. */
export const CollectionProducts:React.FC = () => {
  const {cameraStateRef,inspectedObjectId}=useExperience();
  const index=getSegmentAtZ(cameraStateRef.current.currentZ).index;
  return <>{CAMPAIGN_PRODUCTS.filter(p=>Math.abs(getSegmentAtZ(p.position[2]).index-index)<=1 || p.id===inspectedObjectId).map(p=><InteractiveObject key={p.id} config={p}/>)}</>;
};
