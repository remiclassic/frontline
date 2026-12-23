import { activeSignature } from './Signatures';
import { veiled } from './Powers';
import { Vector3 } from 'three/webgpu';
import { dampAngle, fbm, mulberry32, smoothstep, vnoise, yawTo } from '../core/math';
import { MAT_STONE, MAT_WOOD, raySphere, type Collider } from '../world/Colliders';
import type { Match, TraceResult } from './Match';
import type { Soldier } from './Soldier';
import type { BeastEncounter } from './BeastEncounter';
import { DirtClod } from './DirtClod';

type Tree={pos:Vector3,size:number,height:number,yaw:number,fall:number,hit:boolean,col:Collider};
// Bend a broad patchwork of stands with two independent fields. The finer
// octaves break up the edge, leaving connected meadows between dense groves.
function grove(x:number,z:number){
  const u=x+48*(vnoise(x/42,z/42,823)-.5);
  const v=z+48*(vnoise(x/42,z/42,712)-.5);
  return fbm(u/66,v/66,4,191);
}
export const ROCK_REACH=5.35, BOG_RADIUS=13;
export const herdMoves={
  leader:{reach:7,radius:1.9,tell:1.05,span:.48},
  mini:{reach:4.7,radius:1.12,tell:.6,span:.36},
} as const;
export type Animal={
  id:number,maxHp:number,hurtAt:number,diedAt:number,target?:Soldier,
  phase:'graze'|'chase'|'windup'|'lunge'|'recover'|'flee'|'fallen'|'emerge'|'scoop',progress:number,
  pos:Vector3,hp:number,leader:boolean,cave:boolean,pack?:Animal,home?:Animal,
  yaw:number,speed:number,ready:number,alert:boolean,goal:Vector3,path:number[],route:number,
  stuck:number,inside:boolean,patch:Vector3,routed:boolean,turn:number,
  wave:number,panicked:boolean,tossAt:number
};
const dist=(a:Vector3,b:Vector3)=>Math.hypot(a.x-b.x,a.z-b.z);
const bodyRadius=(a:Animal)=>a.cave?2.45:a.leader?1.45:.78;
const turns=[0,.55,-.55,1,-1,1.54,-1.54,1.95,-1.95];
const surface={t:0,nx:0,ny:0,nz:0,mat:0};
export class Valley {
  readonly trees=new Map<Collider,Tree>();
  readonly fallen:Tree[]=[];
  readonly rocks:Vector3[]=[];
  readonly bogs:Vector3[]=[];
  readonly herd:Animal[]=[];
  readonly leaders:Animal[]=[];
  readonly caves:Animal[]=[];
  readonly clods:DirtClod[]=[];
  private readonly nearby:Collider[]=[];
  private readonly neighbours:Animal[]=[];
  private readonly solids:Collider[]=[];
  private readonly rng=mulberry32(71231);
  private readonly mud=new WeakMap<Soldier,number>();
  private readonly nextAttack=new WeakMap<Soldier,number>();
  private called=false;
  private scattered=false;
  private trampled=new Set<Animal>();
  private shoves=new Map<Soldier,{x:number;z:number;remaining:number}>();
  private inMud=false;
  private bogUntil=0;
  get trapped(){return this.m.time<this.bogUntil;}
  constructor(private m:Match,private boss:BeastEncounter){
    const {col,terrain,nav}=m;
    const camp=this.point(-272,65);
    boss.camp.copy(camp);
    for(const [x,z] of [[-180,85],[-91,-78],[48,52],[160,-42],[130,142],[-45,215],[246,-195],[245,55],[-242,-132],[0,-226]]){
      this.bogs.push(this.point(x,z));
      nav.addDynamic(x,z,13,13,0);
    }
    for(let x=-345;x<=345;x+=48)for(let z=-345;z<=345;z+=48){
      const p=this.point(x+this.rng()*24,z+this.rng()*24);
      if(dist(p,camp)<14||dist(p,boss.pos)<10||this.wet(p,18)||!terrain.isWild(p.x,p.z)||col.resolveCircle(p,4,p.y,6,.2))continue;
      this.rocks.push(p);
      this.solids.push(col.addCyl(p.x,p.z,3,p.y-2,p.y+5,MAT_STONE));
      nav.addDynamic(p.x,p.z,4,4,0);
    }
    for(const [x,z] of [[-190,8],[-48,110],[113,-105],[196,98],[-76,-207]]){
      const cave=this.spawn(this.free(x,z,4),false,true);
      this.caves.push(cave);
    }
    for(const [x,z] of [[-153,38],[-20,-105],[95,97]]){
      const lead=this.spawn(this.free(x,z),true);
      this.leaders.push(lead);
      for(let i=0;i<6;i++)this.spawn(this.free(x+8*Math.sin(i),z+8*Math.cos(i))).pack=lead;
    }
    for(let i=0;i<125;i++){
      const p=this.free(this.rng()*620-310,this.rng()*620-310);
      if(dist(p,camp)>46)this.spawn(p);
    }
    // A pair grazes on the approach to the first pack, outside aggro range.
    this.spawn(this.free(-227,59));
    this.spawn(this.free(-224,63));
    const pine=mulberry32(21847),spacing=4.8;
    for(let x=-396;x<396;x+=spacing)for(let z=-396;z<396;z+=spacing){
      const px=x+.9+pine()*3,pz=z+.9+pine()*3;
      const density=grove(px,pz);
      if(pine()>=smoothstep(.37,.5,density))continue;
      const p=this.point(px,pz);
      if(dist(p,camp)<9||dist(p,boss.pos)<6||this.wet(p,14)||!terrain.isWild(p.x,p.z)||
        this.caves.some(c=>dist(c.pos,p)<6)||col.resolveCircle(p,2.72,p.y,4,.2)||
        this.rocks.some(q=>(q.x-p.x)**2+(q.z-p.z)**2<10**2))continue;
      const height=.64+.56*smoothstep(.38,.78,density)+.75*pine();
      const size=.6+.35*height+.29*pine();
      const c=col.addCyl(p.x,p.z,.35*size,p.y-.6,p.y+10*height,MAT_WOOD);
      this.trees.set(c,{pos:p,size,height,yaw:pine()*Math.PI*2,fall:-1,hit:false,col:c});
    }
    // Farm rails are too narrow for the map's original path grid. Route the
    // party and packs around them until the corresponding segment breaks.
    const rails=new Map<number,number[]>();
    for(const b of m.dyn.breakables)if(b.alive&&b.kind==='fence'){
      rails.set(b.id,nav.addDynamic(b.x,b.z,b.len/2,.08,b.yaw));
    }
    m.ev.on('propBreak',b=>{
      nav.removeDynamic(rails.get(b.id));
      rails.delete(b.id);
    });
    // Cull overlaps after scattering so each animal can leave its grazing spot.
    for(const a of this.herd)if(!a.cave){
      a.pos=this.free(a.pos.x,a.pos.z,a.leader?1.1:.55);
      a.patch.copy(a.pos);a.goal.copy(a.pos);
      if(!a.leader)a.ready=1+(a.id*1.73)%5;
    }
  }
  dispose(){
    for(const c of [...this.trees.keys(),...this.solids].reverse())this.m.col.remove(c);
  }
  private point(x:number,z:number){return new Vector3(x,this.m.terrain.heightAt(x,z),z);}
  private free(x:number,z:number,r=1.4){
    for(let i=0;i<120;i++){
      const p=this.point(x+3*Math.sqrt(i)*Math.cos(i*2.4),z+3*Math.sqrt(i)*Math.sin(i*2.4));
      if(!this.m.nav.isBlocked(p.x,p.z)&&!this.m.col.resolveCircle(p,r,p.y,4,.2))return p;
    }
    return this.point(x,z);
  }
  private spawn(pos:Vector3,leader=false,cave=false,id=this.herd.length){
    const maxHp=cave?160:leader?920:84;
    const a:Animal={pos,leader,cave,id,maxHp,hp:maxHp,goal:pos.clone(),yaw:cave?0:id*2.4,speed:0,
      hurtAt:-Infinity,diedAt:-Infinity,phase:'graze',progress:0,
      ready:0,alert:false,path:[],route:0,inside:false,stuck:0,patch:pos.clone(),routed:false,turn:id%2?1:-1,
      wave:0,panicked:false,tossAt:0};
    this.herd[id]=a;
    return a;
  }
  wet(p:Vector3,r=BOG_RADIUS){return this.bogs.some(q=>(q.x-p.x)**2+(q.z-p.z)**2<r*r);}
  footing(s:Soldier){
    if(!this.wet(s.pos)){this.mud.delete(s);return 1;}
    if(!this.mud.has(s)){
      this.mud.set(s,this.m.time+1.25);
      if(s.isPlayer)this.m.notice('Bogged down · Move toward dry ground');
    }
    return this.m.time<this.mud.get(s)! ? 0 : .32;
  }
  // A charge commits to its line even when the ordinary route skirts mud.
  obstacle(p:Vector3,rush:boolean){
    if(rush&&this.rocks.some(q=>dist(p,q)<ROCK_REACH&&dist(p,q)<dist(this.boss.pos,q)))return 'rock';
    if(!this.wet(p))this.inMud=false;
    else if(!this.inMud){
      this.inMud=true;
      this.bogUntil=this.m.time+4;
      return 'mud';
    }
    return '';
  }
  clearTrees(p:Vector3,yaw:number){
    this.m.col.near(p.x,p.z,3.5,this.nearby);
    for(const c of this.nearby){
      const tree=this.trees.get(c);
      if(!tree||dist(p,tree.pos)>3.4)continue;
      this.m.col.remove(c);
      this.trees.delete(c);
      tree.fall=0;tree.yaw=yaw;
      this.fallen.push(tree);
      this.m.ev.emit('pineFall',tree.pos);
    }
  }
  private visible(from:Vector3,to:Vector3){
    const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,d=Math.hypot(dx,dy,dz);
    return d<1||!this.m.col.raycast(from.x,from.y+1,from.z,dx/d,dy/d,dz/d,d-.3,surface);
  }
  // Negative parts below the existing body sentinel address stable herd slots.
  trace(r:TraceResult,x:number,y:number,z:number,dx:number,dy:number,dz:number){
    for(const a of this.herd){
      if(!a.hp)continue;
      const p=a.pos;
      let rad=a.cave?2.45:a.leader?1.55:.74;
      let cx=p.x,cy=p.y+rad,cz=p.z;
      let t=raySphere(x,y,z,dx,dy,dz,cx,cy,cz,rad);
      // Both glowing arches project beyond the rock's central volume.
      if(a.cave)for(const side of [-1,1]){
        const mouthZ=p.z+side*2.82;
        const mouth=raySphere(x,y,z,dx,dy,dz,p.x,p.y+1.42,mouthZ,1.45);
        if(mouth<t){cy=p.y+1.42;cz=mouthZ;rad=1.45;t=mouth;}
      }
      // Broadside heads (especially the leader's) extend beyond the body.
      // Cull off-axis animals before testing the second, animated volume.
      if(!a.cave&&Math.abs((p.x-x)*dz-(p.z-z)*dx)<3.5){
        const scale=a.leader?.66:.27;
        const level=a.phase==='graze'&&!a.speed?2.25:a.phase==='windup'?2.55:3.45;
        const hx=p.x-Math.sin(a.yaw)*3.1*scale,hy=p.y+level*scale,hz=p.z-Math.cos(a.yaw)*3.1*scale;
        const head=raySphere(x,y,z,dx,dy,dz,hx,hy,hz,1.65*scale);
        if(head<t){cx=hx;cy=hy;cz=hz;rad=1.65*scale;t=head;}
      }
      if(t>=r.t)continue;
      r.type='beast';r.t=t;r.part=-2-a.id;r.mat=a.cave?MAT_STONE:MAT_WOOD;
      r.head=false;r.soldier=r.vehicle=null;
      r.nx=(x+t*dx-cx)/rad;r.ny=(y+t*dy-cy)/rad;r.nz=(z+t*dz-cz)/rad;
    }
  }
  blast(s:Soldier,p:Vector3,r:number,dmg:number){
    this.herd.forEach((a,i)=>{
      const d=p.distanceTo(a.pos);
      if(a.hp&&d<r&&this.visible(p,a.pos))this.boss.hit(s,dmg*(1-d/r),-i-2);
    });
  }
  startRush(){this.trampled.clear();}

