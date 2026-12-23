import * as THREE from 'three/webgpu';
import { attribute, normalView, smoothstep as shaderSmoothstep } from 'three/tsl';
import { clamp, lerp, smoothstep, TAU } from '../core/math';
import type { Soldier } from '../sim/Soldier';
import type { Vehicle } from '../sim/Vehicle';
import { avenueSurfaceAt } from '../warcamp/AvenueGround';
import { MAT_SAND, MAT_STONE, MAT_WOOD, type ColliderWorld } from '../world/Colliders';
import { fieldAt, MAP, roadDist, WATER_Y } from '../world/Layout';
import type { Terrain } from '../world/Terrain';
import { CLASS_CHARACTER } from './creatures/Species';
import { FIGURE } from './creatures/Figure';
import { LOOK } from './Look';

const tracks = 192, particles = 232;
const up = new THREE.Vector3(0,1,0), tiltAxis = new THREE.Vector3(.33,.76,.56).normalize();

interface SurfaceStyle {
  ink:number; dust:number; fleck:number;
  life:number; opacity:number; plume:number;
}

const style = {
  grass:{ink:0x303624,dust:0xa99a64,fleck:0xc2c56e,life:6.5,opacity:.72,plume:.72},
  dirt:{ink:0x553821,dust:0xdbc395,fleck:0xb18455,life:9,opacity:.73,plume:1.02},
  sand:{ink:0x795832,dust:0xffdb93,fleck:0xe7bc68,life:12,opacity:.58,plume:1.2},
  snow:{ink:0x4a6585,dust:0xe5f5ff,fleck:0xc0dfff,life:15,opacity:.57,plume:1.08},
  stone:{ink:0x40342e,dust:0xd5ccc0,fleck:0xa6988d,life:5.5,opacity:.67,plume:.48},
  wood:{ink:0x352920,dust:0xc0a884,fleck:0xdfbd86,life:4,opacity:.44,plume:.32},
  mud:{ink:0x46392c,dust:0x867358,fleck:0x6e5942,life:10,opacity:.7,plume:.33},
  wet:{ink:0x493529,dust:0xcac3a7,fleck:0xa4d2d7,life:10,opacity:.69,plume:.37},
  water:{ink:0x000000,dust:0xd5f3f1,fleck:0xa6dfec,life:0,opacity:0,plume:0},
} satisfies Record<string,SurfaceStyle>;

type Ground = keyof typeof style;
type Mesh = THREE.InstancedMesh<THREE.BufferGeometry,THREE.MeshBasicNodeMaterial>;
type Layer = { mesh:Mesh; alpha:THREE.InstancedBufferAttribute };

