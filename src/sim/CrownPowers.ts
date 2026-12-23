import type { Match } from './Match';
import { castBlock } from './Powers';
import type { Soldier } from './Soldier';

export const CROWN_SKILLS={
  cinderfall:{
    name:'Cinderfall',duration:2,cooldown:22,radius:5,
    description:'Aim at a visible infected within 30 m. Four waves of fire burn a 5 m circle for 2 seconds. Costs 3 embers.'
  },
  hollowCrown:{
    name:'Hollow Crown',duration:4,cooldown:18,radius:8,
    description:'Interrupt and slow nearby lesser undead for 3 seconds. Gain a 30 HP ward for 4 seconds. Costs 3 embers.'
  }
} as const;
export type CrownSkill=keyof typeof CROWN_SKILLS;
export const emberCost=3,emberLimit=6;
export type CrownUse={
  id:CrownSkill; start:number; until:number; readyAt:number;
  owner:Soldier; spawn:number; pos:Soldier['pos'];
};

/** One encounter's borrowed powers. Ownership and the choice to use the
 * pair are resolved when binding Hollow Night, never by checking the outfit. */
export class CrownPowers {
  readonly uses:Partial<Record<CrownSkill,CrownUse>>={};
  private charge=emberCost;
  private ward=0;
  private pulses=0;
  private burning=false;
  get embers(){return this.charge;}

  constructor(private m:Match) {
    m.ev.on('kill',({attacker,target})=>{
      if(attacker===m.player && target.zombie)this.gain(.5);
    });
    m.ev.on('hurt',({attacker,target,amount})=>{
      if(attacker===m.player && target===m.zombies?.boss?.actor)this.gain(amount/450);
    });
  }

  private gain(amount:number){
    // A cast cannot immediately buy another cast by hitting a dense pack.
    if(!this.burning && !this.m.over && this.m.player.state==='alive')
      this.charge=Math.min(emberLimit,this.charge+amount);
  }

  private inCombat(){
    const z=this.m.zombies;
    return z?.crown===this && (z.phase==='wave'||z.phase==='boss'||z.phase==='escape');
  }

  private wardActive(){
    const use=this.uses.hollowCrown,p=this.m.player;
    return this.ward>0 && use && use.until>this.m.time && use.owner===p && use.spawn===p.spawnCount && p.state==='alive';
  }

  absorb(amount:number){
    if(amount<=0 || !this.wardActive())return amount;
    const taken=Math.min(this.ward,amount);
    this.ward-=taken;
    this.m.ev.emit('wardHit',this.m.player);
    return amount-taken;
  }

  state(id:CrownSkill){
    const m=this.m,use=this.uses[id];
    const ward=id==='hollowCrown';
    const blocked=castBlock(m) ?? (!this.inCombat()?'Wait for the horde':
      this.charge<emberCost?'Need 3 embers · Fight the horde':undefined);
    return {id,...CROWN_SKILLS[id],blocked,embers:this.charge,
      readyIn:Math.max(0,(use?.readyAt??0)-m.time),
      activeFor:use && (!ward || this.wardActive())?Math.max(0,use.until-m.time):0,
      shield:ward && this.wardActive()?this.ward:0};
  }

  /** Aim assist favours the reticle. Lock the ground beneath a visible
   * creature once, so chasing enemies can outrun the later fire pulses. */
  private target(){
    const m=this.m,p=m.player,ox=p.pos.x,oy=p.pos.y+p.eye,oz=p.pos.z;
    const cp=Math.cos(p.pitch),fx=-Math.sin(p.yaw)*cp,fy=Math.sin(p.pitch),fz=-Math.cos(p.yaw)*cp;
    let best:Soldier|undefined,score=-Infinity;
    const hit={t:0,nx:0,ny:0,nz:0,mat:0};
    for(const foe of m.teams[1-p.team]){
      if(!foe.zombie || foe.state!=='alive' || foe.zombieRise>0 || foe.pos.distanceToSquared(p.pos)>30**2)continue;
      const {x,z}=foe.pos,y=foe.pos.y+(foe===m.zombies?.boss?.actor?1.94:foe.eye*.85);
      const dx=x-ox,dy=y-oy,dz=z-oz,d=Math.hypot(dx,dy,dz);
      const alignment=(dx*fx+dy*fy+dz*fz)/Math.max(.001,d);
      const fit=alignment-d*.001;
      if(alignment<.9 || fit<=score || m.smoked(ox,oy,oz,x,y,z) ||
          m.col.raycast(ox,oy,oz,dx/d,dy/d,dz/d,d-.1,hit) ||
          m.terrain.raycast(ox,oy,oz,dx/d,dy/d,dz/d,d-.1)<d-.1)continue;
      best=foe;score=fit;
    }
    return best;
  }

  activate(id:CrownSkill){
    const m=this.m,p=m.player,state=this.state(id);
    if(state.blocked){m.notice(state.blocked);return false;}
    if(state.readyIn){m.notice(state.name+' · Ready in '+Math.ceil(state.readyIn)+'s');return false;}
    const target=id==='cinderfall'?this.target():p;
    if(!target){m.notice('Aim at a visible infected within 30 m');return false;}
    const pos=target.pos.clone();
    this.charge-=emberCost;
    const use=this.uses[id]={id,owner:p,spawn:p.spawnCount,pos,start:m.time,
      until:m.time+state.duration,readyAt:m.time+state.cooldown};
    if(id==='cinderfall')this.pulses=0;
    else {
      this.ward=30;
      for(const foe of m.teams[1-p.team]){
        if(!foe.zombie || foe.state!=='alive' || foe.zombieRise>0 || foe===m.zombies?.boss?.actor ||
           m.reachableSupply(foe,pos.x,pos.y,pos.z,state.radius)===Infinity)continue;
        // Giants are too heavy to stagger. They still lose forward speed.
        if(foe.zombie==='colossus'){
          foe.taggedFor=Math.max(foe.taggedFor,1.5);
          continue;
        }
        foe.taggedFor=Math.max(foe.taggedFor,3);
        foe.cooldown=Math.max(foe.cooldown,1.6);
        foe.windup=foe.howling=0;
      }
    }
    m.ev.emit('crownUse',use);
    return true;
  }

  tick(dt:number){
    const m=this.m;
    if(!this.inCombat() || m.over)return;
    this.gain(dt/14);
    const fire=this.uses.cinderfall;
    if(!fire || this.pulses>=4 || m.time>fire.until)return;
    const q=fire.pos;
    while(this.pulses<4 && m.time-fire.start>=.22+.5*this.pulses){
      this.pulses++;
      this.burning=true;
      for(const foe of m.teams[1-fire.owner.team]){
        if(!foe.zombie || foe.state!=='alive' || foe.zombieRise>0 ||
          m.reachableSupply(foe,q.x,q.y,q.z,CROWN_SKILLS.cinderfall.radius)===Infinity)continue;
        m.damage(foe,this.pulses===1?48:28,fire.owner,false,false,'Cinderfall');
      }
      this.burning=false;
      m.ev.emit('crownFire',fire);
    }
  }
}