  // Each animal can be caught only once per charge. A small boar goes
  // down immediately, while a leader can survive and scatter.
  trample(){
    const p=this.boss.pos;
    for(const a of this.herd){
      if(!a.hp||a.cave||this.trampled.has(a)||a.pos.distanceToSquared(p)>(a.leader?3.6:2.85)**2)continue;
      this.trampled.add(a);
      this.hit(null,a.leader?120:a.hp,-2-a.id);
      if(a.hp)this.scatter(a,p);
      this.m.ev.emit('trampled',a);
    }
  }

  // Push across the lane, never along it into the same boulder.
  shove(s:Soldier){
    const b=this.boss,p=s.pos,c=Math.cos(b.yaw),sn=Math.sin(b.yaw);
    const lateral=(p.x-b.pos.x)*c-(p.z-b.pos.z)*sn;
    const side=lateral>=0?1:-1;
    const speed=Math.max(1,5.4-Math.abs(lateral))/.32;
    this.shoves.set(s,{x:c*side*speed,z:-sn*side*speed,remaining:.32});
  }
  private moveShoves(dt:number){
    for(const [s,push] of this.shoves){
      if(s.state!=='alive'){this.shoves.delete(s);continue;}
      let left=Math.min(dt,push.remaining);
      push.remaining-=left;
      const p=s.pos;
      while(left>0){
        const step=Math.min(.02,left);
        p.x+=push.x*step;p.z+=push.z*step;
        this.m.col.resolveCharacter(p,.42,p.y,s.bodyHeight);
        p.y=Math.max(p.y,this.m.infantryFloor(s));
        left-=step;
      }
      if(push.remaining<=0)this.shoves.delete(s);
    }
  }

