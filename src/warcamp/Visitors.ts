import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import type { ClassId } from '../config';
import { DEFAULT_LOOK, type Look } from '../core/Career';
import { angleDiff, clamp, smoothstep, yawTo } from '../core/math';
import { turnToward } from '../sim/Facing';
import { release } from '../world/Geo';
import { CampActor } from './CampActor';
import type { CampCelebrations } from './CampCelebrations';
import { signature } from '../core/Celebrations';
import type { SocialEmote } from './Emotes';
import type { Walker } from './Walker';

type Point = { x:number; z:number };
const spot = (x:number,z:number,yaw:number,gesture?:SocialEmote) => ({x,z,yaw,gesture});
type Spot = ReturnType<typeof spot>;
const clearance=.62;
// Same vertical speed and gravity as the walker's ordinary jump.
const liftAt=(t:number)=>t*(5.5-8.5*t);
const responses:Partial<Record<SocialEmote,SocialEmote>>={
  clap:'bow',cheer:'clap',point:'salute',celebrate:'cheer',signal:'approval',
  laugh:'laugh',taunt:'shrug',shrug:'facepalm',facepalm:'shrug',approval:'bow',
};

// Shopfronts and places to linger off the centre of each road. Keep traffic
// around the arrival gate even when the rest of the group heads into town.
const gate = {
  arch:spot(-1.7,23.2,-2.7,'wave'), banner:spot(1.36,22.4,2.86,'wave'),
  tailor:spot(-12.1,19,1.57), market:spot(11.96,19,-1.57),
  dance:spot(-2.6,18.7,-2.17,'dance'), audience:spot(-.76,19.65,1.12,'clap'),
  steps:spot(3.6,16.1,2.21,'salute'), avenue:spot(-1.9,12.5,-.14,'point'),
};
const town = {
  board:spot(5.02,6.52,-.24), barracks:spot(-15.9,8.7,1.57), tavern:spot(15.88,8.73,-1.57),
  hearth:spot(-6.18,5.46,.36,'sit'), plazaEdge:spot(-2.15,2.19,1.42,'bow'),
  plaza:spot(1.45,7.9,-2.75,'cheer'), stairs:spot(.67,-7.7,0,'salute'),
  armour:spot(-15.4,-7.75,1.57), hall:spot(15.7,-7.9,-1.57),
  east:spot(12.6,.79,-1.5,'point'), west:spot(-14.6,.8,1.4,'wave'),
};
const courtyard = Object.values(gate), destinations = courtyard.concat(Object.values(town));

type Guest = [name:string, cls:ClassId, look:Partial<Look>, from:Spot, to:Spot];
const arrivals:Guest[] = [
  ['Mallow_7','medic',{uniform:'winter',cape:'brook',scarf:'rose',boots:'red'},gate.banner,gate.banner],
  ['PineByte','scout',{uniform:'night',cape:'court',badge:'star',gloves:'tan'},gate.arch,gate.avenue],
  ['xJuniper','engineer',{uniform:'arid',cape:'winter',shoulders:'copper'},gate.market,gate.tailor],
  ['mossyboots','support',{uniform:'woodland',cape:'brook',scarf:'sage'},town.plaza,gate.dance],
  ['Kite_42','rifleman',{uniform:'urban',cape:'court',boots:'black',shoulders:'gold'},town.hearth,town.hearth],
  ['Rook.exe','marksman',{uniform:'night',cape:'winter',scarf:'indigo'},town.east,town.tavern],
  ['Larkspur','leader',{uniform:'winter',cape:'court',badge:'oak',gloves:'ivory'},town.armour,town.hall],
  ['plankton88','crewman',{uniform:'woodland',cape:'brook',scarf:'rose'},town.barracks,town.board],
  ['Reed','medic',{uniform:'woodland'},town.west,town.armour],
  ['Briar','scout',{uniform:'winter'},town.stairs,town.plazaEdge],
];

