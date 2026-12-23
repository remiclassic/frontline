import * as T from 'three/webgpu';
import { TAU, clamp } from '../../core/math';
import type { FrontierExit } from '../../sim/FrontierField';
import { Vehicle } from '../../sim/Vehicle';
import { standard } from '../../world/CampDetails';
import { GeoAcc, UNIT, sharedMat } from '../../world/Geo';
import type { Terrain } from '../../world/Terrain';
import { VehicleView } from '../Views';
import { Instances } from './Instances';

const wood=0x663829, brass=0xffb957, rope=0x473330;
const pose=new T.Object3D(),spark=new T.Color();
const segments=96;

// Three metres of slope across a landing zone is enough to hide a flat
// circle. Sample both edges, and leave the collision and driving lane clear.
function perimeter(exit:FrontierExit,terrain:Terrain,inset:number,width:number){
  const vertices:number[]=[],indices:number[]=[];
  for(let i=0;i<=segments;i++){
    const a=i*TAU/segments;
    for(const r of [exit.radius-inset,exit.radius-inset-width]){
      const x=Math.sin(a)*r,z=Math.cos(a)*r;
      vertices.push(x,terrain.heightAt(x+exit.pos.x,z+exit.pos.z)-exit.pos.y+.098,z);
    }
    const j=i*2;
    if(i<segments)indices.push(j,j+1,j+2,j+2,j+1,j+3);
  }
  return new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(vertices,3)).setIndex(indices);
}

function standards(exit:FrontierExit,terrain:Terrain,color:number){
  const a=new GeoAcc(), convoy=exit.kind==='convoy';
  const height=exit.kind==='hq'?5.1:convoy?3:4.1;
  for(let i=0;i<8;i++){
    const yaw=(i+.5)*TAU/8, s=Math.sin(yaw), c=Math.cos(yaw), r=exit.radius+.36;
    const x=s*r,z=c*r,y=terrain.heightAt(exit.pos.x+x,exit.pos.z+z)-exit.pos.y;
    const flag=i%2===0;
    const h=flag?height:.75;
    a.prim(UNIT.cyl,x,y+h*.5-.14,z,.172,h+.28,.172,wood);
    a.prim(UNIT.cyl,x,y+.212,z,.344,.769,.344,color);
    for(const u of [.13,.62])a.prim(UNIT.cyl,x,y+u,z,.377,.095,.377,brass);
    if(flag){
      standard(a,x,y+h-.19,z,yaw,1.35,color);
      if(convoy){
        // Matched route signs with two brass chevrons facing down the lane.
        for(const dir of [-1,1]){
          const w=.222*dir;
          a.box(x+c*w,y+3.37,z-s*w,.6,.19,.144,brass,0,yaw,-dir*.51);
        }
      }
    }
    a.prim(UNIT.cyl6,x,y+h,z,.389,.14,.389,brass);
    a.prim(UNIT.ico1,x,y+h+.264,z,.389,.499,.389,new T.Color(2.7,1.55,.42));
  }
  return a.build();
}

function load(){
  const a=new GeoAcc();
  a.box(0,0,0,1.4,.977,1.221,wood);
  a.box(0,.512,0,1.455,.14,1.245,0xb36833);
  for(const s of [-1,1]){
    a.box(s*.44,.046,0,.143,1.209,1.29,rope);
    a.box(s*.44,.29,0,.204,.196,1.299,brass);
    a.box(s*.22,1.09,0,.058,1.113,.06,rope,0,0,s*.43);
  }
  return a.build();
}

/** The aircraft and its sling are visual only. Keep the landing zone clear
 * for vehicles and the middle of the screen clear for defending players. */
