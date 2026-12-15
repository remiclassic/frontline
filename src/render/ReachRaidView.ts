import * as T from 'three/webgpu';
import type { Game } from '../Game';
import { clamp, smoothstep } from '../core/math';
import type { Match } from '../sim/Match';
import { MAX_REACH_BOLTS, MAX_REACH_FLIERS, type ReachFlier } from '../sim/ReachRaid';
import type { ReachTurrets } from '../sim/ReachTurrets';
import { UNIT } from '../world/Geo';
import { Instances } from './wild/Instances';
import { ReachFlightView } from './ReachFlightView';
import * as art from './ReachSkyArt';

const up=new T.Vector3(0,1,0),z=new T.Vector3(0,0,1),forward=new T.Vector3(0,0,-1);
const p=new T.Vector3(),q=new T.Vector3(),d=new T.Vector3(),scale=new T.Vector3();
const euler=new T.Euler(0,0,0,'YXZ'),pose=new T.Quaternion(),spin=new T.Quaternion();
const mx=new T.Matrix4(),bounds=new T.Sphere(),tint=new T.Color();
const coral=new T.Color(1.9,.19,.046),aqua=new T.Color(.31,1.79,1.8),sun=new T.Color(3.4,1.16,.19);
const cableLight={board:new T.Color(0x80fff1),free:new T.Color(0xffca64),trip:new T.Color(0xd4afff)};
const signs=[-1,1];
const links=14,cableCapacity=links*4+16;

function put(batch:Instances,at:T.Vector3,orientation:T.Quaternion,k:number,color?:T.Color){
  batch.put(mx.compose(at,orientation,scale.setScalar(k)),color);
}

/** Static sculpts, dynamic instance lists. Build once for the guided march.
 * The deck can be a kilometre from an empty ground station, so cull each
 * actor before batching, including both ends of a moving line. */
