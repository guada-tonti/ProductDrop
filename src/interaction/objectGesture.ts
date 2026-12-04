/** Shared ownership prevents camera navigation from competing with a product drag. */
export const objectGesture = {
  owner: null as string | null,
  pointerId: null as number | null,
  suppressClickUntil: 0,
};
export const suppressObjectDragClick = () => performance.now() < objectGesture.suppressClickUntil;
