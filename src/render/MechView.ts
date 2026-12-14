import * as T from 'three/webgpu';
import { MECH_COLORS, type MechLoadout } from '../core/Mechs';
import { clamp, damp, lerp, smoothstep, TAU } from '../core/math';
import { release, sharedMat } from '../world/Geo';
import { FootShadows } from './FootShadows';
import { MechForge, brass, coal, sides, steel } from './MechForge';
import { forearm, hookHeight, hull, lamps, leg, shoulder, standard } from './MechHull';

const dimensions={
  scout:[.8,.91,.8], assault:[1,1,1], siege:[1.13,1.09,1.13], support:[.96,.94,.96],
} as const;
type Model={ users:number, parts:Map<string,T.BufferGeometry> };
type Limb={s:number,hip:T.Mesh,shin:T.Mesh,foot:T.Mesh,shoulder:T.Mesh,hand:T.Mesh};
const models=new Map<string,Model>();

function segment(mesh:T.Mesh,y:number,z:number,dy:number,dz:number){
  mesh.position.y=y;
  mesh.position.z=z;
  mesh.scale.y=Math.hypot(dy,dz);
  mesh.rotation.x=Math.atan2(-dz,-dy);
}

/** Feet and bearing live under the chassis. The complete upper carriage,
 * lamps and pennant traverse together. Twins of the same livery share molds. */
export class MechView {
  readonly root=new T.Group();
  get widthScale(){return dimensions[this.loadout.frame][0];}
  private model:Model;
  private key:string;
  private carriage:T.Mesh;
  private pennant:T.Mesh;
  private belt:T.Mesh;
  private limbs:Limb[]=[];
  private lod:{mesh:T.Mesh,near:T.BufferGeometry,far:T.BufferGeometry}[]=[];
  private glow=new T.MeshBasicMaterial({vertexColors:true});
  private shadows=new FootShadows(1);
  private footprint=new T.Matrix4();
  private far=false;
  private time=0;
  private gait=0;
  private swing=0;
  private recoil=0;
  private open=0;
  private fresh=true;
  private disposed=false;

  constructor(readonly loadout:MechLoadout){
    const l=loadout;
    this.key=[l.frame,l.paint,l.crest].join('/');
    this.model=models.get(this.key)??{users:0,parts:new Map()};
    this.model.users++;
    models.set(this.key,this.model);
    this.root.name='Mech · '+l.frame;
    const base=new T.Group();
    this.root.add(base);
    base.scale.fromArray(dimensions[l.frame]);
    this.shadows.mesh.name='Mech foot contact';
    this.shadows.mesh.geometry.computeBoundingSphere();
    this.shadows.mesh.material.opacity=.84;
    base.add(this.shadows.mesh);
    const geometry=(name:string,make:(a:MechForge,near:boolean)=>void,near:boolean,light:boolean)=>{
      const key=name+(near?'+':'-');
      const cached=this.model.parts.get(key);
      if(cached)return cached;
      const a=new MechForge();
      make(a,near);
      const geo=light?a.build():a.metal();
      this.model.parts.set(key,geo);
      return geo;
    };
    const part=(parent:T.Object3D,name:string,make:(a:MechForge,near:boolean)=>void,light=false)=>{
      const near=geometry(name,make,true,light);
      const mesh=new T.Mesh(near,light?this.glow:sharedMat);
      mesh.name=name;
      mesh.castShadow=mesh.receiveShadow=!light;
      parent.add(mesh);
      if(make.length>1)this.lod.push({mesh,near,far:geometry(name,make,false,light)});
      return mesh;
    };
    this.carriage=part(base,'Carriage',(a,n)=>hull(a,l,n));
    part(this.carriage,'Lanterns',lamps,true);
    this.pennant=part(this.carriage,'House standard',a=>standard(a,l));
    this.pennant.position.set(-.909,3.028,.643);
    this.belt=part(base,'Bearing',a=>{
      a.plate(0,0,0,1.608,.497,.841,coal);
      a.plate(0,.139,0,1.233,.321,1.015,steel);
      a.plate(0,.158,0,1.244,.074,1.051,brass);
      for(const s of sides)a.plate(s*.739,-.062,0,.437,.517,.774,MECH_COLORS[l.paint],0,0,.252*s);
    });
    for(const s of sides){
      const hip=part(base,'Thigh',(a,n)=>leg(a,l,'hip',n));
      const shin=part(base,'Shin',(a,n)=>leg(a,l,'shin',n));
      const foot=part(base,'Foot',(a,n)=>leg(a,l,'foot',n));
      hip.position.x=shin.position.x=foot.position.x=s*(l.frame==='siege'?.744:.642);
      const cap=part(this.carriage,'Shoulder '+s,(a,n)=>shoulder(a,l,s,n));
      const hand=part(cap,'Gauntlet '+s,(a,n)=>forearm(a,l,s,n));
      this.limbs.push({s,hip,shin,foot,shoulder:cap,hand});
    }
    this.update(0,0,0,0,false);
  }

