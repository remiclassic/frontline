import * as THREE from 'three/webgpu';
import { mulberry32 } from '../core/math';
import { MAP, MAP_HALF, HQ, sideSign, roadDist, siteDist, forestMask } from '../world/Layout';
import { autumnWoods, leafSource } from '../world/Forest';
import type { Terrain } from '../world/Terrain';
import { GeoAcc, UNIT, sharedMat, release } from '../world/Geo';
import { tri } from './creatures/Sculpt';
import { CampLife } from './CampLife';
import { SkyRays } from './SkyRays';
import { LOOK, worldMat } from './Look';
import { coaster, pendant } from './Wayfarers';
import type { Lamp } from './LightField';
import type { VegLod } from './VegLod';

const matrix=new THREE.Matrix4(), scale=new THREE.Vector3(), position=new THREE.Vector3();
const q=new THREE.Quaternion(),euler=new THREE.Euler(), tint=new THREE.Color();
const LAMP_HALOS=128, FIREFLY_HALOS=24;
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

import type { WorldCues } from '../core/WorldCues';

interface Habitat { x:number; y:number; z:number; seed:number; kind:'fish'|'hare'|'butterfly' }
interface Canopy { x:number; y:number; z:number; height:number; radius:number; light:number; dark:number }
const LEAF_RANGE=24;
const leafCell=(ix:number,iz:number)=>ix*65536+iz;

/** Lightweight visual routines use a separate seeded stream and their own
 * clock. Pool sizes are independent of the size of the active battlefield. */