interface Visitor extends Point {
  restingOffstage?:boolean; changing?:number;
  actor:CampActor; name:string; cls:ClassId; spots:Spot[]; goal:Spot;
  yaw:number; pace:number; speed:number; pending:number; wait:number;
  gesture?:SocialEmote; delay:number; hop:boolean; flight:number;
  landing:number; finish?:'sprint'|'applause';
}

/** Simulated visitors share the walker's gait and outfits but never register as
 * residents, take part in quests or add colliders to the player's path. */
export class Visitors {
  readonly players:Visitor[];
  private view=new THREE.Vector3();
  get present(){return this.players.filter(q=>!q.restingOffstage);}
  private shadows = new THREE.InstancedMesh(new THREE.CircleGeometry(1,12),
    new THREE.MeshBasicMaterial({color:0x271616,transparent:true,opacity:.39,depthWrite:false}),arrivals.length);
  private basis = new THREE.Object3D();
  private probe = {x:0,z:0};
  private hit = {t:0,nx:0,ny:0,nz:0,mat:0};
  private obstacles:Point[];

  constructor(private game:Game, residents:readonly Point[]=[], private random=Math.random, capacity=8) {
    this.players=arrivals.slice(0,capacity).map(([name,cls,look,from,goal],i)=>{
      const actor=new CampActor(game,101+i,cls,{...DEFAULT_LOOK,...look});
      actor.root.name=name;
      const {x,z}=from, resting=from===goal, sprinter=from===gate.arch;
      return {actor,name,cls,x,z,goal,spots:courtyard.includes(from)?courtyard:destinations,
        yaw:resting?goal.yaw:yawTo(goal.x-x,goal.z-z),pace:sprinter?7.3:4.5+this.random()*2.4,
        speed:0,pending:0,wait:resting?4.8+this.random()*2:0,
        gesture:resting?goal.gesture:undefined,delay:.28,hop:sprinter,flight:0,landing:0};
    });
    this.obstacles=[...residents,...this.players];
    this.shadows.userData.inkContact='disc';
    this.shadows.frustumCulled=false;
    game.gr.scene.add(this.shadows);
  }

  // Only one nearby onlooker answers, after enough time to see the gesture.
  react(w:Walker,emote:SocialEmote,preferred='') {
    let best:Visitor|undefined, score=Infinity;
    for(const p of this.players){
      if(p.restingOffstage)continue;
      const dx=p.x-w.x,dz=p.z-w.z,dy=this.game.terrain.heightAt(p.x,p.z)-w.y;
      const d=Math.hypot(dx,dy,dz);
      if(d<.4||d>8.5||Math.abs(dy)>1.7||p.flight)continue;
      const facing=-(dx*Math.sin(w.heading)+dz*Math.cos(w.heading))/d;
      if(facing<0&&d>2)continue;
      const cost=d-2*facing;
      if(cost>=score&&p.name!==preferred)continue;
      if(this.game.col.raycast(w.x,w.y+1.32,w.z,dx/d,dy/d,dz/d,d,this.hit))continue;
      best=p;score=cost;
      if(p.name===preferred)break;
    }
    if(best) {
      const encore=(emote==='clap'||emote==='cheer')&&best.actor.emoteName==='dance';
      this.pause(best,responses[emote]??emote,w);
      if(encore)best.finish='applause';
    }
  }

  *onlookers(){
    for(const p of this.players){
      if(!p.restingOffstage&&p.wait>0&&!p.speed&&!p.flight&&!p.finish&&!p.gesture)yield p.actor;
    }
  }

  private pause(p:Visitor,gesture?:SocialEmote,focus?:Point) {
    p.speed=0;
    p.landing=0;
    p.finish=undefined;
    p.actor.emote('idle');
    p.actor.focus=focus;
    p.delay=.38+this.random()*.42;
    p.gesture=gesture;
    p.wait=gesture?(gesture==='dance'||gesture==='sit'?5:3.35)+this.random()*2:.6+this.random()*3.6;
  }