  hit(s:Soldier|null,dmg:number,part:number){
    const a=this.herd[-2-part];
    if(!a?.hp || !this.boss.hp || !(dmg>0))return;
    a.hp=Math.max(0,a.hp-dmg);
    a.hurtAt=this.m.time;
    if(a.pack?.hp)a.pack.alert=true;
    if(!a.hp){
      this.begin(a,'fallen');
      a.diedAt=this.m.time;
      a.alert=false;
      a.target=undefined;
      if(a.cave){
        a.wave=0;
        // Drop on the side the hunter approached, where a refill is visible.
        const p=this.m.player,dir=p.pos.clone().sub(a.pos).setY(0).normalize();
        if(!dir.lengthSq())dir.z=1;
        this.m.dropAmmoBox(p,a.pos.x+dir.x*5,a.pos.z+dir.z*5,this.m.duration);
      }
      if(a.leader){
        this.m.shop.rewardPackLeader();
        this.m.notice('Pack leader down · +75 credits');
      }
      // Clearing either objective disrupts the entire group, including
      // animals midway through an attack. Survivors retreat, not despawn.
      if(a.leader||a.cave){
        for(const b of this.herd)if(b.hp&&(b.pack===a||b.home===a))this.scatter(b,a.pos);
      }
      this.m.ev.emit('herdDown',a);
    }else{
      if(!a.cave&&(!a.routed||s?.isPlayer)){
        a.routed=false;
        a.alert=true;
        if(a.phase==='flee')this.begin(a,'graze');
      }
      this.m.ev.emit('herdHit',a);
    }
    if(s)this.m.ev.emit('hit',{attacker:s,head:false,killed:!a.hp,beast:this.boss,part});
  }

