import {WildDirector,WildBeast,type WildId} from './WildDirector';
import type {Match} from './Match';
import type {Soldier} from './Soldier';
import {pose,place} from './BellWild';

// Both sides face the same pack. Each replacement starts outside the Captains'
// safety radius and hunts toward the contested ground, never a specific team.
export class ArenaWild extends WildDirector{
  private nextPack=0;
  private wave=0;
  constructor(m:Match,private center?:{x:number,z:number},onKill?:(s:Soldier)=>void){
    super(m,{mode:'arena',difficulty:1,phase:()=>0,dens:[],onKill:(_,s)=>onKill?.(s)});
  }
  protected override direct(){
    if(!this.center||this.m.time<this.nextPack)return;
    this.nextPack=this.m.time+4;
    const species:WildId[]=['razorbug','burrower','spitter','razorbug','ironclaw','burrower'];
    const limit=Math.min(8,3+this.m.soldiers.length);
    for(let i=0;i<3&&this.beasts.length<limit;i++){
      const id=species[this.wave++%species.length];
      if(!this.spawn(id,this.center))this.spawn('razorbug',this.center);
    }
    for(const b of this.beasts)if(b.hp&&b.state==='roam')b.lure(this.center.x,this.center.z,this.m.time+8);
  }
}

export function packFrame(m:Match){
  return m.arenaWild?.beasts.map(b=>({id:b.id,uid:b.uid,...pose(b)}));
}
export type PackFrame=NonNullable<ReturnType<typeof packFrame>>;
export function applyPack(d:WildDirector,frame:PackFrame){
  // Keep rig references stable when a fallen beast leaves the middle of the array.
  const prior=new Map(d.beasts.map(b=>[b.uid,b]));
  d.beasts.length=0;
  for(const state of frame){
    const beast=prior.get(state.uid)??new WildBeast(state.id);
    beast.uid=state.uid;
    place(beast,state);
    d.beasts.push(beast);
  }
}
