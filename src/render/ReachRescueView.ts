import * as T from 'three/webgpu';
import type { Game } from '../Game';
import { clamp, lerp, smoothstep, TAU } from '../core/math';
import type { IronColossus } from '../sim/Colossus';
import type { Match } from '../sim/Match';
import { CRADLE_Z, reachWheelCenter } from '../sim/ReachFitting';
import type { SanctuaryAssault } from '../sim/SanctuaryAssault';
import { release, sharedMat, UNIT } from '../world/Geo';
import { quad, type V3 } from './creatures/Sculpt';
import { Forge, standard } from './Ironwork';

const iron=0x343645, black=0x1d202a, steel=0x757c8c, brass=0xd99137;
const bronze=0x874329, gold=0xffdd86, red=0xa52b21, blue=0x246d85;
const flame=new T.Color(4.6,.65,.074), amber=new T.Color(3.8,1.96,.36);
const glacier=new T.Color(.16,1.69,2.35), half=Math.PI/2;
const up=new T.Vector3(0,1,0), center=new T.Vector3(), axis=new T.Vector3(), scale=new T.Vector3();
const rotation=new T.Quaternion(), matrix=new T.Matrix4();
const twist=new T.Quaternion().setFromAxisAngle(up,half);
type Face=(a:Forge)=>void;
type Side=SanctuaryAssault['chains']['sides'][number];

/** The wheel's outline and pitch echo the skyline cogs. Raised rings,
 * spoke roots and a fluted spindle keep the silhouette legible from below. */
function wheel(a:Forge){
  for(let i=0;i<24;i++){
    const t=i*TAU/24,y=Math.cos(t),z=Math.sin(t);
    a.box(0,4.1*y,4.1*z,1.18,.88,1.24,i%2?brass:0xe9ac46,t)
      .box(0,4.75*y,4.75*z,1.06,.67,.61,brass,t)
      .box(0,5.04*y,5.04*z,1.11,.11,.61,gold,t)
      .box(0,3.68*y,3.68*z,1.31,.17,1.01,bronze,t);
    if(i%3===0){
      a.box(0,2.38*y,2.38*z,.72,2.94,.62,brass,t)
        .box(0,3.48*y,3.48*z,1.09,.52,.8,iron,t)
        .box(0,2.48*y,2.48*z,.91,1.64,.19,blue,t);
    }
    a.box(0,4.43*y,4.43*z,1.35,.13,1.19,gold,t)
      .box(0,3.86*y,3.86*z,1.33,.15,1.08,gold,t);
    a.prim(UNIT.cyl6,0,4.14*y,4.14*z,.25,1.42,.25,i%3?bronze:iron,0,0,half);
  }
  a.drum(0,0,0,3.45,1.08,bronze);
  a.drum(0,0,0,3.04,1.38,gold);
  a.drum(0,0,0,2.78,1.51,blue);
  a.drum(0,0,0,2.02,1.77,iron);
  a.prim(UNIT.cyl6,0,0,0,1.84,2.53,1.84,brass,0,0,half);
  a.prim(UNIT.cyl6,0,0,0,1.26,2.67,1.26,black,0,0,half);
}

function inlay(a:Forge){
  for(let i=0;i<8;i++){
    const t=i*TAU/8,y=Math.cos(t),z=Math.sin(t);
    a.box(0,4.14*y,4.14*z,1.46,.28,.28,glacier,t+.785)
      .box(0,1.2*y,1.2*z,1.58,.19,.32,glacier,t);
  }
  a.prim(UNIT.ico1,0,0,0,3.05,.89,.89,glacier);
}

function rack(a:Forge){
  for(const d of [-1,1]){
    const z=CRADLE_Z+d*2.78;
    a.cast(10.8,-.85,z,8.4,1.35,.88,iron);
    a.box(11.4,-.17,z,7.19,.25,.91,brass)
      .box(11.3,-3.44,z,1.21,9.3,.65,steel,0,0,-.78)
      .box(13.75,.79,z,1.6,1.7,.63,black);
    a.cast(14.61,1.83,z,1.14,1.82,1.14,bronze);
    a.drum(14.42,2.16,z,1.14,1.69,iron);
    a.drum(14.48,2.16,z,.81,1.86,brass);
    a.drum(14.5,2.16,z,.52,1.91,steel);
  }
  a.box(10.12,-1,CRADLE_Z,.52,1.4,6,iron)
    .box(14.52,-1,CRADLE_Z,.93,1.31,6,blue)
    .box(14.54,-.44,CRADLE_Z,.98,.24,5.21,gold);
}