  private begin(a:Animal,phase:Animal['phase']){
    a.phase=phase;
    a.progress=a.speed=0;
  }

  private scatter(a:Animal,from:Vector3){
    this.begin(a,'flee');
    // The boss call must not undo a player's progress clearing a den or
    // pack. A surviving leader scattered by a charge may still regroup.
    a.routed=!a.leader;
    a.alert=false;
    a.target=undefined;
    a.route=0;
    const away=yawTo(a.pos.x-from.x,a.pos.z-from.z)+(a.id%5-2)*.27;
    a.goal.copy(a.pos);
    a.goal.x-=Math.sin(away)*27;
    a.goal.z-=Math.cos(away)*27;
  }

  private hatch(cave:Animal,dt:number){
    const {time,player}=this.m;
    if(cave.phase!=='windup'){
      const nearby=player.state==='alive'&&dist(cave.pos,player.pos)<=90;
      if(!nearby&&!this.called&&!cave.wave)return;
      if(!cave.panicked&&nearby){
        cave.panicked=true;
        cave.wave=4;
        cave.ready=time;
        this.m.ev.emit('herdPanic',cave);
      }
      if(time<cave.ready)return;
      // One alarm per cave. Later reinforcements trickle in normally.
      // Living defenders and bodies still fading share four stable slots.
      const group=this.herd.filter(a=>a.home===cave);
      if(cave.wave)cave.wave=Math.min(cave.wave,4-group.filter(a=>a.hp).length);
      if(group.length>=4&&!group.some(a=>time-a.diedAt>=5&&!a.hp))return;
      this.begin(cave,'windup');
      this.m.ev.emit('herdWindup',cave);
      return;
    }
    const tell=cave.wave&&cave.wave<4?1.15:1.5;
    cave.progress=Math.min(1,cave.progress+dt/tell);
    if(cave.progress<1)return;
    const old=this.herd.find(a=>a.home===cave&&!a.hp&&time-a.diedAt>=5);
    const side=this.m.player.pos.z<cave.pos.z?-1:1;
    let door:Vector3|undefined;
    for(const direction of [side,-side]){
      const p=this.point(cave.pos.x,cave.pos.z+direction*3.7);
      if(this.m.col.resolveCircle(p,.6,p.y,2)||this.herd.some(a=>a.hp&&dist(a.pos,p)<bodyRadius(a)+.8)||
         this.m.soldiers.some(s=>s.state==='alive'&&s.dist2({pos:p})<1.5**2))continue;
      door=p;break;
    }
    if(!door)return;
    const b=this.spawn(door,false,false,old?.id);
    b.home=cave;
    b.yaw=door.z>cave.pos.z?Math.PI:0;
    this.begin(b,'emerge');
    this.m.ev.emit('herdEmerge',b);
    if(cave.wave)cave.wave--;
    this.begin(cave,'graze');
    cave.ready=time+(cave.wave?0:16.5);
  }