class Airlift {
  private readonly craft:VehicleView;
  private readonly cargo=new T.Mesh(load(),sharedMat);
  private readonly hoist=new T.Mesh(new GeoAcc().box(0,0,0,.054,1,.054,rope).build(),sharedMat);
  private readonly beam=new T.Mesh(new T.CylinderGeometry(.16,2.75,1,24,1,true),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      side:T.DoubleSide,vertexColors:true,opacity:.18}));
  private readonly onCall:boolean;
  private readonly heading=new T.Vector3();
  private age=0;
  private departure=0;
  private ground=0;

  constructor(parent:T.Group,private terrain:Terrain,private exit:FrontierExit){
    const {team,pos,kind}=exit,airship=kind==='airship';
    this.onCall=kind==='hq'||kind==='convoy';
    const craft=this.craft=new VehicleView(new Vehicle(-1,{team,type:airship?'rover':'heli',
      x:pos.x,z:pos.z,yaw:0},airship?'airship':'standard'));
    craft.root.scale.setScalar(airship?1.53:this.onCall?1:1.14);
    craft.root.name=airship?'Dock tender':this.onCall?'Rescue flight':'Sky lift';
    this.cargo.name='Cargo sling';
    this.beam.name='Landing light';
    const posAttr=this.beam.geometry.attributes.position,colors:number[]=[];
    for(let i=0;i<posAttr.count;i++){
      const intensity=posAttr.getY(i)>0?1:.08;
      colors.push(intensity,intensity,intensity);
    }
    this.beam.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    parent.add(craft.root,this.cargo,this.hoist,this.beam);
  }

  private approach(camera:T.Camera){
    const e=this.exit,h=this.heading;
    // Choose a flight path once at the call. Looking away never swings the
    // aircraft with the camera. Distant bases send theirs in from midfield.
    if(camera.position.distanceToSquared(e.pos)<(e.radius+8)**2){
      camera.getWorldDirection(h);
      h.y=0;
      h.applyAxisAngle(T.Object3D.DEFAULT_UP,-.29);
    }else h.set(-e.pos.x,0,-e.pos.z);
    if(h.lengthSq()<.001)h.set(0,0,-1);
    h.normalize();
    const r=e.radius*.82;
    this.ground=this.terrain.heightAt(e.pos.x+r*h.x,e.pos.z+r*h.z)-e.pos.y;
  }

  update(t:number,dt:number,final:boolean,over:boolean,camera:T.Camera,f:number,color:number){
    const e=this.exit,lift=this.craft,plane=lift.root;
    const dispatched=e.active&&(!this.onCall||final);
    // Hold the inbound flight briefly while the player turns toward the
    // final wave. Commit to a world-space path before revealing the craft.
    const delay=this.onCall?.32:0;
    this.age=dispatched?this.age+dt:0;
    plane.visible=dispatched&&this.age>=delay;
    if(!plane.visible){
      this.departure=0;
      this.beam.visible=this.cargo.visible=this.hoist.visible=false;
      return;
    }
    if(this.onCall&&this.age-dt<delay)this.approach(camera);
    if(over&&final)this.departure+=dt;
    // Match time stops on resolution. Keep the rotors and launch running
    // throughout the short hold before the results appear.
    t+=this.departure;
    const phase=t+e.id*1.24,launch=clamp(this.departure/1.5,0,1)**2;
    const approach=(1-clamp((this.age-delay)/4.5,0,1))**2;
    const bob=Math.sin(phase*1.31);
    const height=(this.onCall?this.ground+6.35+.23*bob+11*approach:
      (e.kind==='lift'?11:14)+.529*bob+11*approach-1.3*f)+11*launch;
    const yaw=this.onCall?Math.atan2(this.heading.x,this.heading.z)+1.04-.74*approach:phase*.12;
    const distance=e.radius*.82+29*approach;
    const x=this.heading.x*distance-Math.sin(yaw)*14*launch;
    const z=this.heading.z*distance-Math.cos(yaw)*14*launch;
    plane.position.set(x,height,z);
    plane.rotation.set(.035*Math.sin(phase*.81)-.18*launch,yaw,.064*Math.sin(phase*.541)+.16*approach,'YXZ');
    if(lift.propeller)lift.propeller.rotation.z=t*19;
    if(lift.rotor)lift.rotor.rotation.y=t*27;
    if(lift.tail)lift.tail.rotation.x=t*39;
    if(lift.lamps)lift.lamps.visible=final;
    this.cargo.visible=this.hoist.visible=f>0;
    const cable=this.onCall?2.04+.98*(1-f):1.94+(height-11*launch-6.29)*(1-f);
    this.cargo.position.set(x,height-cable,z);
    this.cargo.rotation.y=yaw;
    this.hoist.position.set(x,height-(cable-1.5)*.5,z);
    this.hoist.scale.y=cable-1.5;
    this.beam.visible=final;
    this.beam.material.color.setHex(color);
    this.beam.material.opacity=(.181+.034*bob)*(1-launch);
    this.beam.position.set(x,(height+this.ground)*.5,z);
    this.beam.scale.y=height-this.ground;
  }

  dispose(){this.beam.material.dispose();}
}

