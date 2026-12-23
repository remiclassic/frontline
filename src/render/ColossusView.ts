import * as T from 'three/webgpu';
import { interleavedGradientNoise, positionView, screenCoordinate, smoothstep as fade } from 'three/tsl';
import type { Game } from '../Game';
import type { Match } from '../sim/Match';
import { REACH_ROUTE, type IronColossus } from '../sim/Colossus';
import { angleDiff, clamp, damp, smoothstep, TAU } from '../core/math';
import { release, sharedMat, UNIT } from '../world/Geo';
import { WATER_Y } from '../world/Layout';
import * as W from './Ironwork';
import { ReachRescueView } from './ReachRescueView';
import { ReachRaidView } from './ReachRaidView';
import type { ReachRival } from '../sim/ReachRival';

const V=T.Vector3;
// A single foot is wider than the entire chase camera boom. Fade only
// near-camera armour with a stable screen-space pattern so a passing step
// can't seal the screen. Keep the deck, ladder and walkable palms solid.
const legMaterial=sharedMat.clone();
legMaterial.maskNode=interleavedGradientNoise(screenCoordinate).lessThan(fade(4.5,8.5,positionView.length()));
const up=new V(0,1,0),down=new V(0,-1,0),across=new V(1,0,0);
const axis=new V(),bend=new V(),knee=new V(),start=new V(),end=new V(),tmp=new V();
const dirX=new V(),dirZ=new V(),q=new T.Quaternion(),matrix=new T.Matrix4(),scale=new V();
type Sculpt=(a:W.Forge)=>void;
type RigPose=Pick<IronColossus,'team'|'pos'|'yaw'|'look'|'kneel'|'deck'|'palms'|'ladder'|'hp'|'state'|'ramp'|'shieldUntil'|'trip'|'pulseAt'>;
type Pair={upper:T.Mesh;lower:T.Mesh;side:number};
type Leg=Pair & {
  front:boolean; phase:number; foot:T.Mesh;
  anchor:T.Vector3; from:T.Vector3; landing:T.Vector3; swing:number;
  fromRotation:T.Quaternion; landingRotation:T.Quaternion;
};
type Arm=Pair & {palm:T.Mesh;fingers:T.Mesh; hand:0|1};

/** World anchors come straight from the rider simulation. Only the elbow is
 * solved in the rig. The final orientation always keeps the palm level. */
function relative(u:RigPose,out:T.Vector3,p:T.Vector3){
  const dx=p.x-u.pos.x,dz=p.z-u.pos.z,c=Math.cos(u.yaw),s=Math.sin(u.yaw);
  return out.set(c*dx-s*dz,p.y-u.pos.y,s*dx+c*dz);
}

function segment(mesh:T.Mesh,a:T.Vector3,b:T.Vector3){
  mesh.position.copy(a);
  mesh.scale.y=axis.subVectors(b,a).length()/17;
  axis.normalize().negate();
  // Preserve the crosswise motor axes as the segments tilt and telescope.
  dirZ.crossVectors(across,axis);
  if(dirZ.lengthSq()<1e-5)dirZ.set(0,0,1);
  dirZ.normalize();
  dirX.crossVectors(axis,dirZ).normalize();
  mesh.quaternion.setFromRotationMatrix(matrix.makeBasis(dirX,axis,dirZ));
}

function footShadows(){
  const g=new T.CircleGeometry(1,16).rotateX(-Math.PI/2);
  const colors=new Float32Array(g.attributes.position.count*4).fill(1);
  for(let i=7;i<colors.length;i+=4)colors[i]=0;
  g.setAttribute('color',new T.BufferAttribute(colors,4));
  const m=new T.MeshBasicMaterial({vertexColors:true,color:0x17151a,transparent:true,opacity:.82,depthWrite:false});
  return new T.InstancedMesh(g,m,4);
}