  private prey(a:Animal){
    let best:Soldier|undefined,score=Infinity;
    for(const s of this.m.soldiers){
      if(s.state!=='alive')continue;
      const d=s.dist2(a);
      if(veiled(this.m,s,d))continue;
      // Prefer an existing quarry unless another hunter closes in.
      const cost=d*(a.target===s?.72:1);
      if(cost<score){best=s;score=cost;}
    }
    return best;
  }

  private caught(a:Animal){
    if(!this.wet(a.pos)){a.inside=false;return false;}
    if(!a.inside){
      a.inside=true;
      a.stuck=this.m.time+2;
      if(a.phase!=='flee')this.begin(a,'recover');
    }
    return this.m.time<a.stuck;
  }

  // Occupancy is shared by idle walkers, pursuit and committed lunges.
  // Reject only steps that make overlap worse, so a crowd can separate.
  private gather(a:Animal,step:number){
    this.neighbours.length=0;
    const r=bodyRadius(a)+step+3;
    for(const b of this.herd){
      if(b===a||!b.hp)continue;
      const x=b.pos.x-a.pos.x,z=b.pos.z-a.pos.z;
      if(x*x+z*z<r*r)this.neighbours.push(b);
    }
  }
  private blocked(a:Animal,q:Vector3){
    if(this.m.col.resolveCircle(q,a.leader?.95:.48,q.y,2,.55))return true;
    for(const b of this.neighbours){
      const gap=bodyRadius(a)+bodyRadius(b);
      const x=q.x-b.pos.x,z=q.z-b.pos.z;
      if(x*x+z*z<gap*gap&&x*x+z*z<(a.pos.x-b.pos.x)**2+(a.pos.z-b.pos.z)**2)return true;
    }
    return false;
  }