/** Narrow linen ties reinforced with brass. Instanced between deck cleats
 * and the wheel so the tension remains visible as the cargo slips. */
function tie(a:Forge){
  a.box(0,0,0,.16,1,.46,0x842d19);
  for(const d of [-1,1]){
    a.box(0,0,d*.2,.17,1,.05,brass);
    a.box(0,d*.062,0,.22,.024,.57,gold);
    a.box(0,0,d*.27,.22,.13,.06,brass);
  }
}

function winch(a:Forge){
  a.box(0,-2.28,0,4.72,.49,6.3,iron)
    .box(0,-2.01,0,4.43,.14,6.09,brass);
  for(const s of [-1,1]){
    a.cast(0,-.84,2.46*s,2.53,3.24,.93,red);
    a.prim(UNIT.cyl,0,0,2.97*s,2.16,.24,2.16,brass,half)
      .prim(UNIT.cyl6,0,0,3.12*s,1.52,.19,1.52,black,half);
    for(const d of [-1,1])a.box(d*1.15,-1.11,s*2.5,.52,2.6,1.06,steel,0,0,d*.42);
  }
}
function spool(a:Forge){
  a.prim(UNIT.cyl16,0,0,0,2.26,5.81,2.26,iron,half);
  for(let i=-3;i<4;i++)
    a.prim(UNIT.cyl16,0,0,i*.44,2.67,.34,2.67,i%2?steel:bronze,half);
  for (const s of [-1,1]){
    a.prim(UNIT.cyl16,0,0,1.8*s,3.87,.39,3.87,brass,half);
    for(let j=0;j<12;j++){
      const t=j*TAU/12;
      a.box(1.96*Math.sin(t),1.96*Math.cos(t),1.8*s,.57,.43,.46,j%3?iron:brass,0,0,-t);
    }
  }
}

/** Shackle with a circular escutcheon and silhouetted keyhole on both
 * faces. The light panel fits wholly inside the simulated lock volume. */
function lock(a:Forge){
  a.drum(0,0,0,4.06,1.42,iron);
  a.drum(0,0,0,3.73,1.54,brass);
  a.drum(0,0,0,3.45,1.65,red);
  a.drum(0,0,0,3.06,1.74,black);
  for(let i=0;i<12;i++){
    const t=i*TAU/12,y=Math.cos(t),z=Math.sin(t);
    a.box(0,1.98*y,1.98*z,1.48,.62,.63,i%3?steel:brass,t)
      .prim(UNIT.cyl6,0,1.65*y,1.65*z,.25,1.83,.25,gold,0,0,half);
  }
  a.drum(0,.27,0,1.03,1.95,black);
  a.box(0,-.38,0,1.97,.92,.53,black);
}
function lockLight(a:Forge){
  a.prim(UNIT.cyl16,0,0,0,2.87,1.84,2.87,amber,0,0,half);
  for(let i=0;i<12;i++){
    const t=(i+.5)*TAU/12;
    a.box(0,2.01*Math.cos(t),2.01*Math.sin(t),1.22,.21,.54,flame,t);
  }
}

// A rider looks through the Colossus' shoulder and often through the deck
// itself. Draw a second, depth-tested contour only where the metal hides
// the real mechanism. Keep the center and radius on the actual lock.
function wardSight(a:Forge){
  a.prim(UNIT.cyl16,0,0,0,4.87,.04,4.87,0x3d1512,half)
    .prim(UNIT.cyl16,0,0,.05,4.47,.04,4.47,0xff951f,half)
    .prim(UNIT.cyl16,0,0,.09,3.92,.04,3.92,0x522318,half)
    .prim(UNIT.cyl16,0,0,.15,3.21,.04,3.21,0xffda7a,half)
    .prim(UNIT.cyl,0,.32,.2,1.16,.05,1.16,0x291d22,half)
    .box(0,-.54,.21,.62,1.02,.05,0x291d22);
}
function lever(a:Forge){
  a.prim(UNIT.cyl,0,-1.12,0,1.5,.26,1.5,iron);
  a.cast(0,-.75,0,.85,.69,.76,red);
  a.box(-.09,-.26,0,.19,.86,.19,brass,0,0,.35)
    .prim(UNIT.cyl,-.24,.13,0,.24,.91,.24,black,half);
  for(const d of [-1,1])a.prim(UNIT.ico1,-.24,.13,d*.39,.33,.33,.33,gold);
}