// Vertex-alpha falloff costs no light or shadow pass. Keep the infantry view
// clear even when looking out through a signal beam or standing under cover.
function halo(top:number,bottom:number,height:number,color:number,fadeUp=false){
  const g=new T.CylinderGeometry(top,bottom,height,fadeUp?48:12,1,true);
  const p=g.attributes.position,rgba=new Float32Array(p.count*4).fill(1);
  for(let i=0;i<p.count;i++)rgba[4*i+3]=(p.getY(i)>0)===fadeUp?0:1;
  g.setAttribute('color',new T.BufferAttribute(rgba,4));
  const material=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,vertexColors:true,forceSinglePass:true});
  return new T.Mesh(g,material);
}

/** One rig per machine. The simulation supplies all positions used for
 * gameplay. Independently sprung shoulders and neck never shake the rider. */
export class IronRig {
  readonly root=new T.Group();
  private hull:T.Mesh;
  private skull:T.Mesh;
  private jaw:T.Mesh;
  private tail:T.Mesh;
  private deck:T.Mesh;
  private ramp:T.Mesh;
  private ladder:T.Mesh;
  private furnace:T.Mesh;
  private lamps:T.Mesh;
  private eyes:T.Mesh;
  private flags:T.Mesh[]=[];
  private arms:Arm[]=[];
  private legs:Leg[]=[];
  private nearOnly:T.Mesh[]=[];
  private close=true;
  private gears=new Map<string,[T.BufferGeometry,T.BufferGeometry]>();
  private changes:{mesh:T.Mesh,geos:[T.BufferGeometry,T.BufferGeometry]}[]=[];
  private shades=footShadows();
  private shield:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;
  private lights=halo(.56,5.2,31,0xffdd93);
  private lantern=new T.MeshBasicMaterial({vertexColors:true});
  private light=new T.MeshBasicMaterial({vertexColors:true});
  private pistons:T.InstancedMesh;
  private time=0;
  private cycle=0;
  private walking=0;
  private kick=0;
  private compression=0;
  private pressure=0;
  private lastState='';
  private smoke=0;
  private velocity=new V();
  private sampleTime=0;
  private fresh=true;