  /** The tell fixes the line. A sidestep, tree or bog can prevent contact.
   * Resolve in short steps so the same attack works at low frame rates. */
  private attack(a:Animal,dt:number){
    const move=a.leader?herdMoves.leader:herdMoves.mini;
    if(a.phase==='windup'){
      a.progress=Math.min(1,a.progress+dt/move.tell);
      if(a.progress===1)this.begin(a,'lunge');
      return;
    }
    if(a.phase==='recover'){
      a.progress=Math.min(1,a.progress+dt/(a.leader?1.45:1.05));
      if(a.progress===1)this.begin(a,'chase');
      return;
    }
    a.speed=move.reach/move.span;
    let left=Math.min(1-a.progress,dt/move.span)*move.reach;
    this.gather(a,left);
    while(left>0){
      const d=Math.min(left,.4);
      const q=this.point(a.pos.x-Math.sin(a.yaw)*d,a.pos.z-Math.cos(a.yaw)*d);
      if(this.blocked(a,q))break;
      a.pos.copy(q);
      a.progress=Math.min(1,a.progress+d/move.reach);
      if(this.caught(a))return;
      for(const s of this.m.soldiers){
        if(s.state!=='alive'||s.dist2(a)>move.radius**2||Math.abs(a.pos.y-s.pos.y)>move.radius||!this.visible(a.pos,s.pos))continue;
        // The sides and back of a passing boar cannot bite a dodging hunter.
        if((s.pos.x-a.pos.x)*Math.sin(a.yaw)+(s.pos.z-a.pos.z)*Math.cos(a.yaw)>.4)continue;
        const armor=activeSignature(this.m,s)==='thornback'?.65:1;
        const before=s.hp;
        this.m.damage(s,(a.leader?18:7)*armor,null,false,false,a.leader?'Pack leader':'Mini Thornback');
        if(s.hp<before){
          s.hurtX=a.pos.x;s.hurtZ=a.pos.z;
          s.impact(this.m.time,a.pos.x,a.pos.z,before-s.hp);
          this.m.ev.emit('herdImpact',{animal:a,target:s});
          if(s.isPlayer)this.m.ev.emit('herdStrike',a);
        }
        this.begin(a,'recover');
        return;
      }
      left-=d;
      if(left===0&&a.progress<1-1e-6)return;
    }
    this.begin(a,'recover');
  }

  toss(source:Animal|BeastEncounter,prey:Soldier){
    if(!source.hp||!this.boss.hp||prey.state!=='alive'||this.clods.some(c=>c.source===source))return;
    if('leader' in source){
      this.begin(source,'scoop');
      source.tossAt=this.m.time+4.6;
    }
    const clod=new DirtClod(this.m,source,prey);
    this.clods.push(clod);
    this.m.ev.emit('dirtWindup',clod);
  }

  private updateClods(dt:number){
    for(let i=this.clods.length-1;i>=0;i--){
      const c=this.clods[i],a=c.source;
      const active=this.boss.hp&&c.advance(this.m,dt);
      if('leader' in a&&a.phase==='scoop'){
        if(active&&c.phase==='windup')a.progress=c.progress;
        else this.begin(a,'recover');
      }
      if(!active)this.clods.splice(i,1);
    }
  }

  /** Stand behind a living packmate, with enough separation for the
   * tusks to swing. A lone leader falls back to the close-range rush. */
  private command(a:Animal,prey:Soldier,d:number,dt:number){
    let front:Animal|undefined,best=Infinity;
    for(const b of this.herd){
      if(b.pack!==a||!b.hp||b.routed)continue;
      const score=dist(b.pos,prey.pos)+.38*dist(b.pos,a.pos);
      if(score<best){best=score;front=b;}
    }
    if(!front)return false;
    const p=prey.pos,gap=dist(front.pos,p);
    // If the screen is still catching up, slow down before reaching
    // the fight. Distant leaders still answer the boss at full pace.
    if(d>39){this.walk(a,p,dt,d<58?6.2:9.2);return true;}
    const protectedSide=(front.pos.x-p.x)*(a.pos.x-p.x)+(front.pos.z-p.z)*(a.pos.z-p.z)>0;
    const screened=gap<4||gap<d&&protectedSide;
    if(d>=9&&screened&&this.m.time>=a.tossAt){
      this.toss(a,prey);
      return true;
    }
    // Follow the nearest outrider's line until it closes to striking
    // distance. Then hold the angle rather than crossing over the prey.
    const anchor=gap>4&&protectedSide?front.pos:a.pos;
    const bearing=yawTo(anchor.x-p.x,anchor.z-p.z);
    const range=Math.min(26,Math.max(17,gap+6));
    const x=p.x-Math.sin(bearing)*range,z=p.z-Math.cos(bearing)*range;
    if(Math.hypot(x-a.goal.x,z-a.goal.z)>3)a.route=0;
    a.goal.set(x,this.m.terrain.heightAt(x,z),z);
    if(dist(a.goal,a.pos)>2.5)this.walk(a,a.goal,dt,6.6);
    else a.yaw=yawTo(p.x-a.pos.x,p.z-a.pos.z);
    return true;
  }