function layer(geometry:THREE.BufferGeometry, capacity:number, name:string, ground=false, cloud=false):Layer {
  const alpha=new THREE.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('trailOpacity',alpha);
  const material=new THREE.MeshBasicNodeMaterial({vertexColors:geometry.hasAttribute('color'),transparent:true,
    depthWrite:false,side:cloud?THREE.FrontSide:THREE.DoubleSide,polygonOffset:ground,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const fade=attribute('trailOpacity','float');
  material.opacityNode=cloud?fade.mul(shaderSmoothstep(.05,.7,normalView.z)):fade;
  const mesh=new THREE.InstancedMesh(geometry,material,capacity);
  mesh.name=name;
  mesh.count=0;
  mesh.visible=false;
  mesh.frustumCulled=false;
  mesh.renderOrder=ground?2:3;
  mesh.setColorAt(0,new THREE.Color());
  mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return {mesh,alpha};
}

/** Negative space between toe, mid-sole and heel reads as a boot tread. */
function bootPrint() {
  const positions:number[]=[], colors:number[]=[];
  const patch=(outline:number[][])=>{
    const cx=outline.reduce((sum,p)=>sum+p[0],0)/outline.length;
    const cz=outline.reduce((sum,p)=>sum+p[1],0)/outline.length;
    const vertex=(x:number,z:number,opacity:number)=>{
      positions.push(x,0,z);
      colors.push(1,1,1,opacity);
    };
    for(let i=0;i<outline.length;i++) {
      const [x,z]=outline[i], [u,v]=outline[(i+1)%outline.length];
      const ax=cx+1.19*(x-cx), az=cz+1.21*(z-cz), bx=cx+1.19*(u-cx), bz=cz+1.21*(v-cz);
      vertex(cx,cz,.9);vertex(x,z,.77);vertex(u,v,.77);
      vertex(x,z,.77);vertex(ax,az,0);vertex(bx,bz,0);
      vertex(x,z,.77);vertex(bx,bz,0);vertex(u,v,.77);
    }
  };
  patch([[-.091,-.123],[-.067,-.174],[.027,-.194],[.085,-.158],[.096,-.113],[.024,-.134],[-.032,-.111]]);
  patch([[-.083,-.093],[-.027,-.086],[.026,-.104],[.09,-.088],[.08,-.04],[.019,-.062],[-.056,-.045]]);
  patch([[-.067,-.019],[.018,-.041],[.059,-.022],[.049,.014],[-.05,.036]]);
  patch([[-.059,.057],[.043,.037],[.063,.095],[.035,.137],[-.027,.144],[-.064,.115]]);
  return new THREE.BufferGeometry()
    .setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
    .setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
}

function cloud() {
  const geometry=new THREE.IcosahedronGeometry(1,1), p=geometry.getAttribute('position');
  const shade=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++) {
    const y=p.getY(i), bulge=1+.17*Math.sin(p.getX(i)*7+p.getZ(i)*5+y*3);
    p.setXYZ(i,p.getX(i)*bulge,y*.78,p.getZ(i)*bulge);
    shade.fill(.61+.39*smoothstep(-.59,.45,y),i*3,i*3+3);
  }
  return geometry.setAttribute('color',new THREE.BufferAttribute(shade,3));
}

function ripple() {
  const geometry=new THREE.RingGeometry(.82,1,26,1).rotateX(-Math.PI/2), p=geometry.getAttribute('position');
  const colors=new Float32Array(p.count*4).fill(1);
  for(let i=0;i<p.count;i++) {
    const a=Math.atan2(p.getZ(i),p.getX(i));
    colors[i*4+3]=.24+.76*smoothstep(-.78,.9,Math.cos(3*a+.6));
  }
  return geometry.setAttribute('color',new THREE.BufferAttribute(colors,4));
}

interface Probe { y:number; kind:Ground }

export function sampleGround(terrain:Terrain,col:ColliderWorld,x:number,z:number,reference:number,camp:boolean):Probe {
  const earth=terrain.heightAt(x,z), floor=col.groundTop(x,z,reference,.23);
  if(floor>earth+.064) {
    const hit={t:0,nx:0,ny:0,nz:0,mat:MAT_STONE};
    col.raycast(x,floor+.035,z,0,-1,0,.079,hit);
    return {y:floor,kind:hit.mat===MAT_WOOD?'wood':hit.mat===MAT_SAND?'sand':'stone'};
  }
  if(camp) {
    const avenue=avenueSurfaceAt(x,z);
    if(avenue && Math.abs(avenue.y-reference)<.21)return avenue;
  }
  const winter=MAP?.season==='Winter'&&!MAP.terrain.coast;
  if(earth<WATER_Y-.055&&!winter)return {y:WATER_Y+.012,kind:'water'};
  const road=roadDist(x,z)<2.75;
  const biome=MAP?.biome??'';
  const kind=road?(biome==='urban'?'stone':'dirt')
    :MAP?.weather.precip==='snow'||winter||biome==='snow'||LOOK.snow.value>.48?'snow'
    :biome==='desert'||(biome==='coast'&&earth<2.1)?'sand'
    :biome==='urban'?'stone'
    :LOOK.wet.value>.52?'mud'
    :fieldAt(x,z)>=0?'dirt':'grass';
  return {y:earth,kind};
}

interface Mark { matrix:THREE.Matrix4; age:number; life:number; opacity:number; ink:number }
interface Puff {
  shape:0|1|2; x:number;y:number;z:number; vx:number;vy:number;vz:number;
  age:number; life:number; start:number; end:number; stretch:number; tone:number; phase:number; wet:boolean;
}

/** Presentation from resolved locomotion. Bounded batches retain tracks
 * in world space and leave the simulation and its random stream alone. */
export class GroundTrails {
  private readonly prints=layer(bootPrint(),tracks,'Fading bootprints',true);
  private readonly air=[layer(cloud(),particles,'Terrain dust clouds',false,true),
    layer(new THREE.OctahedronGeometry(1,0),particles,'Terrain flakes and droplets'),
    layer(ripple(),particles,'Step splashes',true)];
  private readonly marks:(Mark|undefined)[]=Array(tracks);
  private readonly puffs:(Puff|undefined)[]=Array(particles);
  private markIndex=0;
  private particleIndex=0;
  private clock=0;
  private slideAt=new WeakMap<Soldier,number>();
  private wheelAt=new WeakMap<Vehicle,number>();
  private readonly color=new THREE.Color();
  private readonly m=new THREE.Matrix4();
  private readonly p=new THREE.Vector3();
  private readonly q=new THREE.Quaternion();
  private readonly yaw=new THREE.Quaternion();
  private readonly n=new THREE.Vector3();
  private readonly scale=new THREE.Vector3();

  constructor(scene:THREE.Scene, private readonly particleScale:()=>number=()=>1) {
    scene.add(this.prints.mesh,...this.air.map(a=>a.mesh));
  }

  /** Include the first footfall in Warcamp's WebGL program warm-up. A single
   * transparent instance exercises the real material without spawning a mark
   * or advancing the particle clock. Leave live effects untouched. */
  prepareFootfall() {
    const idle=[this.prints,this.air[0],this.air[1]].filter(({mesh})=>!mesh.visible&&mesh.count===0);
    for(const {mesh,alpha} of idle){
      alpha.setX(0,0);
      alpha.needsUpdate=true;
      mesh.count=1;
      mesh.visible=true;
    }
    return ()=>{
      for(const {mesh} of idle){
        mesh.visible=false;
        mesh.count=0;
      }
    };
  }

  clear() {
    this.marks.fill(undefined);
    this.puffs.fill(undefined);
    this.markIndex=this.particleIndex=this.clock=0;
    this.slideAt=new WeakMap();
    this.wheelAt=new WeakMap();
    for(const layer of [this.prints,...this.air]) {
      layer.mesh.count=0;
      layer.mesh.visible=false;
    }
  }

  track(s:Soldier,terrain:Terrain,col:ColliderWorld,camp=false) {
    if(s.vehicle||s.airborne||s.swimming||s.climbing||s.state!=='alive'||s.draggedBy||(s.prone&&!s.gait.combatDive))return;
    const g=s.gait;
    if(g.landingTime===0&&g.landing>.16) {
      this.atFoot(s,g.airLead>0?1:0,terrain,col,camp,.35+.86*g.landing,false,true);
      return;
    }
    if((g.mode==='slide'||g.roll>.7||g.combatDive>.65)&&g.speed>2&&this.clock>=(this.slideAt.get(s)??0)) {
      this.slideAt.set(s,this.clock+.105);
      this.atFoot(s,g.airLead>0?1:0,terrain,col,camp,.65+g.slide*.6,false,true);
      return;
    }
    if(g.contact>=0&&g.speed>.16) {
      const effort=lerp(.16,1,smoothstep(2,7.7,g.speed))*(s.crouch?.58:1);
      return this.atFoot(s,g.contact,terrain,col,camp,effort,true,false);
    }
  }

  vehicle(v:Vehicle,terrain:Terrain,col:ColliderWorld,camp=false) {
    const speed=Math.abs(v.speed), density=this.particleScale();
    if(density<=0||!v.alive||v.spec.move!=='ground'||v.afloat||speed<3.8||this.clock<(this.wheelAt.get(v)??0))return;
    const strength=smoothstep(3.8,Math.min(19,v.spec.maxSpeed),speed);
    this.wheelAt.set(v,this.clock+lerp(.22,.078,strength)/Math.sqrt(clamp(density,.1,1)));
    const sn=Math.sin(v.yaw), cs=Math.cos(v.yaw), sign=Math.sign(v.speed);
    for(const side of [-1,1]) {
      const flank=side*v.spec.hx*.81, rear=sign*v.spec.hz*.66;
      const x=v.pos.x+cs*flank+sn*rear,z=v.pos.z-sn*flank+cs*rear;
      const surface=sampleGround(terrain,col,x,z,v.pos.y,camp);
      if(Math.abs(v.pos.y-surface.y)>.83)continue;
      this.kick(x,surface.y,z,sign*sn*.92+cs*side*.39,sign*cs*.92-sn*side*.39,surface.kind,.85+.82*strength,true);
    }
  }

  private atFoot(s:Soldier,contact:number,terrain:Terrain,col:ColliderWorld,camp:boolean,effort:number,stamp:boolean,heavy:boolean) {
    const {gait:g,pos,yaw}=s;
    const f=FIGURE[CLASS_CHARACTER[s.cls]??'fox'];
    const side=contact===1?1:-1, walkPhase=(s.walkPhase/TAU+(side>0?0:.5))%1;
    const facing=yaw-Math.atan2(g.lateral,Math.abs(g.forward))*(g.forward<-.32?-.65:.65);
    const cs=Math.cos(facing), sn=Math.sin(facing);
    const lane=side*(f.hip+f.stance*.48+(s.crouch?.038:0)+Math.abs(g.lateral)*.035);
    const drag=stamp?clamp((g.stance*.5-walkPhase)*g.stride,-.15,.39):g.mode==='slide'?.23:0;
    const fx=g.speed>.1?g.vx/g.speed:-Math.sin(yaw), fz=g.speed>.1?g.vz/g.speed:-Math.cos(yaw);
    const x=pos.x+cs*lane+fx*drag,z=pos.z-sn*lane+fz*drag;
    const ground=sampleGround(terrain,col,x,z,pos.y,camp);
    if(Math.abs(ground.y-pos.y)>.36)return;
    if(stamp&&style[ground.kind].life>0)this.stamp(x,ground,z,facing-side*.086,lerp(.86,1.12,smoothstep(.086,.14,f.hip)),terrain);
    this.kick(x,ground.y,z,-fx*.79+cs*side*.38,-fz*.79-sn*side*.38,ground.kind,effort,heavy);
    return ground.kind;
  }

  private stamp(x:number,ground:Probe,z:number,heading:number,size:number,terrain:Terrain) {
    const {ink,life,opacity}=style[ground.kind], y=terrain.heightAt(x,z);
    this.n.copy(up);
    if(Math.abs(ground.y-y)<.021) {
      const d=.11;
      this.n.set(terrain.heightAt(x-d,z)-terrain.heightAt(x+d,z),2*d,terrain.heightAt(x,z-d)-terrain.heightAt(x,z+d)).normalize();
    }
    this.q.setFromUnitVectors(up,this.n).multiply(this.yaw.setFromAxisAngle(up,heading));
    this.scale.set(size,1,size);
    const matrix=this.marks[this.markIndex]?.matrix??new THREE.Matrix4();
    matrix.compose(this.p.set(x,ground.y+.012,z),this.q,this.scale);
    this.marks[this.markIndex]={matrix,age:0,life,opacity,ink};
    this.markIndex=(this.markIndex+1)%tracks;
  }

  private kick(x:number,y:number,z:number,dx:number,dz:number,kind:Ground,effort:number,heavy:boolean) {
    const density=clamp(this.particleScale(),0,1.25);
    if(!density)return;
    const {dust,fleck,plume}=style[kind], splashing=kind==='water'||kind==='wet';
    let phase=(this.particleIndex+5)*2.3996;
    const intensity=clamp(effort,.12,1.75);
    const spray=Math.round(density*(splashing ? 3+Math.floor(intensity*3) : 1+Math.floor(intensity*(heavy?4:2.6))));
    const count=splashing ? 0 : Math.round(density*Math.ceil(intensity*plume*(heavy?3.5:2.4)));
    for(let i=0;i<count;i++,phase+=2.3996) {
      const stride=.6+.28*Math.sin(phase), spread=.16+intensity*.06;
      this.emit({shape:0,x:x+Math.cos(phase)*spread,y:y+.075,z:z+Math.sin(phase)*spread,
        vx:dx*stride+Math.cos(phase)*.46,vy:.43+.34*intensity,vz:dz*stride+Math.sin(phase)*.46,
        age:0,life:.35+.17*plume+.085*Math.cos(phase),start:.063+.05*intensity,end:.11+plume*(.12+.223*intensity),
        stretch:.53+.11*Math.sin(phase),tone:dust,phase,wet:false});
    }
    for(let i=0;i<spray;i++,phase+=2.3996) {
      const speed=.46+intensity*.66*(.7+.3*Math.cos(phase)), splatter=splashing?1.32:1;
      this.emit({shape:1,x,y:y+.035,z,vx:dx*.56+Math.cos(phase)*speed,vy:(.54+intensity*.77+.36*Math.sin(phase))*splatter,
        vz:dz*.56+Math.sin(phase)*speed,age:0,life:.28+.16*intensity+.065*Math.cos(phase),
        start:.023+(heavy?.009:0)+.013*intensity,end:.006,stretch:splashing?1.96:kind==='grass'?2.27:1.24,tone:fleck,phase,wet:splashing});
    }
    if(splashing) this.emit({shape:2,x,y:y+.018,z,vx:0,vy:0,vz:0,age:0,life:.39+.075*intensity,
      start:.079,end:.23+.18*intensity,stretch:1,tone:dust,phase,wet:true});
  }

  private emit(puff:Puff) {
    this.puffs[this.particleIndex]=puff;
    this.particleIndex=(this.particleIndex+1)%particles;
  }

  update(dt:number) {
    this.clock+=dt;
    const {prints}=this;
    prints.mesh.count=0;
    for(const layer of this.air)layer.mesh.count=0;
    for(let i=0;i<this.marks.length;i++) {
      const mark=this.marks[i];
      if(!mark)continue;
      mark.age+=dt;
      if(mark.age>=mark.life){this.marks[i]=undefined;continue;}
      this.write(prints,mark.matrix,mark.ink,mark.opacity*(1-smoothstep(.39,1,mark.age/mark.life)));
    }
    for(let i=0;i<this.puffs.length;i++) {
      const puff=this.puffs[i];
      if(!puff)continue;
      puff.age+=dt;
      if(puff.age>=puff.life){this.puffs[i]=undefined;continue;}
      const {shape,age,life,phase,wet}=puff;
      const t=age/life, size=lerp(puff.start,puff.end,shape===0?smoothstep(0,1,t):t);
      const drag=Math.exp(-(shape===0?1.95:1.15)*dt);
      puff.x+=puff.vx*dt;puff.y+=puff.vy*dt;puff.z+=puff.vz*dt;
      puff.vx*=drag;puff.vz*=drag;
      if(shape===1)puff.vy-=dt*(wet?5.1:3.8);
      this.q.setFromAxisAngle(shape===2?up:tiltAxis,phase+age*(shape===0?1.35:9));
      this.m.compose(this.p.set(puff.x,puff.y,puff.z),this.q,this.scale.set(size,size*puff.stretch,size));
      const opacity=(shape===0?.53:shape===1?.83:.7)*(1-smoothstep(shape===0?.18:.33,1,t));
      this.write(this.air[shape],this.m,puff.tone,opacity);
    }
    for(const layer of [prints,...this.air]) {
      layer.mesh.visible=layer.mesh.count>0;
      if(!layer.mesh.visible)continue;
      layer.mesh.instanceMatrix.needsUpdate=true;
      layer.mesh.instanceColor!.needsUpdate=true;
      layer.alpha.needsUpdate=true;
    }
  }

  private write(layer:Layer,matrix:THREE.Matrix4,color:number,alpha:number) {
    const i=layer.mesh.count++;
    layer.mesh.setMatrixAt(i,matrix);
    layer.mesh.setColorAt(i,this.color.set(color));
    layer.alpha.setX(i,alpha);
  }
}
