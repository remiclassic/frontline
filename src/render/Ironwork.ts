import * as T from 'three/webgpu';
import { GeoAcc, UNIT } from '../world/Geo';
import { TAU } from '../core/math';

// Cast iron skeleton, blued steel, worn ceramic scales, brass and linen.
const coal=0x20232b, iron=0x38404b, blue=0x556373, plate=0x90959b, ivory=0xc8bfaa;
const brass=0xc58a4a, edge=0xf4d79a, copper=0x945532, glass=0x0c1826;
const ember=0xff8228, fire=0xffdc84;
const half=Math.PI/2;
const sides=[-1,1];
type Ring=[z:number,y:number,width:number,height:number,x?:number];

/** Riveted, folded sheet profiles. Each station defines a chamfered cross
 * section, from nose to tail. Lofting also lets the beak hook down at its tip. */
function shell(a:GeoAcc,color:number,...shape:Ring[]){
  const points:number[]=[];
  const ring=shape.map(([z,y,w,h,x=0])=>
    [[.32,.5],[-.32,.5],[-.5,.27],[-.5,-.27],[-.32,-.5],[.32,-.5],[.5,-.27],[.5,.27]]
      .map(([u,v])=>[x+u*w,y+v*h,z]));
  for(let k=0;k<ring.length-1;k++){
    const r=ring[k],s=ring[k+1];
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      points.push(...r[i],...r[j],...s[i],...s[i],...r[j],...s[j]);
    }
  }
  const first=ring[0],last=ring[ring.length-1];
  for(let i=1;i<7;i++)points.push(...first[0],...first[i+1],...first[i],...last[0],...last[i],...last[i+1]);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.computeVertexNormals();
  a.add(g,new T.Matrix4(),color,0);
}
const casting=(()=>{
  const a=new GeoAcc();
  shell(a,0xffffff,[-.5,0,.81,.81],[-.41,0,1,1],[.41,0,1,1],[.5,0,.81,.81]);
  return a.build();
})();

/** Every bone has a single material and draw, irrespective of detail level.
 * Geometry keyed by bone type is shared by both sides of the rig. */
export class Forge extends GeoAcc {
  readonly cloth:number;
  constructor(team:number, readonly near:boolean){
    super();
    this.cloth=team ? 0x9a3031 : 0x255482;
  }
  cast(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rx=0,ry=0,rz=0) {
    this.prim(this.near?casting:UNIT.box,x,y,z,w,h,d,c,rx,ry,rz);
  }
  drum(x:number,y:number,z:number,d:number,span:number,c:number){
    this.prim(this.near?UNIT.cyl16:UNIT.cyl,x,y,z,d,span,d,c,0,0,half);
  }
  // The knurled axle caps remain readable even when the camera is underfoot.
  hinge(y:number,z:number,diameter:number,width:number){
    this.drum(0,y,z,diameter,width,coal);
    if(!this.near)return;
    this.drum(0,y,z,diameter*.86,width+.48,blue);
    this.drum(0,y,z,diameter*.64,width+.72,brass);
    this.drum(0,y,z,diameter*.52,width+.96,iron);
    this.drum(0,y,z,diameter*.28,width+1.18,plate);
    this.prim(UNIT.cyl6,0,y,z,diameter*.16,width+1.42,diameter*.16,brass,0,0,half);
    for(let i=0;i<6;i++){
      const t=i*TAU/6,r=diameter*.37;
      this.prim(UNIT.cyl6,0,y+r*Math.cos(t),z+r*Math.sin(t),.28,width+.65,.28,plate,0,0,half);
    }
  }
  metal(){
    const g=this.build(),finish=new Float32Array(this.vertexCount*2);
    for(let i=0;i<this.vertexCount;i++){
      const r=this.col[i*3],b=this.col[i*3+2];
      finish[2*i]=r>b*1.8?-.39:r<.035?-.64:-.49;
      finish[2*i+1]=1;
    }
    g.setAttribute('finish',new T.BufferAttribute(finish,2));
    return g;
  }
}