  // Test the entire lane, allowing extra clearance for passing each other.
  private clear(p:Point,goal:Point,d:number) {
    const n=Math.ceil(d/.4);
    for(let i=1;i<=n;i++){
      const q=this.probe;
      q.x=p.x+(goal.x-p.x)*i/n;
      q.z=p.z+(goal.z-p.z)*i/n;
      if(this.game.col.resolveCircle(q,clearance,this.game.terrain.heightAt(q.x,q.z),1.76,.4))return false;
    }
    return true;
  }

  private depart(p:Visitor) {
    const n=p.spots.length, start=Math.floor(this.random()*n);
    for(let i=0;i<n;i++) {
      const goal=p.spots[(start+i)%n], d=Math.hypot(goal.x-p.x,goal.z-p.z);
      if(d<4||this.players.some(other=>!other.restingOffstage&&other.goal===goal)||!this.clear(p,goal,d))continue;
      p.goal=goal;
      p.actor.emote('idle');
      p.actor.focus=undefined;
      p.pace=this.random()<.22?2.9:4.6+this.random()*3;
      p.hop=d>9&&p.pace>5.5&&this.random()<.28;
      return;
    }
    p.wait=.7;
  }

  private run(p:Visitor,w:Walker,dt:number) {
    const dx=p.goal.x-p.x,dz=p.goal.z-p.z,d=Math.hypot(dx,dz);
    if(d<.08) {
      const cleanRun=p.landing>0&&!p.flight;
      const dancer=this.players.find(q=>!q.restingOffstage&&q.actor.emoteName==='dance'&&Math.hypot(q.x-p.x,q.z-p.z)<4);
      if(dancer)this.pause(p,'clap',dancer);
      else if(Math.hypot(p.x-w.x,p.z-w.z)<4&&this.random()<.55)this.pause(p,'wave',w);
      else this.pause(p,this.random()<.64?p.goal.gesture:undefined);
      if(cleanRun&&!dancer){
        p.finish='sprint';
        p.wait=Math.max(p.wait,p.delay+.25);
      }
      return;
    }
    const ux=dx/d,uz=dz/d;
    // Steer around the nearest person in our path. In a head-on encounter
    // both take their own right-hand side, leaving the centre clear.
    let side=0, ahead=Math.min(d+.2,2.7);
    for(let i=-1;i<this.obstacles.length;i++){
      const q=i<0?w:this.obstacles[i];
      if(q===p||(q as Visitor).restingOffstage)continue;
      const x=q.x-p.x,z=q.z-p.z, along=x*ux+z*uz;
      if(along<0||along>=ahead)continue;
      const across=z*ux-x*uz, gap=q===w?1.25:.91;
      if(Math.abs(across)>=gap)continue;
      ahead=along;
      side=(across>.05?-1:1)*(gap-Math.abs(across))/Math.max(.44,along*.63);
    }
    if(d<1.15&&side&&ahead<1.1) { this.pause(p);return; }
    const x=ux-uz*side,z=uz+ux*side, yaw=yawTo(x,z);
    p.yaw=turnToward(p.yaw,yaw,dt,7.9,13);
    const facing=1-smoothstep(.38,1.68,Math.abs(angleDiff(p.yaw,yaw)));
    const target=Math.min(p.pace*facing,Math.sqrt(31*d));
    p.speed+=clamp(target-p.speed,-18*dt,14*dt);
    const step=Math.min(d,p.speed*dt)/Math.hypot(x,z);
    const next=this.probe;
    next.x=p.x+x*step;next.z=p.z+z*step;
    if(this.game.col.resolveCircle(next,clearance,this.game.terrain.heightAt(p.x,p.z),1.76,.4)) {
      this.pause(p);return;
    }
    p.x=next.x;p.z=next.z;
    if(p.hop&&d>5.5&&p.speed>5.5&&!side&&!this.game.settings.data.reducedMotion) {
      p.flight=dt;p.hop=false;
    }
  }

  private finish(p:Visitor,w:Walker,celebrations:CampCelebrations|undefined,feat:'sprint'|'applause'){
    const duration=!p.flight&&celebrations?.play(p.actor,feat);
    if(!duration)return false;
    p.actor.focus=w;
    p.wait=duration+.3;
    return true;
  }