  constructor(private game:Game,private u:RigPose,private rival?:ReachRival){
    this.root.name='Iron Colossus '+u.team;
    const mesh=(parent:T.Object3D,name:string,sculpt:Sculpt,glow=false,detail=false)=>{
      let geos=this.gears.get(name);
      if(!geos){
        const make=(near:boolean)=>{
          const a=new W.Forge(u.team,near);
          sculpt(a);
          return glow?a.build():a.metal();
        };
        const near=make(true);
        geos=[near,detail||glow?near:make(false)];
        this.gears.set(name,geos);
      }
      const m=new T.Mesh(geos[0],glow?this.light:sharedMat);
      m.name=name;
      m.castShadow=m.receiveShadow=!glow&&!detail;
      if(detail)this.nearOnly.push(m);
      else if(!glow)this.changes.push({mesh:m,geos});
      parent.add(m);
      return m;
    };
    this.hull=mesh(this.root,'Armoured hull',W.chassis);
    this.furnace=mesh(this.hull,'Furnace',W.furnace,true);
    this.skull=mesh(this.hull,'Visor',W.skull);
    this.skull.position.set(0,.75,-18);
    this.eyes=mesh(this.skull,'Eyes',W.optics,true);
    this.jaw=mesh(this.skull,'Jaw',W.jaw);
    this.jaw.position.set(0,-2.6,-4.1);
    this.tail=mesh(this.hull,'Tail',W.tail);
    this.tail.position.set(0,.6,19);
    this.deck=mesh(this.root,'Troop deck',W.deck);
    this.lamps=mesh(this.deck,'Signal lights',W.beacon,true);
    this.lamps.material=this.lantern;
    this.shield=halo(38,38,8,u.team?0xff6c51:0x65dfff,true);
    this.shield.name='Defensive perimeter';
    this.shield.visible=false;
    this.shield.position.y=2.7;
    this.root.add(this.shield);
    this.lights.material.opacity=.114;
    this.ramp=mesh(this.deck,'Gangway',W.ramp);
    this.ramp.position.set(7,0,-13);
    this.ladder=mesh(this.deck,'Ladder',W.ladder,false,true);
    for(const side of [-1,1]){
      for(const front of [false,true]){
        const upper=mesh(this.root,'Thigh',a=>W.link(a,true,false));
        const lower=mesh(this.root,'Shin',a=>W.link(a,false,false));
        const foot=mesh(this.root,'Foot',W.foot);
        foot.material=lower.material=legMaterial;
        this.legs.push({upper,lower,foot,side,front,phase:(side<0?.5:0)+(front?.25:0),
          anchor:new V(),from:new V(),landing:new V(),swing:1,
          fromRotation:new T.Quaternion(),landingRotation:new T.Quaternion()});
      }
      const palm=mesh(this.root,'Palm',W.palm);
      const fingers=mesh(palm,'Fingers',W.fingers);
      fingers.position.set(0,-1.38,-4.55);
      this.arms.push({side,hand:side<0?0:1,palm,fingers,
        upper:mesh(this.root,'Arm',a=>W.link(a,true,true)),
        lower:mesh(this.root,'Forearm',a=>W.link(a,false,true))});
      const banner=mesh(this.deck,'Paw standard',W.standard,false,true);
      banner.position.set(11.98*side,3.7,10);
      this.flags.push(banner);
      const beam=side<0?this.lights:this.lights.clone();
      const forward=tmp.set(side*.42,-.43,-.81).normalize();
      beam.quaternion.setFromUnitVectors(down,forward);
      beam.position.set(side*8.4,1.99,-8.17).addScaledVector(forward,15.5);
      this.lamps.add(beam);
      this.nearOnly.push(beam);
    }
    const shafts=new W.Forge(u.team,true);
    shafts.prim(UNIT.cyl,0,-.5,0,.53,1,.53,0xc5c6c1);
    shafts.prim(UNIT.cyl,0,-.28,0,.92,.56,.92,0x875638);
    shafts.prim(UNIT.cyl,0,-.55,0,1.07,.05,1.07,0xd69d51);
    shafts.prim(UNIT.cyl,0,-.04,0,1.23,.08,1.23,0x394350);
    this.pistons=new T.InstancedMesh(shafts.metal(),sharedMat,12);
    this.pistons.name='Hydraulics';
    this.pistons.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.shades.name='Ground contacts';
    this.shades.frustumCulled=this.pistons.frustumCulled=false;
    this.root.add(this.shades,this.pistons);
    game.gr.scene.add(this.root);
    this.update(0);
  }

