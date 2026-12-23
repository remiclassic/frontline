// Counts only non-interactive camp extras. Residents are always available.
const bands=[[1,10],[3,8],[5,5],[7,2]] as const;
export const ambientCount=(players:number)=>bands.find(([limit])=>players<=limit)?.[1]??0;
