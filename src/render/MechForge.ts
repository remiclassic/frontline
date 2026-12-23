import * as T from 'three/webgpu';
import type { MechLoadout } from '../core/Mechs';
import { GeoAcc, UNIT } from '../world/Geo';

export const coal=0x211e21, steel=0x47454a, edge=0x8d8581, nickel=0xcfc2a6;
export const gold=0xeab65e, brass=0xbd7e3c, bronze=0x754328, ivory=0xffe6ae;
export const sides=[-1,1], half=Math.PI*.5;

/** Keep fine heraldry legible against the pale enamel option. */
export const inlay=(l:MechLoadout)=>l.paint==='ivory'?0x5d1720:ivory;

// Castings with clipped corners and a rolled rim on both faces. The outer
// plates, struts and dial surrounds use the same silhouette at different scales.
function casting(){
  const pts:number[]=[];
  const rings=[[-.5,.91],[-.41,1],[.41,1],[.5,.91]].map(([z,s])=>
    [[.35,.5],[-.35,.5],[-.5,.35],[-.5,-.35],[-.35,-.5],[.35,-.5],[.5,-.35],[.5,.35]]
      .map(([x,y])=>[x*s,y*s,z]));
  for(let k=0;k<3;k++)for(let i=0;i<8;i++){
    const p=rings[k],q=rings[k+1],j=(i+1)%8;
    pts.push(...p[i],...p[j],...q[j],...p[i],...q[j],...q[i]);
  }
  for(let i=1;i<7;i++)pts.push(...rings[0][0],...rings[0][i+1],...rings[0][i],
    ...rings[3][0],...rings[3][i],...rings[3][i+1]);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  g.computeVertexNormals();
  return g;
}
const cast=casting(),delta=new T.Vector3(),up=new T.Vector3(0,1,0);
const q=new T.Quaternion(),p=new T.Vector3(),size=new T.Vector3(),matrix=new T.Matrix4();

/** Batch each independently moving piece into a single draw. */
export class MechForge extends GeoAcc {
  plate(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rx=0,ry=0,rz=0) {
    this.prim(cast,x,y,z,w,h,d,c,rx,ry,rz);
  }
  // A cylindrical element facing the pilot or the front of the hull.
  disc(x:number,y:number,z:number,w:number,d:number,c:number,smooth=false){
    this.prim(smooth?UNIT.cyl16:UNIT.cyl,x,y,z,w,d,w,c,half);
  }
  rivet(x:number,y:number,z:number,d=.048,c=gold){
    this.prim(UNIT.cyl6,x,y,z,d,d*.43,d,c,half);
  }
  beam(x:number,y:number,z:number,x2:number,y2:number,z2:number,d:number,c:number,round=false) {
    delta.set(x2-x,y2-y,z2-z);
    const len=delta.length();
    q.setFromUnitVectors(up,delta.normalize());
    p.set((x+x2)/2,(y+y2)/2,(z+z2)/2);
    this.add(round?UNIT.cyl:UNIT.box,matrix.compose(p,q,size.set(d,len,d)),c);
  }
  metal(){
    const g=this.build(),finish=new Float32Array(this.vertexCount*2);
    for(let i=0;i<this.vertexCount;i++){
      const r=this.col[i*3],b=this.col[i*3+2];
      finish[2*i]=r>.38&&r>b*1.7?-.36:r<.03?-.64:-.5;
      finish[2*i+1]=1;
    }
    g.setAttribute('finish',new T.BufferAttribute(finish,2));
    return g;
  }
}

/** A raised badge, visible on both sides of a pennant. */
export function crest(a:MechForge,kind:MechLoadout['crest'],x:number,y:number,z:number,s:number,c=ivory) {
  const cut=c===ivory?bronze:ivory;
  const line=(u:number,v:number,u2:number,v2:number,w:number)=>
    a.beam(x+s*u,y+s*v,z,x+s*u2,y+s*v2,z,s*w,c);
  if(kind==='stag'){
    for(const sign of sides){
      const b=(u:number,v:number,u2:number,v2:number,w=.044)=>line(sign*u,v,sign*u2,v2,w);
      b(.11,.01,.34,.16,.064);b(.32,.14,.45,.33);b(.44,.31,.43,.49);
      b(.30,.16,.29,.42);b(.15,.04,.14,.25);b(.30,.29,.21,.38,.036);
      b(.13,-.08,.29,.01,.079);b(.06,-.42,.15,-.11,.05);
      a.disc(x+sign*s*.09,y-s*.165,z-s*.064,.04*s,.035*s,cut);
    }
    a.prim(UNIT.cone4,x,y-s*.2,z,s*.43,s*.58,s*.19,c,Math.PI);
    a.plate(x,y-.18*s,z,.21*s,.38*s,.104*s,c);
  }else if(kind==='tower'){
    a.plate(x,y-.04*s,z,.58*s,.7*s,.05*s,c);
    for(let i=-1;i<=1;i++)a.box(x+i*.26*s,y+.37*s,z,.16*s,.19*s,.05*s,c);
    a.box(x,y+.25*s,z,.69*s,.15*s,.05*s,c);
    a.box(x,y-.28*s,z,.16*s,.24*s,.064*s,cut);
    a.disc(x,y-.17*s,z,.16*s,.063*s,cut);
    for(const i of sides)a.box(x+i*.12*s,y+.08*s,z,.058*s,.13*s,.07*s,cut);
  }else{
    a.disc(x,y,z,.49*s,.06*s,c,true);
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6,r=i%2?.42:.5;
      line(Math.sin(t)*.29,Math.cos(t)*.29,Math.sin(t)*r,Math.cos(t)*r,.052);
    }
  }
}
