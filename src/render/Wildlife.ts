import * as THREE from 'three/webgpu';
import { mulberry32 } from '../core/math';
import { MAP, MAP_HALF, HQ, sideSign, roadDist, siteDist, forestMask } from '../world/Layout';
import type { Terrain } from '../world/Terrain';
import { GeoAcc, UNIT, sharedMat, release } from '../world/Geo';
import { tri } from './creatures/Sculpt';
import { CampLife } from './CampLife';
import { LOOK, worldMat } from './Look';
import { coaster, pendant } from './Wayfarers';
import type { Lamp } from './LightField';

const matrix=new THREE.Matrix4(), scale=new THREE.Vector3(), position=new THREE.Vector3();
const q=new THREE.Quaternion(),euler=new THREE.Euler(), tint=new THREE.Color();
function instance(mesh:THREE.InstancedMesh,x:number,y:number,z:number,sx:number,sy:number,sz:number,yaw=0,roll=0,color?:number) {
  q.setFromEuler(euler.set(0,yaw,roll,'YXZ'));
  matrix.compose(position.set(x,y,z),q,scale.set(sx,sy,sz));
  if(color!==undefined) mesh.setColorAt(mesh.count,tint.setHex(color));
  mesh.setMatrixAt(mesh.count++,matrix);
}

function glowMask() {
  const pixels=new Uint8Array(64*64*4);
  for(let i=0;i<64*64;i++) {
    const d = Math.hypot((i%64)-31.5,Math.floor(i/64)-31.5)/32;
    pixels.set([255,255,255,255*Math.max(0,1-d)**3],i*4);
  }
  const tex=new THREE.DataTexture(pixels,64,64);
  tex.magFilter=THREE.LinearFilter; tex.needsUpdate=true;
  return tex;
}

interface Habitat { x:number; y:number; z:number; seed:number; kind:'fish'|'hare'|'butterfly' }

/** Lightweight visual routines use a separate seeded stream and their own
 * clock. Pool sizes are independent of the size of the active battlefield. */
export class Wildlife {
  private root = new THREE.Group();
  private emitters:THREE.InstancedMesh[]=[];
  private field:Habitat[]=[];
  private camp:CampLife;
  private sails:THREE.Object3D[];
  private hands:THREE.Object3D[];
  private wings:THREE.InstancedMesh;
  private flutter:THREE.InstancedMesh;
  private animals:THREE.InstancedMesh;
  private fish:THREE.InstancedMesh;
  private glow:THREE.InstancedMesh;
  private motes:THREE.InstancedMesh;
  private flames:THREE.InstancedMesh;
  private pendants:THREE.InstancedMesh;
  private chains:THREE.InstancedMesh;
  private boats?:THREE.InstancedMesh;
  private t=0;
  private mask=glowMask();
  private additive=new THREE.MeshBasicMaterial({color:0xffb342,transparent:true,map:this.mask,blending:THREE.AdditiveBlending,depthWrite:false});
  private sparks=new THREE.MeshBasicMaterial({color:0xffd26d});
  private wingMat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  private fireMat=new THREE.MeshBasicMaterial({vertexColors:true});
  private flock:{x:number;z:number;y:number;r:number}[]=[];
  constructor(scene:THREE.Scene,world:THREE.Group,private terrain:Terrain,private lamps:Lamp[]) {
    const random=mulberry32(MAP.terrain.seed^0x36a4);
    this.root.name='Camp life and wildlife';
    scene.add(this.root);
    this.camp=new CampLife(this.root,terrain);
    this.sails=world.children.filter(m=>Number.isFinite(m.userData.spinSpeed));
    this.hands=world.children.filter(m=>Number.isFinite(m.userData.clockPeriod));
    const pool=(geo:THREE.BufferGeometry,count:number,mat:THREE.Material)=>{
      const inst=new THREE.InstancedMesh(geo,mat,count);
      inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      inst.frustumCulled=false;
      inst.count=0;
      this.root.add(inst);
      this.emitters.push(inst);
      return inst;
    };
    const wing = new GeoAcc();
    tri(wing,[0,0,-.12],[.43,.072,-.08],[0,0,.21],0xffffff);
    tri(wing,[.43,.072,-.08],[.84,.008,.15],[.32,.04,.112],0xffffff);
    tri(wing,[0,0,.21],[.43,.072,-.08],[.32,.04,.112],0xffffff);
    this.wings=pool(wing.build(),MAP.id==='warcamp'?126:112,this.wingMat);
    this.flutter=pool(UNIT.ico,128,this.wingMat);
    const fires=lamps.filter(l=>l.fire).length;
    this.motes=pool(UNIT.ico,Math.max(112,72+18*fires),this.sparks);
    this.glow=pool(new THREE.PlaneGeometry(1,1),128,this.additive);
    const hare=new GeoAcc();
    hare.prim(UNIT.ico1,0,.154,.04,.238,.25,.405,0x8e623f)
      .prim(UNIT.ico,0,.26,-.142,.193,.185,.2,0xb8875a)
      .prim(UNIT.ico,0,.18,.24,.123,.131,.116,0xffebc5);
    for (const sign of [-1,1]) {
      hare.prim(UNIT.ico,sign*.057,.397,-.102,.065,.231,.074,0x956749,.4,0,-sign*.14)
        .prim(UNIT.ico,sign*.07,.29,-.187,.04,.04,.04,0x241f12)
        .prim(UNIT.ico,sign*.075,.06,-.082,.09,.092,.225,0xa97747);
    }
    this.animals=pool(hare.build(),16,sharedMat);
    this.animals.castShadow=true;
    const trout=new GeoAcc();
    trout.prim(UNIT.ico,0,0,0,.135,.154,.55,0x5b8383).prim(UNIT.ico,0,0,.26,.041,.192,.14,0x375858);
    this.fish=pool(trout.build(),24,sharedMat);
    const flame=new GeoAcc();
    flame.prim(UNIT.ico,.02,.31,0,.75,.8,.76,new THREE.Color(3.3,.46,.018))
      .prim(UNIT.cone,.11,.74,0,.54,1.05,.64,new THREE.Color(4,1.15,.076),.14,0,-.17);
    this.flames=pool(flame.build(),Math.max(24,9*fires),this.fireMat);
    const n=Math.max(1,lamps.filter(l=>l.drop!==undefined).length);
    this.pendants=pool(pendant(),n,worldMat);
    this.chains=pool(new GeoAcc().box(0,0,0,.024,1,.024,0x463225).build(),n,worldMat);
    if(MAP.terrain.coast)this.boats=pool(coaster(),4,worldMat);
    for(let i=0;i<8;i++){
      const x=i<2?HQ[i].x:(random()-.5)*MAP_HALF*1.64;
      const z=i<2?HQ[i].z:(random()-.5)*MAP_HALF*1.64;
      this.flock.push({x,z,r:40+random()*44,y:terrain.heightAt(x,z)+36+random()*24});
    }
    for(let i=0;i<2400;i++){
      const x=(random()-.5)*MAP_HALF*2,z=(random()-.5)*MAP_HALF*2;
      const y=terrain.heightAt(x,z);
      const seed=random()*19;
      if(y<-.95 && MAP.weather.precip!=='snow') this.field.push({x,y,z,seed,kind:'fish'});
      else if(y>.8 && MAP.vegetation.grass && siteDist(x,z)>7 && roadDist(x,z)>4){
        const kind=forestMask(x,z)>.58 && random()<.35?'hare':'butterfly';
        this.field.push({x,y,z,seed,kind});
      }
    }
    if(MAP.weather.precip==='rain') HQ.forEach((b,team)=>{
      for(let i=0;i<9;i++){
        const x=b.x-sideSign(team)*(6+random()*9),z=b.z+random()*22;
        this.field.push({x,y:terrain.heightAt(x,z),z,seed:i*1.94,kind:'butterfly'});
      }
    });
  }

