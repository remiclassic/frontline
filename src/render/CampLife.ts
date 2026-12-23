import * as THREE from 'three/webgpu';
import { cloth, CULTURE } from './creatures/Culture';
import { characterKit, characterLabel, characterMid } from './creatures/Species';
import { CharacterRig } from './creatures/CharacterRig';
import { distantWalk } from './DistantGait';
import { Soldier } from '../sim/Soldier';
import { damp, smoothstep, TAU } from '../core/math';
import { worldMat } from './Look';
import { tailJoint } from './creatures/Tails';
import { FIGURE } from './creatures/Figure';
import { GeoAcc, UNIT } from '../world/Geo';
import { HQ, sideSign } from '../world/Layout';
import type { Terrain } from '../world/Terrain';
import { TEAMS } from '../config';

type Task = 'portage'|'map'|'medical'|'watch'|'rest'|'work'|'rounds';
type Worker = {
  root:THREE.Group; body:THREE.Mesh; legs:THREE.Mesh[]; arms:THREE.Mesh;
  near:THREE.BufferGeometry; far:THREE.BufferGeometry;
  task:Task; hip:number; team:number; u:number; v:number; heading:number;
  courier?:Courier;
};

const roster = [
  ['portage','badger',11.6,7,0],
  ['map','stag',19.94,6.13,1],
  ['medical','rabbit',18.2,15.84,Math.PI],
  ['watch','fox',14.36,4.03,-Math.PI/2],
  ['rest','otter',12.88,2.05,0],
  ['work','beaver',12.62,-10.75,Math.PI/2],
  ['rounds','squirrel',12,15,-Math.PI/2],
] as const;

function route(distance:number,cycles:number){
  return {distance,cycles,stride:distance/cycles,stance:.54,forward:1,lateral:0};
}
const portage=route(7.98,7),rounds=route(6.15,6);

function parcel(a:GeoAcc,width:number,medical:boolean) {
  a.box(0,-.205,-.38,width,.314,.335,medical?0xe3d7ac:0x986338);
  for(const side of [-1,1])a.box(side*width*.36,-.205,-.38,.038,.332,.35,0x503326);
  if(medical)a.box(0,-.205,-.554,.135,.048,.015,0x346347).box(0,-.205,-.554,.047,.144,.015,0x346347);
}

/** Only the two walkers per HQ need a full gait. The low-detail kit keeps
 * moving hands, knees and sole contacts without per-vertex cloth or eyes. */
class Courier extends CharacterRig {
  private last=-Infinity;
  private move=0;
  private readonly cargo:THREE.Mesh;
  private ground=(x:number,z:number)=>this.terrain.heightAt(x,z)+.046;
  constructor(private actor:Soldier,private terrain:Terrain,medical:boolean) {
    super(actor,null,TEAMS[actor.team].faction,true);
    actor.state='alive';
    const shape=FIGURE[this.character],a=new GeoAcc();
    parcel(a,shape.shoulder*1.74,medical);
    this.cargo=new THREE.Mesh(a.build(),worldMat);
    this.cargo.position.y=.406*shape.torso;
    this.cargo.castShadow=this.cargo.receiveShadow=true;
    this.spine.add(this.cargo);
    this.setLod(1);
  }
  pose(t:number,root:THREE.Group) {
    const s=this.actor,elapsed=t-this.last;
    this.last=t;
    if(elapsed>.15||elapsed<0)s.pos.copy(root.position);
    const dt=Math.min(.08,Math.max(0,elapsed));
    s.gait.begin(s);
    s.pos.copy(root.position);
    s.yaw=root.rotation.y;
    s.gait.finish(s,dt);
    s.speed=s.gait.speed;
    this.move=damp(this.move,Math.min(1,s.speed/3.4),15,dt);
    this.update(s,{dt,t,move:this.move,crouch:0,prone:0,lie:0,kick:0,reviving:false,ground:this.ground,medium:true});
    this.gun.visible=false;
    const shape=FIGURE[this.character];
    for(let i=0;i<2;i++)this.hand[i].set((i?1:-1)*shape.shoulder,this.cargo.position.y-.22,-.37);
    this.solveArms();
  }
  dispose(){this.disposeCape();this.cargo.geometry.dispose();}
}

