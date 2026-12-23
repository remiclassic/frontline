import * as T from 'three/webgpu';
import {GeoAcc,UNIT,release,sharedMat} from '../world/Geo';
import type {RelicId} from '../core/CampDiscoveries';
import type {GearSockets} from './CarriedGear';

const iron=0x232b38,blue=0x465970,edge=0xc5e1ea,brass=0xd89a42,gilt=0xffdf84,
  bronze=0x91502a,enamel=0x17232b,red=0xa42429,patina=0x42998a;

// All fittings use millimetres. The eyelet is the origin for the winch and rig.
function link(a:GeoAcc,y:number,r:number,width:number,color:number,z=0){
  for(let i=0;i<10;i++){
    const t=i*Math.PI/5;
    a.box(r*Math.sin(t),y+r*Math.cos(t),z,r*.69,width,width,i<3?color:bronze,0,0,-t);
  }
}
function kettle(a:GeoAcc){
  // Campaign ribbon, pierced suspension and a relief of a field kettle.
  a.box(0,-30,0,68,54,7,red).box(0,-30,4,18,54,3,enamel);
  for(const s of [-1,1]){
    a.box(s*22,-30,4,5,54,3,gilt).box(s*14,-63,0,35,11,8,brass,0,0,s*.47);
    a.prim(UNIT.ico,s*31,-6,8,7,7,6,gilt);
  }
  a.box(0,-6,4,78,10,7,brass);
  link(a,-76,10,6,gilt);
  for(const [z,r,h,c] of [[0,112,13,bronze],[6,108,7,gilt],[10,96,5,brass],[13,82,4,enamel]])
    a.prim(UNIT.cyl16,0,-137,z,r,h,r,c,Math.PI/2);
  for(let i=0;i<12;i++){
    const t=i*Math.PI/6;
    a.box(45*Math.sin(t),-137+45*Math.cos(t),13,5,5,3,gilt,0,0,t);
  }
  link(a,-130,18,4,gilt,17);
  a.prim(UNIT.ico1,0,-145,19,48,33,15,brass)
    .box(0,-133,21,52,6,7,gilt).box(0,-155,21,38,5,6,bronze)
    .box(0,-144,27,5,15,3,enamel).box(0,-144,27,15,5,3,enamel);
}

function fang(a:GeoAcc){
  a.box(0,-61,0,33,116,27,iron).box(0,-10,0,44,19,31,blue);
  for(let i=0;i<7;i++)a.box(0,-24-i*13,0,38,7,30,i===5?red:0x594037,0,0,.17);
  a.box(-5,-121,0,94,15,31,blue).box(-5,-127,0,90,4,32,edge);
  // Ground bevels meet at a dark fuller. Faces wind outward on both sides.
  const tip=[-16,-380,0],left=[-30,-129,0],heel=[-30,-298,0],
    right=[30,-129,0],toe=[30,-264,0];
  for(const s of [-1,1]){
    const p=[-9,-129,10*s],q=[-9,-293,10*s],u=[19,-129,7*s],v=[19,-264,7*s];
    function face(x:number[],y:number[],z:number[],color:number){
      const points=[x,y,z].map(pt=>new T.Vector3(...pt));
      if(s<0)points.reverse();
      const n=new T.Triangle(...points).getNormal(new T.Vector3());
      const c=new T.Color(color);
      for(const point of points){
        a.pos.push(point.x,point.y,point.z);
        a.col.push(c.r,c.g,c.b);
        a.nor.push(n.x,n.y,n.z);
      }
    }
    face(left,heel,p,blue);face(heel,q,p,blue);face(heel,tip,q,0x6f8494);
    face(p,q,u,iron);face(q,v,u,iron);face(q,tip,v,blue);
    face(u,v,right,edge);face(v,toe,right,edge);face(v,tip,toe,edge);
    a.box(0,-196,10*s,6,113,3,enamel);
    for(let i=0;i<3;i++)a.box(-19,-159-i*14,7*s,14,5,3,brass,0,0,.39);
  }
}

function anchor(a:GeoAcc){
  link(a,-21,16,9,gilt);
  a.box(0,-115,0,23,166,18,iron).box(-6,-115,10,5,151,4,patina)
    .box(0,-67,0,134,14,17,blue).box(0,-66,10,120,4,4,edge);
  for(const s of [-1,1]){
    a.box(s*63,-67,0,12,24,21,brass)
      .box(s*32,-190,0,76,19,20,blue,0,0,s*.38)
      .box(s*67,-161,0,54,19,20,blue,0,0,s*1.03)
      .box(s*31,-183,11,70,5,4,edge,0,0,s*.38)
      .prim(UNIT.prism,s*79,-137,0,44,55,21,patina,0,0,s*.13);
  }
  for(let i=0;i<4;i++)a.box(0,-81-i*8,0,31,6,23,i%2?bronze:brass,0,0,.21);
  a.box(0,-200,0,30,30,24,iron,0,0,.785).box(0,-200,14,14,14,6,gilt,0,0,.785);
}

function casing(a:GeoAcc){
  link(a,-12,10,5,gilt);
  for(const [y,d,h,c] of [[-26,53,8,gilt],[-33,41,6,bronze],[-42,49,12,brass],
    [-81,47,66,brass],[-56,49,9,red],[-121,40,15,bronze],[-138,31,21,brass],
    [-147,34,4,gilt],[-150,28,2,enamel]])
    a.prim(UNIT.cyl16,0,y,0,d,h,d,c);
  for(let i=0;i<3;i++)a.box(0,-72-10*i,24,22,4,3,iron,0,0,.34);
}

export function relicMesh(id:RelicId):T.Mesh{
  const a=new GeoAcc();
  ({kettle,fang,anchor,casing})[id](a);
  const mesh=new T.Mesh(a.build().scale(.001,.001,.001),sharedMat);
  mesh.name='East Bridge · '+id;
  return mesh;
}

export class RelicGear {
  private pieces=new Map<RelicId,T.Mesh>();
  private time=0;
  constructor(private walker:{actor:GearSockets}){}
  set(equipped:RelicId[]){
    for(const [id,item] of this.pieces)if(!equipped.includes(id)){
      item.removeFromParent();
      release(item);
      item.geometry.dispose();
      this.pieces.delete(id);
    }
    for(const id of equipped)if(!this.pieces.has(id))this.pieces.set(id,relicMesh(id));
  }
  tick(dt:number,reduced:boolean){
    this.time+=dt;
    const actor=this.walker.actor;
    for(const [id,item] of this.pieces){
      const shoulder=id==='kettle'?actor.rightShoulder:id==='anchor'?actor.leftShoulder:undefined;
      // Keep the pin on the shoulder cap without copying the arm's swing.
      const mount=shoulder?.parent??actor.beltSocket;
      if(item.parent!==mount)mount.add(item);
      const swing=reduced?0:.055*Math.sin(this.time*3.8);
      if(shoulder){
        const s=id==='anchor'?-1:1;
        item.position.copy(shoulder.position);
        item.position.x+=s*.094;
        item.position.y+=.065;
        item.position.z+=.128;
        item.rotation.set(.04,s*.55,-s*.11+swing,'YXZ');
        item.scale.setScalar(id==='anchor'?.93:1.12);
      }else if(id==='fang'){
        item.position.set(.256,.105,.108);
        item.rotation.set(.39,.94,.22,'YXZ');
      }else{
        item.position.set(-.234,.052,.17);
        item.rotation.set(-.15,-.5,-.18+swing,'YXZ');
      }
    }
  }
  dispose(){this.set([]);}
}