function build(face:Face, lit=true){
  const a=new Forge(0,true);
  face(a);
  return lit?a.metal():a.build();
}
function part(parent:T.Object3D, name:string, shape:Face|T.BufferGeometry, mat:T.Material=sharedMat){
  const g=typeof shape==='function'?build(shape,mat===sharedMat):shape;
  const m=new T.Mesh(g,mat);
  m.name=name;
  m.receiveShadow=mat===sharedMat;
  parent.add(m);
  return m;
}
function instances(parent:T.Object3D,name:string,geometry:T.BufferGeometry,count:number,mat:T.Material=sharedMat){
  const mesh=new T.InstancedMesh(geometry,mat,count);
  mesh.name=name;
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.count=0;
  parent.add(mesh);
  return mesh;
}

// Oval iron links alternate by ninety degrees. A single instance buffer
// covers every segment in both chains, including their snap-back.
function links(parent:T.Object3D){
  const ring=new T.TorusGeometry(.59,.16,5,10).toNonIndexed().scale(1,1.55,1);
  ring.computeVertexNormals();
  const g=build(a=>a.add(ring,new T.Matrix4(),0x554642,.08));
  ring.dispose();
  return instances(parent,'Interlocking chains',g,200);
}
function span(mesh:T.InstancedMesh,start:T.Vector3,end:T.Vector3,sag:number){
  const length=axis.subVectors(end,start).length();
  if(length<.01)return;
  const n=Math.min(50,Math.max(1,Math.ceil(length/1.31)));
  const stretch=length/(1.31*n);
  scale.set(1,stretch,1);
  for(let i=0;i<n;i++){
    const u=(i+.5)/n;
    center.lerpVectors(start,end,u);
    center.y-=4*u*(1-u)*sag;
    axis.subVectors(end,start);
    axis.y-=4*(1-2*u)*sag;
    rotation.setFromUnitVectors(up,axis.normalize());
    if(i%2)rotation.multiply(twist);
    mesh.setMatrixAt(mesh.count++,matrix.compose(center,rotation,scale));
  }
}

/** One rig per hand reused at all four sites. Keep the world endpoints
 * for a short collapse after the simulation has already freed the arm. */
class Tackle {
  private housing:T.Mesh;
  private barrel:T.Mesh;
  private body:T.Mesh;
  private handle:T.Mesh;
  private eye:T.Mesh;
  private collar:T.Mesh;
  private console:T.Mesh;
  private outline:T.Mesh;
  private glow=new T.MeshBasicMaterial({vertexColors:true});
  private hit=new T.Vector3();
  private hook=new T.Vector3();
  private wasActive=false;
  private snappedAt=-Infinity;

