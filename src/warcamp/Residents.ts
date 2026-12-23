import { lab, living } from '../render/LivingWorld';
import { sceneFrame } from '../core/Resolution';
import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import { type ClassId } from '../config';
import { angleDiff, clamp, smoothstep, yawTo, mulberry32 } from '../core/math';
import { turnToward } from '../sim/Facing';
import { CampActor, type CampModel, type Emote } from './CampActor';
import type { CampCelebrations } from './CampCelebrations';
import { signature } from '../core/Celebrations';
import { rowan } from './Rowan';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import { site } from './Places';
import { neighbour,vendor, type Person } from './Conversations';
import type { Walker } from './Walker';
import { COMPANY,type HearthData } from '../core/Hearth';
import { hunterLook, loadHunter } from '../core/Hunts';
import { DEFAULT_LOOK } from '../core/Career';

const defaultAttire=JSON.stringify(DEFAULT_LOOK);
type Stop=[x:number,z:number,yaw:number,wait:number,gesture?:Emote];
type Routine={person:Person,cls:ClassId,stops:Stop[],model?:CampModel,crate?:boolean,bench?:boolean,daily?:boolean,partner?:string,delivery?:number};
const vendorRoles:Record<string,ClassId>={
  command:'support',armory:'rifleman',training:'leader',barracks:'crewman',
  tailor:'scout',motor:'engineer',tavern:'rifleman',hall:'marksman',market:'crewman',
  board:'scout',infirmary:'medic',workshop:'engineer',gate:'leader',lodge:'marksman',mechs:'engineer'
};

export function routines(){
  const list:Routine[]=[];
  for(const [id,cls] of Object.entries(vendorRoles)){
    const {x,z,yaw}=site(id),s=Math.sin(yaw),c=Math.cos(yaw);
    const post=(...stop:Stop)=>list.push({cls,person:vendor(id),stops:[stop]});
    if(id==='command')list.push({cls,person:vendor(id),model:rowan,stops:[[2.48,z-1.1,2.1,8,'point']]});
    else if(id==='board')post(x-.72,z-1.35,.04,8,'study');
    else if(id==='gate')post(3.1,23.5,2.55,8,'wave');
    else if(id==='training')post(x-2.25,z-.2,-2.36,8,'point');
    else post(x-s*1.65+c*1.45,z-c*1.65-s*1.45,yaw+Math.PI+.32,8,
      id==='market'||id==='tavern'?'wave':id==='motor'||id==='workshop'||id==='mechs'?'tinker':
        id==='hall'||id==='barracks'||id==='infirmary'||id==='lodge'?'study':'idle');
  }
  function stay(id:Parameters<typeof neighbour>[0],cls:ClassId,x:number,z:number,yaw:number,gesture:Emote='idle',partner?:Parameters<typeof neighbour>[0]){
    list.push({person:neighbour(id),cls,stops:[[x,z,yaw,8,gesture]],bench:gesture==='sit',partner:partner&&neighbour(partner).name});
  }
  // Royal guard, off-duty companions and craftspeople. Fixed patrol stops
  // avoid crowd physics and leave the middle of the stair and road open.
  for(const s of [-1,1]){
    stay(s<0?'flint':'june','leader',s*3.07,-18.65,Math.PI+s*.23);
    stay(s<0?'moss':'oak','rifleman',s*3.48,-9.05,Math.PI+s*.39);
  }
  const fire=site('fire').x, board=site('board');
  stay('nut','scout',fire-2.69,-2.69,-2.32,'sit');
  stay('fennel','medic',fire+2.69,2.69,.81,'sit');
  stay('ash','support',fire+2.26,-.78,1.58);
  stay('iris','engineer',-8.8,7.8,-1.25,'point','berry');
  stay('berry','rifleman',-7.38,7.55,1.86,'wave','iris');
  stay('reed','crewman',36.06,10.52,-1.46,'tinker');
  stay('copper','crewman',33.95,-19.68,-.41,'study');
  stay('yew','marksman',-45,-10,0,'cheer');
  list.push(
    {person:neighbour('fern'),cls:'medic',stops:[[-3.31,15,1.51,3,'wave'],[-3.3,6,1.15,5],[-2.4,-5,1.32,5,'point'],[-2.4,6,1.5,2]]},
    {person:neighbour('sun'),cls:'scout',stops:[[7.9,4.25,.52,4],[10.5,4.54,-1.58,2],[13.5,6,-1.35,3],[10.6,4.37,1.7,1]]},
    {person:neighbour('porter'),cls:'crewman',crate:true,stops:[[11.6,18.45,-1.5,4],[7,17.25,1.52,1],[2.22,16.3,2.89,1],[2,7.7,2.57,4],[2.65,17.1,-1.36,1]]},
    {person:neighbour('stone'),cls:'support',delivery:1,stops:[[-2.6,-6.3,2.97,4],[-2.68,-18.4,.23,4],[-2.6,-6.3,2.97,3]]},
    {person:neighbour('otter'),cls:'engineer',stops:[[-12.9,-6,1.55,4,'point'],[-5,-6,3.03,2],[5.6,-5.6,-1.4,3],[10,-6,-1.73,3],[-5.4,-6,1.55,2]]},
    {person:neighbour('owl'),cls:'marksman',stops:[[2.78,-3,-1.5,3],[2.93,board.z,-1.72,3],[board.x+.92,board.z-.22,0,8,'study'],[2.5,board.z,1,2]]}
  );
  // Each off-duty companion has a morning post and an evening destination.
  // Reverse along the very same collision-tested path after the dawn bell.
  function shift(id:Parameters<typeof neighbour>[0],cls:ClassId,...stops:Stop[]){
    list.push({person:neighbour(id),cls,stops,daily:true});
  }
  shift('clover','medic',[-11.5,-17.5,-2.5,8,'study'],[-11.2,-15.3,-2.2,8,'wave']);
  shift('bramble','rifleman',[12,17,-.7,8,'wave'],[5,16,2.1,8,'point']);
  shift('rivet','engineer',[11.5,-17.5,2.5,8,'tinker'],[11.2,-15.3,2.3,8,'wave']);
  shift('oakStag','support',[14,8,-1.6,8,'point'],[11,7.3,1.65,8,'wave']);
  shift('wisp','marksman',[15,-6,-1.3,8,'study'],[6,-6,2,8,'study']);
  shift('acorn','scout',[-14,-6,1.55,8,'wave'],[-6,-6,-2.15,8,'point']);
  shift('timber','crewman',[39,10.5,-2.5,8,'tinker'],[38,3.8,1.5,8,'wave']);
  const gym=site('gym');
  list.push({person:vendor('gym'),cls:'engineer',stops:[[gym.x+.14,gym.z+4.36,.37,8,'clap']]});
  return list;
}

