// The same lift envelope drives Walker prediction and the regional host.
export const lifts=[[-4,82,6,34],[-112,84,8,37],[24,104,7,36]] as const;
function ease(t:number){
 const k=Math.min(1,Math.max(0,t));
 return k*k*(3-2*k);
}
export function thermal(x:number,y:number,z:number,rain:boolean){
 for(const [cx,cz,r,cap] of lifts){
   const d=Math.hypot(cx-x,cz-z);
   if(d<r&&y<cap)return ease((r-d)/(.6*r))*ease((cap-y)/4)*(rain?3:6.1);
 }
 return 0;
}