export class Wildlife {
  private root = new THREE.Group();
  private emitters:THREE.InstancedMesh[]=[];
  private field:Habitat[]=[];
  private flowering:{x:number; y:number; z:number; scale:number; fig:boolean}[]=[];
  private canopies=new Map<number,Canopy[]>();
  private autumn=MAP.season?MAP.season==='Autumn':autumnWoods(MAP.id);
  private camp:CampLife;
  private readonly rays=new SkyRays(MAP);
  get skyRayPosition(){ return this.rays.flyby.visible?this.rays.flyby.position:this.rays.mesh.visible?this.rays.mesh.position:undefined; }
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
  constructor(scene:THREE.Scene,world:THREE.Group,private terrain:Terrain,private lamps:Lamp[],veg?:VegLod) {
    const random=mulberry32(MAP.terrain.seed^0x36a4);
    this.root.name='Camp life and wildlife';
    this.root.add(this.rays.mesh,this.rays.flyby);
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
    this.wings=pool(wing.build(),MAP.id==='warcamp'?(import.meta.env.DEV?128:126):112,this.wingMat);
    this.flutter=pool(UNIT.ico,128,this.wingMat);
    // Read the permanent planting positions once. The visible instance
    // lists are reshuffled when the player moves between detail levels.
    for(const group of veg?.groups??[]){
      const type=group.meshes[0].userData.veg;
      const flowering=type==='wisteria'||type==='elderFig';
      const source=MAP.season!=='Winter' && MAP.weather.precip==='rain' && leafSource(type,this.autumn);
      if(!flowering && !source)continue;
      const m=group.mats;
      for(let j=0;j<m.length;j+=16){
        const x=m[j+12],y=m[j+13],z=m[j+14],scale=m[j+5];
        if(flowering) this.flowering.push({x,y,z,scale,fig:type==='elderFig'});
        else if(source && group.keep[j/16]<(this.autumn?.71:.36)){
          const key=leafCell(Math.floor(x/LEAF_RANGE),Math.floor(z/LEAF_RANGE));
          let bin=this.canopies.get(key);
          if(!bin)this.canopies.set(key,bin=[]);
          bin.push({x,y,z,height:source.height*scale,radius:source.radius*scale,light:source.light,dark:source.dark});
        }
      }
    }
    const fires=lamps.filter(l=>l.fire).length;
    this.motes=pool(UNIT.ico,Math.max(112,72+18*fires),this.sparks);
    this.glow=pool(new THREE.PlaneGeometry(1,1),LAMP_HALOS+FIREFLY_HALOS,this.additive);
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

  update(dt:number, camera:THREE.Camera, detail:boolean, density:number, animals=true, hour=12, reducedMotion=false, skyRays=animals, cues?:WorldCues, feet?:{x:number,z:number}) {
    const t=this.t+=dt, eye=camera.position, night=LOOK.night.value, wind=LOOK.wind.value;
    const near=(x:number,z:number,d:number)=>(eye.x-x)**2+(eye.z-z)**2<d*d;
    this.camp.update(t,eye,detail);
    this.rays.update(dt,eye,skyRays && detail && !reducedMotion);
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
    if(animals && detail && cues && density>0 && wind<1.9 && MAP.season!=='Winter'){
      for(const b of cues.blooms.values()){
        const age=cues.time-b.changed;
        if(!near(b.x,b.z,36)||(!b.ready&&(age>=1||reducedMotion)))continue;
        const flight=reducedMotion?0:Math.max(b.ready?0:age,cues.alarm(b.x,b.z));
        const size=b.ready?1:1-age;
        for(let i=0;i<Math.min(4,Math.ceil(density*4));i++){
          const a=i*2.4+(reducedMotion?0:t*.92)+b.x;
          const r=.48+flight*2.3;
          const x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r,y=b.y+.32+.18*Math.sin(a*3)+flight*1.45;
          if(night>.6)instance(this.motes,x,y,z,.036*size,.036*size,.036*size);
          else for(const s of [-1,1])instance(this.flutter,x+s*.04*size,y,z,.105*size,.02*size,.09*size,0,s*(reducedMotion?.6:.7+.8*Math.sin(t*20+i)),i%2?0xffbf36:0xffefbc);
        }
      }
    }
    // A dawn visitor on the west ridge uses one slot from the existing pool.
    const bank=cues?.riverHare;
    if(animals&&bank&&this.animals.count<16&&near(bank.x,bank.z,36)){
      bank.visibleAt=cues!.time;
      const crouch=bank.mode==='drink'||bank.mode==='rest'||bank.mode==='feed';
      const hop=reducedMotion||crouch?0:Math.abs(Math.sin(t*11))*Math.min(.22,bank.pace*.12);
      instance(this.animals,bank.x,this.terrain.heightAt(bank.x,bank.z)+hop,bank.z,1.65,crouch?1.34:1.72,1.65,bank.yaw);
      if(bank.hawk>=0&&this.wings.count+2<=this.wings.instanceMatrix.count){
        const a=bank.hawk*6.283,x=106+5*Math.cos(a),z=-52+4*Math.sin(a);
        const y=9-4*Math.sin(a),flap=reducedMotion?0:.35*Math.sin(t*7);
        for(const s of [-1,1])instance(this.wings,x,y,z,1.45,1.38,1.4,Math.PI-a+(s===1?0:Math.PI),flap+s*.14,0x75442b);
      }
    }
    const trail=cues?.trailHare;
    if(animals&&trail&&near(-91,79,36)&&(hour>=5&&hour<9||trail.fedUntil>cues!.time)){
      const flee=cues!.alarm(trail.x,trail.z)>.1;
      const rest=trail.wet||hour<6;
      const [tx,tz]=flee?[-85,73]:rest?[-89,78]:trail.fedUntil>cues!.time?[-94,80]:[-91,79];
      const dx=tx-trail.x,dz=tz-trail.z,d=Math.hypot(dx,dz);
      const stride=Math.min(1,dt*(flee?5:1.7)/Math.max(.01,d));
      trail.x+=dx*stride;trail.z+=dz*stride;
      const hop=reducedMotion||rest?0:Math.min(d,.17)*Math.abs(Math.sin(t*9));
      instance(this.animals,trail.x,this.terrain.heightAt(trail.x,trail.z)+hop,trail.z,1.12,rest?.84:1.12,1.12,Math.atan2(-dx,-dz));
    }
    const hare=cues?.groveHare;
    if(animals&&hare&&near(-37,10,36)&&night<.75){
      const alarm=cues!.alarm(-37,10),trust=hare.trust>0&&feet&&near(-37,10,9);
      const destX=alarm>.05?-37:hare.food?.x??(trust?feet!.x+1:-35.5);
      const destZ=alarm>.05?10:hare.food?.z??(trust?feet!.z+1:11.3);
      const dx=destX-hare.x,dz=destZ-hare.z,d=Math.hypot(dx,dz);
      const stride=Math.min(1,dt*(alarm>.05?5:2)/Math.max(.01,d));
      hare.x+=dx*stride;hare.z+=dz*stride;hare.seen=cues!.time;
      const hop=reducedMotion?0:Math.min(1,d)*.17*Math.abs(Math.sin(10*t));
      instance(this.animals,hare.x,this.terrain.heightAt(hare.x,hare.z)+hop,hare.z,1,1,1,Math.atan2(-dx,-dz));
    }
    if(animals && detail)for(const h of this.field) {
      if(!near(h.x,h.z,36))continue;
      const u=t+h.seed;
      const close=feet?Math.max(0,1-Math.hypot(feet.x-h.x,feet.z-h.z)/5):0;
      const alarm=reducedMotion?0:Math.max(close,cues?.alarm(h.x,h.z)??0);
      if(h.kind==='fish' && this.fish.count<24) {
        const a=(u%6)/6,x=h.x+Math.sin(u)*1.48,z=h.z+Math.cos(u)*.53;
        if(this.terrain.heightAt(x,z)<-.49)
          instance(this.fish,x,-.16+Math.max(0,1-((a-.5)*13)**2)*.32,z,1,1,1,u-Math.PI/2);
      }else if(h.kind==='hare' && this.animals.count<16 && night<.75) {
        const hop=Math.max(alarm*.72,Math.sin(u*1.04)-.52);
        const z=h.z+Math.cos(u*1.04)*1.4;
        const x=h.x+alarm*3*(h.seed>9?1:-1);
        if(this.terrain.heightAt(x,z)>.1)
          instance(this.animals,x,this.terrain.heightAt(x,z)+hop*Math.abs(Math.sin(u*8))*.46,z,1,1,1,alarm>.1?(h.seed>9?-1.57:1.57):Math.sin(u*1.04)>0?.2:3.2);
      }else if(h.kind==='butterfly' && this.flutter.count<Math.min(120,120*density) && wind<1.9 && MAP.season!=='Winter') {
        const x=h.x+(1+alarm)*Math.sin(.84*u),z=h.z+(1+alarm)*Math.cos(.78*u),y=h.y+.8+alarm*1.6+.26*Math.sin(2.8*u);
        if(night<.6){
          if(MAP.season==='Autumn')continue;
          for(const s of [-1,1])instance(this.flutter,x+.035*s,y,z,.087,.018,.081,0,s*(.64+Math.sin(23*u)*.91),h.seed>8?0xe69b32:0xf9dfb2);
        }else if(this.motes.count<72){
          // Small colonies answer one another in waves. Leave space for
          // every campfire spark and lamp, even in the busiest settlements.
          const cluster=reducedMotion?1:Math.ceil(4*density);
          const fade=Math.min(1,(night-.6)*5,Math.max(0,(36-Math.hypot(x-eye.x,z-eye.z))*.14));
          for(let i=0;i<cluster && this.motes.count<72;i++){
            const a=u*.79+i*2.4;
            const pulse=reducedMotion?.5:.5+.5*Math.sin(u*2.1-i*.73);
            const size=(.014+.037*pulse*pulse)*fade;
            const px=x+Math.sin(a)*i*.51, py=y+.33*Math.sin(a*1.6), pz=z+Math.cos(a*.71)*i*.47;
            instance(this.motes,px,py,pz,size,size,size);
            if(this.glow.count<FIREFLY_HALOS && size>.018){
              matrix.compose(position.set(px,py,pz),camera.quaternion,scale.setScalar(size*13));
              this.glow.setMatrixAt(this.glow.count++,matrix);
            }
          }
        }
      }
    }
    // Falling petals under wisteria, rising pinpoints beneath the figs.
    // Share the existing butterfly pool, after the animals have their slots.
    if(detail && !reducedMotion)for(const tree of this.flowering){
      if(!near(tree.x,tree.z,32))continue;
      const {x,y,z,fig}=tree, seed=x*.47+z*.62;
      const fade=Math.min(1,(32-Math.hypot(x-eye.x,z-eye.z))*.14);
      const tint=fig?0x6affe2:night>.56?0xc28bea:0xffc4f7;
      for(let i=0;i<24*density && this.flutter.count<120;i++){
        const a=seed+i*2.4, phase=t*(.83+.19*(i%4))+a;
        const cycle=t*(.091+.004*(i%6))+a*.57, k=cycle-Math.floor(cycle);
        const r=(fig?5.3:3.6)*(.54+.18*(i%4));
        const px=x+Math.cos(a)*r+Math.sin(phase)*.49+k*wind*1.7;
        const py=y+.42+(fig?k*10:(1-k)*7.1)*tree.scale;
        const pz=z+Math.sin(a)*r+Math.cos(phase*.7)*.56;
        const w=fade*(fig?.076:.134)*Math.min(1,k*7,(1-k)*7);
        instance(this.flutter,px,py,pz,w,w*(fig?.81:.24),w*.71,phase,phase*1.7,tint);
      }
    }
    if(detail && !reducedMotion && this.canopies.size && night<.94)this.fallLeaves(eye,density,wind*(1+.65*LOOK.gust.value),night);
    const haloLimit=this.glow.count+LAMP_HALOS;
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
      if(this.glow.count>=haloLimit)continue;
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

  // Only the nine cells around the player can contribute. Fade at both
  // ends of each leaf's tumble, so a gust can carry it away from its tree.
  private fallLeaves(eye:THREE.Vector3,density:number,wind:number,night:number) {
    const ix=Math.floor(eye.x/LEAF_RANGE),iz=Math.floor(eye.z/LEAF_RANGE);
    const limit=Math.min(120,this.flutter.count+Math.ceil((this.autumn?64:32)*density));
    const count=Math.ceil((this.autumn?5:2)*density);
    for(let x=ix-1;x<=ix+1;x++)for(let z=iz-1;z<=iz+1;z++){
      const bin=this.canopies.get(leafCell(x,z));
      if(!bin)continue;
      for(const tree of bin){
        const d2=(tree.x-eye.x)**2+(tree.z-eye.z)**2+(tree.y+.5*tree.height-eye.y)**2;
        if(d2>=LEAF_RANGE**2)continue;
        const fade=Math.min(1,(LEAF_RANGE-Math.sqrt(d2))*.2,(.94-night)*1.5);
        for(let i=0;i<count;i++){
          if(this.flutter.count>=limit)return;
          const a=tree.x*.61+tree.z*.17+i*2.4;
          const cycle=this.t*(.106+.013*(i%3))+a*.49, k=cycle-Math.floor(cycle);
          const phase=this.t*(1.86+.24*i)+a;
          const px=tree.x+Math.cos(a)*tree.radius+Math.sin(phase)*.61+k*wind*2.34;
          const pz=tree.z+Math.sin(a)*tree.radius+Math.cos(phase*.64)*.77;
          const py=tree.y+.24+(1-k)*tree.height+.13*Math.sin(phase*2);
          const w=.155*fade*Math.min(1,k*8,(1-k)*6);
          instance(this.flutter,px,py,pz,w,w*.13,w*.59,phase,.91*Math.sin(phase*1.2),i%2?tree.light:tree.dark);
        }
      }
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
    this.rays.dispose();
  }
}
const _source=new THREE.Vector3();