  constructor(private parent:T.Group, hand:number, sight:T.Material){
    const side=hand?'Starboard':'Port';
    this.housing=part(parent,side+' winch',winch);
    this.barrel=part(this.housing,'Winding drum',spool);
    this.body=part(parent,side+' lock',lock);
    part(this.body,'Lock light',lockLight,this.glow);
    this.outline=part(parent,side+' lock outline',wardSight,sight);
    this.outline.renderOrder=5;
    this.handle=part(parent,side+' release',lever);
    part(this.handle,'Release grip',a=>a.prim(UNIT.cyl,-.24,.13,0,.29,.57,.29,amber,half),this.glow);
    this.eye=part(parent,'Winch lamp',a=>{
      for(const d of [-1,1]){
        a.box(-1.82,.38,d*2.46,.33,.97,.99,amber)
          .box(-1.68,.38,d*2.46,.54,.19,1.17,flame);
      }
    },this.glow);
    this.housing.add(this.eye);
    this.collar=part(parent,'Wrist clasp',a=>{
      a.cast(0,-1.26,0,1.49,4.01,1.48,red);
      for(const y of [-2.75,0])a.box(0,y,0,1.75,.56,1.71,brass);
    });
    this.console=part(parent,side+' ward ready',a=>{
      // Inlaid arrows brighten on the corresponding deck tower.
      for(const s of [-1,1])for(let i=0;i<3;i++)
        a.box((hand?1:-1)*(3.96+i*.68),.045,-6+s*.4,.17,.045,.89,glacier,0,s*(hand?-1:1)*.49);
      a.box((hand?1:-1)*6.55,1.61,-6,.52,.1,1.32,glacier,0,0,(hand?1:-1)*.43);
    },this.glow);
  }
  draw(side:Side,u:IronColossus,chain:T.InstancedMesh,t:number,still:boolean,g:boolean,ready:boolean,camera?:T.Camera){
    if(this.wasActive&&!side.active)this.snappedAt=still?-Infinity:t;
    this.wasActive=side.active;
    const rebound=t-this.snappedAt;
    const retract=!side.active&&!side.winding&&rebound<.72;
    this.parent.visible=side.active||side.winding||retract;
    if(!this.parent.visible)return;
    this.housing.position.copy(side.anchor);
    this.housing.rotation.y=g?-.99:0;
    this.barrel.rotation.z=still?0:side.windProgress*TAU*2+(side.active?.032*Math.sin(21*t):0);
    this.handle.visible=this.collar.visible=side.active;
    this.eye.visible=!retract;
    this.handle.position.copy(side.lever);
    this.glow.color.setScalar(still?1.08:1.1+.25*Math.sin(t*(side.winding?5:8)));
    this.console.visible=side.active&&ready;
    this.console.position.copy(u.deck);
    this.console.rotation.y=u.yaw;
    this.body.visible=side.active;
    this.outline.visible=side.active&&!!camera;
    if(this.outline.visible&&camera){
      this.outline.position.copy(side.lock);
      this.outline.quaternion.copy(camera.quaternion);
      const depth=axis.subVectors(camera.position,side.lock).length();
      this.outline.position.addScaledVector(axis.normalize(),2.45);
      this.outline.scale.setScalar(Math.max(.01,1-2.45/depth));
    }
    if(retract){
      if(still)return;
      const f=smoothstep(0,.72,rebound);
      center.lerpVectors(this.hit,side.anchor,f);
      center.y-=6.2*4*f*(1-f);
      this.hook.copy(center);
      span(chain,side.anchor,this.hook,3.8);
      return;
    }
    const cast=side.active?1:smoothstep(.29,1,side.windProgress);
    this.hook.lerpVectors(side.anchor,side.wrist,cast);
    this.hook.y+=8*4*cast*(1-cast);
    if(!side.active){
      span(chain,side.anchor,this.hook,1.5*cast);
      return;
    }
    this.collar.position.copy(side.wrist);
    this.hit.copy(side.lock);
    this.body.position.copy(side.lock);
    this.body.rotation.set(0,g?-half:0,still?0:.041*Math.sin(21*t));
    span(chain,side.anchor,this.hit,.31);
    span(chain,this.hit,this.hook,.42);
  }
  dispose(){this.glow.dispose();}
}

/** Riveted frames on the two existing piers. The brass tide gauges have
 * nine graduations and a red danger line, visible above the bridge deck. */
function piers(a:Forge){
  for(const d of [-1,1]){
    const z=10.8*d;
    for(const s of [-1,1]){
      for(const lower of [-1,1])a.box(s*1.4,4.5,z+lower*1.51,.41,9,.41,iron);
      a.box(-1.4,4.5,z,.28,9,3.06,blue)
        .box(-1.62,4.5,z+s*1.45,.37,9,.34,brass);
      for(let i=0;i<3;i++)a.box(0,1.5+3*i,z+s*1.51,.42,4.11,.27,brass,0,0,i%2?.75:-.75);
    }
    for(let i=0;i<9;i++){
      a.box(-1.59,1+.89*i,z+.47,.23,.17,i%3?1.21:1.65,i<7?gold:red);
      if(i===8)a.box(-1.68,1+.89*i,z,.29,.31,2.96,red);
    }
    for(const y of [.3,8.8])a.box(0,y,z,4.45,.7,4.33,iron);
  }
}

/** Short pipe mouths on the front faces of the sanctuary towers. The spill
 * pours into copper collectors hung above the walkable plaza. */
