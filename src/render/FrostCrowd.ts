import * as T from 'three/webgpu';
import { smoothstep, yawTo } from '../core/math';
import { frostCitizens, type CrowdPose, type FrostCitizen, type Occupation } from '../sim/FrostCrowd';
import { frostFlight } from '../sim/FrostFlight';
import { survivorFright } from '../sim/FrostSurvivors';
import type { Breach } from '../sim/FrostBreach';
import type { Match } from '../sim/Match';
import { sharedMat } from '../world/Geo';
import { FIGURE } from './creatures/Figure';
import type { CharacterId } from './creatures/Fox';
import { CHARACTERS } from './creatures/Species';
import { crowdCoat,crowdDistant,crowdHead,crowdLimb,crowdProp,crowdShadow,crowdTrim } from './FrostCrowdArt';
import { rescueLight } from './FrostRescueArt';
import { frostRescues } from '../sim/FrostRescue';

type Pool=T.InstancedMesh;
const sides=[-1,1];
const pi=Math.PI;
const bend=(a:number,b:number,d:number)=>Math.acos(Math.min(1,Math.max(-1,(a*a+d*d-b*b)/(2*a*d))));
const maxNear=48;
const names=new Set(frostCitizens.map(p=>p.species));
const passengers=frostRescues.map<FrostCitizen>(q=>({
  ...q,job:'guide',yaw:Math.PI,phase:q.district==='outer'?.41:q.district==='hollow'?.65:.29,
  species:q.district==='outer'?'rabbit':q.district==='hollow'?'badger':'fox',
  coat:0xffb62e,size:q.district==='hollow'?1.12:1.055,
}));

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
  private readonly packs=new Map<CharacterId,number>();
  private readonly signal:number;
  private readonly wick=new T.Vector3();
  lamp?:T.Vector3;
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
    this.signal=add(rescueLight());
    for(const p of passengers)this.packs.set(p.species,add(crowdTrim(p.species,true)));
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
  private pose(person:FrostCitizen,p:CrowdPose,t:number,range:number,passenger=false){
    const {species,job,phase,size,coat}=person,f=FIGURE[species],q=phase*pi*2;
    const {pace,huddle,attention,lookUp,alarm}=p;
    const {base,chest}=this,clock=t*(.81+.41*phase);
    const run=p.flight==='running'?pace:0,hide=p.flight==='hiding';
    const reach=f.thigh+f.shin,stride=reach*(1.52+1.19*run),cycle=p.distance/(stride*size);
    const beat=cycle*2*pi,swing=Math.cos(beat)*pace,sway=Math.sin(beat)*pace;
    const stance=person.survivor?.stance??(person.contact?'watch':
      job==='patient'?'crouch':phase<.28?'listen':phase<.63?'shiver':'watch');
    // Watchers glance sharply towards the entrance. A different pulse
    // catches each survivor's breath, even on a shared alarm.
    const breath=Math.sin(q+t*f.breath*(1.31+.41*alarm));
    const check=Math.tanh(3.4*Math.sin(q+clock*.83));
    const gaze=.7*check+.3*Math.sin(q+clock*1.71);
    const startle=Math.max(0,Math.sin(clock*1.26+q))**16;
    const shiver=Math.sin(clock*24+q)*Math.max(.05,Math.cos(q+clock*2.52));
    const guard=stance==='watch'||stance==='listen';
    const crouch=stance==='crouch';
    const cover=hide?.27+huddle*(.97+.08*breath):Math.max(alarm,.69*huddle,(crouch?.92:stance==='embrace'?.52:
      stance==='shiver'?.39:person.survivor?.29:.19)+startle*.18)*(1-.54*pace-.32*run);
    const tremor=shiver*(.019*Number(stance==='shiver')+.013*cover+.012*alarm);
    const drink=job==='visitor'||job==='cook'||job==='patient';
    const busy=job==='medic'||job==='cook'||job==='vendor'||job==='porter';
    const work=busy&&!p.breakTime?(1-pace)*(.5+.5*Math.sin(clock*2.58+q))*(1-alarm):0;
    const reading=job==='reader';
    const h=reach*(.973-.062*pace-.031*swing*swing-.399*cover+.061*run*Math.sin(2*beat));
    const width=f.shoulder/.25;
    const yaw=.135*gaze*(1-attention)-.086*swing;
    const lean=-.119*pace-.384*cover-.046*work-.058*Number(reading)-.23*run;
    chest.position.set(.023*sway+tremor*.35,h+.009*breath+tremor*.17,0);
    chest.rotation.set(lean,yaw,.044*sway+.023*gaze+tremor,'YXZ');
    chest.updateMatrix();
    chest.matrix.premultiply(base.matrix);
    this.part(this.coat,chest,0,0,0,0,0,0,width,f.torso,1,coat);
    this.part((passenger?this.packs:this.trim).get(species)!,chest,0,0,0,0,0,0,width,f.torso,1);
    const face=(range<15?this.portraits:this.heads).get(species)!;
    const neck=(CHARACTERS[species]?.headY??.521)*f.torso;
    this.part(face,chest,0,neck,-.011,
      .31*lookUp-.18*Number(reading)*(1-attention)-.081*work+.04*breath+.37*attention*cover-.13*startle,
      (guard?.54:.29)*gaze*(1-.94*attention)+.14*swing+.43*run*startle,.05*breath+tremor-.119*Number(stance==='listen'),1.08,1.08,1.08);
    this.part(this.shadow,base,0,.041,0,0,0,0,1.06,1,1.26);
    for(const s of sides){
      // Hold the foot against the ground through the loaded part of the
      // stride. Solve thigh and shin angles from the lifted ankle target.
      const contact=.51-.158*run;
      const u=(cycle+(s<0?.5:0))%1,air=Math.max(0,(u-contact)/(1-contact));
      const dz=(u-contact*.5-smoothstep(0,1,air))*stride*pace;
      const dy=h-(.103+.251*run)*Math.sin(pi*air)*pace;
      const length=Math.hypot(dy,dz),angle=Math.atan2(-dz,dy);
      const thigh=angle+bend(f.thigh,f.shin,length);
      const shin=angle-bend(f.shin,f.thigh,length);
      const hip=s*f.hip;
      this.part(this.trousers,base,hip,h,0,thigh,0,0,width,f.thigh/.42,1);
      this.part(this.boot,base,hip,h-f.thigh*Math.cos(thigh),-f.thigh*Math.sin(thigh),shin,0,0,width,f.shin/.42,1);

      const carrying=s===1,reach=swing*s*.37;
      let upper=.22+reach,lower=1.06+reach,spread=.077,inward=-.16;
      if(job==='bundle'||drink||reading){
        // Both hands close on a keepsake, ration cup or register.
        upper=.26+.064*s+.06*breath;lower=1.91+.19*cover+.061*breath;
        inward=job==='bundle'?-.47:reading?-.52:-.77;
        spread=.012;
      }else if(carrying){
        if(job==='guide'||job==='radio'){
          upper=.12;lower=(job==='radio'?2.41:1.05)+.14*gaze+.31*cover;
          inward=job==='radio'?-.32:-.12;
        }else{
          upper=-.11+.14*reach;lower=.43+.16*reach+.12*work+.81*cover;
          spread=.27;inward=.03;
        }
      }else if(stance==='watch'||stance==='listen'){
        upper=.34+.53*startle;lower=2.17+startle*.61;
        spread=.092;inward=-.52;
      }else{
        upper=.34+.21*work;lower=2.12+.17*work;inward=-.84;
      }
      // Raise the free elbow over the ear during nearby fighting.
      if(run){
        // Drive the free arm opposite the planted leg. Keep the other
        // hand close to the chest so people hang onto what they carried.
        if(!carrying&&job!=='bundle'){
          upper=-.22+s*.83*swing;lower=1.21+s*.86*swing;
          inward=-.21;spread=.25;
        }else{
          upper+=s*.17*swing;
          lower+=s*.25*swing;
        }
      }else if(!carrying){
        const shelter=Math.max(alarm,crouch?.59+.19*breath:0);
        upper+=(1.28-upper)*shelter;
        lower+=(3.38-lower)*shelter;
        if(passenger&&hide){
          upper+=.31+.031*breath;
          lower+=.34;
        }
        inward*=1-shelter;
        spread+=(.31-spread)*shelter;
        upper+=tremor;
      }
      if(passenger&&carrying){
        // Hold the signal clear of raised knees. A shorter arc on the
        // running arm keeps the weight of the lamp below the wrist.
        upper=.46+.37*cover+.23*swing;
        lower=1.35+.82*cover+.26*swing+.072*breath;
        spread=.41;inward=.22;
      }
      const shoulder=.47*f.torso;
      const elbowX=s*(f.shoulder+Math.sin(spread)*f.arm*Math.cos(upper));
      const elbowY=shoulder-Math.cos(spread)*f.arm*Math.cos(upper);
      const elbowZ=-f.arm*Math.sin(upper);
      this.part(this.sleeve,chest,s*f.shoulder,shoulder,0,upper,0,s*spread,1,f.arm/.276,1,coat);
      this.part(this.hand,chest,elbowX,elbowY,elbowZ,lower,-s*inward,0,1,f.fore/.31,1);
      if(carrying&&(range<32||passenger)){
        const x=elbowX+Math.sin(lower)*f.fore*Math.sin(inward);
        const y=elbowY-Math.cos(lower)*f.fore;
        const z=elbowZ-Math.sin(lower)*f.fore*Math.cos(inward);
        if(passenger){
          this.part(this.signal,chest,x,y,z,-lean+.141*swing,0,.066*sway);
          this.lamp=this.wick.set(0,-.282,0).applyMatrix4(this.local.matrix);
        }else if(job==='bundle')this.part(this.held.get(job)!,chest,0,.252,-.294,-.19,0,tremor);
        else this.part(this.held.get(job)!,chest,x,y,z,-lean+.055*swing);
      }
    }
  }
  /** Give the passenger the first slot in the existing crowd batches, so
   * even a busy evacuation cannot demote them to a distant silhouette. */
  private passenger(t:number,eye:{x:number;y:number;z:number}){
    this.lamp=undefined;
    const e=this.m.frostfall?.escort;
    if(!e)return;
    const {x,y,z}=e.pos;
    // On a tight turn the follower can pass through the shoulder camera.
    // Clip only at the lens, keeping their feet on the recorded trail.
    const clearance=Math.max(0,eye.y-y-1.72,y-eye.y);
    if(e.following&&Math.hypot(eye.x-x,eye.z-z,clearance)<.68)return;
    const d=Math.hypot(eye.x-x,eye.y-y,eye.z-z);
    this.bounds.center.set(x,y+.95,z);
    if(d>49||this.camera&&!this.frustum.intersectsSphere(this.bounds))return;
    const who=passengers.find(p=>p.id===e.rescue.id);
    if(!who)return;
    const hide=e.phase==='hiding',fear=e.phase==='frightened';
    const player=this.m.player.pos;
    const pace=Math.min(1,e.speed/2.6);
    const yaw=hide?(e.distance<5?yawTo(player.x-x,player.z-z):-2.91):e.yaw;
    this.base.position.set(x,y+.054,z);this.base.rotation.set(0,yaw,0);
    this.base.scale.setScalar(who.size);this.base.updateMatrix();
    this.pose(who,{x,y,z,yaw,distance:e.stride,pace,alarm:fear?1:hide?.85:.21,
      huddle:hide?.84:fear?.92:0,lookUp:hide?.33:.16,
      attention:(1-pace)*(hide?.69:.56),breakTime:false,
      flight:hide||fear?'hiding':pace>.44?'running':undefined},t,d,true);
    this.visible++;
  }
  draw(motion:boolean,breach?:Breach){
    const {m,camera}=this,city=m.frostfall!.city,player=m.player.pos;
    const flight=frostFlight(m);
    flight.update(breach);
    const t=city.clock,eye=camera?.position??player;
    for(const pool of this.pools)pool.count=0;
    const previous=this.used;this.used=0;
    this.visible=0;
    if(camera){
      camera.updateMatrixWorld();
      this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      this.frustum.setFromProjectionMatrix(this.projection,camera.coordinateSystem,camera.reversedDepth);
    }
    this.passenger(motion?t:0,eye);
    for(const who of frostCitizens){
      // Walls and floors hide interior figures beyond the closest block.
      const fleeing=flight.state(who.id);
      if(who.survivor&&(Math.abs(eye.y-who.y-1)>4.3||
        !fleeing&&(eye.x-who.x)**2+(eye.z-who.z)**2>31**2))continue;
      // Cull whole routes before solving the walking cycle. A paused photo
      // survey may move the camera far from the player or down to a platform.
      const span=who.to?Math.abs(who.to.x-who.x)+Math.abs(who.to.z-who.z):0;
      if(!fleeing&&(Math.abs(eye.x-who.x)>95+span||Math.abs(eye.z-who.z)>95+span))continue;
      const p=flight.pose(who);
      if(!fleeing&&who.to&&m.col&&Math.abs(p.y-player.y)<1.35&&Math.hypot(p.x-player.x,p.z-player.z)<2.55){
        m.col.resolveCharacter(p,.34,p.y,1.73);
      }
      const d=Math.hypot(eye.x-p.x,eye.y-p.y,eye.z-p.z);
      if(d>94)continue;
      this.bounds.center.set(p.x,p.y+.95,p.z);
      if(camera&&!this.frustum.intersectsSphere(this.bounds))continue;
      if(d<43)p.alarm=Math.max(p.alarm,survivorFright(m,p,breach));
      this.visible++;
      const {base}=this;
      const far=d>43||this.coat.count>=maxNear;
      const step=motion&&far?(fleeing?.057:.028)*Math.sin(p.distance*8)*p.pace:0;
      const ground=p.y<6?.053:.034;
      base.position.set(p.x,p.y+ground+step,p.z);
      base.rotation.set(0,p.yaw,0);
      base.scale.setScalar(who.size);
      base.updateMatrix();
      if(far){
        const f=FIGURE[who.species];
        this.part(this.distant,base,0,0,0,fleeing==='running'?-.19:0,0,0,
          f.shoulder/.25,f.torso*(fleeing==='hiding'?.61:1),1,who.coat);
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
