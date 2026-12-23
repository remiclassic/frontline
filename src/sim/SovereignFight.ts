import type { Vector3 } from 'three/webgpu';
import type { Match } from './Match';
import type { Soldier } from './Soldier';

export type SovereignCast={
  kind:'cinder'|'crown'|'summon';
  remaining:number; duration:number;
  sites:Vector3[]; radius:number; inner:number;
  breakHP:number; breakMax:number;
};

const order=['cinder','crown','summon'] as const;

export function sovereignDanger(c:SovereignCast,pos:Vector3) {
  if(c.kind==='summon')return false;
  for(const q of c.sites){
    const d2=(pos.x-q.x)**2+(pos.z-q.z)**2;
    if(d2>=c.inner**2 && d2<c.radius**2 && Math.abs(pos.y-q.y)<=3)return true;
  }
  return false;
}

/** One telegraph at a time. Cast sites are snapshots, shared by the hazard
 * test and the renderer, so dodging at the last instant really works. */
export class SovereignFight {
  readonly maxHp=5200;
  enraged=false;
  exposed=0;
  cast?:SovereignCast;
  private delay=1.9;
  private turn=0;
  private joined=false;
  private hpLeft=this.maxHp;

  constructor(private m:Match,readonly actor:Soldier,
    private portals:(count:number)=>Vector3[],private summon:(sites:Vector3[])=>void){
    actor.hp=this.maxHp;
  }

  get channeling(){return !!this.cast || this.exposed>0;}
  get engaged(){return this.joined;}

  /** Allies can finish the encounter once the player has joined the fight. */
  damage(attacker:Soldier|null,amount:number) {
    if(!attacker || attacker.team!==this.m.player.team || amount<=0)return 0;
    if(attacker===this.m.player)this.joined=true;
    else amount*=.46;
    if(this.exposed>0)amount*=1.5;
    if(!this.joined)amount=Math.min(amount,Math.max(0,this.actor.hp-1));
    return amount;
  }

  hurt(amount:number){
    if(this.actor.hp<=0)return;
    this.hpLeft=this.actor.hp;
    if(!this.enraged && this.actor.hp<=this.maxHp*.5){
      this.enraged=true;
      this.m.ev.emit('sovereignRage',this);
    }
    const cast=this.cast;
    if(cast?.kind!=='summon')return;
    cast.breakHP=Math.max(0,cast.breakHP-amount);
    if(!cast.breakHP){
      this.cast=undefined;
      this.exposed=3;
      this.delay=1.25;
      // Spend the opening attacking, even if the interrupt used the
      // last round. Give each survivor a fresh magazine for the burst.
      for(const s of this.m.squad){
        if(s.state!=='alive')continue;
        for(const slot of s.slots)if(slot.def.kind==='gun')slot.ammo=slot.def.mag;
        if(s.slot.def.kind==='gun')s.reloadT=0;
      }
      this.m.ev.emit('sovereignBreak',this);
    }
  }

  /** A lost actor resurfaces with the same health and no pending zones. */
  resurface(){
    this.actor.hp=this.hpLeft;
    this.cast=undefined;
    this.exposed=0;
    this.delay=1.9;
  }

  end(){
    this.cast=undefined;
    this.exposed=0;
    this.m.ev.emit('sovereignFall',this);
  }

  private begin(){
    const {m,actor}=this;
    let kind:SovereignCast['kind']=order[this.turn++%order.length];
    let sites:Vector3[]=[];
    if(kind==='summon'){
      sites=this.portals(this.enraged?4:3);
      if(!sites.length)kind='cinder';
    }
    if(kind==='crown')sites=[actor.pos.clone()];
    if(kind==='cinder'){
      // Lock on to the player first, then distinct allies. When the squad
      // bunches up, leave the same clear route out of the fire.
      const limit=this.enraged?4:2;
      for(const s of [m.player,...m.squad]){
        if(s.state!=='alive'||sites.some(q=>q.distanceToSquared(s.pos)<3.5**2))continue;
        sites.push(s.pos.clone());
        if(sites.length===limit)break;
      }
    }
    const duration=kind==='summon'?3:kind==='crown'?2.6:2;
    const radius=kind==='summon'?1.75:kind==='crown'?13:this.enraged?4.3:3.35;
    const breakMax=kind==='summon'?(this.enraged?340:250):0;
    this.cast={kind,remaining:duration,duration,sites,radius,inner:kind==='crown'?4.5:0,breakHP:breakMax,breakMax};
    this.m.ev.emit('sovereignCast',this.cast);
  }

  private impact(c:SovereignCast){
    this.m.ev.emit('sovereignImpact',c);
    if(c.kind==='summon'){this.summon(c.sites);return;}
    const crown=c.kind==='crown';
    for(const ally of this.m.squad){
      if(ally.state!=='alive'||!sovereignDanger(c,ally.pos))continue;
      const amount=(crown?49:32)+(this.enraged?8:0);
      this.m.damage(ally,ally.isPlayer?amount:amount*.65,this.actor,false,false,crown?'Hollow Crown':'Cinderfall');
    }
  }

  tick(dt:number){
    if(this.m.over || this.actor.state!=='alive')return;
    if(this.exposed>0){this.exposed=Math.max(0,this.exposed-dt);return;}
    if(this.cast){
      const c=this.cast;
      c.remaining=Math.max(0,c.remaining-dt);
      if(!c.remaining){
        this.cast=undefined;
        this.delay=this.enraged?1.55:2.55;
        this.impact(c);
      }
      return;
    }
    this.delay-=dt;
    if(this.delay<=0 && !this.actor.windup && this.actor.zombieStrike<=0)this.begin();
  }
}