function spillway(a:Forge){
  for(const d of [-1,1]){
    const z=d*31;
    a.box(604,99,z,4.87,11,8.78,iron)
      .box(602,99,z,1.3,10,7.71,bronze)
      .box(601.23,99,z,.56,8.74,6.21,black)
      .box(600,94.59,z,3.7,.67,7.25,brass)
      .box(599.27,108,z,10.15,1.09,7.13,iron);
    for(const s of [-1,1]){
      a.box(600,99,z+3.57*s,3.72,8.99,.49,steel)
        .box(598.17,99,z+3.57*s,.43,9.19,.65,brass);
      for(let i=0;i<4;i++)a.box(597.85,95.8+i*2.25,z+3.57*s,.18,.43,.45,gold);
    }
    a.drum(599,105,z,3.96,6.87,iron);
    a.drum(598.6,105,z,3.21,6.38,brass);
    a.drum(598.4,105,z,2.5,6.24,blue);
    a.box(596.6,105,z,3,1.68,1.68,gold,.785);
    const collector=d*24.5;
    a.box(594,77,collector,9.14,.61,9.65,bronze);
    for(const s of [-1,1]){
      a.box(594+4.5*s,78.46,collector,.51,3.19,9.73,iron)
        .box(594,78.46,collector+4.83*s,9.52,3.19,.51,brass)
        .box(594,80,collector+4.83*s,9.58,.25,.76,gold)
        .box(594+4.5*s,80,collector,.76,.25,10.26,gold)
        .box(594+2*s,72.5,d*27.23,.76,12.25,.85,iron,-d*.8);
    }
  }
}
const fallSteps=26;
function water(a:Forge){
  // Ordered rows let both curtains advance on the same draw range.
  // Adjacent facets share the exact same lip and accelerating trajectory.
  const edge=(s:number,t:number,i:number,back:number):V3=>{
    const shift=(i-8)*.363*(1+.26*t);
    const ripple=Math.sin(i*13)*.16+Math.sin(i*4.76)*.22;
    return [598.18-(4.38+ripple)*t+back*.61,95.31-16.41*t*t+.43*ripple-back*.37,
      s*(31-6.5*t)+shift];
  };
  const ice=[0x96dbec,0x4a93b1,0x78bace,0x72b3c9,0xd5f7fc,0x99daec,0x7fcadb];
  for(let k=0;k<fallSteps;k++)for(const s of [-1,1])for(let i=0;i<16;i++){
    const u=k/fallSteps,v=(k+1)/fallSteps, color=ice[i%ice.length];
    quad(a,edge(s,u,i,0),edge(s,v,i,0),edge(s,v,i+1,0),edge(s,u,i+1,0),color);
    quad(a,edge(s,u,i,1),edge(s,u,i+1,1),edge(s,v,i+1,1),edge(s,v,i,1),color);
  }
  for(const s of [-1,1])a.box(599.4,95.08,s*31,2.76,.41,5.84,0x96dbec);
}

function group(root:T.Object3D,name:string){
  const node=new T.Group();
  node.name=name;
  root.add(node);
  return node;
}

/** Self-contained guided-assault scenery. No rebuilds during the march.
 * Each moving part is batched, and all transient geometry is instanced. */
