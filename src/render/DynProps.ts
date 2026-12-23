import * as THREE from 'three/webgpu';
import { LOOK, sectionMat, worldMat } from './Look';
import { drawbridgeDeck, doorPanel, rearTruss } from '../world/GateJoinery';
import { UNIT, release, GeoAcc } from '../world/Geo';
import { quad, type V3 } from './creatures/Sculpt';
import { crown } from '../world/Conifer';
import { MAP } from '../world/Layout';
import { MAT_METAL,MAT_WOOD } from '../world/Colliders';
import { crackedSeal, rampartFace, watchLantern } from './Ramparts';
import { sectionHeight, type DynamicWorld, type Breakable, type Pane, type Section, type Shell } from '../world/Dynamic';
import { ShellView } from './ShellView';

const solid = new THREE.MeshLambertMaterial();
import type { FilmProps } from '../core/BattleFilm';

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const WOOD_D = 0x5a4632;
const UP = new THREE.Vector3(0,1,0);

/** Centred on the roll axis. Instance colour supplies the straw tone and
 * only the length along X varies between bales. */
function hayBale() {
  const a=new GeoAcc().prim(UNIT.cyl16,0,0,0,1.4,1,1.4,0xffffff,0,0,Math.PI/2,.08);
  for (const side of [-1,1]) {
    a.prim(UNIT.cyl16,side*.286,0,0,1.427,.034,1.427,0x96755c,0,0,Math.PI/2);
    a.box(side*.286,.705,0,.057,.04,.068,0xb09972);
    // Coiled cut ends make the rotation readable even when seen end-on.
    const spiral=(i:number,dr:number):V3=>{
      const r=.05+i*.017+dr, t=i*.46;
      return [side*.504,r*Math.cos(t),side*r*Math.sin(t)];
    };
    for (let i=0;i<34;i++) quad(a,spiral(i,0),spiral(i,.028),spiral(i+1,.028),spiral(i+1,0),0xc49a6c);
  }
  const light=new THREE.Color(1.42,1.38,1.54);
  for (let i=0;i<16;i++) {
    const t=(i+.5)*Math.PI/8;
    a.box(.41*Math.sin(i*2.37+.2),.687*Math.cos(t),.687*Math.sin(t),.033,.017,.14+i%3*.05,i%3?light:0xcca476,t);
  }
  return a.build();
}

/** Keep both hoops and the off-centre bung rigidly attached during a tumble. */
function barrel() {
  const a=new GeoAcc().prim(UNIT.cyl16,0,0,0,.76,1.15,.76,0xffffff);
  for (const side of [-1,1]) {
    a.prim(UNIT.cyl16,0,side*.345,0,.802,.075,.802,0x838080);
    a.prim(UNIT.cyl16,0,side*.55,0,.78,.058,.78,0x6f7075);
    a.prim(UNIT.cyl16,0,side*.577,0,.69,.013,.69,0xc4ac8c);
    for(let i=0;i<4;i++){
      const t=i*Math.PI/2+.196;
      a.prim(UNIT.ico,Math.sin(t)*.396,side*.345,Math.cos(t)*.396,.057,.049,.058,0xe6ba82);
    }
  }
  return a.prim(UNIT.cyl,.23,.58,0,.12,.032,.12,0x716968).build();
}

/** Handrails and wearing surface on the movable centre of a river crossing.
 * Keep this geometry separate from the permanent stone abutments. */
