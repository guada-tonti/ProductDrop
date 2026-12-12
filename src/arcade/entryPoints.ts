export const ENTRY_TYPES = ['screen','box'] as const;
export type EntryType = typeof ENTRY_TYPES[number];
export const ENTRY_NAMES = [
  ['Bakelite television','Diner ticket dispenser'],
  ['Capsule television','Mission ticket terminal'],
  ['Veneer television','Printed coupon display'],
  ['Portable CRT','Bonus ticket dispenser'],
  ['Sports video monitor','Courtside pass tray'],
  ['Frosted Y2K display','Y2K reward printer'],
] as const;
// Real 3D props anchored at the walls; fronts and controls protrude into the room.
export const ENTRY_PLACEMENTS: Record<EntryType,{wall:'left'|'right';depth:number}> = {
  screen:{wall:'left',depth:23},
  box:{wall:'left',depth:23},
};