  update(dt:number){
    const {u,game,root}=this;
    if(this.rival && !this.rival.active){
      root.visible=false;this.fresh=true;this.lastState='';
      return;
    }
    const dist=game.gr.camera.position.distanceTo(u.pos);
    const fog=game.gr.scene.fog;
    root.visible=dist<(fog instanceof T.Fog?fog.far+78:880);
    const changed=this.lastState!==u.state;
    const awake=u.state!=='Dormant';
    if(changed){
      if(this.lastState&&dist<240)game.audio.colossusVoice(u.pos.x,u.pos.y+29,u.pos.z,u.state);
      this.lastState=u.state;
    }
    if(!root.visible){this.fresh=true;return;}
    // Switch mesh detail, but keep the silhouette and rider anchors in sync
    // with the simulation on every frame, including long views over the pass.
    const close=dist<(this.rival?95:this.close?235:200);
    if(close!==this.close){
      this.close=close;
      for(const {mesh,geos} of this.changes)mesh.geometry=geos[close?0:1];
      for(const m of this.nearOnly)m.visible=close;
      this.shades.visible=this.pistons.visible=close;
    }
    const t=this.time+=dt;
    const travel=tmp.subVectors(u.pos,root.position).setY(0).length();
    const turn=Math.abs(angleDiff(root.rotation.y,u.yaw));
    // A spectate jump or a fast-forward can consume more than one half
    // stride between renders. Re-seed all contacts instead of leaping.
    this.fresh ||= travel>9.5 || dt>.75;
    // The world ticks at 60 Hz. At 120+ Hz alternate draws may see no
    // simulation step. Do not brake or double the lead of a foot on those draws.
    const now=game.match?.time??t;
    const elapsed=now-this.sampleTime;
    if(this.fresh||elapsed<0){
      this.velocity.set(0,0,0);
      this.walking=this.kick=this.compression=0;
    }else if(elapsed>0){
      this.velocity.copy(tmp).multiplyScalar(1/elapsed).clampLength(0,15);
      this.walking=damp(this.walking,clamp((travel+14*turn)/(elapsed*3),0,1),4,elapsed);
    }
    this.sampleTime=now;
    const advance=this.fresh?0:travel+14*turn;
    this.cycle=(this.cycle+Math.min(.2,advance/19))%1;
    const gait=this.walking,phase=this.cycle*TAU,roll=Math.sin(phase)*gait;
    const breath=awake?Math.sin(t*.98):0;
    const strike=u.state==='Breaching'||u.state==='Clearing road';
    this.pressure=damp(this.pressure,strike?1:0,3,dt);
    this.compression=damp(this.compression,this.kick,20,dt);
    this.kick=damp(this.kick,0,6,dt);
    root.position.copy(u.pos);
    root.rotation.y=u.yaw;
    relative(u,this.deck.position,u.deck);
    relative(u,this.ladder.position,u.ladder).sub(this.deck.position);
    this.ladder.scale.y=-this.ladder.position.y/42;
    this.ladder.position.y=0;
    this.ramp.visible=u.ramp>.005;
    this.ramp.scale.x=Math.max(.005,u.ramp)*1.25;
    this.light.color.setScalar(awake?1.9+breath*.28+this.pressure: .15);
    this.lamps.visible=u.hp.shield>=20 && awake;
    const shield=this.lamps.visible&&u.shieldUntil>now;
    if(shield&&close&&!this.shield.visible&&!changed)game.audio.colossusVoice(u.pos.x,u.deck.y,u.pos.z,'Protecting');
    this.shield.visible=close&&shield;
    const wave=smoothstep(0,.8,now-u.pulseAt);
    const radius=.14+.86*wave+.18*Math.sin(Math.PI*wave);
    this.shield.scale.set(radius,2-wave,radius);
    this.lantern.color.setScalar(shield?4.5+.76*Math.sin(5*t):1.34);
    this.lights.material.opacity=shield?.24:.114;
    this.shield.material.opacity=(.21+.04*breath+.46*(1-wave))*smoothstep(0,.45,u.shieldUntil-now);
    this.eyes.visible=u.hp.sensor>=20;
    this.furnace.visible=u.hp.core>=20;
    // Pitch follows the distribution of grounded feet, with a damped saddle.
    let slope=0;
    if(!this.fresh)for(const l of this.legs)slope+=l.anchor.y*(l.front?1:-1);
    this.hull.position.set(.44*roll,this.deck.position.y-9+breath*.16+
      .36*Math.sin(phase*2-.5)*gait-.4*this.compression,-this.pressure*.9);
    const fall=this.rival?.fall??0;
    const pitchTarget=clamp(slope/110,-.072,.072)-.04*this.pressure-.24*fall;
    this.hull.rotation.set(damp(this.hull.rotation.x,pitchTarget,3,dt),.019*roll,.026*roll-.28*fall);
    if(this.rival)this.deck.rotation.set(this.hull.rotation.x,0,this.hull.rotation.z);
    this.hull.updateMatrix();
    relative(u,tmp,u.look);
    tmp.sub(start.copy(this.skull.position).applyMatrix4(this.hull.matrix));
    const scan=u.hp.sensor>=20&&awake;
    const yaw=scan?clamp(Math.atan2(-tmp.x,-tmp.z),-.54,.54):0;
    const pitch=scan?clamp(Math.atan2(tmp.y,Math.hypot(tmp.x,tmp.z)),-.5,.34):-.38;
    this.skull.rotation.set(damp(this.skull.rotation.x,pitch+.036*breath,2.9,dt),
      damp(this.skull.rotation.y,yaw,2.5,dt),.042*breath+.022*roll);
    this.jaw.rotation.x=-.15-.085*breath-.17*this.pressure;
    this.tail.rotation.set(.45+.11*breath+.027*roll,.18*breath-.31*roll,0);
    for(const flag of this.flags)flag.rotation.x=-.16-.46*gait+.08*Math.sin(t*2.6+flag.position.x);
    this.shades.count=this.pistons.count=0;
    for(const l of this.legs)this.stride(l,dt);
    for(const a of this.arms)this.reach(a,dt);
    if(close){
      this.pistons.instanceMatrix.needsUpdate=true;
      this.shades.instanceMatrix.needsUpdate=true;
      if(awake&&dt>0)this.damage(dt);
    }
    this.fresh=false;
  }

