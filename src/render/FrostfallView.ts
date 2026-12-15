import * as T from 'three/webgpu';
import type { Game } from '../Game';
import type { Match } from '../sim/Match';
import { FrostAtmosphere } from './FrostAtmosphere';
import { FrostRescueView } from './FrostRescueView';
import { FrostRailView } from './FrostRailView';
import { GeoAcc, release, sharedMat } from '../world/Geo';
import { frostExits, frostSites } from '../world/Frostfall';
import { frostCourier, frostRoutes, type FrostEscape } from '../sim/FrostRoute';
import { Vehicle } from '../sim/Vehicle';
import { VehicleView } from './Views';
import type { FrostState } from '../core/FrostfallSave';

function lockbox(paint:number) {
  const a=new GeoAcc();
  a.box(0,.24,0,1.05,.4,.62,0x233342);
  a.box(0,.48,0,1.09,.14,.66,paint);
  for(const s of [-1,1]){
    a.box(.38*s,.29,0,.085,.57,.69,0x687a7f);
    a.box(0,.37,.325*s,.22,.2,.04,0xe7d8ab);
    a.box(0,.42,.36*s,.14,.05,.025,new T.Color(.6,2,2));
  }
  return a.build();
}

/** Shared, lit shipping cases and a single reusable pair of rescue vehicles. */
export class FrostfallView {
  readonly root=new T.Group();
  readonly rail=new FrostRailView(this.root);
  private readonly cargo=lockbox(0xdc7720);
  private readonly cases=frostSites.map(s=>{
    const crate=new T.Mesh(this.cargo,sharedMat);
    crate.position.set(s.x,s.y+.035,s.z);
    this.root.add(crate);
    return crate;
  });
  private readonly death=new T.Mesh(lockbox(0xb62836),sharedMat);
  private readonly aircraft=new VehicleView(new Vehicle(-1,{type:'heli',team:0,x:0,z:0,yaw:0}));
  private readonly convoy=new VehicleView(new Vehicle(-2,{type:'truck',team:0,x:0,z:0,yaw:0}));
  private readonly lights=new T.MeshBasicMaterial({color:0x7bffdb,toneMapped:false,side:T.DoubleSide});
  private readonly marker=new T.Mesh(new T.OctahedronGeometry(.27),new T.MeshBasicMaterial({color:0xffb343,toneMapped:false}));
  private readonly rings=frostExits.map((p,i)=>{
    const r=frostRoutes[i].radius;
    const ring=new T.Mesh(new T.RingGeometry(r-.14,r,56),this.lights);
    ring.position.set(p.x,p.y+.13,p.z);
    ring.rotation.x=-Math.PI/2;
    this.root.add(ring);
    return ring;
  });
  private last=-1;
  private readonly atmosphere?:FrostAtmosphere;
  private readonly camera?:T.Camera;
  private rescue?:FrostRescueView;
  constructor(scene:T.Scene,g?:Game,private m?:Match){
    if(g&&m){this.atmosphere=new FrostAtmosphere(g,m,this.root);this.camera=g.gr.camera;}
    const courier=new T.Mesh(lockbox(0x25cba4),sharedMat);
    courier.scale.set(1.25,1.9,1.25);
    courier.position.set(frostCourier.x,frostCourier.y+.04,frostCourier.z);
    this.root.add(courier,this.death,this.aircraft.root,this.convoy.root,this.marker);
    this.root.name='Frostfall · salvage and rescue';
    scene.add(this.root);
  }
  draw(s:FrostState,escape:FrostEscape,time:number,motion:boolean,grounded:boolean,tracked?:{x:number;y:number;z:number;id?:string}){
    if(this.last!==s.revision){
      this.last=s.revision;
      this.cases.forEach((m,i)=>m.visible=!s.active?.opened.includes(frostSites[i].id));
      if(s.death)this.death.position.set(s.death.x,s.death.y+.04,s.death.z);
    }
    this.death.visible=!!s.death;
    // At the correct storey the note or the passenger's lamp is the marker.
    const eye=this.m?.player.pos;
    this.marker.visible=!!tracked&&!((tracked.id?.startsWith('qs-')||tracked.id?.startsWith('rescue-'))&&eye&&
      Math.abs(eye.y-tracked.y)<1.5&&Math.hypot(eye.x-tracked.x,eye.z-tracked.z)<8);
    if(tracked){
      this.marker.position.set(tracked.x,tracked.y+1.55+(motion?.08*Math.sin(time*3):0),tracked.z);
      this.marker.rotation.y=motion?time:0;
    }
    this.rings.forEach((r,i)=>r.visible=escape.index===i||!(i===1&&grounded||this.m?.frostfall?.city.closed(i)));
    const escort=this.m?.frostfall?.escort;
    if(escort!==this.rescue?.escort){
      this.rescue?.dispose();
      this.rescue=escort?new FrostRescueView(this.root,escort):undefined;
    }
    if(this.camera)this.rescue?.draw(this.camera.position,this.rings,escape.index);
    this.atmosphere?.draw(motion,this.rescue);
    const air=this.aircraft,truck=this.convoy;
    air.root.visible=escape.index===1;
    truck.root.visible=escape.index===0||escape.index===3;
    const t=escape.remaining;
    if(air.root.visible){
      const p=frostExits[1];
      air.root.position.set(p.x,p.y+7+t*1.6,p.z-4-t*4);
      air.root.rotation.set(.02,Math.PI,.04);
      if(air.rotor)air.rotor.rotation.y=time*24;
      if(air.tail)air.tail.rotation.x=time*38;
    }
    if(truck.root.visible){
      const p=frostExits[escape.index];
      truck.root.position.set(p.x+7+Math.max(0,t-1)*6,p.y+.1,p.z);
      truck.root.rotation.y=Math.PI/2;
      for(const wheel of truck.wheels)wheel.rotation.x=t*9;
    }
  }
  dispose(){
    this.rescue?.dispose();
    this.atmosphere?.dispose();
    this.root.removeFromParent();
    release(this.root);
    const geo=new Set<T.BufferGeometry>();
    this.root.traverse(o=>{if(o instanceof T.Mesh)geo.add(o.geometry);});
    geo.forEach(g=>g.dispose());
    this.lights.dispose();
    this.marker.material.dispose();
  }
}
