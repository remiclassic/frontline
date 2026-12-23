import {ArenaCombatRig} from './ArenaCombat';
import { CarriedGear } from '../warcamp/CarriedGear';
import { equippedFinds } from '../core/CampDiscoveries';
import { sceneFrame } from '../core/Resolution';
import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import { hunterLook } from '../core/Hunts';
import { undeadLook } from '../core/HollowNight';
import { clamp, damp, dampAngle, lerp, mulberry32, smoothstep, yawTo } from '../core/math';
import type { MeleeControls } from '../player/MeleeControls';
import type { Fighter, MeleeEvent } from '../sim/Melee';
import type { Lists } from '../sim/Lists';
import { Soldier } from '../sim/Soldier';
import { CampRig } from '../warcamp/CampActor';
import { release } from '../world/Geo';
import { ActorBatch, ActorLayer } from './ActorBatch';
import { ArenaSteps } from './ArenaSteps';
import { makeSky } from './Look';
import { MeleeRig } from './MeleeRig';
import { TOURNEY_SEATS, TourneyGrounds } from './TourneyGrounds';

const up=new THREE.Vector3(0,1,0);
const heft={sabre:.56,longsword:.76,axe:.9,maul:1};

const ringSteps=24,glintSize=9+2*ringSteps;
const gold=new THREE.Color(0xffb338),ice=new THREE.Color(0x63dfff);

/** A brief, directional glint over the spray. The star and expanding
 * check ring share one draw, including during simultaneous contacts. */