  /** The camp gantry lifts the carriage and pulls each arm off its trunnion. */
  assembly(fraction:number){
    this.open=1-clamp(fraction,0,1);
    this.placeCarriage();
  }
  shoulderAnchor(side:-1|1,out:T.Vector3){
    return this.limbs[side===-1?0:1].shoulder.localToWorld(out.set(0,hookHeight(this.loadout.frame),0));
  }
  /** Underside of the twin bronze cylinders on the rear of the carriage. */
  jetAnchor(side:-1|1,out:T.Vector3){
    return this.carriage.localToWorld(out.set(.726*side,.23,1.089));
  }
  private placeCarriage(){
    this.carriage.position.y=this.belt.position.y+.26+1.35*this.open;
    for(const limb of this.limbs)limb.shoulder.position.set(limb.s*(1.28+1.3*this.open),1.15,0);
  }

  update(dt:number,speed:number,aimYaw:number,aimPitch:number,firing:boolean,distance=0,touchdown=1){
    const far=distance>(this.far?62:72);
    if(far!==this.far){
      this.far=far;
      for(const part of this.lod)part.mesh.geometry=far?part.far:part.near;
      this.pennant.visible=!far;
    }
    this.time+=dt;
    const scale=dimensions[this.loadout.frame][2];
    const velocity=speed/scale;
    // A backwards seek can revisit the drop after the rig has been walking.
    if(touchdown<.8)this.gait=this.swing=this.recoil=0;
    this.swing=damp(this.swing,Math.min(1,Math.abs(velocity)/3.5),14,dt);
    const stride=.93;
    // At a walk both soles briefly touch. At a run the contact phase shortens
    // instead of spinning the legs faster and faster. In either case the
    // stance stroke exactly cancels the chassis' forward travel.
    const stance=Math.min(.53,4/Math.max(1,Math.abs(velocity)));
    this.gait=(this.gait+velocity*stance*dt/(2*stride*Math.max(.15,this.swing)))%1;
    this.recoil=firing&&this.fresh?1:damp(this.recoil,0,15,dt);
    this.fresh=!firing;
    // Seconds from contact, also sampled directly when scrubbing a battle film.
    // Extend both feet before impact. The suspension brakes the chassis first,
    // then the heavy carriage pitches forward as the legs start pushing back.
    let tuck=0,brace=0,stroke=0,bow=0,rebound=0,flutter=0;
    if(touchdown<.8){
      tuck=1-smoothstep(-.74,-.09,touchdown);
      brace=1-smoothstep(.24,.74,touchdown);
      stroke=(1-(1-clamp(touchdown/.14,0,1))**2)*(1-smoothstep(.17,.6,touchdown));
      bow=smoothstep(.015,.2,touchdown)*(1-smoothstep(.22,.68,touchdown));
      rebound=smoothstep(.46,.6,touchdown)*(1-smoothstep(.6,.8,touchdown));
      flutter=Math.sin(24*touchdown)*(touchdown<0?.15:1-smoothstep(0,.8,touchdown));
    }
    const phase=this.gait*TAU,bounce=this.swing*(.057*Math.cos(phase*2)-.056);
    this.belt.position.y=2.29+bounce-.23*tuck-.8*stroke+.066*rebound;
    this.belt.rotation.y=.072*Math.sin(phase)*this.swing;
    this.placeCarriage();
    this.carriage.rotation.set(.011*Math.sin(this.time*1.82)+.023*this.recoil-.14*tuck-.23*bow+.036*rebound,
      aimYaw,.033*Math.sin(phase)*this.swing+.06*tuck,'YXZ');
    this.pennant.rotation.set(.074*Math.sin(this.time*4.4),Math.PI+.314+.157*Math.sin(this.time*3.8)+.38*tuck+.36*flutter,
      .045*Math.sin(this.time*3.15)+.077*flutter);
    this.glow.color.setScalar(1.15+.073*Math.sin(this.time*7));
    this.shadows.mesh.count=0;
    for(const {s,hip,shin,foot,hand,shoulder} of this.limbs){
      const t=(this.gait+1+(s===1?0:.5))%1;
      const v=Math.max(0,(t-stance)/(1-stance));
      const travel=t<stance?2*t/stance-1:1-2*v*v*(3-2*v);
      const z=lerp(.118*s,travel*stride,this.swing)+s*.28*tuck;
      const lift=.413*Math.sin(Math.PI*v)**2*this.swing+(.51+.15*s)*tuck;
      foot.position.set(foot.position.x,lift,z);
      foot.rotation.y=-.093*s;
      foot.rotation.x=.159*Math.sin(v*TAU)*this.swing-.36*tuck;
      if(distance<44 && touchdown>=0){
        const size=(1-lift*.72)*Math.min(1,(44-distance)/10);
        this.footprint.makeScale(.88*size,1,1.155*size).setPosition(foot.position.x,.016,z-.114);
        this.shadows.mesh.setMatrixAt(this.shadows.mesh.count++,this.footprint);
      }
      const top=this.belt.position.y,ankleZ=tuck?z+.34*Math.sin(foot.rotation.x):z;
      const dy=(tuck?.34*Math.cos(foot.rotation.x):.34)+lift-top,d=Math.hypot(dy,ankleZ);
      const offset=Math.sqrt(Math.max(0,1.115**2-d*d*.25))/d;
      const bend=this.loadout.frame==='scout'?-1:1;
      const ky=top+dy*.5-ankleZ*offset*bend,kz=ankleZ*.5+dy*offset*bend;
      segment(hip,top,0,ky-top,kz);
      segment(shin,ky,kz,top+dy-ky,ankleZ-kz);
      const aimed=s>0||this.loadout.frame==='scout';
      shoulder.rotation.x=(aimed?.053:.225)*Math.sin(phase)*s*this.swing-.43*tuck+.31*bow;
      shoulder.rotation.z=s*(.21*brace+.17*bow);
      hand.position.set(0,-.745,.091+(aimed?.146*this.recoil:0));
      hand.rotation.x=aimed?lerp(clamp(aimPitch,-1.2,1.2),-.34-.23*tuck,brace)-shoulder.rotation.x+.069*this.recoil
        :.082+.32*brace;
    }
    this.shadows.finish();
  }

  dispose(){
    if(this.disposed)return;
    this.disposed=true;
    this.root.removeFromParent();
    this.shadows.dispose();
    release(this.root);
    this.glow.dispose();
    if(--this.model.users===0){
      for(const geo of this.model.parts.values())geo.dispose();
      models.delete(this.key);
    }
  }
}