function provisions(){
  const a=new GeoAcc();
  a.box(0,1.13,-.48,.57,.41,.45,0xc88949);
  for(const s of [-1,1]){
    a.box(s*.222,1.13,-.48,.065,.455,.49,0x613821);
    a.box(0,1.125+s*.188,-.48,.61,.062,.478,0x774225);
  }
  a.box(0,1.12,-.716,.51,.052,.051,0xf5bc67,0,0,.59);
  return new THREE.Mesh(a.build().translate(0,-1.125,.448),sharedMat);
}

function apple() {
  const a=new GeoAcc();
  a.prim(UNIT.ico1,0,0,0,.132,.124,.128,0xd7391d);
  a.prim(UNIT.cyl6,0,.061,0,.013,.038,.014,0x633716,0,0,.23);
  a.prim(UNIT.ico,.024,.064,.008,.063,.02,.041,0x7cac3b,0,0,.43);
  const fruit=new THREE.Mesh(a.build(),sharedMat);
  fruit.name='Orchard apple';
  return fruit;
}

function taskProp(action:Emote){
  const a=new GeoAcc();
  if(action==='study'){
    a.box(0,1.26,-.411,.38,.266,.014,0xf4dea0,-.59);
    for(let i=-2;i<3;i++){
      const y=i*.033;
      a.box(-.025,1.26+y,-.401-y*.667,.187+(i%2)*.03,.008,.007,0x89603e,-.59);
    }
    a.box(.119,1.188,-.351,.043,.045,.015,0x9a2225,-.59,0,.18);
  }else{
    for(let i=0;i<12;i++){
      const a0=i*Math.PI/6;
      a.box(.108*Math.cos(a0),1.19+.108*Math.sin(a0),-.389,.069,.047,.041,0xe8ae4c,0,0,a0);
    }
    for(const t of [0,Math.PI/2])a.box(0,1.19,-.39,.215,.032,.034,0xb37539,0,0,t);
    a.box(0,1.19,-.39,.065,.065,.068,0x46342e);
  }
  const geometry=a.build();
  if(action==='study')geometry.translate(0,-1.26,.411);
  else geometry.translate(0,-1.19,.389);
  return new THREE.Mesh(geometry,sharedMat);
}