class ContactGlints {
  private pool=Array.from({length:12},()=>({
    p:new THREE.Vector3(),direction:new THREE.Vector3(),life:0,size:0,ring:0,
  }));
  private next=0;
  private right=new THREE.Vector3();
  private vertical=new THREE.Vector3();
  private local=new THREE.Vector3();
  private xyz=new THREE.BufferAttribute(new Float32Array(this.pool.length*glintSize*3),3);
  private rgba=new THREE.BufferAttribute(new Float32Array(this.pool.length*glintSize*4),4);
  readonly mesh=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthTest:true,depthWrite:false,
    blending:THREE.AdditiveBlending,toneMapped:false,
  }));

  constructor(){
    const idx:number[]=[],g=this.mesh.geometry;
    for(let slot=0;slot<this.pool.length;slot++){
      const k=slot*glintSize;
      for(let i=0;i<8;i++)idx.push(k,k+1+i,k+1+(i+1)%8);
      for(let i=0;i<ringSteps;i++){
        const inner=k+9+2*i,next=k+9+2*((i+1)%ringSteps);
        idx.push(inner,inner+1,next,next,inner+1,next+1);
      }
    }
    g.setIndex(idx);
    g.setAttribute('position',this.xyz.setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color',this.rgba.setUsage(THREE.DynamicDrawUsage));
    this.mesh.name='Contact glints';
    this.mesh.frustumCulled=this.mesh.visible=false;
  }
  add(p:THREE.Vector3,source:Fighter,parry:boolean,shield:boolean,personal:boolean){
    const flash=this.pool[this.next++%this.pool.length];
    flash.p.copy(p);
    const slash=source.strike==='slash',overhead=source.strike==='overhead';
    const lateral=slash?-source.side:overhead?.12:.48;
    const vertical=slash?(source.combo===2?.33:-.33):overhead?-1:.53;
    const s=Math.sin(source.yaw),c=Math.cos(source.yaw);
    flash.direction.set(c*lateral,vertical,-s*lateral);
    flash.ring=parry?1:shield?.66:0;
    flash.life=1;
    flash.size=(parry?.396:shield?.315:.195+.09*heft[source.weapon])*(personal?1:.85);
  }
  update(dt:number,clear:boolean,camera:THREE.Camera){
    let count=0;
    for(const f of this.pool){
      if(f.life<=0)continue;
      f.life=clear?0:f.life-dt/(f.ring?.164:.118);
      if(f.life<=0)continue;
      // Project the swing onto the viewer's plane. Only the orientation
      // follows the camera, leaving the contact fixed in the ring.
      const dir=this.local.copy(f.direction).transformDirection(camera.matrixWorldInverse);
      const angle=Math.atan2(dir.y,dir.x), tint=f.ring===1?ice:gold;
      this.right.set(Math.cos(angle),Math.sin(angle),0).applyQuaternion(camera.quaternion);
      this.vertical.set(-Math.sin(angle),Math.cos(angle),0).applyQuaternion(camera.quaternion);
      const size=Math.min(f.size,f.p.distanceTo(camera.position)*.18);
      const fade=smoothstep(.04,.84,f.life),length=size*(.65+.35*fade);
      const width=length*(.025+.084*fade);
      let k=glintSize*count++;
      const put=(x:number,y:number,white:number,opacity:number)=>{
        const v=this.local.copy(f.p).addScaledVector(this.right,x).addScaledVector(this.vertical,y);
        this.xyz.setXYZ(k,v.x,v.y,v.z);
        this.rgba.setXYZW(k++,tint.r+(1-tint.r)*white,tint.g+(1-tint.g)*white,
          tint.b+(1-tint.b)*white,opacity);
      };
      put(0,0,1,fade);
      for(let i=0;i<4;i++){
        const x=i===0?1:i===2?-1:0,y=i===1?1:i===3?-1:0;
        const ray=length*(i%2?.58:i===0?1:.82);
        put(x*ray,y*ray,0,.06*fade);
        put((x-y)*width,(x+y)*width,.24,.87*fade);
      }
      const radius=size*(.25+.48*(1-f.life**3)),opacity=f.life*f.ring;
      for(let i=0;i<ringSteps;i++){
        const t=Math.PI*2*i/ringSteps,x=Math.cos(t),y=Math.sin(t);
        const inner=radius-size*.061*opacity;
        put(x*inner,y*inner,0,0);
        put(x*radius,y*radius,.35,opacity);
      }
    }
    this.mesh.visible=!!count;
    this.mesh.geometry.setDrawRange(0,count*(24+ringSteps*6));
    if(count)this.xyz.needsUpdate=this.rgba.needsUpdate=true;
  }
  dispose(){
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Short, gravity-driven flecks at the point of contact, all in one draw. */
class Sparks {
  private mesh=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),new THREE.MeshBasicMaterial(),96);
  private point=new THREE.Object3D();
  private rng=mulberry32(721);
  private particles=Array.from({length:96},()=>({p:new THREE.Vector3(),v:new THREE.Vector3(),life:0,c:new THREE.Color(),width:0}));
  private next=0;

  constructor(private scene:THREE.Scene){
    this.mesh.frustumCulled=false;
    this.mesh.count=0;
    scene.add(this.mesh);
  }
  add(e:MeleeEvent,source:Fighter,personal:boolean,at:THREE.Vector3){
    const hit=e.kind==='hit',parry=e.kind==='parry',crack=e.kind==='break';
    const weight=heft[source.weapon],sin=Math.sin(source.yaw),cos=Math.cos(source.yaw);
    const count=Math.round((parry?16:crack?14:hit?6:9)*(.45+.55*weight)*(personal?1:.72));
    for(let i=0;i<count;i++){
      const part=this.particles[this.next++%this.particles.length];
      // A check throws sparks back toward the swing. A clean touch
      // carries a much smaller, warmer spray through the contact.
      const sweep=source.strike==='slash'?source.side*(hit?-.76:.35):0;
      const side=sweep+this.rng()*1.45-.725;
      const forward=(this.rng()-.46)*.96+(hit?.3:-.22);
      const rise=source.strike==='overhead'&&hit?-.6:.04;
      part.p.copy(at);
      part.p.y+=(this.rng()-.5)*.106;
      part.v.set(cos*side-sin*forward,this.rng()+rise,-sin*side-cos*forward)
        .multiplyScalar((parry?3.6:crack?3.3:2.65)*(.6+weight*.4));
      part.life=(.113+this.rng()*.108)*(crack?1.22:1);
      part.width=(.006+.006*weight)*(personal?1:.81);
      part.c.setHex(parry?(i%2?0x8ee8ff:0xeafaff):hit||crack?(i%2?0xff9232:0xffcd6a):0xffedb7)
        .multiplyScalar(parry?2.42:1.78);
    }
  }
  update(dt:number,clear:boolean){
    const m=this.mesh,o=this.point;
    m.count=0;
    for(const s of this.particles){
      if(s.life<=0)continue;
      s.life=clear?0:s.life-dt;
      if(s.life<=0)continue;
      s.v.y-=8*dt;
      s.p.addScaledVector(s.v,dt);
      o.position.copy(s.p);
      o.scale.set(s.width,.027+s.v.length()*.015,s.width).multiplyScalar(Math.min(1,s.life*11));
      o.quaternion.setFromUnitVectors(up,o.up.copy(s.v).normalize());
      o.updateMatrix();
      m.setColorAt(m.count,s.c);
      m.setMatrixAt(m.count++,o.matrix);
    }
    m.visible=!!m.count;
    if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor!.needsUpdate=true;}
  }
  dispose(){
    this.scene.remove(this.mesh);
    this.mesh.dispose();this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

export class ArenaStage {
  readonly scene=new THREE.Scene();
  readonly camera=new THREE.PerspectiveCamera(58,1,.045,2600);
  private sun=new THREE.DirectionalLight(0xffe8c4,2.45);
  private sky=makeSky();
  private grounds=new TourneyGrounds();
  private layer=new ActorLayer();
  private batch:ActorBatch;
  private rigs:ArenaCombatRig[];
  private sparks=new Sparks(this.scene);
  private steps=new ArenaSteps();
  private glints=new ContactGlints();
  private impact=new THREE.Vector3();
  private viewer:CampRig;
  private guest:Soldier;
  private t=0;
  private cheer=0;
  private punch=0;
  private hitSide=1;
  private bank=0;
  private widen=0;
  private showcase=0;
  private framing=0;
  private separation=0;
  private lift=0;
  private spring=0;
  private centerBias=0;
  get featuring(){return !!this.feature?.execution;}
  private feature?:Fighter;
  private featureSide=1;
  private seatYaw=0;
  private seatPitch=.2;
  private seatChanged=true;
  private watching=false;
  private seat=0;
  gallery=false;
  first=false;

  private readonly finds=equippedFinds();
  private readonly gear=new Map<MeleeRig,CarriedGear>();
  constructor(private game:Game,private fighters:Fighter[]){
    const {scene,sky,sun}=this;
    scene.add(this.steps.mesh);
    scene.background=new THREE.Color(0xb0d5ea);
    scene.fog=new THREE.Fog(0xc8dce5,29,148);
    sun.position.set(-17,28,16);
    sun.castShadow=!!game.gr.q.shadow;
    if(sun.castShadow){
      const n=Math.min(2048,game.gr.q.shadow);
      sun.shadow.mapSize.set(n,n);
      Object.assign(sun.shadow.camera,{near:2,far:76,left:-18,right:18,top:18,bottom:-18});
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.bias=-.00032;
      sun.shadow.normalBias=.025;
    }
    const fill=new THREE.DirectionalLight(0xcbe0ff,.64);
    fill.position.set(4,6,-10);
    scene.add(sky,sun,sun.target,fill,new THREE.HemisphereLight(0xd9ecff,0x99816c,1.65),this.grounds.root,this.layer);
    scene.add(this.glints.mesh);
    this.rigs=fighters.map(f=>new ArenaCombatRig(f,f.id===0?game.choice.cls:undefined));
    for(const rig of this.rigs)this.layer.add(rig.root);
    this.batch=new ActorBatch(scene,this.layer,fighters.length,'camp');
    this.batch.adopt(this.layer);
    this.guest=new Soldier(72,'Guest',0,game.choice.cls);
    this.guest.state='alive';
    const {look,regalia}=game.career.data,skin=game.hollow?.skin;
    const outfit=hunterLook(look,undefined,regalia?.equipped,this.guest.cls);
    this.viewer=new CampRig(this.guest,skin?undeadLook(outfit,skin):outfit,true,true);
    this.viewer.root.visible=false;
    scene.add(this.viewer.root);
    this.viewer.atHome('sit');
    this.camera.rotation.order='YXZ';
  }

  get seatIndex(){return this.seat;}
  fighterRig(id:number){return this.rigs[id];}
  changeSeat(step:number){
    this.seat=(this.seat+step+TOURNEY_SEATS.length)%TOURNEY_SEATS.length;
    this.seatChanged=true;
  }
  contact(e:MeleeEvent,personal:boolean){
    this.rigs[e.source]?.events.push(e);
    if(!this.game.settings.data.reducedMotion)this.steps.contact(e,this.fighters);
    if(e.kind==='ko'){this.cheer=1;return;}
    if(e.kind==='evade'&&!this.game.settings.data.reducedMotion){
      const f=this.fighters[e.target];
      this.impact.set(e.x,1.06,e.z);
      this.glints.add(this.impact,f,true,false,personal);
      return;
    }
    if(e.kind!=='hit'&&e.kind!=='block'&&e.kind!=='break'&&e.kind!=='parry')return;
    if(!this.game.settings.data.reducedMotion){
      const attacker=this.fighters[e.source],defender=this.fighters[e.target];
      const guard=e.kind!=='hit',at=this.impact;
      const shield=guard&&defender.shield!=='none'?defender:attacker.bashing?attacker:null;
      // Freeze the point on the displayed surface before recoil moves
      // the hands away. An overhead catches the upper rim.
      if(shield){
        const high=attacker.strike==='overhead',kite=shield.shield==='kite';
        at.set(high?0:-attacker.side*(kite?.166:.117),high?(kite?.27:.209):.097,-.19);
        this.rigs[shield.id].shield.localToWorld(at);
      }else if(guard){
        this.rigs[defender.id].weapon.localToWorld(at.set(0,.348,0));
      }else if(attacker.execution)this.rigs[defender.id].joints.head.getWorldPosition(at).y-=.26;
      else at.set(e.x,attacker.strike==='overhead'?1.435:1.22,e.z);
      const force=ArenaCombatRig.impact(this.rigs[e.source],at,attacker);
      this.sparks.add(e,attacker,personal,at);
      this.glints.add(at,attacker,e.kind==='parry',!!shield,personal);
      if(personal){
        const amount=force*(e.kind==='block'?.38:e.kind==='hit'?.78:1)*(.4+.6*heft[attacker.weapon]);
        // Do not amplify simultaneous contacts into an unreadable shake.
        if(amount>=this.punch){this.punch=amount;this.hitSide=attacker.side;}
      }
    }
  }
  private poseViewer(dt:number,match:Lists){
    const q=TOURNEY_SEATS[this.seat], s=this.guest, v=this.viewer;
    const reduced=this.game.settings.data.reducedMotion;
    s.pos.set(q.x,q.y+.4,q.z);
    s.yaw=q.yaw;
    v.root.position.copy(s.pos);
    v.root.rotation.y=s.yaw;
    const floor=()=>q.y;
    v.update(s,{dt,t:this.t,move:0,lie:0,prone:0,crouch:0,kick:0,reviving:false,ground:floor});
    v.relax(s,this.t,dt,0,'sit',reduced,true,floor);
    let x=0,z=0,n=0;
    for(const f of match.fighters)if(f.hp>0){x+=match.poses[f.id].x;z+=match.poses[f.id].z;n++;}
    if(n){x/=n;z/=n;}
    const cam=this.camera;
    // Offset over one shoulder for a clear line past the player's ears.
    const lift=Math.max(0,-q.z)*.036;
    cam.position.set(q.x+(this.gallery?.16:1.27),q.y+(this.gallery?1.25:1.97+lift),q.z-(this.gallery?0:.63-.091*q.z));
    const yaw=yawTo(x-cam.position.x,z-cam.position.z);
    const pitch=Math.atan2(cam.position.y-1,Math.hypot(x-cam.position.x,z-cam.position.z));
    const instant=reduced||this.seatChanged||!this.watching;
    this.seatYaw=instant?yaw:dampAngle(this.seatYaw,yaw,2.5,dt);
    this.seatPitch=instant?pitch:damp(this.seatPitch,pitch,2.5,dt);
    cam.rotation.set(-this.seatPitch,this.seatYaw,0,'YXZ');
    cam.fov=clamp((this.gallery?49:68)/cam.aspect, this.gallery?29:42,82);
    this.seatChanged=false;
  }

  private frameExecution(match:Lists,seated:boolean,reduced:boolean){
    const cam=this.camera;
    // Zoom keeps the chosen seat. Cut to the open side of
    // one finishing pair and keep that pair through simultaneous KOs.
    if(!this.feature?.execution||!this.feature.hp||match.fighters[this.feature.id]!==this.feature)this.feature=undefined;
    const personal=match.player?.hp?match.player.execution:undefined;
    if((personal||seated&&!this.gallery)&&!reduced&&match.phase==='fight'){
      if(!this.feature||personal&&this.feature!==personal.source){
        this.feature=personal?.source??match.fighters.find(f=>f.execution?.source===f&&f.execution.frame<12);
        const pair=this.feature?.execution;
        if(pair){
          const c=Math.cos(pair.yaw),s=Math.sin(pair.yaw);
          const score=(side:number)=>{
            const x=pair.x+4*c*side,z=pair.z-4*s*side;
            let cost=Math.max(0,Math.abs(x)-9,Math.abs(z)-7)*5;
            for(const f of match.fighters){
              if(!f.hp||f===pair.source||f===pair.target)continue;
              const dx=f.x-pair.x,dz=f.z-pair.z;
              const depth=(dx*c-dz*s)*side;
              if(depth>0&&depth<4.6)cost+=Math.max(0,2-Math.abs(dx*s+dz*c+1));
            }
            return cost;
          };
          this.featureSide=score(1)<=score(-1)?1:-1;
        }
      }
      const e=this.feature?.execution;
      if(e){
        this.viewer.root.visible=false;
        const cx=(e.source.x+e.target.x)*.5,cz=(e.source.z+e.target.z)*.5;
        const c=Math.cos(e.yaw),s=Math.sin(e.yaw);
        const radius=cam.aspect<1?5.6:4.15;
        cam.position.set(cx+this.featureSide*c*radius,1.8,cz-this.featureSide*s*radius);
        cam.lookAt(cx,1.02,cz);
        cam.fov=cam.aspect<1?63:42;
        ArenaCombatRig.beat(cam,e,this.featureSide);
      }
    }else this.feature=undefined;
  }
  private follow(player:Fighter,controls:MeleeControls,at:Pick<Fighter,'x'|'z'|'progress'>,dt:number){
    const cam=this.camera,opts=this.game.settings.data;
    const yaw=controls.yaw, sin=Math.sin(yaw),cos=Math.cos(yaw);
    // Follow the pose through anticipation and release, without steering
    // the aim ray. A feint or stagger smoothly unwinds the previous roll.
    const amount=opts.reducedMotion?0:clamp(opts.shake,0,1)*(this.first?.52:1);
    const p=at.progress,weight=heft[player.weapon];
    const target=controls.focus&&controls.target?.hp?controls.target:null;
    const gap=target?Math.hypot(target.x-at.x,target.z-at.z):0;
    const dodge=player.phase==='dodge'?Math.sin(Math.PI*p):0;
    const beat=player.evadeWindow>0?-1:player.evadeCounter?1:0;
    this.spring=damp(this.spring,dodge*2.2+beat*2.9,15,dt);
    const load=player.phase==='windup'?smoothstep(.24,.98,p):0;
    const release=player.phase==='release'?Math.sin(Math.PI*p):0;
    const tilt=player.strike==='slash'?player.side*(load-.93*release):0;
    const drive=player.strike==='thrust'?1.38:1;
    this.bank=damp(this.bank,.012*tilt*weight,17,dt);
    this.widen=damp(this.widen,weight*(drive*release-.39*load),18,dt);
    const impact=this.punch*amount*.018;
    const roll=this.bank*amount+impact*this.hitSide*.39;
    if(this.first){
      cam.fov=clamp(opts.fov+amount*(this.widen+this.spring),68,94);
      cam.position.set(at.x,this.rigs[player.id].eyeHeight,at.z);
      cam.rotation.set(-controls.pitch+impact,yaw,roll,'YXZ');
    }else{
      // Open the sightline across the pair at close range. Frame the
      // bearing between both actors without steering the simulated aim.
      this.framing=damp(this.framing,target?1:0,9,dt);
      this.separation=damp(this.separation,target?1-smoothstep(1.8,5.4,gap):0,8,dt);
      const narrow=clamp(cam.aspect/1.06,.41,1);
      const side=Math.min(.6,cam.aspect*.43)+narrow*(.51*this.framing+1.035*this.separation);
      const pitch=controls.pitch+.145;
      const boom=Math.min(2.87,Math.sqrt(8.55-side*side))*Math.cos(pitch);
      const dx=sin*boom+cos*side,dz=cos*boom-sin*side;
      // Rise smoothly over passing teammates instead of switching shoulders
      // or losing sight of a close opponent in a crowded exchange.
      let crowd=0;
      if(target)for(const f of this.fighters){
        if(!f.hp||f===player||f===target)continue;
        const x=f.x-at.x,z=f.z-at.z;
        const u=(x*dx+z*dz)/(dx*dx+dz*dz);
        if(u<.08||u>1.12)continue;
        const lane=Math.hypot(x-u*dx,z-u*dz);
        crowd=Math.max(crowd,(1-smoothstep(.34,1.15,lane))*smoothstep(.04,.39,u));
      }
      this.lift=damp(this.lift,crowd*(opts.reducedMotion?.29:.72),crowd>this.lift?10:4,dt);
      const raise=this.lift+.1*this.separation+.32*(1-narrow);
      cam.position.set(at.x+dx,1.64+Math.sin(pitch)*2.68+raise,at.z+dz);
      cam.fov=clamp(opts.fov*.8+amount*(this.widen+this.spring)+11*(1-narrow)+2*this.separation,55,80);
      const centered=(Math.atan2(side,boom)+Math.atan2(side,boom+gap))*.5;
      const free=Math.atan2(side,boom+2.25);
      this.centerBias=damp(this.centerBias,target?centered-free:0,12,dt);
      const offset=lerp(free,free+this.centerBias,this.framing);
      cam.rotation.set(-pitch-.015+impact-Math.atan2(raise,3.86),yaw+offset,roll,'YXZ');
    }
  }
  draw(dt:number,match:Lists,controls:MeleeControls,preview:boolean,seated:boolean) {
    const reduced=this.game.settings.data.reducedMotion,cam=this.camera;
    // The rack and every new bout may reuse this stage with a new roster.
    this.fighters=match.fighters;
    this.t+=dt;
    const clear=preview||reduced||match.phase==='ready';
    if(clear||seated)this.punch=this.bank=this.widen=0;
    if(preview||seated)this.framing=this.separation=this.lift=this.spring=this.centerBias=0;
    else this.punch=damp(this.punch,0,17,dt);
    this.cheer=Math.max(0,this.cheer-dt*.72);
    this.grounds.update(reduced?0:this.t,reduced?0:this.cheer);
    this.sparks.update(dt,clear);
    cam.aspect=sceneFrame.aspect;
    cam.clearViewOffset();
    this.viewer.root.visible=seated&&!this.gallery;
    if(preview){
      const narrow=cam.aspect<1.07;
      // Leave room for the full overhead arc and for the return cut.
      // Pull out during anticipation, then settle as the hands come home.
      this.showcase=reduced?1:damp(this.showcase,match.player?.phase==='idle'?0:1,8,dt);
      cam.position.set(1.65,1.48,-3.4);
      cam.lookAt(.17,1.28+.087*this.showcase,0);
      cam.fov=narrow?79+8*this.showcase:47.5+6*this.showcase;
      cam.setViewOffset(sceneFrame.width,sceneFrame.height,narrow?0:-sceneFrame.width*.215,narrow?sceneFrame.height*.255:0,sceneFrame.width,sceneFrame.height);
    }else if(seated)this.poseViewer(dt,match);
    else this.follow(match.player!,controls,match.poses[match.player!.id],dt);
    if(preview)this.feature=undefined;
    else this.frameExecution(match,seated,reduced);
    this.watching=seated;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.glints.update(dt,clear,cam);
    this.sky.position.copy(cam.position);
    for(const f of match.fighters){
      const rig=this.rigs[f.id];
      const hero=f===match.player;
      rig.root.visible=preview?hero:!match.practice||f.id%5===0;
      if(!rig.root.visible)continue;
      rig.sounds=clear?undefined:this.game.audio?.cues;
      rig.firstPerson(!preview&&!seated&&!this.featuring&&hero&&this.first);
      if(this.finds.length&&(hero||this.gear.has(rig))){
        let gear=this.gear.get(rig);
        if(!gear){gear=new CarriedGear(rig);this.gear.set(rig,gear);}
        gear.set(hero&&(preview||seated||this.featuring||!this.first)?this.finds:[]);
        gear.update(dt,reduced);
      }
      if(preview)rig.preview(f,dt,this.t,reduced);
      else{
        const distance=Math.hypot(f.x-cam.position.x,f.z-cam.position.z);
        rig.tick(f,dt,this.t,distance>12,reduced,match.poses[f.id]);
        if(dt&&rig.footfall&&match.phase==='fight'){
          const speed=Math.hypot(f.vx,f.vz);
          if(!reduced&&speed>2.6&&distance<11)
            this.steps.kick(f.x,f.z,-f.vx/speed,-f.vz/speed,f.evadeCounter?9:3);
          if(hero)this.game.audio.step(false,false,'sand',false,rig.root.position);
          else if(distance<10)this.game.audio.stepAt(f.x,0,f.z,'sand',distance>5);
        }
      }
    }
    if(!preview)ArenaCombatRig.perform(this.rigs);
    this.steps.update(dt,clear,match.fighters,cam,this.first&&!seated&&!this.featuring);
    this.batch.sync();
    this.game.audio.setListener(cam.position.x,cam.position.y,cam.position.z,cam.rotation.y);
  }
  dispose(){
    this.batch.dispose();
    for(const gear of this.gear.values())gear.dispose();
    for(const rig of this.rigs)rig.dispose();
    this.viewer.dispose();
    this.sparks.dispose();
    this.steps.dispose();
    this.glints.dispose();
    this.grounds.dispose();
    this.sun.shadow.dispose();
    this.sky.geometry.dispose();this.sky.material.dispose();
    release(this.scene);
    this.scene.clear();
  }
}