export function chassis(a:Forge){
  shell(a,iron,[-23,1,10,8],[-15,.4,21,16],[-5,-.5,19,15],[10,0,17,14],[18,-.4,20,13],[23,0,9,7]);
  shell(a,coal,[-19,-3,13,9],[0,-4,13,12],[19,-2,10,9]);
  for(const s of sides){
    for(const z of [-15,15]){
      a.drum(9*s,0,z,12,8,coal);
      a.drum(12*s,0,z,10,4,brass);
      a.cast(9*s,3,z,9,9,14,z<0?plate:blue,0,0,-.23*s);
    }
    // A furnace sits behind each flank. Slatted louvers protect its apertures.
    a.drum(9.4*s,0,0,11,2.8,copper);
    a.drum(10*s,0,0,9.8,2.5,brass);
    a.drum(10.6*s,0,0,8.3,2.2,coal);
    a.cast(8*s,5,0,6,4,16,blue,0,0,-.21*s);
    if(!a.near)continue;
    a.drum(11.5*s,0,0,5.7,1,blue);
    a.drum(11.65*s,0,0,4.6,1,iron);
    for(let i=0;i<12;i++){
      const t=i*TAU/12;
      a.box(11.73*s,3.55*Math.cos(t),3.55*Math.sin(t),.48,2,.4,coal,t);
      a.prim(UNIT.cyl6,11.32*s,4.6*Math.cos(t),4.6*Math.sin(t),.34,.27,.34,edge,0,0,half);
    }
    for(let j=-2;j<=2;j++){
      a.cast(6*s,-4,j*3.5,5,9.2,2.8,j%2?blue:iron,-.13,0,-.32*s);
      a.prim(UNIT.cyl,6.2*s,-7,j*3.5,1,4.5,1,copper,0,0,-.36*s);
    }
    for(const z of [-17,-13,13,17]){
      a.cast(9*s,7,z,7.1,2,3.74,ivory,.13,0,-.19*s);
      a.box(12.38*s,6.24,z,.72,.31,3.76,brass,0,0,-.19*s);
    }
    // Reinforced corner plates over the hip bearings and a furnace exhaust.
    for(const z of [-19,19]){
      a.cast(13.16*s,3.7,z,2.44,6.6,5.92,blue,0,0,-.21*s);
      for(let j=0;j<4;j++)a.box(14.49*s,4-j*.7,z,.45,.41,3.32,coal,-.18);
      for(const v of sides)a.prim(UNIT.cyl6,14.68*s,2.41,z+v*2.16,.41,.49,.41,brass,0,0,half);
    }
    for(let i=-1;i<=1;i++){
      a.cast(5.2*s,-6.4,i*4,3.2,7.5,3.21,coal,.16,0,-.47*s);
      a.box(4.63*s,-9.35,i*4,1,2.73,2.12,copper,.22,0,-.48*s);
    }
    for(const z of [-21,21]){
      a.prim(UNIT.cyl,4.1*s,-2,z,1.8,8,1.8,brass,0,0,-s*.5);
      a.prim(UNIT.cyl,4.1*s,-2,z,2.25,4.3,2.25,copper,0,0,-s*.5);
    }
  }
  if(a.near){
    for(let i=-2;i<=2;i++)a.cast(0,-8.7,i*4,9,4,2.9,iron);
    for(const s of sides)a.prim(UNIT.cyl,4*s,-8.3,0,.7,24,.7,brass,half);
  }
}
export function furnace(a:Forge){
  for(const s of sides){
    a.drum(11.56*s,0,0,7.6,.4,ember);
    a.drum(12*s,0,0,3.7,.43,fire);
  }
  for(let i=-2;i<=2;i++)a.box(0,-10.57,i*4,5.22,.52,1.24,ember);
}

