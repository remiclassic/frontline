import * as T from 'three/webgpu';
import { clamp, TAU } from '../core/math';
import type { NightTarget } from '../sim/ZombieSurvival';
import { GeoAcc, UNIT } from '../world/Geo';
import type { Terrain } from '../world/Terrain';
import { loft, ring } from './creatures/Sculpt';

const gold=0xffce74, bronze=0xba7142, iron=0x253340, mint=0x80ffcf, white=0xe1fff2;
const diamond=Math.PI/4;

// Batch each moving part. Bake moonlight into the facets so the bronze
// still reads in the fog and the enamel inlays shine without a point light.
function metal(a:GeoAcc,name:string) {
  for(let i=0;i<a.col.length;i+=3) {
    const light=.64+.53*Math.max(0,a.nor[i]*.57+a.nor[i+1]*.62+a.nor[i+2]*.54);
    for(let k=i;k<i+3;k++)a.col[k]*=light;
  }
  const mesh=new T.Mesh(a.build(),new T.MeshBasicMaterial({
    vertexColors:true,fog:false,toneMapped:false,side:T.DoubleSide,
  }));
  mesh.name=name;
  return mesh;
}

function loop(a:GeoAcc,y:number,r:number) {
  const hoop=new T.TorusGeometry(r,.026,5,14).toNonIndexed();
  a.prim(hoop,0,y,0,1,1,1,gold);
}

function lantern() {
  const cage=new GeoAcc();
  loop(cage,.72,.155);
  cage.prim(UNIT.cone,0,.49,0,.96,.36,.96,iron)
    .prim(UNIT.cyl6,0,.32,0,.95,.055,.95,gold)
    .prim(UNIT.cyl6,0,-.36,0,.8,.1,.8,iron)
    .prim(UNIT.cyl6,0,-.407,0,.79,.045,.79,gold)
    .prim(UNIT.cone,0,-.515,0,.69,.19,.69,bronze,Math.PI);
  for(let i=0;i<6;i++){
    const t=i*TAU/6,x=Math.sin(t),z=Math.cos(t);
    cage.box(x*.34,-.01,z*.34,.04,.69,.05,bronze,0,t)
      .box(x*.35,-.17,z*.35,.162,.162,.047,gold,0,t,diamond)
      .box(x*.35,-.17,z*.38,.086,.086,.025,mint,0,t,diamond)
      .prim(UNIT.cone,x*.39,.397,z*.39,.12,.18,.12,mint,0,t);
  }
  const lamp=metal(cage,'Lost lantern');
  const fire=new GeoAcc();
  loft(fire,[ring('y',[0,0,0],.07,.07,8),ring('y',[0,.15,0],.187,.17,8),
    ring('y',[-.05,.28,0],.12,.115,8),ring('y',[.043,.43,0],.06,.058,8)],
    c=>c.y<.23?white:mint,{capEnd:[-.033,.597,0]});
  for(let i=0;i<3;i++){
    const t=i*TAU/3;
    fire.prim(UNIT.cone,.134*Math.sin(t),.212,.134*Math.cos(t),.155,.274,.155,0x41eebb,.28,t);
  }
  const flame=metal(fire,'Ghost flame');
  flame.position.y=-.31;
  lamp.add(flame);
  return {lamp,flame};
}

// Pivot at the hanging loop and keep even the clapper above eye level.
function bell() {
  const a=new GeoAcc();
  loop(a,0,.143);
  // The player can stand directly underneath the bell. Leave the mouth
  // hollow and curl the outer lip back in to a dark inner wall.
  const profile=(y:number,r:number)=>ring('y',[0,y,0],r,r,16);
  loft(a,[profile(-.29,.29),profile(-.85,.433),profile(-1.23,.666),profile(-1.23,.776)],
    0x573530,{capStart:true});
  let lip=profile(-1.23,.776);
  for(const [y,r,color] of [[-1.16,.79,gold],[-1.12,.76,mint],[-.95,.572,0xa65839],
    [-.882,.56,gold],[-.86,.53,iron],[-.495,.475,bronze],[-.46,.486,gold],
    [-.412,.479,iron],[-.38,.46,gold],[-.25,.38,bronze],[-.16,.16,gold]]){
    const next=profile(y,r);
    loft(a,[lip,next],color,{capEnd:y===-.16});
    lip=next;
  }
  for(let i=0;i<8;i++){
    const t=i*TAU/8;
    for(const [r,w,color] of [[.5,.224,iron],[.535,.16,gold],[.56,.088,mint]])
      a.box(r*Math.sin(t),-.692,r*Math.cos(t),w,w,.049,color,0,t,diamond);
  }
  a.prim(UNIT.cyl,0,-.83,0,.089,1.19,.089,iron)
    .prim(UNIT.ico1,0,-1.43,0,.295,.31,.295,mint);
  return metal(a,'Spectral bell');
}