/** The lab uses exactly the same local grip origins as residents. */
export function campProp(action:'eat'|'supplies'|'study'|'tinker') {
  return action==='eat'?apple():action==='supplies'?provisions():taskProp(action);
}

/** Speeds are measured along the authored, collision-tested segment. A
 * delivery starts only after the carrier's feet turn onto the next route.
 * Reserve enough distance to brake and integrate the changing speed. */
export function walkRoute(q:{x:number;z:number;yaw:number;pace:number;speed:number},
  tx:number,tz:number,dt:number,walker:{x:number;z:number},loaded:boolean) {
  const dx=tx-q.x,dz=tz-q.z,d=Math.hypot(dx,dz);
  if(d<1e-6||dt<=0)return;
  const bearing=yawTo(dx,dz);
  q.yaw=turnToward(q.yaw,bearing,dt,loaded?3.2:4.4,8);
  const facing=1-smoothstep(.4,1.73,Math.abs(angleDiff(q.yaw,bearing)));
  // Slow for a passer-by without stepping off the safe stair or boardwalk.
  const px=walker.x-q.x,pz=walker.z-q.z;
  const giveWay=dx*px+dz*pz>0 ? smoothstep(.32,1.65,px*px+pz*pz) : 1;
  const brake=loaded?3.8:5.2,accel=loaded?2.9:4.1;
  const goal=Math.min(q.pace*facing*(.32+.68*giveWay),Math.sqrt(2*brake*d));
  const next=q.speed+clamp(goal-q.speed,-brake*dt,accel*dt);
  // Use the exact remaining fraction on the last stride.
  const k=Math.min(1,(q.speed+next)*.5*dt/d);
  q.x+=dx*k;q.z+=dz*k;
  q.speed=k===1?0:next;
}