// The hooked muzzle, cheek disks, split upper visor and independently
// moving lower jaw give the creature an animal profile from below.
export function skull(a:Forge){
  shell(a,coal,[-17,-1,6,4],[-12,.15,10,7.7],[-6,.45,13,11],[-2,.6,11,9],[2,0,9,7]);
  shell(a,plate,[-15,1,6,2.8],[-10,3.1,11,4.6],[-5,4.5,14,4.3],[-1,4.3,10,3]);
  shell(a,ivory,[-16,1.3,3,2],[-10,4.6,5.3,3],[-4,6.2,6,2.5],[0,4.9,4,2]);
  shell(a,blue,[-20,-5,1.9,1.2],[-19,-1.8,5,5],[-16,-.75,7.8,6],[-13,.18,7.1,4.3]);
  shell(a,ivory,[-20.18,-4.68,.91,.62],[-19.22,-.18,3.3,3.6],[-16,1.65,4.6,2],[-14,1.7,4,2]);
  a.hinge(.1,-3.6,9,14.1);
  for(const s of sides){
    a.cast(4.83*s,1,-12.2,2.5,3.7,6,glass,.39,-s*.27);
    a.cast(4.95*s,2.92,-12,3.8,2,8.8,ivory,.41,-s*.35,-.12*s);
    a.cast(5.86*s,2.23,-12,2.14,.69,8,brass,.4,-s*.35,-.13*s);
    a.cast(5.42*s,-1.68,-10.7,3.6,3.3,9.4,plate,.17,-s*.31,-.17*s);
    a.cast(5.73*s,4.3,-3,3,4,9.6,blue,-.42,.18*s,.14*s);
    if(!a.near)continue;
    a.cast(6.8*s,5.05,-2.8,1.1,1.45,9.8,brass,-.43,.18*s);
    a.cast(2.52*s,-.36,-18.16,1,.58,1.56,glass,.2,-s*.41);
    a.cast(5.58*s,-2.26,-11.47,2.1,2.66,6.06,blue,.24,-s*.26);
    a.cast(5.56*s,-3.36,-11.47,1.92,.39,5.58,brass,.24,-s*.26);
    a.cast(6.4*s,4.4,-5.62,1,1.51,4.7,blue,-.18,.16*s);
    for(let i=0;i<3;i++){
      a.cast((7-i*.32)*s,-1.6-i*.3,-8.3-i*1.22,.42,2.35,.67,coal,-.37,-s*.3);
      a.prim(UNIT.cyl6,(6.46-i*.53)*s,3.55-i*.62,-10-i*1.5,.42,.5,.42,brass,0,0,half);
    }
    a.prim(UNIT.cyl,3.85*s,-4,-3,.88,12,.88,copper,1.19);
    a.prim(UNIT.cyl,3.85*s,-4,-3,1.18,5,1.18,brass,1.19);
  }
}
export function optics(a:Forge){
  for(const s of sides){
    a.cast(5.6*s,.76,-12.93,1.57,1.45,5.5,ember,.41,-s*.38);
    a.cast(5.79*s,.62,-13.45,2.13,1.08,1.83,fire,.41,-s*.38);
    a.drum(7.5*s,.1,-3.6,1.7,.41,ember);
  }
}
export function jaw(a:Forge){
  shell(a,iron,[-12,-.4,4.2,1],[-10,-1.05,6.6,3.36],[-3,-1.4,10.4,3.3],[0,-1,8.9,2]);
  for(const s of sides){
    a.cast(3.71*s,-1.54,-5.8,2.4,1.8,9,blue,-.14,-.2*s);
    if(!a.near)continue;
    for(let i=0;i<5;i++)a.box((4.27-i*.15)*s,-2.39,-3-i*1.35,1,1.1,.66,i%2?brass:copper,-.3);
  }
}

export function tail(a:Forge){
  shell(a,iron,[0,0,8,7],[8,0,6,5.6],[17,-.4,3,3],[23,-1,1,1]);
  for(let i=0;i<5;i++){
    const w=9-i*1.22;
    a.cast(0,.3,2+i*4.22,w,w*.9,5.8,i%2?blue:plate,.13);
    if(a.near)a.cast(0,w*.39,2+i*4.22,w*.68,w*.37,4.3,i===0?brass:iron,.12);
  }
}

/** A walkable, level platform. All the trim sits below the simulated sole
 * plane or outside the rail line. A matching gap takes the extending ramp. */