function crown() {
  const a=new GeoAcc();
  loft(a,[ring('y',[0,0,0],.29,.29,16),ring('y',[0,.086,0],.31,.31,16),
    ring('y',[0,.15,0],.4,.4,16,{lift:i=>i%2?0:i%4?.155:.26})],
    c=>c.y>.13?gold:0xff6a45);
  for(let i=0;i<8;i++){
    const t=i*TAU/8;
    a.box(.32*Math.sin(t),.082,.32*Math.cos(t),.124,.124,.061,iron,0,t,diamond)
      .box(.34*Math.sin(t),.082,.34*Math.cos(t),.076,.076,.033,0xff453b,0,t,diamond)
      .prim(UNIT.ico,.4*Math.sin(t),i%2?.32:.427,.4*Math.cos(t),.074,.112,.074,0xffedb0);
  }
  return metal(a,'Bell Thief crown');
}

function shaft(){
  const geo=new T.CylinderGeometry(.22,.63,1,16,4,true).translate(0,.5,0);
  const p=geo.attributes.position,colors=[];
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    colors.push(1,1,1,y===1?0:.35+.65*y);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  return new T.Mesh(geo,new T.MeshBasicMaterial({color:mint,vertexColors:true,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true}));
}

const steps=96;
function circle(name:string,color:number) {
  const band=new T.Mesh(new T.RingGeometry(.95,1,steps),new T.MeshBasicMaterial({
    color,side:T.DoubleSide,toneMapped:false,fog:false,
  }));
  band.name=name;
  band.rotation.x=-Math.PI/2;
  return band;
}

/** One objective at a time. Refit the two ground strips only on relocation.
 * The growing arc reuses the same index buffer throughout the vigil. */
export class NightRelics {
  readonly root=new T.Group();
  private readonly lantern=lantern();
  private readonly bell=bell();
  private readonly crown=crown();
  private readonly rim=circle('Ritual boundary',mint);
  private readonly charge=circle('Bell charge',gold);
  private readonly light=shaft();
  private radius=0;

  constructor(){
    this.root.visible=false;
    this.root.add(this.lantern.lamp,this.bell,this.crown,this.rim,this.charge,this.light);
  }

  update(terrain:Terrain,time:number,reducedMotion:boolean,target?:NightTarget){
    this.root.visible=!!target;
    if(!target)return;
    const {kind,pos,radius,progress}=target,t=reducedMotion?0:time;
    const moved=this.radius!==radius || !this.root.position.equals(pos);
    this.root.position.copy(pos);
    this.radius=radius;
    this.crown.visible=kind==='thief';
    this.lantern.lamp.visible=kind==='lantern';
    this.bell.visible=this.charge.visible=kind==='bell';
    this.rim.visible=this.light.visible=kind!=='thief';
    if(this.crown.visible){
      this.crown.material.color.setHex(progress>=.5?0xff7869:0xffffff);
      this.crown.position.y=2.25+.035*Math.sin(t*3);
      this.crown.rotation.y=t*.74;
      return;
    }
    if(moved){
      for(const band of [this.rim,this.charge]){
        const p=band.geometry.attributes.position;
        for(let i=0;i<p.count;i++){
          const theta=TAU*(i%(steps+1))/steps,outer=i>steps;
          const r=band===this.rim ? radius-(outer?0:.074) : radius-(outer?.125:.3);
          const x=r*Math.cos(theta),y=r*Math.sin(theta);
          p.setXYZ(i,x,y,terrain.heightAt(pos.x+x,pos.z-y)-pos.y+.12);
        }
        p.needsUpdate=true;
        band.geometry.computeBoundingSphere();
      }
    }
    if(this.bell.visible){
      this.light.scale.y=2.62;
      this.light.material.opacity=.09+.14*progress;
      this.bell.position.y=3.77;
      this.bell.rotation.z=Math.sin(t*3.1)*(.055+.21*progress);
      this.charge.geometry.setDrawRange(0,6*Math.round(steps*clamp(progress,0,1)));
    }else{
      const {lamp,flame}=this.lantern;
      lamp.position.y=1.32+.077*Math.sin(t*2);
      this.light.scale.y=lamp.position.y+.42;
      this.light.material.opacity=.17+.018*Math.sin(t*6);
      lamp.rotation.y=.37*t;
      flame.scale.y=.97+.08*Math.sin(t*9);
      flame.rotation.y=t*2.4;
    }
  }
}
