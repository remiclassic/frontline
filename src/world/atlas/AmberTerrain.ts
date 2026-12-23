const ramp=(a:number,b:number,v:number)=>{
  const u=Math.min(1,Math.max(0,(v-a)/(b-a)));
  return u*u*(3-2*u);
};
// Preserve all three relay approaches on a broad bench. A pair of
// saddles along the spawn axis bypass the outer volcanic rim.
export function amberHeight(x:number,z:number,h:number){
  const r=Math.hypot(.76*x,z);
  if(r<141||r>415)return h;
  const angle=Math.atan2(z,x);
  const d=r+9*Math.cos(11*angle)+5*Math.sin(.087*x-.141*z);
  const fault=23*ramp(168,198,d)+33*ramp(217,242,d)+31*ramp(257,312,d);
  const taper=ramp(59,154,Math.abs(z))*(1-ramp(326,414,r));
  return h+taper*fault;
}