export function deck(a:Forge){
  a.box(0,-1,0,14.5,1.91,32,iron);
  a.box(-9.41,-.35,2,5.21,.69,3.7,plate);
  for(const s of sides){
    const x=7.07*s;
    a.cast(x,-1.65,0,2.6,2.4,32.7,blue);
    a.box(x,-.4,0,.58,.67,32.5,brass);
    a.box(s*10.19,3.69,10,3.98,.28,.28,brass);
    a.box(s*10.22,2.99,10,3.64,.18,.18,brass,0,0,s*.42);
    for(const z of [-6,10]){
      // Light towers and signal bells overlook the troop platforms.
      a.cast(8.4*s,1.1,z,2.7,4.7,3.8,iron);
      a.cast(8.4*s,3.29,z,3.2,1,4.1,brass);
      a.cast(8.4*s,5.36,z,3,1.58,3.81,blue);
      a.prim(UNIT.cone4,8.4*s,6.42,z,4.7,1.29,5.65,iron,0,.78);
      if(!a.near)continue;
      for(const t of sides)for(const u of sides)a.box(8.4*s+1.18*t,4.2,z+1.48*u,.43,1.97,.43,brass);
      a.prim(UNIT.cyl,8.4*s,1.99,z,2.36,4,2.36,blue,half);
      a.prim(UNIT.cyl,8.4*s,1.99,z,1.88,4.24,1.88,brass,half);
      a.prim(UNIT.cyl,8.4*s,1.99,z,1.52,4.37,1.52,coal,half);
      a.box(8.4*s,4.21,z,2.48,.19,3.28,brass);
    }
    if(!a.near)continue;
    // Flush brass chevrons lead to the two forward ward controls.
    for(const z of [-7,-5]){
      a.box(5.15*s,.015,z,1.4,.026,.16,brass);
      a.box(4.47*s,.015,z+(z===-7?.29:-.29),.14,.026,.68,brass);
    }
    a.cast(6.89*s,.78,-6,.58,1.25,1.66,brass);
    a.cast(6.68*s,1.39,-6,.64,.29,1.55,blue,0,0,s*.43);
    for(let z=-15;z<16;z+=2){
      if(s>0?z<-10:Math.abs(z-2)<2)continue;
      a.box(x,.57,z,.15,1.2,.15,iron);
      for(const y of [.53,1.06])a.box(x,y,z,.1,.1,2.06,y>1?brass:blue);
    }
    for(let z=-14;z<=14;z+=4){
      a.box(s*5.92,-.012,z,.19,.061,3.8,edge);
      a.box(s*6.65,-.048,z,.28,.15,2.8,coal);
    }
    a.box(0,.6,16*s,14,.81,.16,blue);
    a.box(0,1.05,16*s,14,.16,.16,brass);
  }
  if(!a.near)return;
  for(let z=-15.5;z<16;z++)a.box(0,-.084,z,13.9,.168,.955,(z+16)%2>1?blue:0x505965);
  // Inlaid arrows mark the two boarding points. Separate the trim from
  // the tread surface so the gold doesn't flicker from the far railing.
  for(let i=0;i<3;i++)for(const s of sides){
    a.box(.55*s,.008,-13+i*1.1,1.53,.024,.25,brass,0,s*.56);
    a.box(-8.2-i*1.18,.006,2+.52*s,.18,.022,1.24,brass,0,-s*.56);
  }
}
export function beacon(a:Forge){
  for(const s of sides)a.box(6.63*s,1.56,-6,.42,.06,1.24,fire,0,0,s*.43);
  for(const s of sides)for(const z of [-6,10]){
    a.box(8.4*s,4.18,z,2.24,1.45,2.88,fire);
    a.prim(UNIT.cyl,8.4*s,1.99,z,1.24,4.43,1.24,fire,half);
  }
}
export function ramp(a:Forge){
  a.box(2,-.26,0,4,.49,4.1,iron);
  for(let i=0;i<8;i++)a.box(.25+i*.5,-.08,0,.43,.16,3.7,i%2?plate:blue);
  for(const s of sides)a.box(2,-.06,s*1.91,4,.13,.22,brass);
}
export function ladder(a:Forge){
  for(const s of sides)a.box(0,-21,.71*s,.14,42,.14,brass);
  for(let n=0;n<78;n++)a.box(0,-.27-n*.54,0,.13,.13,1.48,n%6?plate:brass);
}

/** Heraldic swallowtail standards with a raised paw in pale enamel. */
export function standard(a:Forge){
  a.box(0,0,0,.31,.39,5.2,brass);
  a.box(0,-3.4,0,.12,6.8,4.6,a.cloth);
  for(const s of sides){
    a.box(0,-3.42,2.13*s,.14,6.7,.11,edge);
    a.box(0,-6.71,1.28*s,.12,2,2,a.cloth,.71*s);
  }
  a.drum(0,-3.93,0,1.64,.17,edge);
  for(const s of sides){
    a.drum(0,-4.12,s*.62,.87,.18,edge);
    a.drum(0,-2.22,s*.41,.73,.19,edge);
    a.drum(0,-2.83,s*1.12,.64,.19,edge);
  }
}