export class ReachRescueView {
  private root=new T.Group();
  private light=new T.MeshBasicMaterial({vertexColors:true});
  private cradle=part(this.root,'Wheel cradle',rack);
  private gear=part(this.root,'Spillway wheel',wheel);
  private belts=instances(this.root,'Cargo lashings',build(tie),4);
  private rigging=links(this.root);
  private sight=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.95,
    depthFunc:T.GreaterDepth,depthWrite:false,fog:false,toneMapped:false});
  private guide=new T.MeshBasicMaterial({color:0xffb250,transparent:true,opacity:.58,
    depthFunc:T.GreaterDepth,depthWrite:false,fog:false,toneMapped:false});
  private tracer=instances(this.root,'Chain outline',this.rigging.geometry,this.rigging.instanceMatrix.count,this.guide);
  private traps=[0,1].map(h=>new Tackle(group(this.root,'Chain tackle'),h,this.sight));
  private gorge=group(this.root,'Ravine tide marks');
  private gauge=part(this.gorge,'Water level',a=>{
    for(const s of [-1,1])a.box(-1.72,.5,s*10.8-.71,.17,1,.79,glacier);
  },this.light);
  private post=group(this.gorge,'Far-bank post');
  private pennant=part(this.post,'Volunteer banner',standard);
  private dam=group(this.root,'Sanctuary spillway');
  private gates=part(this.dam,'Sluice doors',a=>{
    for(const s of [-1,1]){
      const z=31*s;
      for(let i=-3;i<=3;i++)a.box(0,0,z+i*.91,.56,8.62,.88,i%2?steel:blue);
      for(const d of [-1,1])a.box(-.27,3.7*d,z,.39,.47,6.42,brass);
      a.drum(-.36,0,z,3,.54,iron);
      a.drum(-.41,0,z,2.44,.56,gold);
      a.box(-.75,0,z,.41,1.32,1.32,blue,.785);
    }
  });
  private sheet=part(this.dam,'Spillwater',water,this.light);
  private foam=part(this.dam,'Whitewater',a=>{
    for(const s of [-1,1]){
      a.box(594,78.96,s*24.5,8.47,.23,9.12,0x4b95a9);
      for(let i=0;i<24;i++)
        a.prim(UNIT.ico,594+Math.sin(i*2.4)*2.81,79.04,s*24.5+Math.cos(i*4)*3.23,
          1.83,1.27,2.3,i%2?0x84c7d9:0xdaeff0,i*.73,i*.41);
    }
  },this.light);
  private nextFoam=0;
  private fallTime=0;
  private lastTick=0;
  private slip=0;
  private u:IronColossus;
  private a:SanctuaryAssault;
  private cleat=new T.Vector3();
  private tip=new T.Vector3();
  constructor(private game:Game,private m:Match){
    this.u=m.colossus!.units[0];
    this.a=m.colossus!.assault!;
    this.root.name='Titan’s Reach · rescue';
    this.tracer.renderOrder=4;
    this.gear.castShadow=true;
    part(this.gear,'Spindle enamel',inlay,this.light);
    part(this.gorge,'Gauge towers',piers).position.set(-180,32.6,0);
    this.post.position.set(-160,m.terrain.heightAt(-160,36),36);
    part(this.post,'Signal pole',a=>{
      a.prim(UNIT.cyl,0,6,0,.26,12,.26,iron).prim(UNIT.ico1,0,12.2,0,.68,.76,.68,gold);
      a.box(0,.31,0,1.04,.62,1.04,bronze);
    });
    part(this.dam,'Spillway vaults',spillway);
    // Tie the winch platforms to the existing roofs and towers.
    part(this.root,'Trench brace',a=>{
      for(const z of [-1,1])a.box(1.46,-3.63,z,.43,3.46,.51,iron)
        .box(.31,-3.5,z,.31,3.6,.41,brass,0,0,.79);
    }).position.set(-340,45,-34);
    for(const [x,y,z] of [[371,84,20],[597,94,53]]){
      part(this.root,'Wall bracket',a=>{
        a.box(2,-2.61,0,8.58,.54,6.32,iron);
        for(const d of [-1,1])a.box(2.1,-4.71,2*d,.48,6.15,.62,bronze,0,0,.82);
      }).position.set(x,y,z);
    }
    game.gr.scene.add(this.root);
    this.update(0);
  }

  private cargo(dt:number,still:boolean){
    const {u,a,gear,cradle,belts}=this;
    const p=a.holdProgress, lost=a.chains.phase==='lost';
    // Re-tension gradually on a last-second rescue. After the irreversible
    // loss, let the wheel drop during the match's results delay.
    this.slip=Math.max(a.chains.slip,this.slip-1.8*dt);
    const slip=this.slip;
    this.fallTime=lost?Math.min(3,this.fallTime+dt):0;
    const fall=this.fallTime/3;
    reachWheelCenter(u,p,slip,gear.position);
    if(fall>0){
      gear.position.x=lerp(gear.position.x,-205,fall);
      gear.position.y=lerp(gear.position.y,-6,fall*fall);
      gear.position.z=lerp(gear.position.z,-19,fall);
    }
    const lift=smoothstep(.21,.38,p);
    const spin=TAU*smoothstep(.38,1,p)+a.celebration*.34;
    gear.rotation.set(spin-.84*slip-8*fall,lerp(u.yaw,0,lift),-.41*slip-fall*.97,'YZX');
    cradle.position.copy(u.deck);
    cradle.rotation.y=u.yaw;
    const releaseBelt=smoothstep(.1,.17,p);
    belts.visible=p<.17&&!lost;
    if(!belts.visible)return;
    const jitter=still?0:.064*slip*Math.sin(this.m.time*18);
    belts.count=0;
    for(let i=0;i<4;i++){
      const s=i<2?1:-1, d=i%2?1:-1;
      this.cleat.set(11.4,-.22,CRADLE_Z+2.78*d).applyQuaternion(cradle.quaternion).add(u.deck);
      this.tip.set(.96*s,3.82+jitter,2.06*d).applyQuaternion(gear.quaternion).add(gear.position);
      this.tip.lerp(this.cleat,releaseBelt);
      const length=axis.subVectors(this.tip,this.cleat).length();
      center.lerpVectors(this.cleat,this.tip,.5);
      rotation.setFromUnitVectors(up,axis.normalize()).multiply(twist);
      belts.setMatrixAt(belts.count++,matrix.compose(center,rotation,scale.set(1,length,1)));
    }
    belts.instanceMatrix.needsUpdate=true;
  }

  private outflow(still:boolean){
    const t=this.a.celebration;
    this.gates.position.set(600.64,99+smoothstep(0,1.8,t)*8.51,0);
    const reach=clamp((t-.21)/1.79,0,1);
    this.foam.visible=reach>=1;
    this.sheet.visible=reach>0;
    if(!this.sheet.visible)return;
    const n=24*16;
    this.sheet.geometry.setDrawRange(0,reach>=1?Infinity:Math.ceil(reach*fallSteps)*n);
    if(still||t<this.nextFoam)return;
    this.nextFoam=t+.071;
    for(const s of [-1,1]){
      const z=31*s+Math.sin(17*t)*2.56;
      this.game.effects?.spawn(598.18,95,z,-2.58,.2,-3.17*s,1.94,.53,1.55,0xcef6ff,0x5ab2ca,8.5,0,.24);
      if(reach>=1){
        this.game.effects?.spawn(594,80,z-6.5*s,-1.6,4.3,s*2.3,1.32,1.7,3.58,0xd3f2fb,0x7bb7c1,4.5,.16);
      }
    }
  }

  update(dt:number){
    const {m,a,game,rigging}=this, chains=a.chains;
    const still=!!game.settings?.data.reducedMotion;
    this.cargo(dt,still);
    rigging.count=0;
    const ready=m.colossus!.wardReadyIn(this.u)===0;
    const camera=m.colossus!.riding(m.player)&&game.gr.camera.position.distanceToSquared(this.u.deck)<65**2
      ?game.gr.camera:undefined;
    for(let i=0;i<2;i++)this.traps[i].draw(chains.sides[i],this.u,rigging,m.time,
      still||m.time-this.lastTick>.75,chains.stage==='G',ready,camera);
    this.lastTick=m.time;
    rigging.visible=rigging.count>0;
    if(rigging.visible)rigging.instanceMatrix.needsUpdate=true;
    this.tracer.visible=!!camera&&rigging.visible;
    if(this.tracer.visible){
      this.tracer.count=rigging.count;
      this.tracer.instanceMatrix.array.set(rigging.instanceMatrix.array);
      this.tracer.instanceMatrix.needsUpdate=true;
    }
    const x=game.gr.camera.position.x;
    this.gorge.visible=Math.abs(x+205)<340;
    this.dam.visible=Math.abs(x-605)<360;
    if(this.gorge.visible){
      this.gauge.position.set(-180,33.32,0);
      this.gauge.scale.y=7.37*clamp(.41+.59*m.time/m.duration+.23*chains.slip,0,1);
      this.post.visible=chains.banner==='secured'||chains.banner==='raising';
      if(this.post.visible){
        this.pennant.position.set(0,5.41+6.22*chains.bannerProgress,1.88);
        this.pennant.scale.setScalar(.69);
        this.pennant.rotation.x=still?0:-.15+.08*Math.sin(m.time*3.12);
      }
    }
    if(this.dam.visible)this.outflow(still);
  }

  dispose(){
    this.root.removeFromParent();
    release(this.root);
    this.root.traverse(o=>{if(o instanceof T.Mesh&&o!==this.tracer)o.geometry.dispose();});
    this.rigging.dispose();
    this.tracer.dispose();
    this.guide.dispose();
    this.sight.dispose();
    this.belts.dispose();
    for(const trap of this.traps)trap.dispose();
    this.light.dispose();
  }
}