export class Residents {
  private clock=0;
  private bees?:{x:number,z:number,end:number};
  avoidBees(x:number,z:number){this.bees={x,z,end:this.clock+3};}
  private sound?:{x:number,z:number,end:number};
  investigate(x:number,z:number,radius:number){
    if(Math.hypot(x+45,z+10)<radius)this.sound={x,z,end:this.clock+3.6};
  }
  private seed=mulberry32(47);
  private crowd;
  private shadows:THREE.InstancedMesh;
  private basis=new THREE.Object3D();
  private parcels:THREE.Mesh[]=[];
  private leaves:THREE.InstancedMesh;
  private readonly moteColor=new THREE.Color();
  private speaker?:Person;
  private point=new THREE.Vector3();
  private hit={t:0,nx:0,ny:0,nz:0,mat:0};
  private talking=false;
  private portraitYaw=0;
  constructor(private game:Game) {
    this.crowd=routines().map(({cls,person,stops,model,crate,bench,daily,partner,delivery},i)=>{
      const actor=new CampActor(game,i+11,cls,null,false,model,undefined,person.name==='Rivet');
      actor.root.name=person.name;
      actor.costume(person.role);
      const k=daily?this.shift():(3*i)%stops.length;
      const [x,z,yaw,wait,emote]=stops[k];
      if(crate){
        const parcel=provisions();actor.hold(parcel);this.parcels.push(parcel);
        actor.emote('carry');
      }else if(bench&&emote) {
        actor.emote(emote);
        const fruit=apple();actor.hold(fruit,true);this.parcels.push(fruit);
      }
      const job=stops.find(stop=>stop[4]==='study'||stop[4]==='tinker')?.[4];
      const prop=job&&taskProp(job);
      if(prop){actor.hold(prop);this.parcels.push(prop);prop.visible=false;}
      return {actor,person,stops,x,z,yaw,wait:wait*this.seed(),k,pending:0,gesture:i*.37,bench,crate,partner,prop,daily,delivery,attire:defaultAttire,speed:0,pace:1.31+this.seed()*.63};
    });
    this.shadows=new THREE.InstancedMesh(new THREE.CircleGeometry(1,10),
      new THREE.MeshBasicMaterial({color:0x271616,transparent:true,opacity:.39,depthWrite:false}),this.crowd.length);
    this.shadows.userData.inkContact='disc';
    this.shadows.frustumCulled=false;
    this.leaves=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.048),
      new THREE.MeshLambertMaterial({color:lab?0xffffff:0xffb348}),lab?168:52);
    if(lab) {
      this.leaves.name='Orchard petals and hearth embers';
      for(let i=0;i<168;i++)this.leaves.setColorAt(i,this.moteColor.setHex(0xffb348));
      this.leaves.count=52;
    }
    this.leaves.frustumCulled=false;
    game.gr.scene.add(this.shadows,this.leaves);
  }
  get people(){return this.crowd.map(q=>q.person)}
  /** Company members can change their entire model while the camp is open.
   * Only batch the actors whose meshes last for the whole visit. */
  get batchRoots() {
    return this.crowd.filter(q=>!COMPANY.some(c=>c.name===q.person.name)).map(q=>q.actor.root);
  }
  get positions(): readonly {x:number;z:number}[] { return this.crowd; }
  *onlookers(){
    if(this.speaker)return;
    for(const q of this.crowd){
      if(q.bench||q.crate||q.partner||q.prop?.visible||q.speed||q.delivery!==undefined)continue;
      const [x,z]=q.stops[q.k];
      if(Math.hypot(x-q.x,z-q.z)<1e-6)yield q.actor;
    }
  }
  syncCompany(d:HearthData,hunt=loadHunter()){
    const {look,regalia}=this.game.career.data;
    for(const [i,c] of COMPANY.entries()){
      const q=this.locate(c.name),badge=d.members[i].badge??'standard';
      if(!q)continue;
      const outfit=hunterLook({...look,badge},hunt,regalia?.equipped,c.cls);
      const attire=JSON.stringify(outfit);
      if(q.attire===attire)continue;
      q.attire=attire;
      const old=q.actor;
      q.actor=new CampActor(this.game,old.soldier.id,c.cls,outfit,false,undefined,undefined,q.person.name==='Rivet');
      q.actor.root.name=old.root.name;
      q.actor.costume(q.person.role);
      if(q.prop)q.actor.hold(q.prop);
      q.actor.emote(old.emoteName,false); // Rebuilding a costume is not a new performance.
      old.dispose();
    }
  }
  private shift(){return this.game.gr.hour>=6&&this.game.gr.hour<17?0:1}
  celebrate(){
    // Victory supper already has its own fanfare.
    for(const q of this.crowd)if(!q.crate&&!q.bench)q.actor.emote('cheer',false);
  }
  locate(name:string){return this.crowd.find(q=>q.person.name===name)}
  /** Forward-facing use prompt, or direct touch/click on a nearby figure.
   * Reject characters on the other side of a wall or on a different level. */
  nearby(w:Walker,pointer?:PointerEvent) {
    let best:Person|undefined,score=Infinity;
    const cam=this.game.gr.camera;
    for(const q of this.crowd){
      const dx=q.x-w.x,dz=q.z-w.z,dist=Math.hypot(dx,dz);
      if(dist>(pointer?6.5:3.4)||!q.actor.root.visible)continue;
      const facing=-(dx*Math.sin(w.yaw)+dz*Math.cos(w.yaw))/Math.max(.01,dist);
      if(!pointer&&facing<.08&&dist>1.32)continue;
      const y=q.actor.soldier.pos.y+(q.bench?.88:1.23);
      const dy=y-(w.y+1.47),len=Math.hypot(dx,dz,dy);
      if(Math.abs(dy)>1.7||this.game.col.raycast(w.x,w.y+1.47,w.z,dx/len,dy/len,dz/len,len-.2,this.hit))continue;
      let cost=dist-facing*1.18;
      if(pointer) {
        const pos=this.point.set(q.x,y,q.z).project(cam);
        if(pos.z<0||pos.z>1)continue;
        const r=innerHeight/(2*Math.tan(cam.fov*Math.PI/360)*Math.max(.1,cam.position.distanceTo(q.actor.root.position)));
        cost=Math.hypot((pointer.clientX-innerWidth*(1+pos.x)*.5)/.48,(pointer.clientY-innerHeight*(1-pos.y)*.5)/.94)/r;
        if(cost>1)continue;
      }
      if(cost<score){score=cost;best=q.person}
    }
    return best;
  }
  engage(person?:Person){
    this.speaker=person;
    const q=this.crowd.find(q=>q.person===person);
    if(q&&!q.bench&&!q.crate)q.actor.emote('wave');
  }
  wave(w:Walker){
    const p=this.nearby(w);
    if(!p)return;
    const q=this.locate(p.name)!;
    if(q.crate||q.bench)return;
    q.actor.emote('wave');
    return p.name;
  }
  /** Keep the speaker on the free side of the dialogue, including on resize. */
  frame(w:Walker,active:boolean,companyVisible=false) {
    const cam=this.game.gr.camera;
    if(!active||!this.speaker){
      if(this.talking){
        cam.clearViewOffset();
        w.visible=true;w.tick(0,0,0,0,0,false,false);
        this.talking=false;
      }
      return;
    }
    const q=this.crowd.find(v=>v.person===this.speaker)!;
    if(!this.talking){
      this.talking=true;
      // Hold a single sightline while the speaker turns to face the visitor.
      this.portraitYaw=q.bench?q.yaw:yawTo(w.x-q.x,w.z-q.z);
      w.visible=false;w.tick(0,0,0,0,0,false,false);
    }
    if(companyVisible&&q.person.place==='tavern'&&q.person.name==='Pip'){
      // The seated actor replaces the street host. Frame his seat across the felt.
      const p=site('tavern'),floor=this.game.terrain.heightAt(p.x,p.z);
      cam.position.set(p.x+4.68,floor+1.64,p.z-2.18);
      cam.lookAt(p.x+4.61,floor+1.28,p.z-3.796);
      cam.fov=45;
      cam.setViewOffset(sceneFrame.width,sceneFrame.height,-sceneFrame.width*.23,0,sceneFrame.width,sceneFrame.height);
      return;
    }
    const y=q.actor.soldier.pos.y+(q.bench?.84:1.33);
    const dx=Math.sin(this.portraitYaw),dz=Math.cos(this.portraitYaw);
    const blocked=this.game.col.raycast(q.x,y,q.z,-dx,0,-dz,2.25,this.hit);
    const reach=blocked?Math.max(1,this.hit.t-.17):2.25;
    cam.position.set(q.x-dx*reach,y+.23,q.z-dz*reach);
    cam.fov=42;
    cam.lookAt(q.x,y,q.z);
    const portrait=innerWidth<670;
    cam.setViewOffset(sceneFrame.width,sceneFrame.height,portrait?0:-sceneFrame.width*.23,portrait?sceneFrame.height*.275:0,sceneFrame.width,sceneFrame.height);
  }
  tick(dt:number,walker:Walker,celebrations?:CampCelebrations,companyVisible=false) {
    this.clock+=dt;
    const camera=this.game.gr.camera.position,low=this.game.settings.data.quality==='low';
    const b=this.basis;
    this.shadows.count=0;
    for(const q of this.crowd){
      const {actor,stops}=q;
      const dist2=(camera.x-q.x)**2+(camera.z-q.z)**2;
      if(q.person.place==='tavern'&&q.person.name==='Pip'&&companyVisible){
        actor.root.visible=false;
        continue;
      }
      if(dist2>72**2){actor.root.visible=false;continue}
      actor.detailRange=low?11:18;
      q.pending+=dt;
      if(q.pending>=(dist2>25**2?.083:dist2>12**2?.032:0)||!actor.root.visible){
        const step=Math.min(.12,q.pending);
        q.pending=0;
        const [tx,tz,face,,emote]=stops[q.k];
        const far=Math.hypot(tx-q.x,tz-q.z);
        const moving=far>1e-6;
        const speaking=q.person===this.speaker;
        const partner=q.partner&&dist2<17**2 ? this.locate(q.partner) : undefined;
        const watching=celebrations?.watching(actor);
        actor.focus=speaking?walker:watching??partner??((q.x-walker.x)**2+(q.z-walker.z)**2<8?walker:undefined);
        const cue=q.person.name==='Yew'&&this.sound&&this.sound.end>this.clock?this.sound:undefined;
        const swarm=this.bees;
        if(swarm&&this.clock<swarm.end&&!speaking&&!watching&&!q.crate&&!q.bench&&Math.hypot(q.x-swarm.x,q.z-swarm.z)<7){
          actor.focus=swarm;q.speed=0;
          q.yaw=turnToward(q.yaw,yawTo(q.x-swarm.x,q.z-swarm.z),step,6,10);
          if(actor.emoteName==='idle')actor.emote('wave',false);
        }else if(cue&&!speaking&&!watching){
          actor.focus=cue;
          const dx=cue.x-tx,dz=cue.z-tz,k=Math.min(.7,1.65/Math.max(.001,Math.hypot(dx,dz)));
          const oldX=q.x,oldZ=q.z;
          walkRoute(q,tx+dx*k,tz+dz*k,step,walker,false);
          const trial={x:q.x,z:q.z};
          if(this.game.col.resolveCircle(trial,.38,this.game.terrain.heightAt(q.x,q.z),1.7)){
            q.x=oldX;q.z=oldZ;q.speed=0;
          }
          if(q.speed<.05&&actor.emoteName==='idle')actor.emote('listen');
        }else if(speaking){
          q.speed=0;
          if(!q.bench)q.yaw=turnToward(q.yaw,yawTo(walker.x-q.x,walker.z-q.z),step,5.4,9);
          if(!q.crate&&!q.bench&&actor.emoteName==='idle')actor.emote('talk');
        }else if(moving){
          walkRoute(q,tx,tz,step,walker,!!q.crate);
        }else if(watching){
          q.yaw=turnToward(q.yaw,yawTo(watching.x-q.x,watching.z-q.z),step,5.4,9);
        }else{
          const facing=signature(actor.emoteName)?yawTo(walker.x-q.x,walker.z-q.z):face;
          q.yaw=turnToward(q.yaw,facing,step,4,7);
          q.wait-=step;q.gesture-=step;
          if (lab && living.activity && !partner && !q.bench && !q.crate && !q.daily &&
            stops.length===1 && dist2<22**2 && actor.emoteName==='idle') {
            // Use the existing hand props and emote clocks. Never advance
            // the crowd's shared PRNG or reschedule a route for a flourish.
            const beat=this.clock*(.45+.55*living.activity)+actor.soldier.id*4.31;
            const phase=beat%14;
            if(phase<step*(.45+.55*living.activity) && q.gesture>2) {
              const craft=actor.soldier.cls==='engineer'||actor.soldier.cls==='scout'||actor.soldier.cls==='crewman';
              actor.emote(craft?'tinker':actor.soldier.cls==='leader'?'listen':'study');
            }
          }
          if(partner&&partner.person!==this.speaker) {
            const myTurn=(this.clock%5<2.5)===(q.x<partner.x);
            // Partners may tick at different LOD rates. Synchronize on
            // the camp clock while allowing a visitor's wave to interrupt.
            const next=myTurn?'talk':'listen',active=actor.emoteName;
            if(active!==next&&(active==='idle'||active==='talk'||active==='listen'))actor.emote(next);
          }else if(q.gesture<=0&&emote&&emote!=='idle'&&!q.bench&&dist2<20**2&&!partner){
            q.gesture=8+this.seed()*11;actor.emote(emote);
          }
          if(q.wait<=0){
            q.k=q.daily?this.shift():(q.k+1)%stops.length;
            q.wait=stops[q.k][3]+this.seed();
          }
        }
        const land=this.game.terrain.heightAt(q.x,q.z);
        const y=q.bench?land+.46:Math.max(land,this.game.col.groundTop(q.x,q.z,land));
        const fixing=actor.emoteName==='tinker';
        actor.tick(step,q.x,q.z,q.yaw,q.speed,y,q.crate?-.14:.065*Math.sin(this.clock+.9*q.x));
        // Trigger on the actual final step or the frame the mechanic stows
        // the gear. Talking, waving or changing shifts wins over a flourish.
        if(celebrations&&!this.speaker&&actor.emoteName==='idle'){
          const delivered=moving&&q.delivery===q.k&&q.x===tx&&q.z===tz;
          const repaired=fixing&&!moving&&q.stops[q.k][4]==='tinker';
          if(delivered||repaired){
            const duration=celebrations.play(actor,delivered?'delivery':'repair');
            if(duration){
              q.wait=Math.max(q.wait,duration+.3);
              q.gesture=Math.max(q.gesture,duration+.3);
            }
          }
        }
      }
      if(!q.bench&&dist2<42**2){
        const {x,y,z}=actor.root.position;
        b.position.set(x,y+.076,z);
        b.rotation.set(-Math.PI/2,0,-.29);
        b.scale.set(.43,.28,1);
        b.updateMatrix();
        this.shadows.setMatrixAt(this.shadows.count++,b.matrix);
      }
    }
    this.shadows.instanceMatrix.needsUpdate=true;
    if(lab && living.animate.value) {
      this.drift(camera);
      return;
    }
    if(lab && this.orchard) {
      this.orchard=false;
      this.leaves.count=52;
      for(let i=0;i<52;i++)this.leaves.setColorAt(i,this.moteColor.setHex(0xffb348));
      this.leaves.instanceColor!.needsUpdate=true;
    }
    this.leaves.visible=!low&&!this.game.settings.data.reducedMotion;
    if(this.leaves.visible) {
      const t=this.clock;
      for(let i=0;i<this.leaves.count;i++){
        const a=(t*.095+i*.738)%1;
        b.position.set(Math.sin(i*6.9)*15+a*5+Math.sin(9*a+i),4+8*(1-a),Math.cos(i*3.47)*22+Math.sin(t+i));
        b.rotation.set(t*2+i,t*.56,t*1.6);
        b.scale.set(1.54,.127,.72);b.updateMatrix();
        this.leaves.setMatrixAt(i,b.matrix);
      }
      this.leaves.instanceMatrix.needsUpdate=true;
    }
  }
  private orchard=false;
  private drift(eye:THREE.Vector3) {
    const mesh=this.leaves, b=this.basis, t=living.clock.value;
    this.orchard=true;
    const limit=Math.floor(112*living.particles);
    mesh.count=0;
    // Place clusters at actual emitter coordinates. Scale to zero before
    // recycling, at the near plane and during sighted aim.
    for(let i=0;i<limit;i++) {
      const seed=i*2.39996, k=i%10, spark=k>=8, petal=k<5;
      const u=(t*(spark?.46:petal?.128:.084)+i*.618034)%1;
      const breeze=Math.sin(seed+t*.87)*.5+living.pulse.value*.34;
      const x0=k===8?-8:i%4===1?4.613:-4.613;
      const x=spark?x0+.32*Math.cos(seed)+u*breeze*.38:
        petal?11.8+Math.cos(seed)*3.72+u*2+breeze:Math.sin(seed)*6+u*3+breeze;
      const z=spark?(k===8?0:-10.429)+.29*Math.sin(seed)+u*.15:
        petal?12.18+Math.sin(seed*2)*3.43+u:10+16*Math.sin(seed*1.7)+breeze;
      const y=spark?(k===8?4.82:7.08)+u*1.65:
        petal?4.07+(1-u)*7.63:4.23+u*3.49+Math.sin(seed+t)*.25;
      b.position.set(x,y,z);
      const d=b.position.distanceTo(eye);
      if(d<1.6||d>38)continue;
      const size=smoothstep(1.6,4,d)*(1-smoothstep(29,38,d))*Math.min(1,u*8,(1-u)*9)*(1-living.aim);
      if(size<.01)continue;
      b.rotation.set(t*1.7+seed,seed+t*.45,t*1.37+seed);
      if(petal)b.scale.set(1.32*size,.17*size,.78*size);
      else b.scale.setScalar((spark?.31:.235)*size);
      b.updateMatrix();
      const color=this.moteColor;
      if(spark)color.setRGB(3.4,1.12,.18);
      else if(petal)color.setHex(i%2?0xff93cb:0xffb8d2);
      else color.setRGB(2.6,1.68,.49);
      mesh.setMatrixAt(mesh.count,b.matrix);
      mesh.setColorAt(mesh.count++,color);
    }
    mesh.visible=mesh.count>0;
    if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true;
  }
  dispose(){
    for(const q of this.crowd)q.actor.dispose();
    for(const p of this.parcels)p.geometry.dispose();
    for(const m of [this.shadows,this.leaves]){
      m.removeFromParent();m.geometry.dispose();(m.material as THREE.Material).dispose();m.dispose();release(m);
    }
  }
}