// Links are built along -Y. The solver stretches their shafts between joints.
export function link(a:Forge,upper:boolean,arm:boolean){
  const w=arm?5.1:7.6;
  a.hinge(0,0,w*1.15,w+1.1);
  a.prim(UNIT.cyl,0,-8.6,0,w*.76,17.2,w*.76,iron);
  a.cast(0,-7.1,0,w,9.1,w,upper?plate:blue);
  a.cast(0,-11.68,0,w*.88,2.4,w*.86,brass);
  a.cast(0,-14.7,0,w*.78,4,w*.67,iron);
  if(!a.near)return;
  for(const s of sides){
    a.cast(0,-6.9,w*.36*s,w*.8,9.85,w*.39,upper?blue:plate,-.13*s);
    a.cast(0,-5.54,w*.54*s,w*.61,5.34,w*.19,upper?ivory:blue,-.13*s);
    a.cast(w*.47*s,-7.2,0,w*.22,6.4,w*.84,upper?plate:blue);
    for(const t of sides){
      a.prim(UNIT.cyl,w*.29*s,-13,w*.25*t,.94,6.9,.94,plate);
      a.prim(UNIT.cyl,w*.29*s,-13,w*.25*t,1.1,2.1,1.1,copper);
      a.box(w*.59*s,-6,w*.24*t,.41,2.77,.59,coal,-.18);
      a.prim(UNIT.cyl6,w*.59*s,-9.25,w*.27*t,.36,.38,.36,brass,0,0,half);
    }
    for(let i=0;i<3;i++)a.box(w*.592*s,-6.3-i*.75,0,.14,.37,w*.31,iron);
    a.box(0,-5.38,w*.66*s,w*.47,.57,.15,a.cloth,-.13*s);
    a.box(0,-5.91,w*.65*s,w*.47,.19,.16,brass,-.13*s);
  }
}
export function foot(a:Forge){
  a.hinge(3.79,.2,5.65,6.33);
  a.cast(0,1.59,0,8.3,3.4,9,iron);
  for(const x of [-2.88,0,2.88]){
    const z=x?-4.3:-5.15;
    a.cast(x,1.13,z,2.65,2.53,5.53,plate,-.14);
    if(a.near){
      a.cast(x,1,z-1.89,2.26,1.97,2.74,ivory,-.24);
      a.cast(x,1.86,z+.54,2.35,1.94,2.47,blue,-.25);
    }
  }
  if(a.near)for(const s of sides){
    a.cast(3.33*s,1.71,2.5,2.23,3.54,5.4,blue,.25,.08*s);
    a.box(3.33*s,1.1,4.66,2.35,.42,.25,brass);
  }
}

/** The palm's upper surface is the physics datum. Finger tips curl outside
 * its 6.5 m carrying area, leaving a broad, flat place to stand. */
export function palm(a:Forge){
  a.prim(UNIT.cyl16,0,-1.41,0,13.48,2.68,13.48,iron);
  a.cast(0,-2.75,2,10,3.9,9,blue);
  a.hinge(-2.47,5,4.82,7.43);
  for(const s of sides){
    // The folded armor must clear the gangway as the hand docks.
    a.cast(6.55*s,-1.63,-.21,2.51,3.06,7.6,plate,0,.16*s);
    if(a.near)a.cast(6.96*s,-1.58,1.45,2.32,2.91,2.3,brass);
  }
  if(!a.near)return;
  a.prim(UNIT.cyl16,0,-.096,0,12.66,.09,12.66,blue);
  a.prim(UNIT.cyl16,0,-.069,0,10.66,.07,10.66,brass);
  a.prim(UNIT.cyl16,0,-.042,0,10.13,.05,10.13,iron);
  for(let i=0;i<12;i++){
    const t=TAU*i/12,x=Math.sin(t),z=Math.cos(t);
    a.box(x*5.9,-.09,z*5.9,1.64,.18,.34,plate,0,t);
    a.box(x*3.3,-.01,z*3.3,.12,.02,3.4,coal,0,t);
  }
}
export function fingers(a:Forge){
  for(let i=-1.5;i<=1.5;i++){
    const x=2.76*i;
    a.cast(x,0,-.66,2.56,2.7,5.21,blue,-.11,i*.07);
    a.cast(x*1.08,.71,-4.04,2.34,2.45,3.91,plate,.48,i*.057);
    if(!a.near)continue;
    a.drum(x,.34,-2.65,2.45,2.68,brass);
    a.cast(x*1.1,1.94,-5.6,2.07,1.67,2.27,ivory,.98,i*.057);
    a.box(x,1.35,-.85,1.88,.15,2.1,iron,-.11);
  }
}