export class ExtractionView {
  private readonly root=new T.Group();
  private readonly boundary=new T.MeshBasicMaterial({
    transparent:true,opacity:.86,side:T.DoubleSide,depthWrite:false,
  });
  private readonly winch=new T.MeshBasicMaterial({color:0xffedac,side:T.DoubleSide});
  private readonly lights=new T.MeshBasicMaterial();
  private readonly sparks=new Instances(this.root,'Signal flares',UNIT.ico.clone(),80,this.lights);
  private readonly ring:T.Mesh;
  private readonly progress:T.Mesh;
  private readonly airlift:Airlift;
  private readonly teamColor:number;
  constructor(parent:T.Group,terrain:Terrain,readonly exit:FrontierExit,friendly:boolean){
    const {kind,team,pos}=exit;
    this.root.name='Extraction '+kind+' '+team;
    this.teamColor=friendly?0x64ee9a:0xff6149;
    this.root.position.copy(pos);
    this.root.visible=false;
    this.ring=new T.Mesh(perimeter(exit,terrain,0,.286),this.boundary);
    this.progress=new T.Mesh(perimeter(exit,terrain,.415,.36),this.winch);
    this.root.add(new T.Mesh(standards(exit,terrain,this.teamColor),sharedMat),this.ring,this.progress);
    this.airlift=new Airlift(this.root,terrain,exit);
    parent.add(this.root);
  }

  update(t:number,dt:number,final:boolean,over:boolean,camera:T.Camera,boarding:number){
    const e=this.exit;
    this.root.visible=e.active;
    const f=clamp(boarding||e.progress,0,1), phase=t+e.id*1.24;
    const color=e.contested?0xffad33:this.teamColor;
    this.airlift.update(t,dt,final,over,camera,f,color);
    if(!e.active)return;
    this.boundary.color.setHex(color).multiplyScalar(1.52);
    this.boundary.opacity=.735+.196*Math.sin(phase*(final?5:2));
    this.progress.visible=f>0;
    this.progress.geometry.setDrawRange(0,Math.ceil(segments*f)*6);

    this.sparks.reset();
    spark.setHex(color).multiplyScalar(2.32);
    const count=final?64:32;
    for(let i=0;i<count;i++){
      const v=(phase*(final?.51:.36)+i*.619)%1;
      const a=(i%4+.25)*TAU/4+v*.15;
      const r=e.radius+.16*Math.sin(i*7.31);
      const y=3.69+v*(final?18:9);
      pose.position.set(r*Math.sin(a),y,r*Math.cos(a));
      pose.rotation.set(0,a,0);
      const scale=.157*Math.sin(Math.PI*v);
      pose.scale.set(scale,scale*(final?6.9:3.85),scale);
      pose.updateMatrix();
      this.sparks.put(pose.matrix,spark);
    }
    this.sparks.finish();
  }

  dispose(){
    this.airlift.dispose();
    this.sparks.dispose();
    this.boundary.dispose();
    this.winch.dispose();
    this.lights.dispose();
    this.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
  }
}
