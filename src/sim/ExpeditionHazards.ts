/** Deterministic arena events. A checkpoint only needs the return number.
 * Each event reuses the arena's normal warning and evasion rules. */
export type Hazard={kind:'wave'|'blast',x:number,z:number,r:number,tell:number,power:number,yaw?:number,len?:number};
type Arena={x:number,z:number,width:number,depth:number};
type HazardCard={name:string,hint:string,period:number,cast:(a:Arena,n:number)=>Hazard[]};
const cards:HazardCard[]=[
  {name:'Cross tide',hint:'Watch for a second wave from the opposite bank. Jump over each crest.',period:9,
    cast:({width,z},n)=>{
      const side=n%2?-1:1;
      return [0,1].map(i=>({kind:'wave',x:side*(i?-1:1)*width/2,z,r:1.38,tell:1.55+i*1.35,
        power:19,yaw:side*(i?1:-1)*Math.PI/2,len:width}));
    }},
  {name:'The sounding',hint:'The bell marks your position. Leave the ring before it sounds twice.',period:7,
    cast:({x,z})=>[1.48,3].map((tell,i)=>({kind:'blast',x,z,r:2.6+i*1.55,tell,power:23}))},
  {name:'Riven floor',hint:'A cross splits the floor. Move diagonally out of both lines.',period:8,
    cast:({x,z,width,depth})=>[
      {kind:'wave',x:-width/2,z,r:1.45,tell:1.6,power:17,yaw:Math.PI/2,len:width},
      {kind:'wave',x,z:-depth/2,r:1.45,tell:2,power:17,yaw:0,len:depth},
      {kind:'blast',x,z,r:3.65,tell:2.45,power:21}
    ]}
];
export function returnTide(cycle=0,difficulty='normal'){
  if(!cycle||difficulty==='story')return;
  return cards[(cycle-1)%cards.length];
}

export class HazardClock{
  private next=0;
  private count=0;
  constructor(readonly card:HazardCard,readonly veteran:boolean){}
  tick(dt:number,a:Arena){
    this.next+=dt;
    if(this.next<(this.count?this.card.period:4.5)*(this.veteran?.85:1))return;
    this.next=0;
    return this.card.cast(a,++this.count);
  }
}