/** Off-duty figures use the same character designs as the match but never
 * enter a roster, occupy a route, receive orders or affect the simulation. */
export class CampLife {
  private workers:Worker[]=[];
  private own:THREE.BufferGeometry[]=[];
  constructor(group:THREE.Group, private terrain:Terrain) {
    for(const team of [0,1]) for(const [task,id,u,v,heading] of roster){
      const faction=TEAMS[team].faction;
      const {primary,trim,primaryD}=CULTURE[faction];
      const root = new THREE.Group();
      root.name='Camp · '+task;
      group.add(root);
      const {torso,leg}=characterMid(id,faction);
      const mesh=(geo:THREE.BufferGeometry)=>{
        const part=new THREE.Mesh(geo,worldMat);
        part.castShadow=part.receiveShadow=true;
        root.add(part);
        return part;
      };
      const far=cloth(torso,faction), body=mesh(far);
      const f=FIGURE[id], hip=f.thigh+f.shin;
      // Keep the detailed face, ears, tailoring and tail in one draw near
      // the player. The inexpensive character silhouette takes over beyond camp.
      const kit=characterKit(id,1,faction,true);
      const pieces:THREE.BufferGeometry[]=[];
      const attach=(part:THREE.BufferGeometry,pose:THREE.Matrix4)=>{
        const piece=part.clone().applyMatrix4(pose);
        pieces.push(piece);
      };
      const transform=new THREE.Matrix4();
      attach(kit.torso,transform.makeScale(kit.width,f.torso,1));
      const headPose=new THREE.Matrix4().makeScale(kit.headScale,kit.headScale,kit.headScale);
      headPose.setPosition(0,kit.headY*f.torso,0);
      attach(kit.head,headPose);
      kit.ears.forEach((ear,i)=>{
        const side=i?-1:1;
        transform.makeRotationFromEuler(new THREE.Euler(kit.earRest[0],side*kit.earRest[1],side*kit.earRest[2]));
        transform.scale(new THREE.Vector3(...kit.earScale));
        transform.setPosition(side*kit.earPos[0],kit.earPos[1],kit.earPos[2]);
        attach(ear,transform.premultiply(headPose));
      });
      transform.makeRotationY(task==='rest'?1.16:.37).setPosition(0,-.02,.11);
      kit.tail.forEach((tail,i)=>{
        if(i && (id==='fox'||id==='squirrel'||id==='beaver'||id==='otter'))
          transform.multiply(new THREE.Matrix4().makeTranslation(...tailJoint(id,i-1)));
        attach(tail,transform);
      });
      const near=new THREE.BufferGeometry();
      for(const key of ['position','normal','color']){
        const array=new Float32Array(pieces.reduce((n,p)=>n+p.getAttribute(key).array.length,0));
        let offset=0;
        for(const p of pieces) {
          const data=p.getAttribute(key).array;
          array.set(data,offset);offset+=data.length;
        }
        near.setAttribute(key,new THREE.BufferAttribute(array,3));
      }
      for(const piece of pieces)piece.dispose();
      this.own.push(near);
      const legs=[mesh(leg),mesh(leg)];
      const a = new GeoAcc(), holding=task!=='watch'&&task!=='rest';
      for(const side of [-1,1]) {
        const x=side*f.shoulder, sleeve=task==='medical'?0xf0ead7:primary;
        a.prim(UNIT.ico,x,0,0,.195,.19,.2,sleeve);
        a.prim(UNIT.cyl6,x,-.117,-.044,.157,.265,.162,sleeve,.32);
        a.prim(UNIT.cyl6,x,-.215,-.075,.153,.058,.155,trim,.32);
        const reach=holding?.29:.15;
        a.prim(UNIT.cyl6,x,-(holding?.22:.31),-reach*.78,.13,.283,.131,primaryD,holding?1.64:.62);
        a.prim(UNIT.ico,x,holding?-.22:-.43,holding?-.37:-.23,.137,.14,.152,0x5f3623);
      }
      if(task==='portage'||task==='rounds'){
        parcel(a,f.shoulder*1.74,task==='rounds');
      } else if(task==='map') {
        a.box(0,-.227,-.433,.468,.02,.31,0xf4dfa4,.38);
        a.box(0,-.196,-.38,.22,.02,.08,0x517856,.38);
      } else if(holding) {
        a.box(0,-.244,-.401,.37,.07,.23,0x856042);
        a.prim(UNIT.cyl6,.03,-.166,-.407,.093,.12,.093,0xd8bb83);
      }
      const geo=a.build();
      this.own.push(geo);
      const arms=mesh(geo);
      arms.position.y=.406*f.torso;
      body.add(arms);
      legs[0].position.x=-f.hip;
      legs[1].position.x=f.hip;
      this.workers.push({root,body,legs,arms,task,hip,team,u,v,heading,near,far});
    }
  }
  update(t:number,eye:THREE.Vector3,detail:boolean){
    for(const w of this.workers){
      const {team,root,body,legs,arms,task}=w, base=HQ[team], sg=sideSign(team);
      const dist=(base.x-eye.x)**2+(base.z-eye.z)**2;
      root.visible=dist<(detail?85:44)**2;
      if(!root.visible)continue;
      let {u,v,heading}=w;
      const rest=task==='rest', carrying=task==='portage', walk=carrying||task==='rounds';
      const path=carrying?portage:rounds;
      let phase=0,weight=0;
      if(walk) {
        // Pause to receive or deliver the package at each end of the boardwalk.
        const a=(t+(carrying?3:7))%(carrying?18:14), half=carrying?9:7;
        const elapsed=a%half, duration=half-2, ramp=.47;
        const time=Math.min(elapsed,duration),rest=duration-time;
        // Trapezoidal speed along the same route, then turn during the stop.
        const f=(time<ramp ? time*time/(2*ramp) : rest<ramp ? duration-ramp-rest*rest/(2*ramp) : time-.5*ramp)/(duration-ramp);
        const d=a<half?f:1-f;
        if(carrying) v+=path.distance*d;
        else u+=path.distance*d;
        heading+=Math.PI*(a<half?1:0)+Math.PI*smoothstep(duration+.6,half-.13,elapsed);
        // Both legs of the route travel forward in the courier's local frame.
        phase=TAU*(f*path.cycles+.5*path.stance);
        weight=smoothstep(0,ramp,Math.min(time,rest));
      }
      const x=base.x-sg*u, z=base.z+v;
      // Keep the camera clear, including when walking through the infirmary.
      if((eye.x-x)**2+(eye.z-z)**2<.74){root.visible=false; continue}
      const distance2=(eye.x-x)**2+(eye.z-z)**2;
      body.geometry=detail && distance2<22**2?w.near:w.far;
      const y=this.terrain.heightAt(x,z)+(walk?.046:0);
      root.position.set(x,y,z);
      root.rotation.y=sg*heading+(walk?0:Math.sin(.72*t+u)*.126);
      const near=walk&&distance2<(detail?16:9)**2;
      body.visible=legs[0].visible=legs[1].visible=!near;
      if(near) {
        if(!w.courier) {
          const cls=characterLabel(carrying?'badger':'squirrel').cls;
          w.courier=new Courier(new Soldier(this.workers.indexOf(w)+1,task,team,cls),this.terrain,!carrying);
          root.add(w.courier.root);
        }
        w.courier.root.visible=true;
        w.courier.pose(t,root);
        continue;
      }
      if(w.courier)w.courier.root.visible=false;
      const work=task==='medical'||task==='work'||task==='map';
      const breath=Math.sin((work?2.84:1.63)*t+v);
      const hip=rest?.45:w.hip-.019*weight*Math.cos(phase)**2;
      body.position.y=hip+.006*breath;
      body.rotation.x=work?-.13+breath*.074:rest?-.11:-.035;
      arms.rotation.x=work?.21*breath:.045*breath;
      if(walk){
        distantWalk(legs[0],legs[1],hip,phase,path,weight);
      }else for(const leg of legs){
        leg.position.y=hip;
        leg.rotation.x=rest?.77:0;
      }
    }
  }
  dispose(){
    for(const w of this.workers)w.courier?.dispose();
    for(const geo of this.own)geo.dispose();
  }
}