  update(dt:number, camera:THREE.Camera, detail:boolean, density:number, animals=true, hour=12) {
    const t=this.t+=dt, eye=camera.position, night=LOOK.night.value, wind=LOOK.wind.value;
    const near=(x:number,z:number,d:number)=>(eye.x-x)**2+(eye.z-z)**2<d*d;
    this.camp.update(t,eye,detail);
    for(const sail of this.sails)sail.rotation.z+=sail.userData.spinSpeed*dt*wind;
    for(const hand of this.hands)hand.rotation.z=hour*Math.PI*2/hand.userData.clockPeriod;
    for(const m of this.emitters)m.count=0;
    if(this.boats && detail){
      for(let i=0;i<4;i++){
        // One continuous shipping circuit between the play limit and the first island.
        const phase=t*.0055+i*Math.PI/2+.225;
        const x=MAP_HALF*Math.sin(phase);
        const z=MAP_HALF+36+22*Math.cos(phase);
        const heading=Math.atan2(22*Math.sin(phase),MAP_HALF*Math.cos(phase));
        if(!near(x,z,690))continue;
        const size=1+i*.24;
        instance(this.boats,x,.13*Math.sin(t*1.36+i),z,size,size,size,heading,.031*Math.sin(1.17*t+i));
      }
    }
    if(animals && detail && night<.7) for(const [index,f] of this.flock.entries()) {
      if(!near(f.x,f.z,300))continue;
      for(let j=0;j<7;j++){
        const a=t*.118+index*2.12-j*.039, r=f.r+(j%2?j:-j)*1.18;
        const x=f.x+Math.cos(a)*r,z=f.z+Math.sin(a)*r,y=f.y+Math.sin(t*.87+j)+j*.43;
        const beat=Math.sin(6*t+j*3.2)*.51*Math.max(.12,Math.cos(.71*t+j));
        for(const s of [-1,1])instance(this.wings,x,y,z,.83,.9,.85,Math.PI-a+(s===1?0:Math.PI),beat+s*.19,MAP.terrain.coast?0xece7d5:0x443541);
      }
    }
    if(animals && detail && night<.7 && MAP.id==='warcamp')for(let j=0;j<7;j++){
      const a=t*.072-j*.086, dist=23+(j%2?j:-j)*.77;
      const x=6+dist*Math.cos(a),z=-48+dist*Math.sin(a),y=31.7+Math.sin(t*.85+j)+j*.32;
      const beat=Math.sin(6*t+j*3.1)*.57*Math.max(.07,Math.cos(.74*t+j));
      for(const s of [-1,1])instance(this.wings,x,y,z,1.28,1.4,1.25,Math.PI-a+(s===1?0:Math.PI),beat+s*.21,0xffebbe);
    }
    if(animals && detail)for(const h of this.field) {
      if(!near(h.x,h.z,36))continue;
      const u=t+h.seed;
      if(h.kind==='fish' && this.fish.count<24) {
        const a=(u%6)/6,x=h.x+Math.sin(u)*1.48,z=h.z+Math.cos(u)*.53;
        if(this.terrain.heightAt(x,z)<-.49)
          instance(this.fish,x,-.16+Math.max(0,1-((a-.5)*13)**2)*.32,z,1,1,1,u-Math.PI/2);
      }else if(h.kind==='hare' && this.animals.count<16 && night<.75) {
        const hop=Math.max(0,Math.sin(u*1.04)-.52);
        const z=h.z+Math.cos(u*1.04)*1.4;
        instance(this.animals,h.x,this.terrain.heightAt(h.x,z)+hop*Math.abs(Math.sin(u*8))*.46,z,1,1,1,Math.sin(u*1.04)>0?.2:3.2);
      }else if(h.kind==='butterfly' && this.flutter.count<120*density && MAP.season==='Autumn') {
        for(let i=0;i<5;i++){
          const a=(u*.17+i*.197)%1,phase=u*2.1+i*29;
          const x=h.x+Math.sin(phase)*.7+a*wind*3,z=h.z+Math.cos(phase*.54)*.77;
          const y=this.terrain.heightAt(x,z)+.04+(1-a)*5;
          instance(this.flutter,x,y,z,.15,.024,.097,phase,.66*Math.sin(phase),i%2?0xf0a23f:0xaa4830);
        }
      }else if(h.kind==='butterfly' && this.flutter.count<120*density && wind<1.9 && MAP.season!=='Winter') {
        const x=h.x+Math.sin(.84*u),z=h.z+Math.cos(.78*u),y=h.y+.8+.26*Math.sin(2.8*u);
        if(night<.6){
          for(const s of [-1,1])instance(this.flutter,x+.035*s,y,z,.087,.018,.081,0,s*(.64+Math.sin(23*u)*.91),h.seed>8?0xe69b32:0xf9dfb2);
        }else if(this.motes.count<72){
          const size=.028+.018*Math.sin(u*2.7);
          instance(this.motes,x,y,z,size,size,size);
        }
      }
    }
    this.additive.opacity=.48+night*.48;
    for(const lamp of this.lamps){
      if(lamp.shell?.stage===3 || lamp.peer?.stage===3) continue;
      const {fire,drop,yaw=0}=lamp;
      let {x,y,z}=lamp;
      if(drop && near(x,z,130)){
        const angle=detail?.093*wind*Math.sin(t*2.2+x*.57+z)*Math.cos(t*.27):0;
        const dx=drop*Math.sin(angle)*Math.cos(yaw),dz=-drop*Math.sin(angle)*Math.sin(yaw);
        const dy=drop*Math.cos(angle);
        instance(this.chains,x+dx*.5,y+drop-dy*.5,z+dz*.5,1,drop,1,yaw,angle);
        x+=dx;z+=dz;y+=drop-dy;
        instance(this.pendants,x,y,z,1,1,1,yaw,angle);
      }
      if(!near(x,z,fire?150:88))continue;
      if(fire){
        for(let i=0;i<9;i++){
          const h=.44+.17*Math.sin(t*(5+i*.51)+i*7);
          instance(this.flames,x+.21*Math.sin(i*4),y-.31,z+.21*Math.cos(i*4),.34,h,.33,i+t*.32);
        }
        for(let j=0;j<18;j++){
          const a=(t*.79+j*.52)%1,s=.031*(1-a);
          instance(this.motes,x+.16*Math.sin(j)+a*a*.44,y+a*1.9,z+.25*Math.cos(j+a*4),s,s*2.7,s);
        }
      }
      if(this.glow.count>=128)continue;
      const diameter=(fire?3.65:1.88)*(1+.061*Math.sin(7*t+x));
      const offset=Math.min(.26,eye.distanceTo(position.set(x,y,z))*.12);
      position.sub(eye).normalize().multiplyScalar(-offset).add(_source.set(x,y,z));
      matrix.compose(position,camera.quaternion,scale.setScalar(diameter));
      this.glow.setMatrixAt(this.glow.count++,matrix);
    }
    for(const m of this.emitters){
      m.visible=m.count>0;
      if(m.visible){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
    }
  }
  dispose(){
    this.root.removeFromParent();
    release(this.root);
    for(const m of this.emitters){
      m.dispose();
      if(m.geometry!==UNIT.ico)m.geometry.dispose();
    }
    for(const o of [this.fireMat,this.wingMat,this.mask,this.sparks,this.additive])o.dispose();
    this.camp.dispose();
  }
}
const _source=new THREE.Vector3();