  tick(dt:number,w:Walker,celebrations?:CampCelebrations,limit=this.players.length) {
    const eye=this.game.gr.camera.position,low=this.game.settings.data.quality==='low';
    const b=this.basis;
    this.shadows.count=0;
    for(const [i,p] of this.players.entries()){
      const {actor}=p;
      // Keep walking until the extra is out of view. Room changes hide
      // everyone immediately, before showing any private party frames.
      const retire=i>=limit;
      if(retire!==!!p.restingOffstage){
        const v=this.view.set(p.x,this.game.terrain.heightAt(p.x,p.z)+1,p.z).project(this.game.gr.camera);
        const offscreen=v.z>1||v.z<0||Math.abs(v.x)>1.1||Math.abs(v.y)>1.3;
        p.changing=(p.changing??0)+dt;
        if(!limit||offscreen||p.changing>4+.19*i){
          p.restingOffstage=retire;p.changing=0;p.pending=0;
        }
      }else p.changing=0;
      if(p.restingOffstage){actor.root.visible=false;continue;}
      const d2=(p.x-eye.x)**2+(p.z-eye.z)**2;
      p.pending+=dt;
      if(p.pending>=(d2>25**2?.083:d2>13**2?.033:0)||(!actor.root.visible&&d2<70**2)) {
        const step=Math.min(.1,p.pending);
        p.pending=0;
        p.landing=Math.max(0,p.landing-step);
        if(p.flight) {
          p.flight+=step;
          if(liftAt(p.flight)<=0){
            p.flight=0;
            if(p.wait<=0)p.landing=3;
          }
        }
        if(p.wait>0) {
          if(actor.focus&&Math.hypot(actor.focus.x-p.x,actor.focus.z-p.z)>9&&!signature(actor.emoteName))actor.focus=undefined;
          const look=actor.focus;
          p.yaw=turnToward(p.yaw,look?yawTo(look.x-p.x,look.z-p.z):p.goal.yaw,step,6,10);
          if((p.gesture||p.finish)&&(p.delay-=step)<=0){
            if(!(p.finish&&this.finish(p,w,celebrations,p.finish))&&p.gesture&&d2<21**2){
              actor.emote(p.gesture);
              // A passer-by can applaud a dancer too. Only the dancer earns the encore.
              if(p.gesture==='clap'&&look&&look!==w){
                const dancer=this.players.find(q=>q===look&&q.actor.emoteName==='dance');
                if(dancer)this.finish(dancer,w,celebrations,'applause');
              }
            }
            p.finish=undefined;
            p.gesture=undefined;
          }
          if(!celebrations?.watching(actor)&&(p.wait-=step)<=0)this.depart(p);
        } else this.run(p,w,step);
        if(d2>70**2){ actor.root.visible=false;continue; }
        actor.detailRange=low?12:21;
        const y=this.game.terrain.heightAt(p.x,p.z);
        const lift=liftAt(p.flight);
        actor.tick(step,p.x,p.z,p.yaw,p.speed,y+lift,0,lift>0);
        // A passer-by beside the dialogue or War Table camera mustn't fill the lens.
        if(!actor.root.userData.closeAlly&&d2<.85**2&&eye.y<y+lift+2.3)actor.root.visible=false;
      }
      if(!actor.root.visible||d2>42**2)continue;
      const {x,y,z}=actor.root.position;
      b.position.set(x,y+.076-liftAt(p.flight),z);
      b.rotation.set(-Math.PI/2,0,-.29);
      b.scale.set(.43,.28,1);b.updateMatrix();
      this.shadows.setMatrixAt(this.shadows.count++,b.matrix);
    }
    this.shadows.instanceMatrix.needsUpdate=true;
  }

  dispose() {
    for(const p of this.players)p.actor.dispose();
    const m=this.shadows;
    m.removeFromParent();m.geometry.dispose();(m.material as THREE.Material).dispose();m.dispose();release(m);
  }
}