  /** During a rescue the hand tracks the road, so even the middle of the
   * chassis can be over open water. Approach the two lanes of the real
   * bridge from the bank and only use them once the plates are in place. */
  private laneZ(x:number,z:number,side:number){
    const b=REACH_ROUTE.bridge,d=Math.abs(x-b.x);
    if(d>=46||Math.abs(z-b.z)>56)return z;
    const lane=b.z+side*(this.u.team?-4.4:4.4);
    const deck=this.game.col.groundTop(clamp(x,b.x-29,b.x+29),lane,b.y);
    return Math.abs(deck-b.y)<.1?lane+(z-lane)*smoothstep(26,46,d):z;
  }

  /** Prefer a solid bank to a sheer drop. */
  private support(p:T.Vector3){
    const {u,game}=this;
    const dx=u.pos.x-p.x,dz=u.pos.z-p.z;
    const x=p.x,z=p.z;
    p.y=game.terrain.heightAt(x,z);
    if(Math.abs(p.y-u.pos.y)<9)return;
    let best=Math.abs(p.y-u.pos.y);
    for(let i=0;i<=8;i++){
      const px=x+dx*i/9,pz=z+dz*i/9;
      const h=Math.max(game.terrain.heightAt(px,pz),game.col.groundTop(px,pz,u.pos.y+1));
      const diff=Math.abs(h-u.pos.y);
      if(diff<best){best=diff;p.set(px,h,pz);}
      if(best<3)break;
    }
  }

  /** Sample the sole normal once at touchdown. Cache the whole footprint in
   * world space so it can't pivot in place as the body turns above it. */
  private footprint(p:T.Vector3,rotation:T.Quaternion){
    this.support(p);
    const {terrain}=this.game, x=p.x,z=p.z;
    const flat=p.y>terrain.heightAt(x,z)+.01;
    const nx=flat?0:clamp((terrain.heightAt(x-2,z)-terrain.heightAt(x+2,z))*.25,-.27,.27);
    const nz=flat?0:clamp((terrain.heightAt(x,z-2)-terrain.heightAt(x,z+2))*.25,-.27,.27);
    rotation.setFromUnitVectors(up,axis.set(nx,1,nz).normalize()).multiply(this.root.quaternion);
  }

