import { MAP_HALF } from '../world/Layout';
import type { Match } from './Match';
import { WildBeast, WildDirector, type WildId } from './WildDirector';

// Keep the same eight-beast budget. The Frostfang guards the north road,
// with a Nightstalker and an Ironclaw ranging deeper into Hollow Streets.
const dens=[
  {x:-50,z:-105}, {x:50,z:-224}, {x:-138,z:-34}, {x:79,z:0},
  {x:46,z:-49}, {x:-92,z:26}, {x:-100,z:-232}, {x:108,z:39},
];
const fauna:WildId[]=['frostfang','nightstalker','ironclaw','razorbug','burrower','razorbug','ironclaw','razorbug'];

export interface FrostPackState {
  serial:number;
  remaining:number;
  living:{id:WildId;uid:number;x:number;y:number;z:number;yaw:number;hp:number;armor:number[]}[];
}

/** Share the pooled pack, collision, visibility budget, hit volumes and cues.
 * Only the tempos and the location of the sanctuary differ from Frontiers. */
export class FrostPack extends WildDirector {
  private refillAt=65;

  constructor(m:Match,private sanctuary:(p:{x:number;z:number})=>boolean,save?:FrostPackState) {
    super(m,{
      difficulty:1,phase:()=>0,dens,mode:'frostfall',
      onCue:(cue,beast)=>m.ev.emit('frostCue',{cue,beast}),
      onKill:(beast,killer)=>{
        if(killer!==m.player)return;
        killer.kills++;
        m.ev.emit('frostHarvest',{id:'frost-'+beast.uid,pos:beast.pos.clone()});
      },
    });
    if(!this.restore(save))fauna.forEach((id,i)=>this.spawn(id,dens[i],true));
    this.rebuildGrid();
  }

  override safe(p:{x:number;z:number}) { return this.sanctuary(p); }

  protected override direct() {
    if(this.m.time<this.refillAt)return;
    this.refillAt=this.m.time+55+this.random()*18;
    // Replenish only one missing resident at a time, away from the player.
    const present=this.beasts.map(b=>b.id);
    for(let i=0;i<fauna.length;i++) {
      const k=present.indexOf(fauna[i]);
      if(k>=0)present.splice(k,1);
      else if(this.spawn(fauna[i],dens[i],true))return;
    }
  }

  snapshot():FrostPackState {
    return {serial:this.serial,remaining:Math.max(0,this.refillAt-this.m.time),
      living:this.beasts.filter(b=>b.hp>0).map(b=>({
        id:b.id,uid:b.uid,x:b.pos.x,y:b.pos.y,z:b.pos.z,yaw:b.yaw,hp:b.hp,armor:[...b.armor],
      }))};
  }

  private restore(save?:FrostPackState) {
    if(!save || !Number.isSafeInteger(save.serial) || save.serial<0 || save.serial>1e9 ||
      !Number.isFinite(save.remaining) || save.remaining<0 || save.remaining>75 ||
      !Array.isArray(save.living) || save.living.length>this.limit)return false;
    const residents:WildBeast[]=[];
    for(const b of save.living){
      if(!b || !fauna.includes(b.id) || !Number.isSafeInteger(b.uid) || b.uid<1 || b.uid>save.serial ||
        residents.some(q=>q.uid===b.uid) || ![b.x,b.y,b.z,b.yaw,b.hp].every(Number.isFinite) ||
        Math.max(Math.abs(b.x),Math.abs(b.z))>=MAP_HALF || b.hp<=0 ||
        !Array.isArray(b.armor) || b.armor.length!==3 ||
        b.armor.some(v=>!Number.isFinite(v)||v<0||v>1))return false;
      const q=new WildBeast(b.id);
      // Resume grounded, with no pending warning or strike from a previous run.
      q.reset(b.uid,b.x,this.m.groundAt(b.x,b.z,b.y),b.z,b.yaw);
      q.hp=Math.min(b.hp,q.maxHp);
      q.phase=q.hp<q.maxHp*.33?3:q.hp<q.maxHp*.65?2:1;
      for(let i=0;i<3;i++)q.armor[i]=b.armor[i];
      residents.push(q);
    }
    for(const b of residents)this.place(b);
    this.serial=save.serial;
    this.refillAt=save.remaining;
    return true;
  }
}
