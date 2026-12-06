/** Fog ends at 72m. Keep a 2.2m poster edge margin, and 8m behind for scroll reversals. */
export function keepCampaignPhoto(cameraZ:number,photoZ:number){
  const distance=cameraZ-photoZ;
  return distance>=-8&&distance<=74.2;
}