  private stride(l:Leg,dt:number){
    const {u}=this;
    const c=Math.cos(u.yaw),s=Math.sin(u.yaw),lane=l.side*14,z=l.front?-17:17;
    const x=u.pos.x+c*lane+s*z,zz=u.pos.z-s*lane+c*z;
    const targetZ=this.laneZ(x,zz,l.side);
    const offset=Math.hypot(x-l.anchor.x,targetZ-l.anchor.z);
    const p=(this.cycle+l.phase)%1;
    // World-space foot locks. Stagger the four swing windows, but let a
    // sharp turn or a sudden halt override the nominal stride length.
    if(this.fresh){
      l.anchor.set(x,0,targetZ);
      this.footprint(l.anchor,l.landingRotation);
      l.fromRotation.copy(l.landingRotation);
      l.swing=1;
    }else if(l.swing===1&&(offset>13||(offset>3&&p<.25)||(offset>5&&this.walking<.14))&&
      !this.legs.some(other=>other.swing<1&&(other.front===l.front||other.side===l.side))){
      l.from.copy(l.anchor);
      l.landing.set(x,0,zz).addScaledVector(this.velocity,.84);
      l.landing.z=this.laneZ(l.landing.x,l.landing.z,l.side);
      l.fromRotation.copy(l.landingRotation);
      this.footprint(l.landing,l.landingRotation);
      if(l.from.distanceToSquared(l.landing)>2)l.swing=0;
      else l.landingRotation.copy(l.fromRotation);
    }
    if(l.swing<1){
      l.swing=Math.min(1,l.swing+dt*(1.7+this.velocity.length()*.039));
      l.anchor.lerpVectors(l.from,l.landing,smoothstep(0,1,l.swing));
      if(l.swing===1&&this.close)this.impact(l.anchor);
    }
    const lift=(4*l.swing*(1-l.swing))**2;
    const paw=relative(u,l.foot.position,l.anchor);
    paw.y+=4.6*lift;
    l.foot.quaternion.slerpQuaternions(l.fromRotation,l.landingRotation,smoothstep(0,1,l.swing))
      .premultiply(q.copy(this.root.quaternion).invert());
    if(this.close&&lift<.95){
      tmp.copy(paw);tmp.y+=.09-4.6*lift;
      const weight=1-smoothstep(0,.95,lift);
      this.shades.setMatrixAt(this.shades.count++,matrix.compose(tmp,l.foot.quaternion,
        scale.set(8.9*weight,1,11*weight)));
    }
    l.foot.rotateX(.23*lift);
    end.set(0,3.79,.2).applyQuaternion(l.foot.quaternion).add(paw);
    start.set(l.side*12,.1,l.front?-15:15).applyMatrix4(this.hull.matrix);
    bend.set(.24*l.side,0,l.front?1:-1);
    this.solve(l,17.8,false);
  }

  private reach(a:Arm,dt:number){
    const u=this.u;
    const palm=relative(u,a.palm.position,u.palms[a.hand]);
    const carrying=u.trip?.hand===a.hand;
    a.fingers.rotation.x=damp(a.fingers.rotation.x,carrying?-.19:.04+.45*this.pressure,5,dt);
    start.set(a.side*13.8,.4,-18.7).applyMatrix4(this.hull.matrix);
    end.copy(palm); end.z+=5; end.y-=2.47;
    bend.set(a.side*.85,carrying?-.67:-.31,.72);
    this.solve(a,20.4,true);
  }

  /** The pole vector selects the animal's forward/backward knee shape.
   * Telescopic links accommodate the last metres of a long pickup. */
  private solve(pair:Pair,length:number,arm:boolean){
    const d=axis.subVectors(end,start).length();
    axis.normalize();
    bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    const reach=Math.sqrt(Math.max(.2,length*length-d*d*.25));
    knee.lerpVectors(start,end,.5).addScaledVector(bend,Math.min(reach,arm?12:9.2));
    segment(pair.upper,start,knee);
    segment(pair.lower,knee,end);
    if(!this.close)return;
    for(const side of [-1,1]){
      const x=side*(arm?3:4.04);
      const a=tmp.lerpVectors(knee,start,.63);
      a.addScaledVector(dirX.copy(across).applyQuaternion(pair.upper.quaternion),x);
      const b=dirZ.lerpVectors(knee,end,.53);
      b.addScaledVector(dirX.copy(across).applyQuaternion(pair.lower.quaternion),x);
      const len=dirX.subVectors(b,a).length();
      q.setFromUnitVectors(down,dirX.normalize());
      this.pistons.setMatrixAt(this.pistons.count++,matrix.compose(a,q,scale.set(1,len,1)));
    }
  }