export class ReachRaidView {
  readonly root=new T.Group();
  private lens=new T.Frustum();
  private light=new T.MeshBasicMaterial({vertexColors:true});
  private shine=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.5,depthWrite:false,
    blending:T.AdditiveBlending,fog:false});
  // As with the ward sight, the hooks stay legible through the giant's own
  // railing while the player aims from one of its two forward sockets.
  private sight=new T.MeshBasicMaterial({vertexColors:true,depthWrite:false,depthTest:false,
    transparent:true,opacity:.87,fog:false});
  private outline=new T.MeshBasicMaterial({vertexColors:true,depthWrite:false,depthFunc:T.GreaterDepth,
    transparent:true,opacity:.53,fog:false});
  private dais=new Instances(this.root,'Turret seats',art.metal(art.dais),8);
  private lifts=new Instances(this.root,'Deck lifts',art.metal(art.riser),2);
  private cradle=new Instances(this.root,'Turret yokes',art.metal(art.cradle),8);
  private dials=new Instances(this.root,'Turret lanterns',art.enamel(art.diodes),8,this.light);
  private strands=new Instances(this.root,'Winch cables',art.enamel(art.cable),cableCapacity,this.light);
  private guides=new Instances(this.root,'Winch sight',art.enamel(a=>
    a.prim(UNIT.cyl6,0,.5,0,.105,1,.105,0xffffff)),cableCapacity,this.outline);
  private hooks=new Instances(this.root,'Winch sockets',art.enamel(art.socket),5,this.sight);
  private kites=new Instances(this.root,'Kites',art.metal(a=>art.flier(a,false)),MAX_REACH_FLIERS);
  private rocs=new Instances(this.root,'Rocs',art.metal(a=>art.flier(a,true)),MAX_REACH_FLIERS);
  private rotors=new Instances(this.root,'Wing rotors',art.metal(art.rotor),(MAX_REACH_FLIERS+1)*2);
  private lamps=new Instances(this.root,'Flight engines',art.enamel(art.engineLights),MAX_REACH_FLIERS,this.light);
  private runes=new Instances(this.root,'Casting rings',art.enamel(art.corona),MAX_REACH_FLIERS,this.light);
  private comets=new Instances(this.root,'Siege comets',art.enamel(art.comet),MAX_REACH_BOLTS,this.light);
  private halos=new Instances(this.root,'Raid flares',art.glow(),48,this.shine);
  private sparks=new Instances(this.root,'Cable heads',art.enamel(a=>a.prim(UNIT.ico1,0,0,0,1,1,1,0xffffff)),20,this.light);
  private traces=new Instances(this.root,'Ward traces',art.enamel(a=>a.prim(UNIT.cyl6,0,.5,0,1,1,1,0xffffff)),8,this.light);
  private batches=[this.dais,this.lifts,this.cradle,this.dials,this.strands,this.guides,this.hooks,this.kites,this.rocs,
    this.rotors,this.lamps,this.runes,this.comets,this.halos,this.sparks,this.traces];
  private nextSmoke=new WeakMap<ReachFlier,number>();
  private flight:ReachFlightView;
  private still=false;

  constructor(private game:Game,private m:Match){
    this.root.name='Reach sky battle';
    this.flight=new ReachFlightView(this.root,m,this.rotors,this.halos);
    game.gr.scene.add(this.root);
  }

  private visible(at:T.Vector3,r:number){
    return this.lens.intersectsSphere(bounds.set(at,r));
  }
  private halo(at:T.Vector3,r:number,color:T.Color){
    put(this.halos,at,this.game.gr.camera.quaternion,r,color);
  }

  private aircraft(f:ReachFlier,dt:number){
    const heavy=f.kind==='roc',size=heavy?1.5:1;
    if(!this.visible(f.pos,size*13))return;
    const k=size*(f.falling?1:Math.min(smoothstep(0,.55,f.age),smoothstep(f.life,f.life-.9,f.age)));
    if(k<.001)return;
    const t=this.m.time,flash=smoothstep(.14,0,t-f.hitAt)*(this.still?.24:1);
    const char=1-.64*smoothstep(0,.66,f.fallTime);
    pose.setFromEuler(euler.set(f.pitch,f.yaw,f.roll));
    tint.setRGB(char+3*flash,char+1.65*flash,char+flash);
    put(heavy?this.rocs:this.kites,f.pos,pose,k,tint);
    put(this.lamps,f.pos,pose,k,tint.setScalar(char+f.charge*.9));

    // Counter-rotating shafts coast down as the broken wing tumbles.
    const coast=f.age-f.fallTime+(1-Math.exp(-2*f.fallTime))*.5;
    for(const s of signs){
      p.set(4.68*s,.36,-3.25).multiplyScalar(k).applyQuaternion(pose).add(f.pos);
      spin.setFromAxisAngle(z,s*(f.id*.61+(this.still?0:coast*11))).premultiply(pose);
      put(this.rotors,p,spin,k);
      p.set(4.68*s,.36,1.88).multiplyScalar(k).applyQuaternion(pose).add(f.pos);
      this.halo(p,k*(2.7+f.charge),coral);
    }

    const charge=f.falling?0:Math.max(f.charge,smoothstep(.28,0,t-f.firedAt));
    if(charge>.001){
      p.set(0,0,-7*k).applyQuaternion(pose).add(f.pos);
      spin.setFromAxisAngle(z,this.still?0:-3*f.age).premultiply(pose);
      put(this.runes,p,spin,k*Math.sqrt(charge));
      this.halo(p,k*3.34*charge,sun);
    }
    if(flash>0)this.halo(f.pos,k*8*flash,sun);
    // The match emits both explosions, at breakup and ground contact.
    // Bridge those events with a trail from the failed engine.
    if(!this.still&&dt>0&&(f.falling||f.hp<=f.maxHp*.5)&&t>=(this.nextSmoke.get(f)??0)){
      this.nextSmoke.set(f,t+(f.falling?.052:.14));
      p.set(f.side*4.68,.36,1.24).multiplyScalar(k).applyQuaternion(pose).add(f.pos);
      const r=k*(f.falling?1:.5);
      this.game.effects?.spawn(p.x,p.y,p.z,0,3,0,1.29,2.56*r,7.4*r,0x483a3d,0x201c2c,-1,.4);
      if(f.falling)this.game.effects?.spawn(p.x,p.y,p.z,0,1,0,.52,3.8*r,1.41*r,0xffb84e,0xee4221,0,.35,2);
    }
  }

  private stations(turrets:ReachTurrets){
    const camera=this.game.gr.camera,f=turrets.flight;
    for(const s of turrets.stations){
      p.copy(s.pos).y+=2.15;
      const distance=camera.position.distanceToSquared(p);
      if(f?.active&&(distance<16||p.distanceToSquared(f.pos)<25))continue;
      const seated=!f?.active&&turrets.station===s&&(!turrets.boarding||distance<.35**2);
      if(!seated){
        // Stepping off the seat or reeling away can carry the camera
        // through its back for a frame. Keep it clear until outside.
        const lift=s.deck?s.pos.y-this.m.colossus!.units[0].deck.y:0;
        if(distance<1.49**2||distance>230**2||!this.visible(p,3+Math.max(lift,0)))continue;
        put(this.dais,p,pose.setFromAxisAngle(up,s.yaw),1);
        if(lift>.16){
          q.copy(s.pos).y-=lift;
          this.lifts.put(mx.compose(q,pose,scale.set(1,lift,1)));
        }
      }
      pose.setFromEuler(euler.set(s.pitch,s.yaw,0));
      const pulse=seated&&!this.still?smoothstep(.13,0,this.m.time-turrets.lastShot):0;
      if(pulse>0)p.add(q.set(0,0,.061*pulse).applyQuaternion(pose));
      put(this.cradle,p,pose,1);
      const heat=seated?(turrets.overheated?1:smoothstep(.58,1,turrets.heat)):0;
      tint.setRGB(1+10*heat,1-.74*heat,1-.96*heat).multiplyScalar(1+pulse*.85);
      put(this.dials,p,pose,1,tint);
    }
    for(const target of turrets.targets){
      const r=clamp(.021*camera.position.distanceTo(target.pos),.45,2.6);
      if(!this.visible(target.pos,r*1.3))continue;
      const spinRate=this.still?0:this.m.time*.31;
      spin.setFromAxisAngle(z,spinRate).premultiply(camera.quaternion);
      tint.copy(cableLight[target.kind]).multiplyScalar(1.55);
      put(this.hooks,target.pos,spin,r,tint);
    }
  }

  private line(line:ReachTurrets['lines'][number]){
    const {from,to,kind,tension}=line,progress=clamp(line.progress,0,1);
    const length=from.distanceTo(to)*progress;
    if(length<.01)return;
    const sag=line.wrap?0:Math.min(5,length*.053)*(1-.96*tension);
    const color=cableLight[kind];
    const width=kind==='trip'?2.45:clamp(length/39,1,2.9);
    const n=line.wrap?1:clamp(Math.ceil(length/4),2,links);
    const pulse=this.still?0:(this.m.time*1.37)%1;
    p.copy(from);
    for(let i=1;i<=n;i++){
      const u=i/n;
      q.lerpVectors(from,to,u*progress);
      q.y-=4*u*(1-u)*sag;
      const l=d.subVectors(q,p).length();
      if(l>.001&&this.visible(p,l+1)){
        pose.setFromUnitVectors(up,d.multiplyScalar(1/l));
        // The ankle wrap is already segmented by the simulation. Lap the
        // ends a few centimetres so banking round a joint opens no seams.
        const overlap=line.wrap?.093:0;
        if(overlap)p.addScaledVector(d,-overlap);
        const light=line.wrap?2.4:1.32+tension*.7+2.8*smoothstep(.16,0,Math.abs(u-pulse));
        this.strands.put(mx.compose(p,pose,scale.set(width,l+2*overlap,width)),tint.copy(color).multiplyScalar(light));
        // A fine line continues the cable through the shield, deck or
        // ankle. Omit the short run that disappears into the reel itself.
        if(i>1||line.wrap)this.guides.put(mx,tint);
      }
      p.copy(q);
    }
    if(line.wrap||!this.visible(q,3))return;
    const radius=Math.min(width*.42,.054*q.distanceTo(this.game.gr.camera.position));
    put(this.sparks,q,pose,radius,tint.copy(color).multiplyScalar(2.4));
    this.halo(q,radius*2.9,color);
  }

  private shot(shot:ReachTurrets['shots'][number]){
    const {from,to,age,hit}=shot;
    const t=age/.22;
    if(t>=1)return;
    // Leave a brief, narrowing afterimage without hiding the next target.
    p.lerpVectors(from,to,smoothstep(.17,1,t));
    const length=d.subVectors(to,p).length();
    if(length<.01||!this.visible(q.lerpVectors(p,to,.5),length*.5+2))return;
    const r=.075*(1-t);
    pose.setFromUnitVectors(up,d.multiplyScalar(1/length));
    this.traces.put(mx.compose(p,pose,scale.set(r,length,r)),aqua);
    if(!this.still&&t<.53){
      put(this.sparks,from,pose,.57*(1-t),sun);
      this.halo(from,.58*(1-t),aqua);
    }
    if(hit){
      put(this.sparks,to,pose,(1-t)*1.95,sun);
      if(!this.still)this.halo(to,(1-t)*4.4,sun);
    }
  }

  update(dt:number){
    const turrets=this.m.colossus!.assault!.turrets,camera=this.game.gr.camera;
    this.still=!!this.game.settings?.data.reducedMotion;
    camera.updateMatrixWorld();
    this.lens.setFromProjectionMatrix(mx.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),
      camera.coordinateSystem,camera.reversedDepth);
    for(const batch of this.batches)batch.reset();
    this.stations(turrets);
    this.flight.update(turrets.flight,dt,camera,this.lens,this.still);
    for(const f of turrets.raid.craft)this.aircraft(f,dt);
    for(const bolt of turrets.raid.bolts){
      if(!this.visible(bolt.pos,6))continue;
      pose.setFromUnitVectors(forward,d.copy(bolt.velocity).normalize());
      put(this.comets,bolt.pos,pose,1);
      this.halo(bolt.pos,5,coral);
    }
    for(const line of turrets.lines)this.line(line);
    for(const shot of turrets.shots)this.shot(shot);
    for(const batch of this.batches)batch.finish();
  }

  dispose(){
    this.root.removeFromParent();
    this.flight.dispose();
    for(const batch of this.batches)batch.dispose();
    this.light.dispose();
    this.shine.dispose();
    this.sight.dispose();
    this.outline.dispose();
  }
}