  private think(a:Animal,dt:number){
    const time=this.m.time;
    a.speed=0;
    if(this.caught(a))return;
    if(a.phase==='flee'){
      a.progress=Math.min(1,a.progress+dt/5);
      if(a.progress<1)this.walk(a,a.goal,dt);
      else{
        this.begin(a,'graze');
        a.patch.copy(a.pos);a.goal.copy(a.pos);a.ready=time+2;
      }
      return;
    }
    if(!this.boss.hp||a.phase==='scoop')return;
    if(a.phase==='emerge'){
      a.progress=Math.min(1,a.progress+dt/.72);
      if(a.progress===1){this.begin(a,'chase');a.alert=true;}
      return;
    }
    if(a.phase==='windup'||a.phase==='lunge'||a.phase==='recover'){
      this.attack(a,dt);
      return;
    }
    if(a.routed){this.graze(a,dt);return;}
    const prey=this.prey(a);
    if(!prey)return;
    const d=dist(a.pos,prey.pos);
    const responding=this.called&&(a.leader||a.pack?.hp||a.home?.hp);
    const notice=a.leader?58:a.pack?.hp?50:34;
    if(d<notice||a.pack?.hp&&a.pack.alert||responding||this.called&&d<60)a.alert=true;
    // Stop a stray from tailing the entire expedition after losing contact.
    if(!responding&&d>(a.home?.hp?125:90)&&time-a.hurtAt>7)a.alert=false;
    if(a.alert){
      if(a.pack?.hp)a.pack.alert=true;
      if(a.target!==prey)a.route=0;
      a.target=prey;
      a.phase='chase';
      if(a.leader&&this.command(a,prey,d,dt))return;
      const move=a.leader?herdMoves.leader:herdMoves.mini;
      if(d<=move.reach&&this.visible(a.pos,prey.pos)){
        a.yaw=yawTo(prey.pos.x-a.pos.x,prey.pos.z-a.pos.z);
        if((this.nextAttack.get(prey)??0)>time)return;
        // Stagger threats to one hunter so every rush has a readable tell.
        this.nextAttack.set(prey,time+.65);
        this.begin(a,'windup');
        this.m.ev.emit('herdWindup',a);
        return;
      }
      this.walk(a,prey.pos,dt);
    }else this.graze(a,dt);
  }

  private graze(a:Animal,dt:number){
    const time=this.m.time;
    if(a.target){
      a.target=undefined;a.route=0;
      a.patch.copy(a.pos);a.goal.copy(a.pos);
    }
    a.phase='graze';
    if(a.leader){
      if(dist(a.goal,a.pos)<4||time>=a.ready){
        a.goal=this.free(a.pos.x*.76+this.rng()*110-55,a.pos.z*.76+this.rng()*110-55);
        a.ready=time+23;a.route=0;
      }
      this.walk(a,a.goal,dt);
    }else if(a.pack?.hp){
      // Six distinct positions prevent the whole pack walking to the
      // leader's exact footprint or waiting at the same fence post.
      const angle=(a.id-a.pack.id)*Math.PI/3;
      const radius=5+.6*(a.id%3);
      a.goal.copy(a.pack.pos);
      a.goal.x+=Math.sin(angle)*radius;
      a.goal.z+=Math.cos(angle)*radius;
      if(dist(a.pos,a.goal)>1.8)this.walk(a,a.goal,dt);
    }else if(this.m.player.dist2(a)<230**2){
      // Root for a few seconds between short walks around the same patch.
      if(time>=a.ready){
        const angle=this.rng()*Math.PI*2;
        a.goal.copy(a.patch);
        a.goal.x+=3.5*Math.sin(angle);a.goal.z+=3.5*Math.cos(angle);
        if(this.wet(a.goal)||this.m.nav.isBlocked(a.goal.x,a.goal.z))a.goal.copy(a.pos);
        a.ready=time+7+this.rng()*4;a.route=0;
      }
      if(dist(a.pos,a.goal)>.45)this.walk(a,a.goal,dt);
    }
  }

