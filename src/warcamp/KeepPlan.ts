export const decks=[
  ['Forgotten Depths','Royal crypt','Hidden vault','Catacombs','Seal chamber','Escape tunnel','Ossuary','Vigil','Moon shrine','Buried chapel'],
  ['Dungeon','Cistern','Prison cells','Guard station','Food stores','Wine cellar','Evidence','Questioning','Maintenance','Pump room'],
  ['Inner court','Banquet hall','Pantry','Kitchens','Armory','Smithy','Servants’ beds','Scullery','Barracks','Supply gate'],
  ['Council','Throne room','Archives','Royal library','War council','Commander','Treasury','Hall of heroes','Embassy','Officers'],
  ['Residence','Conservatory','Dressing room','Royal chambers','Study','Chapel','Guest rooms','Attendants','Private dining','Loggia'],
  ['Ramparts','Signal court','Archers','West walk','East walk','Watchtower','Field stores','Sentry post','Guardroom','Beacon'],
  ['High towers','Overlook','Bell tower','West gallery','East gallery','Flag tower','West view','Command lookout','Observation','East view']
];
export const pitch=5.5, height=(level:number)=>7.75+level*pitch;
export const levels=decks.map((_,i)=>i-2);
export const rooms=levels.flatMap(level=>decks[level+2].map((name,i)=>({
  level,name,i,x:i<2?0:[-17,-9,9,17][(i-2)%4],z:i===0?-48:i===1?-62:i<6?-52:-44
})));
export type Room=typeof rooms[number];
export interface Point {x:number;y:number;z:number}
export type Block=Point & {w:number;h:number;d:number;lock?:string};
export type Use=Point & {name:string;action:string;room:Room};
export const onFlight=(x:number,z:number)=>Math.abs(x)<1.6&&z< -44&&z> -52;
export const deckAt=(y:number)=>Math.max(-2,Math.min(4,Math.round((y-7.75)/pitch)));
export function location(p:Point){
  const a=Math.abs(p.x);
  const i=p.z< -56&&a<10?1:a<5?0:(p.z< -48?2:6)+(p.x< -13?0:p.x<0?1:p.x<13?2:3);
  return rooms[(deckAt(p.y)+2)*10+i];
}

export class KeepPlan {
  blocks:Block[]=[];
  private bins=new Map<number,Block[]>();
  private indexed=0;
  uses:Use[]=[];
  open=new Set<string>();
  floor(x:number,z:number,reference:number){
    const rise=onFlight(x,z)?(-44-z)*pitch/8:0;
    return height(Math.min(rise?3:4,deckAt(reference-rise)))+rise;
  }
  blocked(x:number,y:number,z:number,r=.34,h=1.8){
    // The camera asks for many samples per frame. Pad each cell by the
    // walker's radius so a single lookup covers both boots and lens.
    while(this.indexed<this.blocks.length){
      const b=this.blocks[this.indexed++];
      for(let u=Math.floor((b.x-b.w/2-.34)/4);u<=Math.floor((b.x+b.w/2+.34)/4);u++){
        for(let v=Math.floor((b.z-b.d/2-.34)/4);v<=Math.floor((b.z+b.d/2+.34)/4);v++){
          const key=u+64*v;
          if(!this.bins.has(key))this.bins.set(key,[]);
          this.bins.get(key)!.push(b);
        }
      }
    }
    const local=r>.34?this.blocks:this.bins.get(Math.floor(x/4)+64*Math.floor(z/4));
    return local?.some(b=>Math.abs(b.x-x)<b.w/2+r&&Math.abs(b.z-z)<b.d/2+r&&
      b.y+b.h/2>y+.04&&b.y-b.h/2<y+h&&(!b.lock||!this.open.has(b.lock)))??false;
  }
  move(p:Point,dx:number,dz:number){
    const attempt=(x:number,z:number)=>{
      const y=this.floor(x,z,p.y);
      if(Math.abs(p.y-y)>.3||this.blocked(x,y,z))return;
      p.x=x;p.z=z;p.y=y;
    };
    attempt(p.x+dx,p.z);
    attempt(p.x,p.z+dz);
  }
  clearance(p:Point,v:Point,length:number){
    let base=this.floor(p.x,p.z,p.y-1.65);
    for(let t=.05;t<=length;t+=.05){
      const x=p.x+t*v.x,y=p.y+t*v.y,z=p.z+t*v.z;
      base=this.floor(x,z,base);
      if(y<base+.2||y>base+pitch-.32||this.blocked(x,y-.16,z,.2,.32))return Math.max(0,t-.1);
    }
    return length;
  }
}
