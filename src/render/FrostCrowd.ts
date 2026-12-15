import * as T from 'three/webgpu';
import { smoothstep } from '../core/math';
import { crowdPose, frostCitizens, type CrowdPose, type FrostCitizen, type Occupation } from '../sim/FrostCrowd';
import type { Match } from '../sim/Match';
import { sharedMat } from '../world/Geo';
import { FIGURE } from './creatures/Figure';
import type { CharacterId } from './creatures/Fox';
import { CHARACTERS } from './creatures/Species';
import { crowdCoat,crowdDistant,crowdHead,crowdLimb,crowdProp,crowdShadow,crowdTrim } from './FrostCrowdArt';

type Pool=T.InstancedMesh;
const sides=[-1,1];
const pi=Math.PI;
const bend=(a:number,b:number,d:number)=>Math.acos(Math.min(1,Math.max(-1,(a*a+d*d-b*b)/(2*a*d))));
const maxNear=48;
const names=new Set(frostCitizens.map(p=>p.species));

/** Instance one skeleton segment across all the residents in view. There
 * are no per-resident scene nodes or animation mixers. The detailed heads
 * and job props leave the draw list before the distant street silhouettes. */
export class FrostCrowd {
  private readonly group=new T.Group();
  private readonly pools:Pool[]=[];
  private readonly base=new T.Object3D();
  private readonly local=new T.Object3D();
  private readonly chest=new T.Object3D();
  private readonly dye=new T.Color();
  private readonly frustum=new T.Frustum();
  private readonly projection=new T.Matrix4();
  private readonly bounds=new T.Sphere(new T.Vector3(),1.53);
  private readonly shadows=new T.MeshBasicMaterial({
    color:0x221828,transparent:true,opacity:.85,vertexColors:true,depthWrite:false,
  });
  private readonly shadow=this.batch('Footfall',crowdShadow(),maxNear,this.shadows);
  private readonly coat=this.batch('Greatcoats',crowdCoat());
  private readonly sleeve=this.batch('Sleeves',crowdLimb('sleeve'),maxNear*2);
  private readonly hand=this.batch('Mittens',crowdLimb('mitt'),maxNear*2);
  private readonly trousers=this.batch('Trousers',crowdLimb('pants'),maxNear*2);
  private readonly boot=this.batch('Boots',crowdLimb('boot'),maxNear*2);
  private readonly distant=this.batch('Passersby',crowdDistant(),frostCitizens.length);
  private readonly heads=new Map<CharacterId,number>();
  private readonly portraits=new Map<CharacterId,number>();
  private readonly trim=new Map<CharacterId,number>();
  private readonly held=new Map<Occupation,number>();
  private readonly details:T.BatchedMesh;
  private readonly slots:number[]=[];
  private used=0;
  visible=0;
  constructor(root:T.Group,private readonly m:Match,private readonly camera?:T.Camera){
    this.group.name='Frostfall · street life';
    this.shadow.renderOrder=8;
    // A single multi-draw page for the diverse parts. One geometry copy
    // per species or job, independent of how many people are on street.
    const parts:T.BufferGeometry[]=[];
    const add=(g:T.BufferGeometry)=>parts.push(g)-1;
    for(const id of names){
      this.heads.set(id,add(crowdHead(id,false)));
      this.portraits.set(id,add(crowdHead(id,true)));
      this.trim.set(id,add(crowdTrim(id)));
    }
    for(const job of new Set(frostCitizens.map(p=>p.job))){
      this.held.set(job,add(crowdProp(job)));
    }
    const vertices=parts.reduce((n,g)=>n+g.getAttribute('position').count,0);
    const batch=this.details=new T.BatchedMesh(maxNear*3,vertices,0,sharedMat);
    batch.name='Residents · faces, winter wear and parcels';
    batch.sortObjects=false;batch.frustumCulled=false;batch.perObjectFrustumCulled=false;
    batch.visible=false;
    for(const geo of parts){batch.addGeometry(geo);geo.dispose();}
    this.group.add(batch);
    root.add(this.group);
  }
  private batch(label:string,geometry:T.BufferGeometry,capacity=maxNear,material:T.Material=sharedMat){
    const pool=new T.InstancedMesh(geometry,material,capacity);
    pool.instanceMatrix.setUsage(T.DynamicDrawUsage);
    pool.frustumCulled=false;pool.count=0;pool.visible=false;
    pool.name='Residents · '+label;
    this.group.add(pool);this.pools.push(pool);
    return pool;
  }
  private part(pool:Pool|number,parent:T.Object3D,x:number,y:number,z:number,pitch=0,yaw=0,roll=0,
    w=1,h=1,d=1,color?:number){
    const {local}=this;
    local.position.set(x,y,z);
    local.rotation.set(pitch,yaw,roll,'YXZ');
    local.scale.set(w,h,d);
    local.updateMatrix();
    if(typeof pool==='number'){
      const slot=this.used++;
      if(slot>=this.slots.length){
        this.details.addInstance(pool);this.slots.push(pool);
      }else{
        if(this.slots[slot]!==pool){
          this.details.setGeometryIdAt(slot,pool);this.slots[slot]=pool;
        }
        this.details.setVisibleAt(slot,true);
      }
      this.details.setMatrixAt(slot,local.matrix.premultiply(parent.matrix));
      return;
    }
    const slot=pool.count++;
    pool.setMatrixAt(slot,local.matrix.premultiply(parent.matrix));
    if(color!==undefined)pool.setColorAt(slot,this.dye.setHex(color));
  }
  private pose(person:FrostCitizen,p:CrowdPose,t:number,range:number){
    const {species,job,phase,size,coat}=person,f=FIGURE[species],q=phase*pi*2;
    const {pace,huddle,attention,lookUp}=p;
    const {base,chest}=this,clock=t*(.81+.41*phase);
    const reach=f.thigh+f.shin,stride=reach*1.52,cycle=p.distance/(stride*size);
    const beat=cycle*2*pi,swing=Math.cos(beat)*pace,sway=Math.sin(beat)*pace;
    const breath=Math.sin(q+t*f.breath),gaze=Math.sin(q+clock*.83);
    const greeting=attention*Math.max(0,Math.cos(t*1.6+q))**2;
    const drink=job==='visitor'||job==='cook'||job==='patient';
    const sip=drink?Math.max(0,Math.sin(q+clock*.9))**4:0;
    const busy=job==='medic'||job==='cook'||job==='vendor'||job==='porter';
    const work=busy&&!p.breakTime?(1-pace)*(.5+.5*Math.sin(clock*2.58+q)):0;
    const reading=job==='reader';
    const h=reach*(.973-.064*pace-.033*swing*swing-.12*huddle);
    const width=f.shoulder/.25;
    const yaw=.059*gaze*(1-attention)-.086*swing;
    const lean=-.05*pace-.19*huddle-.061*work-.066*Number(reading);
    chest.position.set(.023*sway,h+.006*breath,0);
    chest.rotation.set(lean,yaw,.044*sway+.012*gaze,'YXZ');
    chest.updateMatrix();
    chest.matrix.premultiply(base.matrix);
    this.part(this.coat,chest,0,0,0,0,0,0,width,f.torso,1,coat);
    this.part(this.trim.get(species)!,chest,0,0,0,0,0,0,width,f.torso,1);
    const face=(range<15?this.portraits:this.heads).get(species)!;
    const neck=(CHARACTERS[species]?.headY??.521)*f.torso;
    this.part(face,chest,0,neck,-.011,
      .31*lookUp-.21*Number(reading)-.112*work+.13*sip+.045*breath,
      .29*gaze*(1-attention)+.14*swing,.061*Math.sin(t*1.09+q),1.08,1.08,1.08);
    this.part(this.shadow,base,0,.041,0,0,0,0,1.06,1,1.26);
    for(const s of sides){
      // Hold the foot against the ground through the loaded part of the
      // stride. Solve thigh and shin angles from the lifted ankle target.
      const u=(cycle+(s<0?.5:0))%1,air=Math.max(0,(u-.51)/.49);
      const dz=(u-.255-smoothstep(0,1,air))*stride*pace;
      const dy=h-.103*Math.sin(pi*air)*pace;
      const length=Math.hypot(dy,dz),angle=Math.atan2(-dz,dy);
      const thigh=angle+bend(f.thigh,f.shin,length);
      const shin=angle-bend(f.shin,f.thigh,length);
      const hip=s*f.hip;
      this.part(this.trousers,base,hip,h,0,thigh,0,0,width,f.thigh/.42,1);
      this.part(this.boot,base,hip,h-f.thigh*Math.cos(thigh),-f.thigh*Math.sin(thigh),shin,0,0,width,f.shin/.42,1);

      const carrying=s===1,reach=swing*s*.37;
      let upper=-.184+reach,lower=.22+reach,spread=.157;
      if(carrying){
        if(drink){upper=.06+.46*sip;lower=1.17+1.4*sip;spread=.03;}
        else if(reading){upper=.49;lower=1.67;spread=.026;}
        else if(job==='guide'){upper=.11;lower=.91+.16*gaze;}
        else{upper=-.11+.14*reach;lower=.21+.16*reach+.12*work;spread=.23;}
      }else if(reading){
        upper=.26;lower=1.87;spread=.03;
      }else{
        upper+=.41*work+.3*huddle+greeting*1.02;
        lower+=.98*work+1.51*huddle+greeting*2.36;
        spread+=greeting*(.51+.2*Math.sin(t*6+q));
      }
      const shoulder=.47*f.torso;
      const elbowX=s*(f.shoulder+Math.sin(spread)*f.arm*Math.cos(upper));
      const elbowY=shoulder-Math.cos(spread)*f.arm*Math.cos(upper);
      const elbowZ=-f.arm*Math.sin(upper);
      this.part(this.sleeve,chest,s*f.shoulder,shoulder,0,upper,0,s*spread,1,f.arm/.276,1,coat);
      const inward=carrying&&drink?-.18:reading?-.26:.012;
      this.part(this.hand,chest,elbowX,elbowY,elbowZ,lower,-s*inward,0,1,f.fore/.31,1);
      if(carrying&&range<32){
        const x=elbowX+Math.sin(lower)*f.fore*Math.sin(inward);
        const y=elbowY-Math.cos(lower)*f.fore;
        const z=elbowZ-Math.sin(lower)*f.fore*Math.cos(inward);
        this.part(this.held.get(job)!,chest,x,y,z,drink?-.28*sip:-lean+.055*swing);
      }
    }
  }
  draw(motion:boolean){
    const {m,camera}=this,city=m.frostfall!.city,player=m.player.pos;
    const t=city.clock,eye=camera?.position??player;
    for(const pool of this.pools)pool.count=0;
    const previous=this.used;this.used=0;
    this.visible=0;
    if(camera){
      camera.updateMatrixWorld();
      this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      this.frustum.setFromProjectionMatrix(this.projection,camera.coordinateSystem,camera.reversedDepth);
    }
    for(const who of frostCitizens){
      // Cull whole routes before solving the walking cycle. A paused photo
      // survey may move the camera far from the player or down to a platform.
      const span=who.to?Math.abs(who.to.x-who.x)+Math.abs(who.to.z-who.z):0;
      if(Math.abs(eye.x-who.x)>95+span||Math.abs(eye.z-who.z)>95+span)continue;
      const p=crowdPose(who,t,city.active,player);
      if(who.to&&m.col&&Math.abs(p.y-player.y)<1.35&&Math.hypot(p.x-player.x,p.z-player.z)<2.55){
        m.col.resolveCharacter(p,.34,p.y,1.73);
      }
      const d=Math.hypot(eye.x-p.x,eye.y-p.y,eye.z-p.z);
      if(d>94)continue;
      this.bounds.center.set(p.x,p.y+.95,p.z);
      if(camera&&!this.frustum.intersectsSphere(this.bounds))continue;
      this.visible++;
      const {base}=this;
      const far=d>43||this.coat.count>=maxNear;
      const step=motion&&far?.028*Math.sin(p.distance*8)*p.pace:0;
      const ground=p.y<6?.053:.034;
      base.position.set(p.x,p.y+ground+step,p.z);
      base.rotation.set(0,p.yaw,0);
      base.scale.setScalar(who.size);
      base.updateMatrix();
      if(far){
        const f=FIGURE[who.species];
        this.part(this.distant,base,0,0,0,0,0,0,f.shoulder/.25,f.torso,1,who.coat);
      }else this.pose(who,p,motion?t:0,d);
    }
    for(let i=this.used;i<previous;i++)this.details.setVisibleAt(i,false);
    this.details.visible=this.used>0;
    for(const pool of this.pools){
      pool.visible=pool.count>0;
      if(!pool.visible)continue;
      pool.instanceMatrix.needsUpdate=true;
      if(pool.instanceColor)pool.instanceColor.needsUpdate=true;
    }
  }
  dispose(){
    this.group.removeFromParent();
    this.details.dispose();
    for(const mesh of this.pools){mesh.dispose();mesh.geometry.dispose();}
    this.shadows.dispose();
  }
}