  private walk(a:Animal,target:Vector3,dt:number,paceOverride?:number){
    const {m}=this,d=dist(a.pos,target);
    if(!d)return;
    const direct=d<9&&this.visible(a.pos,target);
    if(!direct&&m.time>=a.route){
      // Split the responding packs on approach, then converge inside the last clearing.
      let x=target.x,z=target.z;
      const pack=a.leader?a:a.pack;
      if(this.called&&a.alert&&pack&&d>28){
        const side=this.leaders.indexOf(pack)-1;
        x+=side*22*Math.cos(m.player.yaw);z-=side*22*Math.sin(m.player.yaw);
      }
      a.path=m.nav.findPath(a.pos.x,a.pos.z,x,z);
      a.route=m.time+1+this.rng();
    }
    while(a.path.length&&Math.hypot(a.path[0]-a.pos.x,a.path[1]-a.pos.z)<2.7)a.path.splice(0,2);
    const heading=yawTo((direct?target.x:a.path[0]??target.x)-a.pos.x,(direct?target.z:a.path[1]??target.z)-a.pos.z);
    const pursuit=a.leader?9.2:a.pack?.hp?8.65:7.9;
    const pace=(paceOverride??(a.phase==='flee'?5:a.alert?pursuit:a.leader?2:a.pack?.hp?3.5:1.35))*(a.inside?.25:1);
    const step=Math.min(d,pace*dt);
    this.gather(a,step);
    let dx=-Math.sin(heading),dz=-Math.cos(heading);
    if(a.alert&&a.pack?.hp&&d>5&&d<22){
      // Two outriders on either side leave a lane for the crowned leader.
      const flank=(a.id%3-1)*.47*Math.min(1,(d-5)/4,(22-d)/4);
      dx+=Math.cos(heading)*flank;dz-=Math.sin(heading)*flank;
    }
    for(const b of this.neighbours){
      const x=a.pos.x-b.pos.x,z=a.pos.z-b.pos.z;
      const gap=bodyRadius(a)+bodyRadius(b)+.55;
      if(x*x+z*z>=gap*gap)continue;
      const length=Math.max(.01,Math.hypot(x,z)),push=(gap-length)/length;
      dx+=x*push;dz+=z*push;
    }
    // Keep the chosen side while skirting a trunk instead of changing
    // direction at every contact. Wider turns let a trapped animal back out.
    const aim=yawTo(dx,dz);
    for(const turn of turns){
      const yaw=aim+turn*a.turn;
      const q=this.point(a.pos.x-Math.sin(yaw)*step,a.pos.z-Math.cos(yaw)*step);
      if(this.blocked(a,q))continue;
      if(turn<0)a.turn*=-1;
      a.pos.copy(q);a.yaw=dampAngle(a.yaw,yaw,14,dt);a.speed=pace;break;
    }
  }
  update(dt:number){
    const {m,boss}=this;
    this.moveShoves(dt);
    this.updateClods(dt);
    for(const s of m.soldiers)if(s.ai&&s.knockdownT>0)s.knockdownT=Math.max(0,s.knockdownT-dt);
    for(const tree of this.fallen){
      if(tree.fall>=1)continue;
      tree.fall=Math.min(1,tree.fall+dt/.95);
      if(tree.fall<.8||tree.hit)continue;
      tree.hit=true;
      for(const s of m.soldiers){
        const dx=s.pos.x-tree.pos.x,dz=s.pos.z-tree.pos.z;
        const along=-dx*Math.sin(tree.yaw)-dz*Math.cos(tree.yaw);
        if(s.state==='alive'&&along>0&&along<13*tree.height&&Math.abs(dx*Math.cos(tree.yaw)-dz*Math.sin(tree.yaw))<1.4*tree.size){
          m.damage(s,24,null,false,false,'Falling pine');s.knockdownT=.5;
        }
      }
    }
    if(!boss.hp&&!this.scattered){
      this.scattered=true;
      for(const a of this.herd){
        if(!a.hp)continue;
        if(a.cave){a.wave=0;this.begin(a,'graze');}
        else this.scatter(a,boss.pos);
      }
    }
    if(!this.called&&boss.engaged&&boss.hp){
      this.called=true;
      m.ev.emit('herdCall',boss);
      if(this.leaders.some(a=>a.hp))m.notice('Call the Herd · Packs closing in!');
    }
    for(const a of this.herd){
      if(!a.hp)a.progress=Math.min(1,(m.time-a.diedAt)/4);
      else if(a.cave){if(boss.hp)this.hatch(a,dt);}
      else this.think(a,dt);
    }
  }
}
