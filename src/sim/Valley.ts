import { activeSignature } from './Signatures';
import { Vector3 } from 'three/webgpu';
import { mulberry32, yawTo } from '../core/math';
import { MAT_STONE, MAT_WOOD, raySphere, type Collider } from '../world/Colliders';
import type { Match, TraceResult } from './Match';
import type { Soldier } from './Soldier';
import type { BeastEncounter } from './BeastEncounter';

type Tree={pos:Vector3,size:number,yaw:number,fall:number,hit:boolean,col:Collider};
type Animal={
  pos:Vector3,hp:number,leader:boolean,cave:boolean,pack?:Animal,home?:Animal,
  yaw:number,speed:number,ready:number,alert:boolean,goal:Vector3,path:number[],route:number,
  stuck:number,inside:boolean
};
const dist=(a:Vector3,b:Vector3)=>Math.hypot(a.x-b.x,a.z-b.z);
const surface={t:0,nx:0,ny:0,nz:0,mat:0};
export class Valley {
  readonly trees=new Map<Collider,Tree>();
  readonly fallen:Tree[]=[];
  readonly rocks:Vector3[]=[];
  readonly bogs:Vector3[]=[];
  readonly herd:Animal[]=[];
  readonly leaders:Animal[]=[];
  readonly caves:Animal[]=[];
  private readonly nearby:Collider[]=[];
  private readonly solids:Collider[]=[];
  private readonly rng=mulberry32(71231);
  private readonly mud=new WeakMap<Soldier,number>();
  private called=false;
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
      cave.ready=12;
      this.caves.push(cave);
    }
    for(const [x,z] of [[-153,38],[-20,-105],[95,97]]){
      const lead=this.spawn(this.free(x,z),true);
      this.leaders.push(lead);
      for(let i=0;i<6;i++)this.spawn(this.free(x+8*Math.sin(i),z+8*Math.cos(i))).pack=lead;
    }
    for(let i=0;i<125;i++){
      const p=this.free(this.rng()*620-310,this.rng()*620-310);
      if(dist(p,camp)>38)this.spawn(p);
    }
    for(let x=-396;x<396;x+=6)for(let z=-396;z<396;z+=6){
      const p=this.point(x+this.rng()*5,z+this.rng()*5);
      if(dist(p,camp)<9||dist(p,boss.pos)<6||this.wet(p,14)||!terrain.isWild(p.x,p.z)||
        this.caves.some(c=>dist(c.pos,p)<6)||col.resolveCircle(p,.65,p.y,4,.2)||
        this.rocks.some(q=>(q.x-p.x)**2+(q.z-p.z)**2<10**2))continue;
      const size=.92+this.rng()*.53;
      const c=col.addCyl(p.x,p.z,.35*size,p.y-.6,p.y+10*size,MAT_WOOD);
      this.trees.set(c,{pos:p,size,yaw:this.rng()*6.28,fall:-1,hit:false,col:c});
    }
    // Cull overlaps after scattering so each animal can leave its grazing spot.
    for(const a of this.herd)if(!a.cave)a.pos=this.free(a.pos.x,a.pos.z,a.leader?1.1:.55);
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
  private spawn(pos:Vector3,leader=false,cave=false){
    const a:Animal={pos,leader,cave,hp:cave?160:leader?290:42,goal:pos.clone(),yaw:0,speed:0,
      ready:0,alert:false,path:[],route:0,inside:false,stuck:0};
    this.herd.push(a);
    return a;
  }
  wet(p:Vector3,r=13){return this.bogs.some(q=>(q.x-p.x)**2+(q.z-p.z)**2<r*r);}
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
    if(rush&&this.rocks.some(q=>dist(p,q)<5.35))return 'rock';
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
    this.herd.forEach((a,i)=>{
      if(!a.hp)return;
      const p=a.pos,rad=a.cave?2.45:a.leader?1.55:.74;
      const t=raySphere(x,y,z,dx,dy,dz,p.x,p.y+rad,p.z,rad);
      if(t>=r.t)return;
      r.type='beast';r.t=t;r.part=-2-i;r.mat=a.cave?MAT_STONE:MAT_WOOD;
      r.head=false;r.soldier=r.vehicle=null;
      r.nx=(x+t*dx-p.x)/rad;r.ny=(y+t*dy-p.y-rad)/rad;r.nz=(z+t*dz-p.z)/rad;
    });
  }
  blast(s:Soldier,p:Vector3,r:number,dmg:number){
    this.herd.forEach((a,i)=>{
      const d=p.distanceTo(a.pos);
      if(a.hp&&d<r&&this.visible(p,a.pos))this.hit(s,dmg*(1-d/r),-i-2);
    });
  }
  hit(s:Soldier,dmg:number,part:number){
    const a=this.herd[-2-part];
    if(!a?.hp)return;
    a.hp=Math.max(0,a.hp-dmg);
    a.alert=true;
    if(a.pack?.hp)a.pack.alert=true;
    if(!a.hp&&a.leader){
      this.m.shop.rewardPackLeader();
      this.m.notice('Pack leader down · +75 credits');
    }
    if(!a.hp)this.m.ev.emit('herdDown',a);
    if(!a.hp&&a.cave)this.m.notice('Cave sealed · Reinforcements stopped');
    this.m.ev.emit('hit',{attacker:s,head:false,killed:!a.hp,beast:this.boss,part});
  }
  update(dt:number){
    const {m,boss}=this,p=m.player,time=m.time;
    for(const tree of this.fallen){
      if(tree.fall>=1)continue;
      tree.fall=Math.min(1,tree.fall+dt/.95);
      if(tree.fall<.8||tree.hit)continue;
      tree.hit=true;
      for(const s of m.soldiers){
        const dx=s.pos.x-tree.pos.x,dz=s.pos.z-tree.pos.z;
        const along=-dx*Math.sin(tree.yaw)-dz*Math.cos(tree.yaw);
        if(s.state==='alive'&&along>0&&along<13*tree.size&&Math.abs(dx*Math.cos(tree.yaw)-dz*Math.sin(tree.yaw))<1.65){
          m.damage(s,24,null,false,false,'Falling pine');s.knockdownT=.5;
        }
      }
    }
    if(!boss.hp)return;
    if(!this.called&&boss.engaged){
      this.called=true;
      m.ev.emit('herdCall',boss);
      if(this.leaders.some(a=>a.hp))m.notice('Call the Herd · Packs closing in!');
    }
    for(const a of this.herd){
      if(!a.hp)continue;
      const d=dist(a.pos,p.pos);
      if(a.cave){
        if(time>=a.ready&&(d<90||this.called)&&this.herd.filter(b=>b.home===a&&b.hp).length<4){
          const b=this.spawn(this.free(a.pos.x,a.pos.z+4,.6));
          b.home=a;b.alert=true;a.ready=time+18;
        }
        continue;
      }
      a.speed=0;
      const wet=this.wet(a.pos);
      if(wet&&!a.inside)a.stuck=time+2;
      a.inside=wet;
      if(time<a.stuck||p.state!=='alive')continue;
      if(d<18||(a.pack?.hp&&a.pack.alert)||this.called&&(a.leader||a.pack?.hp||a.home||d<55))a.alert=true;
      const reach=a.leader?2.65:1.55;
      if(a.alert&&d<reach&&this.visible(a.pos,p.pos)){
        if(time>=a.ready){
          p.hurtX=a.pos.x;p.hurtZ=a.pos.z;
          m.damage(p,(a.leader?17:6)*(activeSignature(m,p)==='thornback'?.65:1),null,false,false,a.leader?'Pack leader':'Mini Razorback');
          a.ready=time+1.65;
        }
        continue;
      }
      if(!a.alert&&!a.leader&&!a.pack?.hp)continue;
      if(!a.alert&&a.leader&&(dist(a.goal,a.pos)<4||time>=a.ready)){
        a.goal=this.free(a.pos.x*.76+this.rng()*110-55,a.pos.z*.76+this.rng()*110-55);
        a.ready=time+23;
      }
      const target=a.alert?p.pos:a.leader?a.goal:a.pack!.pos;
      if(!a.alert&&!a.leader&&dist(a.pos,target)<7)continue;
      if(time>=a.route){
        // Split the responding packs on approach, then converge inside the last clearing.
        let x=target.x,z=target.z;
        const pack=a.leader?a:a.pack;
        if(this.called&&pack&&d>28){
          const side=this.leaders.indexOf(pack)-1;
          x+=side*22*Math.cos(p.yaw);z-=side*22*Math.sin(p.yaw);
        }
        a.path=m.nav.findPath(a.pos.x,a.pos.z,x,z);
        a.route=time+1+this.rng();
      }
      while(a.path.length&&Math.hypot(a.path[0]-a.pos.x,a.path[1]-a.pos.z)<2.7)a.path.splice(0,2);
      const direct=a.alert&&d<9&&this.visible(a.pos,p.pos);
      let aim=yawTo((direct?target.x:a.path[0]??target.x)-a.pos.x,(direct?target.z:a.path[1]??target.z)-a.pos.z);
      if(a.alert&&d<40){
        let dx=-Math.sin(aim),dz=-Math.cos(aim);
        for(const other of this.herd){
          if(other===a||!other.hp||other.cave)continue;
          const x=a.pos.x-other.pos.x,z=a.pos.z-other.pos.z;
          const gap=(a.leader?1.2:.6)+(other.leader?1.2:.6);
          if(x*x+z*z>=gap*gap)continue;
          const length=Math.max(.01,Math.hypot(x,z)),push=(gap-length)/length;
          dx+=x*push;dz+=z*push;
        }
        aim=yawTo(dx,dz);
      }
      const pace=(a.alert?(a.leader?8:7):a.leader?2:3.5)*(wet?.25:1);
      for(const turn of [0,1,-1,1.55,-1.55]){
        const q=this.point(a.pos.x-Math.sin(aim+turn)*pace*dt,a.pos.z-Math.cos(aim+turn)*pace*dt);
        if(m.col.resolveCircle(q,a.leader?.95:.42,q.y,2,.55))continue;
        a.pos.copy(q);a.yaw=aim+turn;a.speed=pace;break;
      }
    }
  }
}