  private impact(p:T.Vector3){
    const {game}=this;
    const distance=game.gr.camera.position.distanceTo(p);
    this.kick=1;
    if(distance<160)game.audio.colossusStep(p.x,p.y,p.z);
    if(game.pc&&!game.settings.data.reducedMotion){
      game.pc.shake=Math.max(game.pc.shake,.52*(1-smoothstep(4,64,distance)));
    }
    if(distance>125)return;
    const n=Math.ceil(15*game.gr.particleScale),wet=p.y<WATER_Y+.2;
    for(let i=0;i<n;i++){
      const a=TAU*i/n,x=Math.cos(a),z=Math.sin(a);
      game.effects.spawn(p.x+4*x,Math.max(p.y,WATER_Y)+.18,p.z+4*z,9*x,1+Math.sin(i)*.7,9*z,
        1.23,.65,3.45,wet?0xebf5f9:0xc5a990,wet?0x83b5c4:0x9b876f,-.14,1.8);
    }
  }

  /** Damage vents only at the affected component. Repairs automatically
   * extinguish the tell without keeping a second damage state in the view. */
  private damage(dt:number){
    if((this.smoke-=dt)>0)return;
    this.smoke=.18;
    const {game,u}=this;
    const vent=(hp:number,target:T.Object3D,x:number,y:number,z:number)=>{
      if(hp>35)return;
      tmp.set(x,y,z);
      target.localToWorld(tmp);
      const {x:X,y:Y,z:Z}=tmp;
      game.effects.spawn(X,Y,Z,.58,3.9,.7,2.6,.51,3.8,0x252632,0x786f69,-.35,.6);
      if(hp<=0)game.effects.sparks(X,Y,Z,0,1,0,3);
    };
    vent(u.hp.drive,this.legs[0].upper,0,-8,-2);
    vent(u.hp.left,this.arms[0].lower,0,-12,-3);
    vent(u.hp.right,this.arms[1].lower,0,-12,-3);
    vent(u.hp.core,this.hull,12,0,0);
    vent(u.hp.armor,this.hull,-11,3,15);
    vent(u.hp.sensor,this.skull,3,6,-5);
    vent(u.hp.deck,this.deck,6.6,0,0);
    vent(u.hp.shield,this.deck,-8.4,5,-6);
    vent(u.hp.bridge,this.hull,5,0,21);
  }

  dispose(){
    this.root.removeFromParent();
    release(this.root);
    for(const [a,b] of this.gears.values()){a.dispose();if(b!==a)b.dispose();}
    this.shades.geometry.dispose();
    this.shades.material.dispose();
    this.shades.dispose();
    this.shield.geometry.dispose(); this.shield.material.dispose();
    this.lights.geometry.dispose(); this.lights.material.dispose();
    this.light.dispose();
    this.lantern.dispose();
    this.pistons.geometry.dispose();
    this.pistons.dispose();
  }
}

export class ColossusView {
  private rigs:IronRig[];
  private rescue?:ReachRescueView;
  private raid?:ReachRaidView;
  constructor(game:Game,private match:Match){
    this.rigs=(match.colossus?.units??[]).map(unit=>new IronRig(game,unit));
    if(match.colossus?.assault){
      const rival=match.colossus.assault.turrets.rival;
      this.rigs.push(new IronRig(game,rival.unit,rival));
      this.rescue=new ReachRescueView(game,match);
      this.raid=new ReachRaidView(game,match);
    }
  }
  update(dt:number){
    for(const rig of this.rigs)rig.update(this.match.over?0:dt);
    this.rescue?.update(dt);
    this.raid?.update(this.match.over?0:dt);
  }
  dispose(){
    for(const rig of this.rigs)rig.dispose();
    this.rescue?.dispose();
    this.raid?.dispose();
  }
}