function timberSpan(b: Section) {
  const a = new GeoAcc(), top = b.y+b.h;
  for (let i=0; i<20; i++) {
    const x=b.x+(i-9.5)*b.w/20;
    a.box(x,top,b.z,b.w/20-.018,.028,b.d-.48,i%3 ? 0x895b39 : 0x936644);
  }
  for (const side of [-1,1]) {
    const z=b.z+side*(b.d/2-.12);
    a.box(b.x,top-.12,z,b.w,.26,.36,0x51331e);
    a.box(b.x,top+.92,z,b.w,.095,.34,0x9d6334);
    for (let i=0;i<6;i++) {
      const x=b.x+(i-2.5)*(b.w-.24)/5;
      a.box(x,top+.39,z,.235,1.24,.36,WOOD_D);
      a.box(x,top+.93,z,.262,.115,.383,0xb9854e);
      if (i<5) {
        const half=(b.w-.24)/10;
        a.box(x+half,top+.46,z,Math.hypot(2*half,.86),.092,.28,0x965a31,0,0,
          (i%2===0?1:-1)*Math.atan2(.86,half*2));
      }
    }
  }
  const mesh = new THREE.Mesh(a.build(),worldMat);
  mesh.name='Crossing timberwork';
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

/** Draws the changeable parts of the map, including loose props and their resting poses. */
export class DynProps {
  private group = new THREE.Group();
  private buildings?:ShellView;
  private decks: THREE.InstancedMesh | null=null;
  private deckPose:number[]=[];
  private spans = new Map<Section,THREE.Mesh>();
  private lamps: THREE.InstancedMesh | null = null;
  private crowns: THREE.InstancedMesh | null = null;
  private straps: THREE.InstancedMesh | null = null;
  private ramparts?:THREE.InstancedMesh;
  private lanterns?:THREE.InstancedMesh;
  private seals?:THREE.InstancedMesh;
  private rampartSlots=new Map<Section,{face:number; lantern?:number; seal?:number}>();
  private crateSlots = new Map<Section,number>();
  private gables?:THREE.InstancedMesh;
  private trusses?:THREE.InstancedMesh;
  private fractureSlots = new Map<Section,number>();
  private readonly fractureLimit=40;
  private roofSlots=new Map<Section,number>();
  private pineSlots = new Map<Section,number>();
  private falling = new Map<Section,number>();
  private masonry: THREE.InstancedMesh | null = null;
  private boxes: THREE.InstancedMesh | null = null;
  private loose: Partial<Record<'hay' | 'barrel', THREE.InstancedMesh>> = {};
  private spin = new THREE.Quaternion();
  private glass: THREE.InstancedMesh | null = null;
  private doors: THREE.InstancedMesh | null = null;
  private slot = new Map<number, number>();
  private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler();
  private p = new THREE.Vector3(); private s = new THREE.Vector3(); private c = new THREE.Color();
  private doorSwing: Float32Array;

  constructor(scene: THREE.Scene, private dyn: DynamicWorld) {
    scene.add(this.group);
    if(dyn.shells.length) this.buildings=new ShellView(this.group,dyn.shells,solid);
    const painted=worldMat;
    if (dyn.bridges.length) {
      this.decks=new THREE.InstancedMesh(drawbridgeDeck(MAP.weather.precip),painted,dyn.bridges.length);
      this.decks.castShadow=this.decks.receiveShadow=true;
      this.group.add(this.decks);
    }
    const lampCount=dyn.fixtures.filter(f=>f.kind==='lamp').length;
    if (lampCount) {
      this.lamps=new THREE.InstancedMesh(UNIT.box,new THREE.MeshBasicMaterial(),lampCount);
      this.group.add(this.lamps);
    }
    let lanternCount=0, curtainCount=0;
    for (const b of dyn.sections) {
      if (b.kind==='span') {
        const span=timberSpan(b);
        this.spans.set(b,span);
        this.group.add(span);
      }
      if (b.gable) this.roofSlots.set(b,this.roofSlots.size);
      if (b.kind==='pine') this.pineSlots.set(b,this.pineSlots.size);
      if (b.kind==='crate') this.crateSlots.set(b,this.crateSlots.size);
      if (b.kind==='rampart') {
        const face=this.rampartSlots.size;
        let lantern:number|undefined;
        if (b.curtain) {
          curtainCount++;
          // Break up long runs with a sentry light every seventh bay on each wing.
          const gate=dyn.bridges.find(d=>d.gate && Math.abs(d.gate.x-b.x)<1)?.gate;
          if (gate && Math.round(Math.abs(b.z-gate.z)/6)%7===5) lantern=lanternCount++;
        }
        this.rampartSlots.set(b,{face,lantern});
      }
    }
    if(this.rampartSlots.size){
      const batch=(geometry:THREE.BufferGeometry,count:number,name:string)=>{
        const mesh=new THREE.InstancedMesh(geometry,painted,count);
        mesh.name=name;
        mesh.receiveShadow=true;
        this.group.add(mesh);
        return mesh;
      };
      this.ramparts=batch(rampartFace(MAP.weather.precip),this.rampartSlots.size,'Rampart stonework');
      if (lanternCount) this.lanterns=batch(watchLantern(MAP.weather.precip),lanternCount,'Wall lanterns');
      if (curtainCount) {
        this.seals=batch(crackedSeal(MAP.weather.precip),curtainCount,'Cracked seals');
        this.seals.count=0;
      }
    }
    if (this.roofSlots.size) {
      const roofs=this.gables=new THREE.InstancedMesh(UNIT.prism,solid,this.roofSlots.size);
      roofs.castShadow=roofs.receiveShadow=true;
      this.group.add(roofs);
      this.trusses=new THREE.InstancedMesh(rearTruss(),painted,this.roofSlots.size);
      this.trusses.receiveShadow=true;
      this.group.add(this.trusses);
    }
    if (this.crateSlots.size) {
      const a = new GeoAcc();
      for (const side of [-1,1]) {
        for (const y of [-.43,.43]) {
          a.box(0,y,side*.509,1.01,.084,.027,0x96683f);
          a.box(side*.509,y,0,.027,.084,1.01,0x865a37);
        }
        a.box(side*0.321,0,0,0.091,1.04,1.088,0x75624d);
        a.box(0,0.28,side*0.534,0.235,0.13,0.063,0xcf9d55);
        a.box(0,0.29,side*0.568,0.146,0.056,0.026,0x473321);
        a.box(side*0.519,0.24,0,0.064,0.22,0.178,0xffc368);
        a.box(side*0.548,0.24,0,0.024,0.065,0.109,0x42392f);
      }
      this.straps=new THREE.InstancedMesh(a.build(),painted,this.crateSlots.size);
      this.straps.receiveShadow=true;
      this.group.add(this.straps);
    }
    if (this.pineSlots.size) {
      const a=new GeoAcc();
      crown(a,MAP.weather.precip==='snow');
      this.crowns=new THREE.InstancedMesh(a.build(),painted,this.pineSlots.size);
      this.crowns.castShadow=true;
      this.group.add(this.crowns);
    }
    if (dyn.sections.length) {
      // Reuse the existing four slots per section. The phase stays in local
      // metres, even when the gate swings or the loose pieces move.
      const count=dyn.sections.length*4+this.fractureLimit*6;
      const size=new THREE.InstancedBufferAttribute(new Float32Array(count*4),4);
      for (const b of dyn.sections) {
        const timber=b.kind==='gate'||b.kind==='crate'||b.kind==='pine'||b.material===MAT_WOOD;
        const finish=timber ? -1 : (b.kind==='wall' || b.kind==='rampart') && b.material!==MAT_METAL ? 1 : 0;
        size.setXYZW(b.id*4,b.w,b.h,b.d,finish);
        for(let i=1;i<4;i++)size.setXYZW(b.id*4+i,b.w,.3,b.d,timber?-1:0);
      }
      const box=UNIT.box.clone().setAttribute('sectionSize',size);
      this.masonry=new THREE.InstancedMesh(box,sectionMat,count);
      this.masonry.name='Breakable sections';
      this.masonry.count=dyn.sections.length*4;
      this.masonry.castShadow=this.masonry.receiveShadow=true;
      this.group.add(this.masonry);
    }
    const fences = dyn.breakables.filter((b) => b.kind === 'fence');
    if (fences.length) {
      this.boxes = new THREE.InstancedMesh(UNIT.box, solid, fences.length * 3);
      this.boxes.name='Fences';
      this.boxes.castShadow = true; this.boxes.receiveShadow = true;
      this.group.add(this.boxes);
    }
    for (const kind of ['hay','barrel'] as const) {
      const count=dyn.breakables.filter(b=>b.kind===kind).length;
      if (!count) continue;
      const mesh=this.loose[kind]=new THREE.InstancedMesh(kind==='hay'?hayBale():barrel(),worldMat,count);
      mesh.name=kind==='hay'?'Hay bales':'Barrels';
      mesh.castShadow=mesh.receiveShadow=true;
      this.group.add(mesh);
    }
    if (dyn.panes.length) {
      this.glass = new THREE.InstancedMesh(UNIT.box, new THREE.MeshBasicMaterial({ color: 0xa9d4e4, transparent: true, opacity: 0.32, depthWrite: false }), dyn.panes.length);
      this.group.add(this.glass);
    }
    if (dyn.doors.length) {
      this.doors = new THREE.InstancedMesh(doorPanel(),painted,dyn.doors.length);
      this.doors.name = 'Doors';
      this.doors.castShadow=this.doors.receiveShadow=true;
      this.group.add(this.doors);
    }
    this.doorSwing = new Float32Array(dyn.doors.length).fill(-1);
    this.sync();
  }

  private set(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw: number, color: number, roll=0) {
    this.m4.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(0, yaw, roll,'YXZ')), this.s.set(sx, sy, sz));
    mesh.setMatrixAt(i, this.m4);
    mesh.setColorAt(i, this.c.set(color));
  }

  /** Pivot a batched trunk and three tiers together, leaving a short decorative log. */
  private pine(b:Section, progress:number) {
    const mesh=this.masonry!, leaves=this.crowns!, slot=this.pineSlots.get(b)!;
    const angle=progress*progress*Math.PI/2;
    const yaw=b.stage===3 ? b.fallYaw??b.yaw : b.yaw;
    const dx=Math.cos(yaw)*Math.sin(angle), dz=-Math.sin(yaw)*Math.sin(angle);
    this.q.setFromEuler(this.e.set(0,yaw,-angle,'YXZ'));
    const length=b.h*(0.74-0.29*progress), width=b.w*(1-0.52*progress);
    this.p.set(b.x+dx*length/2,b.y+0.28+Math.cos(angle)*length/2,b.z+dz*length/2);
    this.m4.compose(this.p,this.q,this.s.set(width,length,width));
    mesh.setMatrixAt(b.id*4,this.m4);
    mesh.setColorAt(b.id*4,this.c.set(b.stage?0x54331f:0x725039));
    for (let i=0;i<3;i++) mesh.setMatrixAt(b.id*4+i+1,ZERO);
    const height=b.h*0.56, w=b.h*0.52*(1-progress);
    this.p.set(b.x+dx*height,b.y+0.28+Math.cos(angle)*height,b.z+dz*height);
    this.m4.compose(this.p,this.q,this.s.set(w,b.h*1.12*(1-progress),w));
    leaves.setMatrixAt(slot,progress===1?ZERO:this.m4);
    leaves.setColorAt(slot,this.c.set(0xffffff).multiplyScalar(1-0.16*b.stage));
    mesh.instanceMatrix.needsUpdate=leaves.instanceMatrix.needsUpdate=true;
    mesh.instanceColor!.needsUpdate=leaves.instanceColor!.needsUpdate=true;
  }

  private rampart(b:Section,top:number) {
    const slot=this.rampartSlots.get(b)!;
    const place=(mesh:THREE.InstancedMesh,k:number,visible:boolean,sx:number,y:number,sz:number)=>{
      this.m4.makeRotationY(b.yaw).scale(this.s.set(sx,1,sz)).setPosition(b.x,y,b.z);
      mesh.setMatrixAt(k,visible?this.m4:ZERO);
      mesh.boundingSphere=null;
      mesh.instanceMatrix.needsUpdate=true;
    };
    place(this.ramparts!,slot.face,!b.stage,b.w,top,b.d);
    if (slot.lantern!==undefined) place(this.lanterns!,slot.lantern,!b.stage,1,top,1);
    // Allocate only when a bay first reaches its last damage stage. A long
    // wall initially draws just the few deliberate openings.
    if (b.curtain && b.stage===2) slot.seal??=this.seals!.count++;
    if (slot.seal!==undefined) place(this.seals!,slot.seal,b.stage===2,1,top-2.04,b.d);
  }

  /** Four fixed slots per bay. No allocations, sorting or physics on idle frames. */
  section(b:Section,pose=b.raised?1:0) {
    const mesh=this.masonry;
    if (!mesh) return;
    const base=b.id*4, c=Math.cos(b.yaw), s=Math.sin(b.yaw);
    const h=sectionHeight(b);
    this.fracture(mesh,b,pose,c,s);
    if(b.kind==='rampart') this.rampart(b,b.y+h);
    if (b.gable && this.gables) {
      const r=b.gable,k=this.roofSlots.get(b)!;
      if (b.stage===3) this.gables.setMatrixAt(k,ZERO);
      else this.set(this.gables,k,r.x+s*.1,r.y+r.h/2,r.z+c*.1,r.w+.2,r.h,r.d,b.yaw,b.stage===2?0x644835:r.color);
      const trusses=this.trusses!;
      if(b.stage===3 || b.material===MAT_METAL) trusses.setMatrixAt(k,ZERO);
      else trusses.setMatrixAt(k,this.m4);
      trusses.boundingSphere=null;
      trusses.instanceMatrix.needsUpdate=true;
      this.gables.boundingSphere=null;
      this.gables.instanceMatrix.needsUpdate=true;
      if (this.gables.instanceColor) this.gables.instanceColor.needsUpdate=true;
    }
    if (b.kind==='crate' && this.straps) {
      const slot=this.crateSlots.get(b)!;
      if (b.stage===3) this.straps.setMatrixAt(slot,ZERO);
      else this.set(this.straps,slot,b.x,b.y+h*0.5,b.z,b.w,h,b.d,b.yaw,b.stage?0xb2a18a:0xffffff);
      this.straps.instanceMatrix.needsUpdate=true;
      if (this.straps.instanceColor) this.straps.instanceColor.needsUpdate=true;
    }
    const wood=b.kind==='gate' || b.kind==='crate' || b.material===MAT_WOOD;
    const steel=b.material===MAT_METAL;
    if (b.kind==='pine') {
      if (b.stage===3) this.falling.set(b,0);
      else this.falling.delete(b);
      this.pine(b,0);
      return;
    }
    if (b.kind==='span') {
      this.spans.get(b)!.visible=b.stage!==3;
      if (b.stage===3) {
        for(let i=0;i<4;i++) this.set(mesh,base+i,b.x+(i%2?1:-1)*4.45,0.19,b.z+(i<2?-1:1)*1.5,1.7,0.66,2.85,i*0.21,0x5c534c);
      } else {
        this.set(mesh,base,b.x,b.y+b.h/2,b.z,b.w,b.h,b.d,0,b.stage ? 0x665a52 : b.color);
        for(let i=0;i<2;i++) this.set(mesh,base+1+i,b.x,b.y+b.h+0.475,b.z+(i?1:-1)*(b.d/2-0.12),b.w,0.95,0.24,0,b.stage?0x543e32:0x745036);
        this.set(mesh,base+3,b.x,b.y+b.h+0.01,b.z,0.11+b.stage*0.24,0.02,b.d-0.45,b.stage*0.35,0x524c4a);
      }
    } else if (pose>0 && (b.raised || b.stage!==3)) {
      for(let i=0;i<4;i++) this.set(mesh,base+i,b.x,b.y+(b.h+0.12+i*0.19)*pose+(1-pose)*(i+0.5)*b.h/4,b.z,b.w,0.18*pose+(1-pose)*b.h/4,b.d,b.yaw,b.color);
    } else if (b.stage===3 && b.kind==='parapet') {
      // The deck goes with the tower. Never leave fragments floating at its old height.
      for(let i=0;i<4;i++) mesh.setMatrixAt(base+i,ZERO);
    } else if (b.stage===3 && b.rubbleY) {
      // Keep the centre clear, with a jagged shoulder on either side of the gap.
      for(let i=0;i<4;i++) {
        const side=i<2?-1:1, x=side*b.w*(i%2?.29:.435), z=.42*Math.sin(b.id+i*3);
        const height=i%2?.36:.89;
        this.set(mesh,base+i,b.x+c*x+s*z,b.rubbleY[i<2?0:1]+height*.31,b.z-s*x+c*z,
          1.04,height,b.d*.84,b.yaw+z*.6,i%2?b.color:0x706454,-side*.32);
      }
    } else if (b.stage===3) {
      for(let i=0;i<4;i++) {
        const x=b.w*(i-1.5)*0.24, z=Math.sin(b.id*7+i*5)*(wood?0.22:0.39);
        const fragment=0.14+0.15*Math.abs(Math.cos(b.id*3+i*7));
        this.set(mesh,base+i,b.x+c*x+s*z,b.y+fragment/2+Math.min(0.19,b.h*0.12),b.z-s*x+c*z,b.w*(wood?0.19:0.26),fragment,b.d*(wood?0.69:0.83),b.yaw+z*(wood?3:1),i===0?(wood?0x583924:0x62574b):b.color);
      }
    } else {
      this.set(mesh,base,b.x,b.y+h*0.47,b.z,b.w,h*0.94,b.d,b.yaw,b.color);
      this.set(mesh,base+1,b.x,b.y+h*0.97,b.z,b.w+0.03,h*0.07,b.d+0.045,b.yaw,steel?0x69727b:wood?0x9b754e:0xb9ab92);
      for(let i=0;i<2;i++){
        const k=base+2+i, x=(i?1:-1)*b.w*0.32;
        if(b.kind==='crate'&&b.color!==0x606949)
          this.set(mesh,k,b.x+s*(i?1:-1)*b.d*0.51,b.y+h/2,b.z+c*(i?1:-1)*b.d*0.51,b.w*0.92,0.085,0.047,b.yaw,0xbb8958);
        else if (wood || steel) this.set(mesh,k,b.x+c*x,b.y+h/2,b.z-s*x,0.08,h,b.d+0.06,b.yaw,steel?0x4a5257:0x483931);
        else if (b.kind==='rampart' && !b.stage) this.set(mesh,k,b.x+c*x,b.y+h+0.41,b.z-s*x,b.w*0.26,0.85,b.d,b.yaw,b.color);
        else if (b.stage) this.set(mesh,k,b.x+c*x,b.y+h+0.045,b.z-s*x,b.w*(i?0.25:0.34),0.16,b.d,b.yaw,0x867668);
        else mesh.setMatrixAt(k,ZERO);
      }
    }
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
  }
  /** Six detail pieces per damaged section, packed after the ordinary section
   * transforms. Crowded scenes still keep the four main pieces on every bay. */
  private fracture(mesh:THREE.InstancedMesh,b:Section,pose:number,c:number,s:number) {
    let start=this.fractureSlots.get(b);
    if (b.kind==='pine') return;
    if (!b.stage || b.raised || pose>0 || (b.kind==='parapet' && b.stage===3)) {
      if (start!==undefined) for(let j=0;j<6;j++) mesh.setMatrixAt(start+j,ZERO);
      return;
    }
    if (start===undefined) {
      if (this.fractureSlots.size>=this.fractureLimit) return;
      start=mesh.count;
      mesh.count+=6;
      this.fractureSlots.set(b,start);
    }
    const timber=b.kind==='gate'||b.kind==='crate'||b.material===MAT_WOOD;
    const steel=b.material===MAT_METAL, span=b.kind==='span';
    const top=sectionHeight(b);
    for(let j=0;j<6;j++){
      const noise=Math.sin(b.id*17+j*2.73);
      const sign=j%2?1:-1;
      let x=b.w*((j+0.45+0.24*noise)/6-0.5);
      let z=sign*(b.d*0.51+0.13*noise);
      let y=b.y+0.17+Math.min(0.26,b.h*0.12);
      let w=Math.min(0.92,b.w*(timber?0.32:0.19)), h=timber?0.072:0.196, d=0.17;
      let yaw=b.yaw+noise, roll=0.16*noise;
      let color=timber?j%2?0x926540:0x57331e:steel?0x5c6266:j%2?b.color:0x867562;
      if (span) {
        if (b.stage===3) {
          x=sign*(b.w*0.44+noise*0.4); z=(Math.floor(j/2)-1)*b.d*0.32;
          y=b.y+0.04; w=1.97; d=0.36; roll=sign*0.57; yaw=b.yaw+noise*0.11;
        } else {
          x=noise*b.stage*0.36; z=(j-2.5)*(b.d-0.78)/6;
          w=0.09*b.stage; d=b.d*0.22; yaw=b.yaw+noise*0.52; y=b.y+b.h+0.02;h=0.019;color=0x413835;
        }
      } else if (b.stage<3) {
        z=0; yaw=b.yaw+noise*0.14;
        h=(0.12+0.21*(noise+1))*Math.min(b.h,1);
        w=Math.min(w,b.w*0.152);d=b.d*0.87;
        y=b.y+top+h*0.32;
      } else if (b.rubbleY) {
        x=sign*(1.52+.43*Math.floor(j/2)+.24*noise);
        y=b.rubbleY[j%2]+.036;
        z*=j%3?1.1:-1.36;
        w=.49+.19*noise; h=.27; d=.46; roll*=2;
      } else if(b.gable&&j%2) {
        w*=1.28; color=b.gable.color; h=0.106; d=0.38; roll*=1.4;
      }
      this.set(mesh,start+j,b.x+c*x+s*z,y,b.z-s*x+c*z,w,h,d,yaw,color,roll);
    }
    mesh.boundingSphere=null;
  }

  /** The simulation owns the pose. Only rewrite the individual moved slot. */
  moveProp(b:Breakable) {
    this.drawProp(b,b.alive,b,b.motion?.spin,b.motion?.tip);
  }

  breakProp(b:Breakable) { this.drawProp(b,false,b); }

  private drawProp(b:Breakable,alive:boolean,p:Pick<Breakable,'x'|'y'|'z'|'yaw'>,spin=0,tip=0) {
    const i=this.slot.get(b.id);
    if (i===undefined) return;
    if (b.kind==='fence') {
      const mesh=this.boxes!;
      if (alive) {
        this.set(mesh,i*3,b.x,b.y+.575,b.z,.13,1.15,.13,b.yaw,WOOD_D);
        this.set(mesh,i*3+1,b.x,b.y+.5,b.z,b.len,.1,.06,b.yaw,b.color);
        this.set(mesh,i*3+2,b.x,b.y+.95,b.z,b.len,.1,.06,b.yaw,b.color);
        mesh.instanceColor!.needsUpdate=true;
      } else for (let k=0;k<3;k++) mesh.setMatrixAt(i*3+k,ZERO);
      mesh.boundingSphere=null;
      mesh.instanceMatrix.needsUpdate=true;
      return;
    }
    const mesh=this.loose[b.kind]!;
    if (alive) {
      if (b.kind==='hay') {
        this.q.setFromEuler(this.e.set(spin,p.yaw,0,'YXZ'));
        this.m4.compose(this.p.set(p.x,p.y+.7,p.z),this.q,this.s.set(b.len,1,1));
      } else {
        const c=Math.cos(tip), s=Math.sin(tip);
        // The support point shifts from the bottom rim to the hoops.
        const h=Math.max(.575*c+.38*s,.3825*c+.401*s);
        this.q.setFromEuler(this.e.set(tip,p.yaw,0,'YXZ')).multiply(this.spin.setFromAxisAngle(UP,spin));
        this.m4.compose(this.p.set(p.x,p.y+h,p.z),this.q,this.s.setScalar(1));
      }
    }
    mesh.setMatrixAt(i,alive?this.m4:ZERO);
    mesh.boundingBox=null;
    mesh.boundingSphere=null;
    mesh.instanceMatrix.needsUpdate=true;
  }

  /** Redraw everything from the current state (start of a match). */
  private drawDeck(i:number,p:number) {
    this.deckPose[i]=p;
    const mesh=this.decks!, b=this.dyn.bridges[i], angle=(1-p)*Math.PI/2;
    this.q.setFromEuler(this.e.set(angle,b.yaw,0,'YXZ'));
    this.p.set(b.x+3.78*Math.sin(b.yaw),b.y+.09,b.z+3.78*Math.cos(b.yaw));
    this.m4.compose(this.p,this.q,this.s.setScalar(1));
    mesh.setMatrixAt(i,this.m4);
    mesh.boundingSphere=null;
    mesh.instanceMatrix.needsUpdate=true;
  }

  syncLamps() {
    if (!this.lamps) return;
    let i=0;
    for (const f of this.dyn.fixtures) if (f.kind==='lamp') {
      this.set(this.lamps,i++,f.x,f.y,f.z,0.29,0.39,0.29,f.yaw,f.lit?0xffcb45:0x322621);
    }
    this.lamps.instanceMatrix.needsUpdate=true;
    this.lamps.instanceColor!.needsUpdate=true;
  }

  shell(b:Shell) {
    this.buildings?.draw(b,b.stage,true);
    for(const p of b.panes) if(p.broken) this.breakPane(p);
    if(b.stage===3) {
      for(const part of b.sections) this.section(part);
      for(const d of b.doors) if(this.doors) {
        this.doors.setMatrixAt(d.id,ZERO);
        this.doorSwing[d.id]=-2;
        this.doors.instanceMatrix.needsUpdate=true;
      }
    }
  }

  replayShells(stages:Uint8Array,last?:Uint8Array) {
    for(const b of this.dyn.shells) {
      const stage=stages[b.id];
      if(stage===last?.[b.id]) continue;
      this.buildings?.draw(b,stage);
      if(this.glass && b.stage>=2) for(const p of b.panes) {
        if(stage>=2) this.breakPane(p);
        else this.set(this.glass,p.id,p.x,p.y+p.h/2,p.z,p.w,p.h,.04,p.yaw,0xffffff);
        this.glass.instanceMatrix.needsUpdate=true;
      }
      if(this.doors && b.stage===3) for(const d of b.doors) {
        if(stage===3) this.doors.setMatrixAt(d.id,ZERO);
        else this.set(this.doors,d.id,d.x,d.y+(d.h+.055)/2,d.z,d.w-.06,d.h-.115,.07,d.yaw,0xffffff);
        this.doors.instanceMatrix.needsUpdate=true;
      }
    }
  }

  /** Reuse the section's render slots while preserving simulation state. */
  replaySections(stages:Uint8Array,last?:Uint8Array) {
    this.dyn.sections.forEach((s,i)=>{
      const code=stages[i];
      if(code===(last?.[i]??s.stage+(s.raised?4:0)))return;
      const stage=s.stage,raised=s.raised;
      try {
        s.stage=code&3;s.raised=!!(code&4);
        if(s.kind==='pine'&&s.stage===3)this.pine(s,1);
        else this.section(s);
      } finally {s.stage=stage;s.raised=raised;}
    });
  }

  replayProps(frame:FilmProps,last?:FilmProps) {
    for (const b of this.dyn.breakables) {
      const p=frame.moved.get(b.id);
      if (last && last.broken[b.id]===frame.broken[b.id] && last.moved.get(b.id)===p) continue;
      this.drawProp(b,!frame.broken[b.id],p??b.motion?.origin??b,p?.spin,p?.tip);
    }
  }

  sync() {
    this.buildings?.sync();
    this.syncLamps();
    this.dyn.bridges.forEach((d,i)=>this.drawDeck(i,d.down?1:0));
    const dyn = this.dyn;
    const next={hay:0,barrel:0,fence:0};
    this.slot.clear();
    this.fractureSlots.clear();
    if (this.masonry) this.masonry.count=dyn.sections.length*4;
    this.falling.clear();
    for(const b of dyn.sections) {
      if (b.kind==='pine' && b.stage===3) this.pine(b,1);
      else this.section(b);
    }
    for (const b of dyn.breakables) {
      const i=next[b.kind]++;
      this.slot.set(b.id,i);
      if (b.kind!=='fence') this.loose[b.kind]!.setColorAt(i,this.c.set(b.color));
      this.moveProp(b);
    }
    if (this.glass) dyn.panes.forEach((p, i) => { if (p.broken) this.glass!.setMatrixAt(i, ZERO); else this.set(this.glass!, i, p.x, p.y + p.h / 2, p.z, p.w, p.h, 0.04, p.yaw, 0xffffff); });
    this.doorSwing.fill(-1);
    for (const m of [this.boxes, ...Object.values(this.loose), this.glass]) if (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    this.update();
  }

  breakPane(p: Pane) { if (this.glass) { this.glass.setMatrixAt(p.id, ZERO); this.glass.instanceMatrix.needsUpdate = true; } }

  /** Doors swing on their hinge; only the ones that moved are rewritten. */
  update(dt=0) {
    this.buildings?.update(dt);
    if (this.glass) {
      const pane = this.glass.material as THREE.MeshBasicMaterial;
      pane.color.setRGB(.4 + LOOK.night.value*1.92, .66, .82 - LOOK.night.value*.74);
      pane.opacity = .29 + LOOK.night.value*.26;
    }
    for(let i=0;i<this.deckPose.length;i++){
      const deck=this.dyn.bridges[i], old=this.deckPose[i];
      if (old===(deck.down?1:0)) continue;
      const pose=deck.down?Math.min(1,old+dt/0.75):Math.max(0,old-dt/0.75);
      this.drawDeck(i,pose);
      if (deck.gate && (deck.gate.raised || deck.gate.stage!==3)) this.section(deck.gate,pose);
    }
    for (const [b,time] of this.falling) {
      const p=Math.min(1,time+dt/0.82);
      this.pine(b,p);
      if (p===1) this.falling.delete(b);
      else this.falling.set(b,p);
    }
    const mesh = this.doors;
    if (!mesh) return;
    let dirty = false;
    for (const d of this.dyn.doors) {
      if (d.broken) {
        if(this.doorSwing[d.id]!==-2) { mesh.setMatrixAt(d.id,ZERO); this.doorSwing[d.id]=-2; dirty=true; }
        continue;
      }
      if (Math.abs(this.doorSwing[d.id] - d.swing) < 0.002) continue;
      this.doorSwing[d.id] = d.swing;
      const hx = d.x - Math.cos(d.yaw) * d.w / 2, hz = d.z + Math.sin(d.yaw) * d.w / 2;
      const a = d.yaw + d.swing * 1.45;
      // Clear the finished floor (7 cm) and the projecting frame on every swing.
      const bottom = 0.085, top = d.h - 0.03;
      this.set(mesh, d.id, hx + Math.cos(a) * d.w / 2, d.y + (bottom + top) / 2, hz - Math.sin(a) * d.w / 2, d.w - 0.06, top - bottom, 0.07, a, 0xffffff);
      dirty = true;
    }
    if (dirty) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  }

  dispose() {
    this.group.removeFromParent();
    release(this.group);
    this.buildings?.dispose();
    if (this.lamps) { (this.lamps.material as THREE.Material).dispose(); this.lamps.dispose(); }
    this.glass?.material && (this.glass.material as THREE.Material).dispose();
    this.crowns?.geometry.dispose();
    this.straps?.geometry.dispose();
    this.doors?.geometry.dispose();
    this.decks?.geometry.dispose();
    for (const span of this.spans.values()) span.geometry.dispose();
    this.trusses?.geometry.dispose();
    this.trusses?.dispose();
    this.masonry?.geometry.dispose();
    for (const mesh of [this.ramparts,this.lanterns,this.seals]) {
      mesh?.geometry.dispose();
      mesh?.dispose();
    }
    this.straps?.dispose();
    this.gables?.dispose();
    for (const m of Object.values(this.loose)) { m.geometry.dispose(); m.dispose(); }
    for (const m of [this.boxes, this.glass, this.doors, this.masonry, this.crowns, this.decks]) m?.dispose();
  }
}
