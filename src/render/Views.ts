import {ArenaCombatRig} from './ArenaCombat';
import { type MeleeRig } from './MeleeRig';
import { CarriedGear } from '../warcamp/CarriedGear';
import { lab, living } from './LivingWorld';
import * as THREE from 'three/webgpu';
import { LOOK } from './Look';
import type { SoundCues } from '../audio/SoundCues';
import { damp, smoothstep } from '../core/math';
import { TEAMS, type ClassId, type TeamDef } from '../config';
import { GeoAcc, UNIT, sharedMat, recolor, release } from '../world/Geo';
import { cosmetic, type Look } from '../core/Career';
import type { FlagView } from '../world/WorldBuilder';
import type { Match, Sandbag, AmmoBox, Rally, Fob, Structure } from '../sim/Match';
import { WARD, type StructKind } from '../config';
import type { Soldier } from '../sim/Soldier';
import { activeCelebration } from '../sim/FieldCelebration';
import type { Vehicle } from '../sim/Vehicle';
import { MechView } from './MechView';
import { MechDropView } from './MechDropView';
import { PowerView } from './PowerView';
import { SignatureView } from './SignatureView';
import { dropAltitude, MECH_DESCENT } from '../sim/MechBay';
import { SoldierRig, type RigInput } from './SoldierRig';
import { ZombieView } from './ZombieView';
import { SeatMotion } from './SeatMotion';
import type { RideMotion } from './RideMotion';
import { CasualtyMotion } from './CasualtyMotion';
import { FootShadows } from './FootShadows';
import { FieldCelebrant } from './FieldCelebrant';
import { distantWalk } from './DistantGait';
import {fieldFox} from '../dev/FoxParts';
import { CameraSweep, equipmentContact } from '../player/CameraSweep';
import type { Door } from '../world/Dynamic';
import { CharacterRig } from './creatures/CharacterRig';
import { speakingHead } from './creatures/Faces';
import { fin, loft, ring } from './creatures/Sculpt';
import { proportions } from '../core/Captain';
import { characterMid, CLASS_CHARACTER } from './creatures/Species';
import { idleLoad } from './creatures/MotionStyle';
import { FIGURE } from './creatures/Figure';
import { WOODLAND } from './creatures/Culture';
import { flightBlades } from './FleetDetails';
import { carriageWheel, coachwork, fittings, shell } from './Coachwork';
import { cabinSeats, crewStation, steeringGeometry } from './VehicleInterior';
import { coachFigurehead, MountView } from './MountView';
import { gunnerPivot, seatLayout, usesBars, controlTurn, controlHub } from './SeatLayout';
import { coachFinish, coachPaint, type CoachFinish } from '../core/ArtisanLook';
import { lootLook } from './LootAppearance';
import { undeadLook, type UndeadSkin } from '../core/HollowNight';
import { addCoachDetails } from './CoachDyes';
import { ActorBatch, ActorLayer } from './ActorBatch';
import { ActorRoot } from './ActorRoot';
import { BuildPreview, type PreviewKind } from './BuildPreview';
import { fieldBarrier, forwardCamp, sandbagBank, wardLight, wardPedestal } from './ForwardCamp';

/** soldiers nearer than this use the articulated rig; beyond it the four-piece model */

const SKIN = [0xc99b76, 0x8a5e3f, 0xe0b48c, 0x6b4630];
const GUN = 0x26282a;
const burntMat = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x3a3632 });
/** headlights and tail lights: brighter than white so they bloom */
const lampMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
lampMat.color.setRGB(3.2, 2.9, 2.2);
const geoCache = new Map<string, THREE.BufferGeometry>();
const cached = (key: string, make: () => THREE.BufferGeometry) => {
  let g = geoCache.get(key);
  if (!g) geoCache.set(key, (g = make()));
  return g;
};

/** The handheld enamel pinecone reduced to a single shared flight mesh. */
function flyingCone(){
  const a=new GeoAcc();
  loft(a,[[-.1,.033],[-.063,.067],[.007,.074],[.068,.048],[.082,.026]]
    .map(([y,r])=>ring('y',[0,y,0],r,r,8)),0x344536,{capStart:true,capEnd:true});
  for(let i=0;i<3;i++)for(let j=0;j<8;j++){
    const t=(j+.5*i)*Math.PI/4,x=Math.sin(t),z=Math.cos(t),y=.062-i*.043;
    const r=i===0?.058:.076;
    fin(a,[x*r-.029*z,y,z*r+.029*x],[x*r+.029*z,y,z*r-.029*x],
      [x*(r+.005),y-.054,z*(r+.005)],.019,i===0?0xc08b44:j%2?0x496950:0x3b5446);
  }
  a.prim(UNIT.cyl,0,.065,0,.121,.014,.121,0xf4bc5e);
  a.prim(UNIT.ico,0,.105,0,.071,.091,.059,0x966431);
  return a.build();
}

/** Team colours with the player's chosen uniform applied. Shoulder patches keep the faction colour so sides stay readable. */
function dress(team: number, look?: Look | null) {
  const T = TEAMS[team], c = look ? cosmetic('uniform', look.uniform).colors : undefined;
  return c ? { ...T, uniform: c[0], gear: c[1] } : T;
}
const lk = (look?: Look | null) => (look ? `${look.uniform}.${look.helmet}.${look.pack}` : '');

/** The faction helmet on the four-piece model: only the outline that reads at a distance. */
function farHelmet(a: GeoAcc, T: TeamDef) {
  const c = T.helmetCol;
  if (T.helmet === 'brim') a.box(0, 0.87, 0, 0.28, 0.13, 0.3, c).box(0, 0.815, -0.02, 0.31, 0.03, 0.35, c);
  else if (T.helmet === 'ridged') a.box(0, 0.88, 0.01, 0.25, 0.17, 0.27, c).box(0, 0.975, 0, 0.06, 0.05, 0.24, 0x5b4a33).box(0, 0.79, 0.13, 0.25, 0.12, 0.04, 0x6b5a3c);
  else if (T.helmet === 'hood') a.box(0, 0.88, 0.02, 0.29, 0.16, 0.3, c).box(0, 0.77, 0.05, 0.27, 0.2, 0.24, c);
  else if (T.helmet === 'pot') a.box(0, 0.9, 0, 0.26, 0.14, 0.27, c).box(0, 0.825, 0, 0.36, 0.03, 0.37, c);
  else if (T.helmet === 'cover') a.box(0, 0.88, 0, 0.29, 0.15, 0.31, c);
  else a.box(0, 0.88, 0, 0.24, 0.09, 0.26, c).box(0, 0.845, 0, 0.46, 0.02, 0.48, c);
}

function torsoGeo(team: number, cls: ClassId, skin: number, look?: Look | null) {
  return cached(`t${TEAMS[team].faction}${cls}${skin}${lk(look)}`, () => {
    const T = dress(team, look), a = new GeoAcc();
    const pack = look?.pack ?? 'standard', helmet = look?.helmet ?? 'standard';
    a.box(0, 0.31, 0, 0.48, 0.6, 0.27, T.uniform);
    a.box(0, 0.37, 0, 0.52, 0.42, 0.31, T.gear);
    a.box(0, 0.04, 0, 0.5, 0.1, 0.29, 0x2c2a26);
    a.box(0.27, 0.52, 0, 0.04, 0.12, 0.16, T.accent).box(-0.27, 0.52, 0, 0.04, 0.12, 0.16, T.accent);
    if (pack === 'light') a.box(0, 0.4, 0.17, 0.4, 0.3, 0.06, T.gear).box(0.16, 0.2, 0.19, 0.1, 0.12, 0.08, 0x4a5236).box(-0.16, 0.2, 0.19, 0.1, 0.12, 0.08, 0x4a5236);
    else if (pack === 'radio') a.box(0, 0.4, 0.23, 0.3, 0.42, 0.18, 0x3a4034).box(0.1, 0.78, 0.28, 0.015, 0.55, 0.015, 0x1b1c1d).box(-0.08, 0.63, 0.25, 0.08, 0.05, 0.08, 0x1b1c1d);
    else if (pack === 'ruck') a.box(0, 0.38, 0.27, 0.42, 0.56, 0.26, T.gear).box(0, 0.7, 0.27, 0.36, 0.12, 0.2, 0x4a5236).box(0, 0.1, 0.3, 0.4, 0.14, 0.14, 0x6b6a4a);
    else if (pack === 'aid') a.box(0, 0.38, 0.22, 0.36, 0.36, 0.17, 0xb9412f).box(0, 0.38, 0.31, 0.18, 0.06, 0.02, 0xe6e4da).box(0, 0.38, 0.31, 0.06, 0.18, 0.02, 0xe6e4da);
    else if (pack === 'tools') a.box(0, 0.44, 0.2, 0.4, 0.16, 0.14, 0x6b5a3c).box(0, 0.24, 0.2, 0.4, 0.16, 0.14, 0x5b4a33).box(0.24, 0.3, 0.2, 0.04, 0.5, 0.04, 0x77797a);
    else if (cls === 'support') { a.box(0, 0.36, 0.25, 0.42, 0.5, 0.22, T.gear); a.box(0, 0.12, 0.27, 0.3, 0.16, 0.16, 0x4a5236); }
    else if (cls === 'medic') { a.box(0, 0.38, 0.22, 0.34, 0.4, 0.17, 0xe6e4da); a.box(0, 0.38, 0.31, 0.2, 0.07, 0.02, 0x3f9a55).box(0, 0.38, 0.31, 0.07, 0.2, 0.02, 0x3f9a55); }
    else if (cls === 'leader') a.box(0, 0.4, 0.23, 0.3, 0.42, 0.18, 0x3a4034).box(0.11, 0.82, 0.28, 0.02, 0.62, 0.02, 0x1b1c1d);
    else if (cls === 'marksman') a.box(0, 0.5, 0.14, 0.52, 0.3, 0.24, 0x3f4a34);
    else if (cls === 'scout') a.box(0, 0.42, 0.17, 0.38, 0.22, 0.06, T.gear);
    else if (cls === 'crewman') a.box(0, 0.4, -0.15, 0.36, 0.26, 0.05, 0x2c2f31);
    else a.box(0, 0.36, 0.22, 0.34, 0.42, 0.17, T.gear);
    if (cls === 'engineer') a.box(0.2, 0.1, 0.18, 0.1, 0.3, 0.08, 0xd9b23a);
    a.box(0, 0.74, 0, 0.2, 0.22, 0.22, SKIN[skin]);
    if (helmet === 'cap') a.box(0, 0.87, 0.01, 0.23, 0.07, 0.25, T.uniform).box(0, 0.85, -0.16, 0.2, 0.02, 0.12, T.uniform);
    else if (helmet === 'boonie') a.box(0, 0.88, 0, 0.23, 0.08, 0.25, T.uniform).box(0, 0.85, 0, 0.4, 0.02, 0.42, T.uniform);
    else if (helmet === 'beret') a.box(0.02, 0.88, 0, 0.27, 0.06, 0.28, T.accent).box(0.1, 0.86, 0.02, 0.14, 0.05, 0.24, T.accent).box(-0.07, 0.9, -0.12, 0.05, 0.05, 0.02, 0xd9b23a);
    else if (helmet === 'visor') a.box(0, 0.88, 0, 0.29, 0.15, 0.31, T.gear).box(0, 0.8, -0.14, 0.24, 0.08, 0.04, 0x2b3a44).box(0, 0.815, 0.0, 0.31, 0.03, 0.33, 0x232527);
    else farHelmet(a, T);
    if (cls === 'engineer' && helmet === 'standard') a.box(0, 0.845, 0, 0.29, 0.035, 0.31, 0xd9b23a);
    if (helmet === 'standard') {
      if (cls === 'marksman') a.box(0, 0.86, 0.1, 0.36, 0.2, 0.2, 0x3f4a34);
      else if (cls === 'scout') a.box(0, 0.85, 0, 0.44, 0.02, 0.46, 0x4a5236);
      else if (cls === 'crewman') a.box(0, 0.89, 0.01, 0.3, 0.17, 0.32, 0x2c2f31);
    }
    return a.build();
  });
}

function legGeo(team: number, look?: Look | null) {
  return cached(`l${TEAMS[team].faction}${look?.uniform ?? ''}`, () => {
    const T = dress(team, look);
    return new GeoAcc().box(0, -0.3, 0, 0.18, 0.6, 0.2, T.uniform).box(0, -0.72, -0.02, 0.19, 0.26, 0.26, 0x2a2622).box(0, -0.42, -0.1, 0.16, 0.12, 0.04, T.gear).build();
  });
}

function armsGeo(team: number, cls: ClassId, skin: number, look?: Look | null) {
  return cached(`a${TEAMS[team].faction}${cls}${skin}${look?.uniform ?? ''}`, () => {
    const T = dress(team, look), a = new GeoAcc();
    a.box(0.25, -0.1, -0.2, 0.11, 0.11, 0.5, T.uniform, 0, 0.25, 0);
    a.box(-0.2, -0.1, -0.3, 0.11, 0.11, 0.62, T.uniform, 0, -0.5, 0);
    a.box(0.13, -0.14, -0.42, 0.09, 0.09, 0.1, SKIN[skin]).box(-0.03, -0.12, -0.6, 0.09, 0.09, 0.1, SKIN[skin]);
    const lmg = cls === 'support', short = cls === 'medic' || cls === 'scout';
    if (cls === 'marksman') a.box(0.1, -0.02, -0.4, 0.045, 0.045, 0.3, 0x1b1c1d).box(0.1, -0.07, -1.2, 0.025, 0.025, 0.3, 0x1b1c1d);
    a.box(0.1, -0.1, -0.45, lmg ? 0.08 : 0.06, lmg ? 0.16 : 0.14, 0.52, GUN);
    a.box(0.1, -0.07, short ? -0.82 : -0.9, 0.03, 0.03, short ? 0.26 : 0.42, 0x1b1c1d);
    a.box(0.1, -0.11, -0.12, 0.05, 0.1, 0.22, lmg ? GUN : 0x3a3024);
    if (lmg) a.box(0.1, -0.24, -0.5, 0.13, 0.14, 0.14, 0x4a5236).box(0.1, -0.2, -0.95, 0.02, 0.18, 0.02, 0x1b1c1d);
    else a.box(0.1, -0.22, -0.48, 0.04, 0.16, 0.07, 0x1b1c1d);
    return a.build();
  });
}

import { ferryHull, PortView } from './PearlSound';

class SoldierView {
  readonly mount = new SeatMotion();
  distantTime=0;
  swing=0;
  side=0;
  casualty?:CasualtyMotion;
  poseElapsed=0;
  fallPitch=0;
  fallRoll=0;
  readonly pelvisY: number;
  root = new ActorRoot();
  body = new THREE.Group();
  torso: THREE.Mesh; legL: THREE.Mesh; legR: THREE.Mesh; arms: THREE.Mesh;
  proneK = 0;
  lie = 0; crouchK = 0; kick = 0; moveK = 0;
  rig: SoldierRig | null = null;
  readonly captain:Soldier['captain'];
  private gear?:CarriedGear;
  private performanceGear?:CarriedGear;
  animateFinds(dt:number,reduced:boolean){
    if(!this.finds?.length||!(this.rig instanceof CharacterRig))return;
    const slot=this.rig instanceof FieldCelebrant?'performanceGear':'gear';
    // Attach after batching so articulated discoveries keep their own materials.
    if(!this[slot]){
      this[slot]=new CarriedGear(this.rig);
      this[slot].set(this.finds);
    }
    this[slot].update(dt,reduced);
  }
  get fieldRig(){return this.rig instanceof FieldCelebrant?this.rig.previous:this.rig;}
  stopCelebration(){
    if(!(this.rig instanceof FieldCelebrant))return;
    this.performanceGear?.dispose();this.performanceGear=undefined;
    this.rig.dispose();
    this.rig=this.rig.previous;
  }
  disposeRig(){
    this.stopCelebration();
    this.gear?.dispose();
    if(this.rig instanceof CharacterRig)this.rig.disposeCape();
  }
  look: Look | null;
  wasHidden = true;
  /** the class this view was built for (woodland characters differ by class) */
  cls: Soldier['cls'];
  constructor(public s: Soldier, readonly outfit: Look | null = null,readonly finds?:readonly string[]) {
    this.captain=s.captain;
    this.root.userData.inkActor = true;
    const skin = s.id % SKIN.length;
    const badge=s.companion?.badge;
    const look=this.look=outfit&&badge&&!outfit.badge.startsWith('made-')?{...outfit,badge}:outfit;
    this.cls = s.cls;
    // Match the species used by the close-up character rig.
    const who = WOODLAND ? s.captain?.species ?? CLASS_CHARACTER[s.cls] : undefined;
    const fox = who ? characterMid(who, TEAMS[s.team].faction, look,s.captain) : null;
    this.torso = new THREE.Mesh(fox?.torso ?? torsoGeo(s.team, s.cls, skin, look), sharedMat);
    this.legL = new THREE.Mesh(fox?.leg ?? legGeo(s.team, look), sharedMat);
    this.legR = new THREE.Mesh(fox?.leg ?? legGeo(s.team, look), sharedMat);
    this.arms = new THREE.Mesh(fox?.arms ?? armsGeo(s.team, s.cls, skin, look), sharedMat);
    const shape = who && FIGURE[who];
    if (shape) this.root.userData.inkActorHeight = shape.thigh + shape.shin + shape.torso + .45;
    this.pelvisY = shape ? shape.thigh + shape.shin : .86;
    const spread = shape ? shape.hip+.01 : .12;
    this.torso.position.y = this.pelvisY;
    this.legL.position.set(-spread,this.pelvisY,0); this.legR.position.set(spread,this.pelvisY,0);
    this.arms.position.set(0,shape ? .47*shape.torso : .52,0);
    this.arms.rotation.order = 'YXZ';
    this.torso.add(this.arms);
    this.body.add(this.torso, this.legL, this.legR);
    this.root.add(this.body);
    if(fox&&s.captain){
      const {width,height}=proportions(s.captain);
      this.body.scale.set(width,height,1);
    }
    for (const m of [this.torso, this.legL, this.legR, this.arms]) m.castShadow = true;
    this.root.visible = false;
  }
}

export class VehicleView {
  cable?:THREE.Mesh;
  root = new THREE.Group();
  body: THREE.Mesh;
  doors: THREE.Mesh[] = [];
  loads: THREE.Mesh[] = [];
  wheels: THREE.Mesh[] = [];
  turret: THREE.Group | null = null;
  barrel: THREE.Mesh | null = null;
  mounts: MountView[] = [];
  parts: THREE.Mesh[] = [];
  burnt = false;
  propeller?: THREE.Mesh;
  rotor: THREE.Mesh | null = null;
  tail: THREE.Mesh | null = null;
  /** everything sprung: hull, turret, rotor. Wheels and tracks stay on the ground. */
  chassis = new THREE.Group();
  treads: THREE.Mesh[] = [];
  brakeLights?:THREE.Mesh;
  lamps: THREE.Mesh | null = null;
  steering?: THREE.Mesh;
  needle?: THREE.Mesh;
  readonly restHeight:number[]=[];
  trackTurn = 0;

  constructor(public v: Vehicle,finish?: CoachFinish) {
    const team=TEAMS[v.home.team];
    const T=finish ? {...team,vehicle:coachPaint[finish][0],accent:coachPaint[finish][2]} : team;
    const body = (a: GeoAcc) => {
      if (v.variant === 'standard') coachwork(a, v.type, T);
      fittings(a, v.variant === 'standard' ? v.type : v.variant, T);
      cabinSeats(a, v);
      if(finish)addCoachDetails(a,v,finish);
      return new THREE.Mesh(a.build(), sharedMat);
    };
    const crew = (turret: THREE.Group, height: number) => {
      const pivot = gunnerPivot(v);
      turret.position.set(pivot.x, height, pivot.z);
      return new THREE.Mesh(crewStation(new GeoAcc(), v, height, T.vehicle).build(), sharedMat);
    };
    this.root.rotation.order = 'YXZ';
    const dark = 0x232527, glass = 0x2b3a44;
    if (v.variant === 'airship') {
      const a=new GeoAcc(), gold=0xe3ae59, wood=0x754735;
      a.box(0,0.64,0,2.45,.78,5.4,wood)
        .box(0,2.79,0,2.48,0.13,5.18,T.vehicle)
        .box(0,.93,0,2.5,.18,5.44,gold) // Brass band below the cabin floor and passengers' boots.
        .box(0,5.51,5.93,0.2,3.37,2.34,T.accent,0.36,0,0)
        .box(0,5.42,5.83,5.43,0.15,1.58,T.vehicle);

      for(const side of [-1,1]) {
        for(const z of [-1.96,0,1.96]) {
          a.box(side*1.56,3.04,z,0.074,3.99,0.074,wood,0,0,-side*0.27)
            .box(side*1.14,1.90,z*1.26,0.09,1.79,0.09,gold);
        }
        a.box(side*1.32,1.52,1.94,0.28,0.45,0.29,0xffd45a);
      }
      if(v.promenade){
        // Braced port observation gallery. The floor is also used by
        // infantryFloor and the rail limits in VehicleContact.
        for(let i=0;i<7;i++)a.box(1.41+i*.24,1.21,0,.233,.14,5.05,i%2?wood:0xb97948);
        for(const z of [-2.45,-1.25,0,1.25,2.45]){
          a.box(2.94,1.75,z,.095,1,.095,gold).box(2.13,.82,z,1.72,.13,.13,wood,0,0,.38);
          if(Math.abs(z)>2)a.box(2.12,2.19,z,1.67,.115,.115,gold);
        }
        for(const y of [1.64,2.19])a.box(2.94,y,0,.11,.11,5.01,y<2?wood:gold);
      }
      this.body=body(a);
      this.propeller = new THREE.Mesh(flightBlades('airship'), sharedMat);
      this.propeller.position.set(0,1.34,2.95);
      this.root.add(this.propeller); this.parts.push(this.propeller);
    } else if (v.variant === 'train') {
      const a=new GeoAcc(), iron=0x38363a, brass=0xcb9747;
      a.box(0,0.78,0,2.72,0.53,8.1,iron).box(0,1.1,0,2.84,0.14,8.15,T.accent)
        .prim(UNIT.cyl,0,1.99,-1.88,1.96,4.15,1.96,iron,Math.PI/2)
        .prim(UNIT.cyl,0,3.09,-3.15,0.51,1.24,0.51,iron)
        .prim(UNIT.cyl,0,3.69,-3.15,0.76,0.21,0.76,brass)
        .box(0,1.34,1.97,2.52,.44,3.92,T.vehicle)
        .box(0,3.54,1.97,2.83,0.21,4.16,T.truck)
        .box(0,1.84,3.96,2.49,.65,0.09,0x684632);
      for(const side of [-1,1]) {
        a.box(side*1.19,1.83,1.97,.11,.62,3.86,T.vehicle);
        for(const z of [0.16,1.47,2.72,3.81]) a.box(side*1.19,2.76,z,.096,1.4,.1,brass);
        for(const z of [-3,-1,1,3]) this.addWheel(cached('engineWheel',()=>carriageWheel(1.23,0.25)),side*1.04,0.68,z);
        a.box(side*1.25,0.64,0,0.14,0.14,6.28,brass).box(side*0.94,1.94,4,0.22,0.24,0.14,0xfa6523);
      }
      for (const z of [-3.86,-2.3,-0.8]) a.prim(UNIT.cyl,0,1.99,z,2.02,0.14,2.02,brass,Math.PI/2);
      this.body=body(a);
    } else if (v.variant === 'plane') {
      const a=new GeoAcc(), linen=0xf2cd8c;
      // Twin fins leave the rear gunner a sightline down the centre.
      a.box(0,1.29,2.99,3.31,0.13,0.87,T.vehicle);
      for(const side of [-1,1]) {
        a.box(side*1.36,1.61,2.91,.14,.792,.89,T.accent)
          .box(side*1.36,2,2.91,.17,.078,.92,linen);
        a.box(side*.51,1.55,-.04,.089,.52,2.42,T.vehicle).box(side*.51,1.82,-.04,.109,.06,2.45,linen);
        for(const y of [1.11,3.09]) {
          a.box(side*2.23,y,-0.87,4.49,0.15,1.61,linen)
            .box(side*4.44,y,-0.87,0.58,0.16,1.62,T.accent)
            .box(side*2.23,y,-1.64,4.46,0.18,0.15,0x925c36);
        }
        for(const x of [0.83,3.58]) for(const z of [-1.35,-0.42]) a.box(side*x,2.1,z,0.075,1.98,0.075,dark);
        a.box(side*0.72,0.7,-1.43,0.13,0.95,0.14,dark,0,0,side*0.48);
        this.addWheel(cached('pipit',()=>carriageWheel(0.8,0.21)),side*0.89,0.4,-1.43);
      }
      this.body=body(a);
      this.propeller = new THREE.Mesh(flightBlades('plane'), sharedMat);
      this.propeller.position.set(0,1.36,-3.078);
      this.root.add(this.propeller); this.parts.push(this.propeller);
    } else if (v.variant === 'recovery') {
      const a = new GeoAcc(), iron=0x49413e, brass=0xe6a33b;
      a.box(0,0.71,0,2.38,0.46,5.75,iron).box(0,1.21,-2.52,2.26,0.62,.75,T.vehicle)
        .box(0,2.79,-1.43,1.23,0.18,0.36,brass).box(0,1.06,1.12,2.24,0.25,3.48,T.vehicle)
        .box(0,1.49,0.01,1.69,0.7,0.89,iron).box(0,2.08,1.24,0.39,0.38,3.38,brass,-0.44,0,0)
        .box(0,2.12,2.72,0.07,1.22,0.07,dark).box(0,1.53,2.72,0.25,0.2,0.21,iron);
      for (const side of [-1,1]) {
        a.box(side*1.09,1.21,-1.4,.12,.63,1.52,T.vehicle);
        a.box(side*0.91,1.41,1.19,0.44,0.62,2.8,T.truck).box(side*0.91,1.69,1.19,0.48,0.12,2.85,T.accent)
          .box(side*0.82,1.28,-2.89,0.37,0.23,0.11,0xffe3a1);
        for(const z of [-1.95,0.94,2.2]) this.addWheel(cached('wheelT',()=>carriageWheel(1.06,0.4)),side*1.18,0.53,z);
      }
      this.body = body(a);
    } else if (v.variant === 'amphibian') {
      const a = new GeoAcc();
      shell(a,T.vehicle,[[-2.68,1,.91,.16],[-1.97,.57,1.16,.41],[1.9,.57,1.16,.41],[2.34,.78,1.1,.34]]);
      a.box(0,.98,0,2.38,0.09,4.6,T.accent)
        .box(0,1.97,-1.63,0.06,1.46,0.08,T.vehicle)
        .box(0,1.26,2.26,2.12,0.45,0.14,T.vehicle);
      for (const side of [-1,1]) {
        a.box(side*1.09,1.28,0.3,0.18,0.44,3.78,T.vehicle)
          .box(side*1.09,1.5,0.3,0.21,0.06,3.87,0x694834)
          .box(side*0.79,1.21,-2.28,0.28,0.2,0.18,0xffe6a0);
        for(const z of [-1.55,0,1.55]) this.addWheel(cached('otter',()=>carriageWheel(0.89,0.33)),side*1.12,0.445,z);
        for(const z of [-1.64,-.12]) a.box(side*1.01,2.08,z,.07,1.31,.07,T.truck);
      }
      this.body = body(a);
    } else if (v.variant === 'sidecar') {
      const a = new GeoAcc(), saddle = 0x543324;
      a.box(-0.45,0.52,0,0.46,0.42,1.42,dark)
        .box(-0.45,0.84,-0.38,0.49,0.32,0.68,T.vehicle,-0.1,0,0)
        .box(-0.45,0.83,0.36,0.48,0.17,0.84,saddle)
        .box(-0.45,1.01,-0.43,0.065,0.38,0.065,dark,0.75,0,0)
        .box(-0.45,.879,-0.94,0.249,.21,0.22,0xffdc85)
        .box(-0.45,0.79,1,0.34,0.22,0.49,T.vehicle)
        .box(-0.45,0.81,1.26,0.21,0.12,0.05,0xbd3523);
      for (const dx of [-0.16,0.16]) {
        a.box(-0.45+dx,0.74,-0.88,0.06,0.96,0.06,0xb88c47,0.39,0,0)
          .box(0.45+dx*2.45,0.66,0.14,0.08,0.38,1.56,T.vehicle)
          .box(0.45+dx*2.45,0.84,0.14,0.09,0.04,1.58,T.accent);
      }
      shell(a,T.vehicle,[[-.95,.74,.19,.13],[-.46,.67,.43,.28],[.6,.57,.42,.18],[.91,.61,.33,.18]],.45);
      a.box(0,0.41,0.21,1.62,0.13,0.9,dark)
        .box(0.45,0.874,-0.44,0.72,0.122,0.06,glass,0.4,0,0)
        .box(0.45,0.86,0.73,0.74,0.48,0.21,saddle);
      this.body = body(a);
      const wheel = cached('pipit',()=>carriageWheel(0.8,0.21));
      for (const [x,z] of [[-0.45,-1],[-0.45,1],[0.94,0.45]]) this.addWheel(wheel,x,0.4,z);
    } else if (v.type === 'rover') {
      const a = new GeoAcc();
      a.box(0, 0.58, 0, 1.9, 0.3, 4.1, T.vehicle).box(0, 0.97, -1.35, 1.8, 0.3, 1.3, T.vehicle).box(0, 0.82, -2.06, 1.6, 0.38, 0.08, dark);
      a.box(0.92, .95, 0.3, 0.08, .45, 2.2, T.vehicle).box(-0.92,.95,0.3,0.08,.45,2.2,T.vehicle)
        .box(0,.9,1.73,1.8,.37,.61,T.vehicle);
      a.box(0, 0.5, -2.14, 2.0, 0.16, 0.12, dark).box(0, 0.5, 2.1, 2.0, 0.16, 0.12, dark);
      a.box(0, 1.125, -1.35, 0.34, 0.02, 1.3, T.accent).box(0.96, 0.75, 0.3, 0.02, 0.16, 1.4, T.accent).box(-0.96, 0.75, 0.3, 0.02, 0.16, 1.4, T.accent);
      a.prim(UNIT.cyl, 0, 1.15, 2.2, 0.8, 0.26, 0.8, dark, Math.PI / 2, 0, 0);
      this.body = body(a);
      const wg = cached('wheelR', () => carriageWheel(0.94, 0.408));
      for (const [x, z] of [[-1.02, -1.35], [1.02, -1.35], [-1.02, 1.35], [1.02, 1.35]]) this.addWheel(wg, x, 0.47, z);
    } else if (v.type === 'atv') {
      const a = new GeoAcc();
      a.box(0, 0.62, 0, 0.95, 0.34, 2.1, T.vehicle).box(0, 0.92, 0.35, 0.5, 0.2, 1.05, 0x2a2826).box(0, 0.86, -0.75, 0.7, 0.26, 0.7, T.vehicle);
      a.box(0, 1.0, -0.5, 0.07, 0.3, 0.07, dark).box(0, 0.86, -1.12, 0.8, 0.05, 0.4, dark).box(0, 0.86, 1.05, 0.8, 0.05, 0.4, dark);
      a.box(0.3, 0.9, -1.1, 0.16, 0.14, 0.06, 0xf1e9c4).box(-0.3, 0.9, -1.1, 0.16, 0.14, 0.06, 0xf1e9c4).box(0, 0.8, 0, 0.98, 0.04, 0.6, T.accent);
      for (const sx of [-1, 1]) for (const sz of [-0.82, 0.82]) a.box(sx * 0.62, 0.78, sz, 0.42, 0.06, 0.8, T.vehicle);
      this.body = body(a);
      const wg = cached('wheelV', () => carriageWheel(0.74, 0.34));
      for (const [x, z] of [[-0.66, -0.82], [0.66, -0.82], [-0.66, 0.82], [0.66, 0.82]]) this.addWheel(wg, x, 0.37, z);
    } else if (v.type === 'medic') {
      const a = new GeoAcc(), white = 0xe4e6e1, mark = 0x1f9c8a;
      a.box(0,.75,0,2.2,.41,5.6,0x3a3d36).box(0,1.15,-2.9,2.1,.5,.63,white);
      a.box(0,2.85,-1.6,1,.13,.26,0x3fa7d6).box(0,.72,-3.24,2.3,.2,.12,dark);
      for (const s of [-1,1]) {
        a.box(s*1.12,1.25,.85,.09,.69,3.8,white).box(s*1.12,2.1,.84,.09,1.22,.98,white);
        a.box(s*1.17,2.1,.84,.034,.8,.24,mark).box(s*1.17,2.1,.84,.034,.24,.8,mark);
        a.box(s*1.17,1.13,.85,.02,.16,3.6,T.accent);
      }
      a.box(0,2.53,2.75,2.25,.38,.091,white).box(0,2.53,2.805,.32,.094,.025,mark)
        .box(0,2.53,2.805,.094,.32,.025,mark);
      this.body = body(a);
      const wg = cached('wheelT', () => carriageWheel(1.06, 0.4));
      for (const z of [-2.0, 1.9]) for (const x of [-1.15, 1.15]) this.addWheel(wg, x, 0.53, z);
    } else if (v.type === 'tank') {
      const a = new GeoAcc(), trk = 0x2a2b2a;
      shell(a,T.vehicle,[[-3.24,1.02,1.52,.38],[-2.23,1.02,1.65,.47],[2.9,1.02,1.65,.43],[3.45,1.03,1.49,.36]]);
      a.box(0, 0.98, -3.3, 3.0, 0.72, 1.3, T.vehicle, 0.5, 0, 0).box(0, 1.47, 2.3, 2.4, 0.12, 2.0, 0x3f4338);
      for (const sx of [-1, 1]) {
        a.box(sx * 1.62, 0.55, 0, 0.72, 1.0, 7.1, trk).box(sx * 1.62, 1.1, 0, 0.86, 0.1, 7.2, T.vehicle).box(sx * 1.99, 1.0, 0.2, 0.03, 0.2, 5.6, T.accent);
        for (let z = -2.8; z <= 2.81; z += 1.12) a.prim(UNIT.cyl6, sx * 1.99, 0.52, z, 0.74, 0.06, 0.74, 0x4a4c48, 0, 0, Math.PI / 2, 0);
      }
      a.box(1.0, 1.2, -3.75, 0.3, 0.18, 0.08, 0xf1e9c4).box(-1.0, 1.2, -3.75, 0.3, 0.18, 0.08, 0xf1e9c4).box(0, 1.2, 3.5, 2.2, 0.5, 0.2, 0x3a3d36);
      a.prim(UNIT.cyl,0,1.68,-.2,1.92,.52,1.92,T.vehicle);
      this.body = body(a);
      this.turret = new THREE.Group();
      const tm = crew(this.turret,1.5);
      this.barrel = new THREE.Mesh(coachFigurehead('stag',T.vehicle,T.accent),sharedMat);
      this.barrel.position.set(0, 0.45, -1.5);
      this.turret.add(tm, this.barrel);
      this.root.add(this.turret);
      this.parts.push(tm, this.barrel);
    } else if (v.type === 'heli') {
      const a = new GeoAcc();
      shell(a,T.vehicle,[[-3.64,1.42,.54,.36],[-2.81,1.2,1.04,.41],[-2.57,.79,1.13,.12],[1.54,.79,1.13,.12],[2.4,1.85,.49,.48]]);
      shell(a,T.vehicle,[[-2.74,2.52,1.06,.08],[-1.87,2.64,1.14,.12],[1.58,2.64,1.14,.12],[2.43,2.08,.45,.19]]);
      a.box(0, 2.0, 3.7, 0.5, 0.5, 4.6, T.vehicle).box(0, 2.75, 5.75, 0.12, 1.5, 0.9, T.vehicle).box(0, 2.1, 5.6, 1.6, 0.08, 0.5, T.vehicle).box(0, 2.82, -0.2, 1.3, 0.5, 2.4, 0x3a3d36);
      a.prim(UNIT.cyl, 0, 3.15, -0.2, 0.2, 0.3, 0.2, dark);
      for (const sx of [-1, 1]) {
        a.box(sx * 1.05, 0.1, -0.3, 0.12, 0.12, 4.4, dark).box(sx * 1.05, 0.4, -1.5, 0.08, 0.6, 0.08, dark).box(sx * 1.05, 0.4, 0.9, 0.08, 0.6, 0.08, dark);
        // Recess the door sill where each gunner sits facing outboard.
        for (const [z,d] of [[-1.78,1.61],[.916,1.454]]) {
          a.box(sx*1.11,1.08,z,.06,.5,d,T.vehicle).box(sx*1.144,.98,z,.03,.16,d,T.accent);
        }
        a.box(sx*1.128,.86,-.393,.23,.104,1.164,T.accent);
        for(const z of [-2.6,-1.17,1.55]) a.box(sx*1.078,1.92,z,.095,1.45,.1,T.vehicle);
      }
      this.body = body(a);
      this.rotor = new THREE.Mesh(flightBlades('heli'), sharedMat);
      this.rotor.position.set(0, 3.32, -0.2);
      this.tail = new THREE.Mesh(flightBlades('tail'), sharedMat);
      this.tail.position.set(0.14, 2.8, 5.75);
      this.root.add(this.rotor, this.tail);
      this.parts.push(this.rotor, this.tail);
    } else if(v.freighter){
      this.body=ferryHull(T.vehicle);
      const a = new GeoAcc();
      cabinSeats(a, v);
      const benches = new THREE.Mesh(a.build(), sharedMat);
      this.root.add(benches);
      this.parts.push(benches);
      for(const side of [-1,1])for(const z of [3.18,4.92]){
        const a=new GeoAcc();
        a.box(0,.41,0,1.2,.82,1.5,0x965835);
        for(const dz of [-.59,.59])a.box(0,.42,dz,1.24,.88,.115,0x452f26);
        for(const dx of [-.51,.51])a.box(dx,.85,0,.12,.065,1.52,0xe5ab53);
        a.box(0,.85,0,.51,.05,.6,0xfaf1d0);
        const cargo=new THREE.Mesh(a.build(),sharedMat);
        cargo.position.set(side*1.65,1.43,z);
        this.loads.push(cargo);this.chassis.add(cargo);
      }
    } else if (v.type === 'boat') {
      const a = new GeoAcc(), hull = 0x4b5560;
      shell(a,hull,[[-3.94,.47,.06,.43],[-2.77,.32,1.24,.497],[-1.4,.31,1.27,.51],[2.81,.31,1.27,.51],[3.31,.35,1.12,.45]]);
      a.box(0,0.8,0.1,2.3,0.06,6.0,0x6d7377);
      a.box(0,1.09,-.06,1.7,.52,.11,T.vehicle).box(0,2.89,1.4,.05,1.02,.05,dark);
      for (const sx of [-1, 1]) a.box(sx * 1.2, 1.05, 0.4, 0.05, 0.05, 5.2, dark).box(sx * 1.26, 0.55, 0.3, 0.02, 0.2, 5.2, T.accent);
      a.box(0, 0.45, 3.4, 0.7, 0.7, 0.5, 0x2a2b2a);
      this.body = body(a);
      this.turret = new THREE.Group();
      const tm = crew(this.turret,.85);
      this.barrel = new THREE.Mesh(coachFigurehead('gull',T.vehicle,T.accent),sharedMat);
      this.barrel.position.set(0, 0.45, -0.3);
      this.turret.add(tm, this.barrel);
      this.root.add(this.turret);
      this.parts.push(tm, this.barrel);
    } else if (v.type === 'truck') {
      const a = new GeoAcc();
      a.box(0, 0.78, 0.2, 2.3, 0.36, 6.4, 0x3a3d36);
      a.box(0,1.2,-3.31,2.2,.55,.58,T.vehicle).box(0,1.547,-3.064,2.366,.134,.113,dark);
      a.box(0.75, 1.2, -3.62, 0.3, 0.2, 0.06, 0xf1e9c4).box(-0.75, 1.2, -3.62, 0.3, 0.2, 0.06, 0xf1e9c4).box(0, 0.75, -3.66, 2.4, 0.2, 0.12, dark);
      a.box(0,1.06,1.15,2.4,.29,4.3,T.vehicle).box(0,1.53,-.98,2.4,.68,.08,T.vehicle);
      for (const side of [-1,1]) {
        if (side > 0) a.box(side*1.16,1.445,1.15,.08,.57,4.3,T.vehicle);
        else a.box(-1.16,1.445,-.57,.08,.57,.86,T.vehicle)
          .box(-1.16,1.445,2.105,.08,.57,2.39,T.vehicle)
          .box(-1.188,1.227,.385,.237,.093,1.06,dark);
      }
      // One pair of chests behind the cab and the other cargo under the benches.
      // Loading or unloading never puts a crate through an occupied seat.
      for (const z of [-.55,.78,2.22]) {
        const under = z > 0;
        const load = new THREE.Mesh(cached(under ? 'benchCargo' : 'cabCargo', () => {
          const cargo = new GeoAcc(), w = under ? .44 : .96, h = under ? .205 : .63, d = under ? .82 : .68;
          for (const side of [-1,1]) {
            const x = side * (under ? .76 : .51);
            cargo.box(x,h/2,0,w,h,d,0x776344).box(x,h,0,w+.025,.045,d+.03,0xb7804e);
            for (const dx of [-.31,.31]) cargo.box(x+dx*w,h/2,0,.064,h+.056,d+.055,0x403931);
            cargo.box(x,h*.75,d*.52,.102,.092,.047,0xecba64);
          }
          return cargo.build();
        }), sharedMat);
        load.position.set(0,1.22,z);
        this.loads.push(load); this.chassis.add(load);
      }
      for (const side of [-1,1]) {
        if (side > 0) a.box(side*1.21,1.4,1.15,.02,.2,4.12,T.accent);
        else a.box(-1.21,1.4,-.525,.02,.2,.77,T.accent).box(-1.21,1.4,2.06,.02,.2,2.3,T.accent);
        for (const z of [-.88,-.24,1.08,1.62,2.92,3.2]) a.box(side*1.224,1.405,z,.046,.453,.061,dark);
      }
      this.body = body(a);
      const wg = cached('wheelT', () => carriageWheel(1.06, 0.4));
      for (const z of [-2.5, 1.0, 2.4]) for (const x of [-1.2, 1.2]) this.addWheel(wg, x, 0.53, z);
    } else {
      const a = new GeoAcc();
      shell(a,T.vehicle,[[-2.54,1,1.45,.38],[-1.8,1,1.51,.41],[2.48,1,1.51,.45],[3.02,1,1.39,.42]]);
      a.box(0, 0.72, 0, 2.5, 0.5, 5.6, 0x3a3d36);
      a.box(0, 1.08, -2.85, 2.9, 0.95, 1.3, T.vehicle, 0.55, 0, 0);
      a.prim(UNIT.cyl,0,1.66,-.3,1.56,.612,1.56,0x3f4338);
      for(const side of [-1,1]) a.box(side*1.31,1.57,.15,.128,.47,5.38,T.vehicle);
      a.box(1.46, 1.3, 0.2, 0.03, 0.22, 4.6, T.accent).box(-1.46, 1.3, 0.2, 0.03, 0.22, 4.6, T.accent);
      a.box(1.1, 1.25, -3.2, 0.3, 0.2, 0.08, 0xf1e9c4).box(-1.1, 1.25, -3.2, 0.3, 0.2, 0.08, 0xf1e9c4);
      a.box(0, 1.0, 3.04, 1.4, 0.9, 0.08, 0x3a3d36);
      for (const sx of [-1.5, 1.5]) a.box(sx, 1.05, 0.2, 0.08, 0.3, 5.2, 0x3a3d36);
      this.body = body(a);
      const wg = cached('wheelA', () => carriageWheel(1.14, 0.42));
      for (const z of [-2.1, 0, 2.1]) for (const x of [-1.42, 1.42]) this.addWheel(wg, x, 0.57, z);
      this.turret = new THREE.Group();
      const tm = crew(this.turret,1.85);
      this.barrel = new THREE.Mesh(coachFigurehead('fox',T.vehicle,T.accent),sharedMat);
      this.barrel.position.set(0, 0.3, -0.95);
      this.turret.add(tm, this.barrel);
      this.root.add(this.turret);
      this.parts.push(tm, this.barrel);
    }
    this.root.add(this.body);
    if(!v.freighter){
      const seat=seatLayout(v,0), bar=usesBars(v);
      this.steering=new THREE.Mesh(cached(bar?'handlebars':'steeringRim',()=>steeringGeometry(bar)),sharedMat);
      this.steering.position.set(seat.x,seat.y+controlHub.height,seat.z-controlHub.forward);
      this.chassis.add(this.steering);
      this.parts.push(this.steering);
      if(!bar){
        this.needle=new THREE.Mesh(cached('speedNeedle',()=>new GeoAcc().box(0,.017,0,.008,.041,.008,0xcc3422).build()),sharedMat);
        this.needle.position.set(seat.x-.096,seat.y+.869,seat.z-.495);
        this.chassis.add(this.needle);
        this.parts.push(this.needle);
      }
    }
    this.parts.push(this.body);
    for (const mount of v.mounts) {
      const model = new MountView(mount.seat, mount, T.vehicle, T.accent);
      model.sync(v, this.chassis, 0);
      this.mounts.push(model);
      this.chassis.add(...model.pieces);
      this.parts.push(...model.pieces);
    }
    for (const p of this.parts) { p.castShadow = true; p.receiveShadow = true; }
    // sprung mass rides on the chassis group
    for (const c of [...this.root.children]) if (!this.wheels.includes(c as THREE.Mesh)) this.chassis.add(c);
    this.root.add(this.chassis);
    if (v.type === 'tank') {
      // track cleats that run along the top and bottom of each track
      const tg = cached('treads', () => { const a = new GeoAcc(); for (let z = -3.375; z <= 3.376; z += 0.45) a.box(0, 0, z, 0.77, 0.07, 0.2, 0x393635); return a.build(); });
      for(const sx of [-1,1])for(const y of [0.045,1.06]){
        const t=new THREE.Mesh(tg,sharedMat);t.position.set(sx*1.62,y,0);
        this.root.add(t);this.treads.push(t);this.parts.push(t);
      }
    }
    // lamps: glowing lenses switched on at night while crewed
    const L: Record<string, number[][]> = { rover: [[0.6, 0.86, -2.13], [-0.6, 0.86, -2.13]], atv: [[0.3, 0.9, -1.14], [-0.3, 0.9, -1.14]], medic: [[0.72, 1.15, -3.26], [-0.72, 1.15, -3.26]], tank: [[1.0, 1.2, -3.8], [-1.0, 1.2, -3.8]], truck: [[0.75, 1.2, -3.66], [-0.75, 1.2, -3.66]], apc: [[1.1, 1.25, -3.25], [-1.1, 1.25, -3.25]], heli: [[0, 0.9, -3.5]], boat: [[0, 2.1, -0.1]] };
    if (v.spec.move==='air') L.rover=[];
    if (v.variant==='recovery') L.rover=[[-0.82,1.28,-2.96],[0.82,1.28,-2.96]];
    if (v.variant==='amphibian') L.rover=[[-0.79,1.21,-2.39],[0.79,1.21,-2.39]];
    if (v.variant==='sidecar') L.rover=[[-0.45,.879,-1.146]];
    const lg = new GeoAcc();
    for (const [x, y, z] of L[v.type] ?? []) lg.box(x, y, z, 0.3, 0.2, 0.05, 0xffffff);
    const tailZ = v.spec.hz + 0.05;
    if(v.spec.move==='ground'&&v.variant!=='train'&&v.type!=='tank'){
      const stops=new GeoAcc();
      const key=v.variant==='standard'?v.type:v.variant;
      const tail:Record<string,number[]>={rover:[.773,.876,2.143],truck:[.966,.825,3.487],
        medic:[.966,.825,2.887],recovery:[.966,.825,2.957],amphibian:[.879,1.217,2.403],
        atv:[.645,.796,1.264],apc:[.633,1.165,3.221]};
      const pair=tail[key];
      if(pair)for(const side of [-1,1])stops.box(side*pair[0],pair[1],pair[2],.13,.099,.027,0xff190e);
      else stops.box(-.45,.81,1.294,.162,.087,.025,0xff190e);
      this.brakeLights=new THREE.Mesh(stops.build(),lampMat);
      this.brakeLights.visible=false;
      this.chassis.add(this.brakeLights);
    }
    if (v.spec.move==='ground') for (const sx of [-1, 1]) lg.box(sx * (v.spec.hx - 0.25), 0.95, tailZ, 0.2, 0.12, 0.04, 0xff2a1a);
    this.lamps = new THREE.Mesh(lg.build(), lampMat);
    this.lamps.visible = false;
    this.chassis.add(this.lamps);
    if (v.type === 'medic' || v.type === 'truck') {
      const medic = v.type === 'medic';
      for (const side of [-1,1]) {
        const door = new THREE.Mesh(new GeoAcc()
          .box(0,0,.66,.08,.64,1.32,medic ? 0xe4e6e1 : T.vehicle)
          .box(0,.35,.66,.097,.056,1.32,T.accent)
          .box(0,.19,1.12,.13,.06,.22,dark).build(),sharedMat);
        door.position.set(side*(medic ? 1.12 : 1.17),1.29,medic ? -2.6 : -3);
        this.doors.push(door); this.chassis.add(door);this.parts.push(door);
      }
    }
  }

  private addWheel(g: THREE.BufferGeometry, x: number, y: number, z: number) {
    const w = new THREE.Mesh(g, sharedMat);
    w.position.set(x, y, z);
    w.rotation.order = 'YXZ';
    w.castShadow = true;
    this.root.add(w);
    this.restHeight.push(y);
    this.wheels.push(w);
    this.parts.push(w);
  }
}

/** Mirrors simulation entities into scene objects with procedural animation. */
export class EntityViews {
  sounds?:SoundCues;
  private readonly lens=new THREE.Frustum();
  private readonly clip=new THREE.Matrix4();
  private readonly bounds=new THREE.Sphere(new THREE.Vector3(),3.4);
  private readonly sweep=new CameraSweep();
  readonly animationCounts={solved:0,skipped:0,distant:0};
  /** The currently displayed rig, including any full-body performance. */
  actor(s:Soldier){return this.soldiers.find(v=>v.s===s);}
  private createRig(v:SoldierView) {
    const s=v.s;
    const rig=WOODLAND && CLASS_CHARACTER[s.cls] ? new CharacterRig(s,v.look) : new SoldierRig(s,v.look);
    v.root.add(rig.root);
    if(s.isPlayer&&rig instanceof CharacterRig&&rig.character==='fox'){
      fieldFox.set(this.scene,rig.root);
      rig.root.userData.inkHero=true;
    }else this.batch?.adopt(rig.root);
    return rig;
  }
  /** Include one real near model in the renderer's deployment warm-up.
   * The flowing cape and skinned wrists bypass the distant actor batch.
   * Retain the model for play but don't bias the initial distance test. */
  async prepareRivet(){
    this.prepareCloseActor()
    const rig=this.actor(this.m.player)?.rig
    if(!(rig instanceof CharacterRig)||!rig.rivet)return
    let timer:number|undefined
    try{
      await Promise.race([rig.rivet.ready,new Promise<void>(resolve=>{timer=window.setTimeout(resolve,4500)})])
    }finally{clearTimeout(timer)}
  }
  prepareCloseActor() {
    if(!WOODLAND)return;
    const v=this.soldiers.find(view=>view.s.isPlayer && CLASS_CHARACTER[view.cls])
      ?? this.soldiers.find(view=>CLASS_CHARACTER[view.cls]);
    if(!v || v.rig)return;
    v.rig=this.createRig(v);
    if(v.rig instanceof CharacterRig) {
      v.rig.prepareCape();
      // The first field celebration uses a jaw morph outside the rigid
      // batch. Keep its shader resident between short-lived performers.
      const head=new THREE.Mesh(speakingHead(v.rig.character,v.rig.joints.head.geometry),sharedMat);
      head.name='Celebration shader warm-up';
      head.castShadow=true;
      head.visible=false;
      this.group.add(head);
    }
    v.rig.root.visible=false;
  }
  lodScale = 1;
  /** Large live arenas use the Captain's existing mid-distance model outside rig range. */
  captainDistanceLod = false;
  particleScale = 1;
  reducedMotion = false;
  showCarriedWeapons = true;
  private airdrop?:MechDropView;
  private powers?:PowerView;
  private signatures?:SignatureView;
  private remoteSkills=new Map<Soldier,{match:Match,powers?:PowerView,signature?:SignatureView}>();
  private port?:PortView;
  private soldiers: SoldierView[] = [];
  private readonly bladeActors=new Map<Soldier,{rig:MeleeRig;cls:ClassId;look:Look|null;victim:boolean}>();

  private readonly bladePoses=new Map<Soldier,import('../sim/FieldMelee').FieldMelee>();
  private drawBlades(dt:number,film:boolean,cam:THREE.Camera){
    const m=this.m,poses=this.bladePoses;
    poses.clear();
    if(!film&&m.botBlades)for(const b of m.botBlades.values()){
      if(!b.active||b.owner.pos.distanceToSquared(cam.position)>105**2)continue;
      poses.set(b.owner,b);
      if(b.finishing)poses.set(b.victim!,b);
    }
    if(!film&&m.playerBlades)for(const b of m.playerBlades.values()){
      if(!b.active||b.owner!==m.player&&b.victim!==m.player&&b.owner.pos.distanceToSquared(cam.position)>105**2)continue;
      poses.set(b.owner,b);
      if(b.finishing)poses.set(b.victim!,b);
    }
    for(const [soldier,item] of this.bladeActors){
      const b=poses.get(soldier);
      if(b&&
         item.cls===soldier.cls&&item.look===this.actor(soldier)?.look&&item.victim===(soldier===b.victim))continue;
      item.rig.dispose();
      this.bladeActors.delete(soldier);
    }
    for(const [soldier,b] of poses){
      const victim=soldier===b.victim;
      const f=victim?b.reaction!:b.fighter;
      let actor=this.bladeActors.get(soldier);
      if(!actor){
        const look=this.actor(soldier)?.look??null;
        const rig=new ArenaCombatRig(f,soldier.cls,{soldier,look});
        actor={rig,cls:soldier.cls,look,victim};
        this.bladeActors.set(soldier,actor);
        this.scene.add(rig.root);
        rig.weapon.visible=!victim;
      }
      const rig=actor.rig;
      const first=soldier===m.player&&!film&&!victim&&!soldier.showBody&&!b.finishing;
      rig.firstPerson(first);
      rig.tick(f,dt,m.time,false,this.reducedMotion,{x:soldier.pos.x,z:soldier.pos.z,yaw:f.yaw,progress:f.progress});
      if(first){
        // Keep the animated hands below the sightline at every field eye
        // height (including crouch), independent of the species' stature.
        rig.root.quaternion.copy(cam.quaternion);
        rig.root.position.set(0,-rig.eyeHeight,-.035).applyQuaternion(cam.quaternion).add(cam.position);
      }else{
        rig.root.rotation.set(0,f.yaw,0,'YXZ');
        rig.root.position.y+=soldier.pos.y;
      }
    }
    if(this.bladeActors.size)ArenaCombatRig.perform(Array.from(this.bladeActors.values(),item=>item.rig));
  }
  private undead: ZombieView[] = [];
  private crowns=new Map<number,THREE.Mesh>();
  private vehicles: VehicleView[] = [];
  private walkers = new Map<number,MechView>();
  private bags = new Map<number, THREE.Mesh>();
  private boxes = new Map<number, THREE.Mesh>();
  private extra = new Map<number, THREE.Mesh>();
  private wards = new Map<Structure, { crystal: THREE.Mesh; pulse: THREE.Mesh; flashUntil: number }>();
  private nades: THREE.Mesh[] = [];
  private group = new ActorLayer();
  private t = 0;
  private flock: THREE.Group[]=[];
  private nextFlight=0;

  private readonly playerLooks=new Map<ClassId,Look>();
  private baseLook(cls:ClassId){
    return this.wardrobe instanceof Map?this.wardrobe.get(cls)??null:this.wardrobe;
  }
  lookFor(cls:ClassId){
    return this.playerLooks.get(cls)??this.baseLook(cls);
  }
  private findsFor(s:Soldier){
    return s===this.m.player?this.localFinds??s.captain?.finds:s.captain?.finds;
  }
  private squadOutfit(s:Soldier,cls:ClassId){
    const p=this.m.player;
    if(s===p)return this.lookFor(cls);
    return s.team===p.team&&(s.squad===p.squad||s.companion)?this.baseLook(cls):null;
  }
  constructor(private scene: THREE.Scene, private m: Match, private flags: FlagView[],
    private wardrobe: Look | Map<ClassId,Look> | null = null, skin:UndeadSkin|null=null, private readonly localFinds?:readonly string[]) {
    if(skin && wardrobe instanceof Map)
      for(const [cls,look] of wardrobe)this.playerLooks.set(cls,undeadLook(look,skin));
    else if(m.loot && wardrobe instanceof Map)
      for(const [cls,look] of wardrobe)this.playerLooks.set(cls,lootLook(look,m.loot.gear));
    scene.add(this.group);
    const look=this.lookFor(m.player.cls);
    if(m.scenario?.journey?.carrier)this.port=new PortView(this.group,m.scenario.journey);
    for (const s of m.soldiers) {
      if(s.zombie){
        const v=new ZombieView(s);
        this.undead.push(v);
        this.group.add(v.root);
        continue;
      }
      const v = new SoldierView(s,this.squadOutfit(s,s.cls),this.findsFor(s));
      this.soldiers.push(v);
      this.group.add(v.root);
    }
    for(const o of m.objectives) if(o.crown){
      const b=o.crown;
      const base=new GeoAcc();
      base.box(0,0.17,0,2,0.34,2,0x555265);
      for(let i=0;i<4;i++){
        base.box(0,0.59+i*0.52,0,1.55-i*0.08,0.46,1.55-i*0.08,i%2?0x35455a:0x536582);
        base.box(0,0.84+i*0.52,0,1.58-i*0.08,0.06,1.58-i*0.08,0xe6ac49);
      }
      for(let k=0;k<8;k++) {
        const a=k*Math.PI/4;
        base.box(0.53*Math.cos(a),2.62,0.53*Math.sin(a),0.31,k%2?0.54:0.93,0.31,0xffce58,-a);
      }
      const mesh=new THREE.Mesh(base.build(),sharedMat);
      mesh.position.set(b.x,b.y,b.z);
      this.group.add(mesh); this.crowns.set(o.idx,mesh);
    }
    for (const veh of m.vehicles) {
      // All walkers occupy the tail of the fleet, including in battle films.
      if(veh.mech)continue;
      const allied=veh.home.team===m.player.team;
      const livery=allied?m.fleet?.palette(veh):undefined;
      const finish=allied && !livery ? coachFinish(look?.vehicle) : undefined;
      const v = new VehicleView(veh,finish);
      const paint = finish ? undefined : livery ?? (look && allied ? cosmetic('vehicle', look.vehicle).colors : undefined) ?? TEAMS[veh.home.team].camo;
      if (paint) v.root.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh && me.material === sharedMat) me.geometry = recolor(me.geometry, paint, TEAMS[veh.home.team].vehicle); });
      this.vehicles.push(v);
      this.group.add(v.root);
      if (veh.variant==='recovery') {
        const cable=new GeoAcc();
        cable.box(0,0,0,0.07,0.07,1,0xc89752);
        v.cable=new THREE.Mesh(cable.build(),sharedMat);
        v.cable.visible=false;
        this.group.add(v.cable);
      }
      if (veh.railLength) {
        const a=new GeoAcc(), {x,z,yaw}=veh.home;
        const y=(d:number)=>m.terrain.heightAt(x-Math.sin(yaw)*d,z-Math.cos(yaw)*d);
        for(let d=-4;d<=veh.railLength+4;d++) {
          a.box(0,y(d)+0.025,-d,2.65,0.09,0.23,0x654932);
          for(const sx of [-1.04,1.04]) a.box(sx,y(d)+0.09,-d,0.11,0.12,1.05,0x605951,Math.atan(y(d+0.5)-y(d-0.5)));
        }
        const rails=new THREE.Mesh(a.build(),sharedMat);
        rails.position.set(x,0,z); rails.rotation.y=yaw;
        this.group.add(rails);
      }
    }
    const bagGeo = cached('bag', () => {
      const a = new GeoAcc();
      for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) a.box(-1 + i * 1.0 + (r ? 0 : 0.0), 0.22 + r * 0.46, 0, 0.98, 0.46, 0.7 - r * 0.1, (i + r) & 1 ? 0xb5a57a : 0xa39369, 0, (i - 1) * 0.03, 0);
      return a.build();
    });
    const ammoGeo = cached('ammo', () => new GeoAcc().box(0, 0.18, 0, 0.6, 0.36, 0.36, 0x4a5236).box(0, 0.37, 0, 0.62, 0.04, 0.38, 0x3a4129).box(0, 0.2, 0.185, 0.3, 0.12, 0.01, 0xd9b23a).build());
    m.ev.on('sandbagAdd', (b: Sandbag) => {
      const mesh = new THREE.Mesh(bagGeo, sharedMat);
      mesh.position.set(b.x, b.y - 0.1, b.z); mesh.rotation.y = b.yaw;
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh); this.bags.set(b.id, mesh); this.batch?.adopt(mesh);
    });
    m.ev.on('sandbagRemove', (b: Sandbag) => { const x = this.bags.get(b.id); if (x) { this.batch?.release(x); this.group.remove(x); release(x); this.bags.delete(b.id); } });
    m.ev.on('ammoAdd', (b: AmmoBox) => {
      const mesh = new THREE.Mesh(ammoGeo, sharedMat);
      if (b.parcel) mesh.scale.setScalar(0.58);
      mesh.position.set(b.x, b.y, b.z); mesh.rotation.y = Math.random() * 3;
      mesh.castShadow = true;
      this.group.add(mesh); this.boxes.set(b.id, mesh); this.batch?.adopt(mesh);
    });
    m.ev.on('ammoRemove', (b: AmmoBox) => { const x = this.boxes.get(b.id); if (x) { this.batch?.release(x); this.group.remove(x); release(x); this.boxes.delete(b.id); } });
    m.ev.on('shot', (e: { s: Soldier }) => { const v = this.soldiers.find((q) => q.s === e.s); if (v) v.kick = 1; });
    m.ev.on('inspect',()=>{m.player.inspectAt=m.time;});
    m.ev.on('switch',()=>this.actor(m.player)?.fieldRig?.interaction.layers.switchItem(m.time));
    m.ev.on('resupply',(s:Soldier)=>this.actor(s)?.fieldRig?.interaction.layers.retrieve(m.time));
    m.ev.on('door',({d,by}:{d:Door;by:Soldier|null})=>{
      if(by)this.actor(by)?.fieldRig?.interaction.door(m.time,d.x,by.pos.y+1.03,d.z,d);
    });
    const rallyGeo = cached('rally', () => new GeoAcc().box(0, 0.28, 0, 0.5, 0.56, 0.36, 0x4a5236).box(0, 0.6, 0.02, 0.44, 0.14, 0.3, 0x3a4129).box(0.2, 1.1, 0, 0.03, 1.6, 0.03, 0x8d9296).box(0.36, 1.72, 0, 0.3, 0.2, 0.02, 0x86e07f).box(-0.42, 0.12, 0.25, 0.3, 0.24, 0.3, 0x6b5a3a).build());
    m.ev.on('rallyAdd', (r: Rally) => {
      const mesh = new THREE.Mesh(rallyGeo, sharedMat);
      mesh.position.set(r.x, r.y, r.z); mesh.rotation.y = Math.random() * 6; mesh.castShadow = true;
      this.group.add(mesh); this.extra.set(r.id, mesh); this.batch?.adopt(mesh);
    });
    const fobGeo = (team: number) => cached('fob' + TEAMS[team].faction, () => forwardCamp(TEAMS[team]));
    m.ev.on('fobAdd', (f: Fob) => {
      const mesh = new THREE.Mesh(fobGeo(f.team), sharedMat);
      mesh.position.set(f.x, f.y - 0.05, f.z); mesh.rotation.y = f.yaw; mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh); this.extra.set(f.id, mesh); this.batch?.adopt(mesh);
    });
    const structGeo = (kind: StructKind, team: number) => cached('st' + kind + TEAMS[team].faction, () => {
      const T = TEAMS[team], canvas = T.canvas, a = new GeoAcc();
      if (kind === 'wall') sandbagBank(a);
      else if (kind === 'barrier') fieldBarrier(a, T);
      else if (kind === 'crate') { a.box(0, 0.4, 0, 1.6, 0.8, 1.2, 0x4a5236).box(0, 0.84, 0, 1.66, 0.08, 1.26, 0x3a4129).box(-0.35, 1.0, 0.1, 0.5, 0.24, 0.34, 0x6b5a3a).box(0.35, 0.98, -0.1, 0.44, 0.2, 0.3, 0x2c2f31).box(0, 0.4, 0.61, 0.5, 0.3, 0.02, 0xd9b23a); }
      else if (kind === 'medstation') {
        a.box(0, 1.95, 0.66, 3.0, 0.07, 1.5, 0xdcd9cf, 0.42, 0, 0).box(0, 1.95, -0.66, 3.0, 0.07, 1.5, 0xdcd9cf, -0.42, 0, 0);
        for (const [x, z] of [[-1.45, -1.25], [1.45, -1.25], [-1.45, 1.25], [1.45, 1.25]]) a.box(x, 0.85, z, 0.07, 1.7, 0.07, 0x5a4a32);
        a.box(0, 0.42, 0, 1.9, 0.1, 0.7, 0x8d9296).box(-0.8, 0.2, 0, 0.06, 0.4, 0.6, 0x5c6063).box(0.8, 0.2, 0, 0.06, 0.4, 0.6, 0x5c6063);
        a.box(1.0, 0.35, -0.9, 0.7, 0.7, 0.5, 0xe9e7e0).box(1.0, 0.45, -0.64, 0.3, 0.09, 0.02, 0x3f9a56).box(1.0, 0.45, -0.64, 0.09, 0.3, 0.02, 0x3f9a56);
      } else if (kind === 'tower') {
        for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) a.box(x, 2.6, z, 0.12, 5.2, 0.12, 0x5a4a32);
        a.box(0, 3.3, 0, 1.9, 0.1, 1.9, 0x6b5a3a).box(0, 5.25, 0, 2.2, 0.08, 2.2, canvas).box(0, 1.4, -0.8, 1.7, 0.07, 0.07, 0x5a4a32, 0, 0, 0.6).box(0, 1.4, 0.8, 1.7, 0.07, 0.07, 0x5a4a32, 0, 0, -0.6);
        for (const [x, z, sx, sz] of [[0, -0.9, 1.9, 0.06], [0, 0.9, 1.9, 0.06], [-0.9, 0, 0.06, 1.9], [0.9, 0, 0.06, 1.9]]) a.box(x, 3.85, z, sx, 0.9, sz, 0x4a5236);
        a.box(0.5, 4.45, 0, 0.14, 0.14, 0.4, 0x2c2f31);
      } else if (kind === 'turret') {
        wardPedestal(a, T);
      } else if (kind === 'repair') {
        a.box(0, 0.8, 0.5, 2.4, 0.1, 0.8, 0x6b5a3a).box(-1.1, 0.4, 0.5, 0.1, 0.8, 0.7, 0x5c6063).box(1.1, 0.4, 0.5, 0.1, 0.8, 0.7, 0x5c6063);
        a.box(-0.5, 1.0, 0.5, 0.6, 0.3, 0.4, 0xb5412f).box(0.6, 0.95, 0.5, 0.4, 0.2, 0.3, 0x2c2f31).box(0.9, 0.3, -0.5, 0.6, 0.6, 0.6, 0x3d5a80).box(-0.8, 0.25, -0.5, 0.5, 0.5, 0.5, 0x4a5236);
        a.box(-1.2, 0.8, -0.5, 0.1, 1.6, 0.1, 0x8d9296).box(-0.7, 1.6, -0.5, 1.1, 0.08, 0.08, 0xd9b23a);
      } else {
        a.box(0.8, 1.6, 0, 1.9, 0.08, 3.0, canvas, 0, 0, -0.5).box(-0.8, 1.6, 0, 1.9, 0.08, 3.0, canvas, 0, 0, 0.5).box(-1.55, 0.45, 0, 0.08, 0.9, 3.0, canvas).box(1.55, 0.45, 0, 0.08, 0.9, 3.0, canvas);
        a.box(0, 1.15, 1.5, 0.06, 2.3, 0.06, 0x5a4a32).box(0, 1.15, -1.5, 0.06, 2.3, 0.06, 0x5a4a32).box(0.35, 2.15, 1.5, 0.6, 0.38, 0.03, T.accent).box(0, 0.18, 0, 1.6, 0.3, 0.6, 0x4a5236);
      }
      return a.build();
    });
    this.previewGeometry = kind => kind === 'camp' ? fobGeo(m.player.team) : structGeo(kind, m.player.team);
    m.ev.on('structAdd', (st: Structure) => {
      const mesh = new THREE.Mesh(structGeo(st.kind, st.team), sharedMat);
      mesh.position.set(st.x, st.y - 0.08, st.z); mesh.rotation.y = st.yaw; mesh.scale.y = 0.2; mesh.castShadow = mesh.receiveShadow = true;
      if (st.kind === 'turret') {
        const friendly = st.team === m.player.team;
        const crystal = new THREE.Mesh(cached('crystal' + friendly, () => wardLight(friendly, false)), lampMat);
        const pulse = new THREE.Mesh(cached('pulse' + friendly, () => wardLight(friendly, true)), lampMat);
        crystal.name = 'Ward crystal';
        pulse.name = 'Ward pulse';
        crystal.position.y = pulse.position.y = WARD.height + .08;
        crystal.visible = pulse.visible = false;
        mesh.add(crystal, pulse);
        this.wards.set(st, { crystal, pulse, flashUntil: 0 });
      }
      this.group.add(mesh); this.extra.set(st.id, mesh); this.batch?.adopt(mesh); this.frames.set(st, mesh);
    });
    m.ev.on('wardPulse', ({ st, x, y, z }: { st: Structure; x: number; y: number; z: number }) => {
      const ward = this.wards.get(st);
      if (!ward) return;
      ward.pulse.lookAt(x, y, z);
      ward.pulse.scale.z = Math.hypot(x - st.x, y - st.y - WARD.height, z - st.z);
      ward.flashUntil = m.time + .23;
    });
    m.ev.on('structDone', (st: Structure) => { const x = this.frames.get(st); if (x) { x.scale.y = 1; this.frames.delete(st); } });
    m.ev.on('structRemove', (st: Structure) => { this.frames.delete(st); this.wards.delete(st); });
    const drop = (e: { id: number }) => { const x = this.extra.get(e.id); if (x) { this.batch?.release(x); this.group.remove(x); release(x); this.extra.delete(e.id); } };
    m.ev.on('rallyRemove', drop);
    m.ev.on('fobRemove', drop);
    m.ev.on('structRemove', drop);
    const ng = cached('nade',flyingCone);
    for (let i = 0; i < 10; i++) { const n = new THREE.Mesh(ng, sharedMat); n.visible = false; this.group.add(n); this.nades.push(n); }
    if(m.battle.wildlife) {
      const shape=cached('rook-wing',()=>new GeoAcc()
        .box(0.28,0,0,0.57,0.062,0.28,0x393440,0,0,0.19)
        .box(0.67,0.027,0.09,0.43,0.043,0.18,0x24242a,0,-0.38,-0.15).build());
      for (let i=0;i<6;i++) {
        const bird=new THREE.Group();
        for(const side of [-1,1]) {
          const wing=new THREE.Mesh(shape,sharedMat);
          wing.rotation.y=side===1?0:Math.PI;
          bird.add(wing);
        }
        bird.add(new THREE.Mesh(cached('rook',()=>new GeoAcc().prim(UNIT.ico,0,0,0,0.25,0.24,0.76,0x292632)
          .box(0,0,0.32,0.27,0.06,0.27,0x393440).build()),sharedMat));
        this.flock.push(bird); this.group.add(bird);
      }
    }
    this.soles=new FootShadows(this.soldiers.length);
    scene.add(this.soles.mesh);
    if (EntityViews.batching) { this.batch = new ActorBatch(scene, this.group, m.soldiers.length); this.batch.adopt(this.group); }
  }
  /** merged drawing of all actors; ?nobatch turns it off for comparison */
  static batching = typeof location === 'undefined' || !/[?&]nobatch\b/.test(location.search);
  batch: ActorBatch | null = null;

  dispose() {
    this.ghost?.dispose();
    this.airdrop?.dispose();
    for(const view of this.remoteSkills.values()){
      view.powers?.dispose();view.signature?.dispose();
    }
    const player=fieldFox.get(this.scene);
    if(player&&this.soldiers.some(v=>v?.rig?.root===player))fieldFox.delete(this.scene);
    this.remoteSkills.clear();
    this.powers?.dispose();
    this.signatures?.dispose();
    for(const mech of this.walkers.values())mech.dispose();
    this.walkers.clear();
    this.wards.clear();
    for(const item of this.bladeActors.values())item.rig.dispose();
    this.bladeActors.clear();
    this.batch?.dispose(); this.batch = null;
    for(const v of this.undead)v.dispose();
    for(const v of this.soldiers)v.disposeRig();
    this.soles.dispose();
    this.scene.remove(this.group);
    release(this.group);
    // free GPU buffers; shared geometry re-uploads on next use
    this.group.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); });
    for (const f of this.flags) { f.mat.color.set(0xd8d8d8); f.mesh.position.y = f.baseY + 3; }
  }

  private reviving = new Map<Soldier,Soldier>();
  private readonly wheelPoint=new THREE.Vector3();
  private readonly soles:FootShadows;
  playerUsing=false;
  private crowded = false;
  private density = 0;
  private groundY=0;
  private rigIn: RigInput = { dt: 0, t: 0, lie: 0, prone: 0, crouch: 0, move: 0, kick: 0, reviving: false,
    ground: (x,z,y=this.groundY) => this.m.groundAt(x,z,y) };

  /** unfinished structures: they rise out of the ground as they are built */
  private frames = new Map<Structure, THREE.Mesh>();
  private ghost?: BuildPreview;
  private readonly previewGeometry: (kind: PreviewKind) => THREE.BufferGeometry;
  setGhost(kind: PreviewKind | null, x = 0, z = 0, yaw = 0, ok = false) {
    if (!kind) { if (this.ghost) this.ghost.model.visible = false; return; }
    const geometry = this.previewGeometry(kind);
    if (!this.ghost) {
      this.ghost = new BuildPreview(geometry);
      this.scene.add(this.ghost.model);
    }
    this.ghost.place(this.m.terrain, kind, geometry, x, z, yaw, ok);
  }

  /** A seat camera replaces only the local rider. Spectators and replay still see every occupied seat. */
  cockpitRider: Soldier | null = null;
  get driverControl(){
    const s=this.cockpitRider;
    return s?.vehicle&&s.seat===0?this.vehicles.find(q=>q.v===s.vehicle)?.steering:undefined;
  }
  ride?: RideMotion;

  private updateVehicles(dt: number, film?:import('../core/BattleFilm').FilmPose) {
    for (let index=0;index<this.vehicles.length;index++) {
      const vv=this.vehicles[index],v = film?.fleet[index] ?? vv.v;
      const pose=film ? v : this.ride?.pose(v) ?? v;
      const {pos,pitch,yaw,roll,speed,steer,wheelSpin,rotor}=pose;
      if (vv.cable) {
        const c=vv.cable, end=v.tow?.pos;
        c.visible=!!end && v.alive;
        if (end) {
          c.position.lerpVectors(pos,end,0.5); c.position.y+=0.8;
          c.lookAt(end.x,end.y+0.8,end.z);
          c.scale.z=pos.distanceTo(end);
        }
      }
      vv.root.position.copy(pos);
      vv.root.rotation.set(pitch, yaw, roll, 'YXZ');
      const ground=v.spec.move==='ground'&&!v.afloat;
      const running=v.alive&&v.occupied&&!this.reducedMotion;
      const load=Math.min(1,Math.abs(speed)/v.spec.maxSpeed);
      const clock=film?.time??this.m.time;
      // The fixed-step chassis carries the springs. Only engine vibration is cosmetic.
      vv.chassis.rotation.set(0,0,0);
      vv.chassis.position.y=running&&ground?Math.sin(clock*46+v.id+wheelSpin*.16)*(.0016+load*.001):0;
      if(v.type==='boat'&&v.alive)vv.chassis.position.y=Math.sin(clock*1.6+v.id)*.05;
      if(vv.steering){
        const turn=controlTurn(v);
        vv.steering.rotation.set(0,usesBars(v)?turn:0,usesBars(v)?0:turn);
      }
      if(vv.needle)vv.needle.rotation.z=1.99-3.98*load+(running?.018*Math.sin(clock*32):0);
      if (v.type === 'boat' && v.alive) vv.chassis.rotation.set(Math.sin(this.t * 1.1 + v.id) * 0.02 - Math.min(0.08, Math.abs(speed) * 0.006), 0, Math.sin(this.t * 0.9 + v.id * 2) * 0.03 - steer * Math.min(1, Math.abs(speed) / 8) * 0.12);
      if(v.afloat&&v.alive){
        vv.chassis.position.y+=Math.sin(this.t*1.72+v.id)*0.045;
        vv.chassis.rotation.x+=Math.sin(this.t*1.1+v.id)*0.021+Math.min(.047,Math.abs(speed)*.004);
        vv.chassis.rotation.z+=Math.sin(this.t*1.28)*.025;
      }
      if(v.variant==='airship'&&v.alive)vv.chassis.rotation.z=Math.sin(this.t*.68+v.id)*.019;
      if(v.freighter){
        vv.root.rotation.set(0,yaw,0,'YXZ');
        vv.chassis.rotation.set(0,0,0);vv.chassis.position.y=0;
      }
      if(vv.treads.length){
        vv.trackTurn+=dt*steer*speed*.22;
        for(const t of vv.treads){
          const run=wheelSpin*.5+Math.sign(t.position.x)*vv.trackTurn;
          t.position.z=(t.position.y>0.5?-1:1)*(((run+.225)%.45+.45)%.45-.225);
        }
      }
      if(vv.brakeLights)vv.brakeLights.visible=v.alive&&(v.braking||v.speed*v.throttle<-.5);
      if (vv.lamps) vv.lamps.visible = v.alive && (v.lights ?? LOOK.night.value > .55) && v.occupied;
      for (const door of vv.doors) door.rotation.y = Math.sign(door.position.x)*Math.sin(v.doorT*Math.PI/1.2);
      for (let i=0; i<vv.loads.length; i++) vv.loads[i].visible = v.cargo > i*v.cargoCap/vv.loads.length;
      if (vv.propeller) vv.propeller.rotation.z=rotor*(v.variant==='airship'?0.35:1);
      if (vv.rotor) { vv.rotor.rotation.y = rotor; vv.tail!.rotation.x = rotor * 1.7; }
      for (let i = 0; i < vv.wheels.length; i++) {
        const w = vv.wheels[i];
        // The simulation accumulates a reference-wheel angle. Convert travel to each tyre's rolling radius.
        const travel=wheelSpin*(v.variant==='train'?.61:.5);
        const rest=vv.restHeight[i];
        let offset=0;
        if(ground&&v.variant!=='train'){
          const {x,z}=w.position;
          if(!film&&v.suspension.simulated)offset=v.suspension.travelAt(x,z);
          else if(film||v.occupied){
            // Replay and network poses carry the sprung body. Reconstruct
            // wheel contact against the local copy of the same terrain.
            const point=this.wheelPoint.set(x,0,z).applyQuaternion(vv.root.quaternion).add(pos);
            const h=this.m.groundAt(point.x,point.z,point.y+.6);
            const limit=v.type==='apc'?.112:.169;
            offset=Math.max(-limit,Math.min(limit,h-point.y));
          }
        }
        w.position.y=rest+offset;
        w.rotation.x = -travel/(v.variant==='train'?.615:rest);
        w.rotation.y = w.position.z<0 && ground && v.variant!=='train' ? steer*(.415+Math.sign(w.position.x)*steer*.044) : 0;
      }
      if (vv.turret && vv.barrel) { vv.turret.rotation.y = v.turretYaw - yaw; vv.barrel.rotation.x = v.turretPitch - pitch * Math.cos(v.turretYaw - yaw); }
      for (const mount of vv.mounts) mount.sync(v, vv.chassis, film?.time ?? this.m.time,pose);
      if (vv.burnt === v.alive) {
        vv.burnt = !v.alive;
        if (this.batch) for (const p of vv.parts) this.batch.tint(p, vv.burnt ? 0x3a3632 : 0xffffff);
        else for (const p of vv.parts) p.material = vv.burnt ? burntMat : sharedMat;
      }
    }
  }

  update(dt: number, cam: THREE.Camera, film?:import('../core/BattleFilm').FilmPose, seek=false, sampleOffset=0) {
    const m = this.m;
    this.drawBlades(dt,!!film,cam);
    if (!this.powers && !film && PowerView.inUse(m)) this.powers=new PowerView(this.scene);
    this.powers?.update(m,cam,this.particleScale,this.reducedMotion,!!film);
    if (!this.signatures && !film && SignatureView.inUse(m)) this.signatures=new SignatureView(this.scene);
    this.signatures?.update(m,cam,this.particleScale,this.reducedMotion,!!film);
    if(m.liveSkills&&!film){
      for(const player of m.liveSkills.keys()){
        if(player===m.player)continue;
        let view=this.remoteSkills.get(player);
        if(!view){
          // Each renderer reads its own caster without switching the camera or local controller.
          view={match:Object.create(m,{player:{value:player}})};
          this.remoteSkills.set(player,view);
        }
        const context=view.match;
        if(!view.powers&&PowerView.inUse(context))view.powers=new PowerView(this.scene);
        if(!view.signature&&SignatureView.inUse(context))view.signature=new SignatureView(this.scene);
        view.powers?.update(context,cam,this.particleScale,this.reducedMotion,false);
        view.signature?.update(context,cam,this.particleScale,this.reducedMotion,false);
      }
    }
    for (const [st, mesh] of this.frames) mesh.scale.y = 0.2 + 0.8 * st.progress;
    this.t = film?.time ?? this.t+dt;
    for (const [st, ward] of this.wards) {
      const flash = film ? 0 : Math.max(0, (ward.flashUntil - m.time) / .23);
      ward.pulse.visible = flash > 0;
      ward.pulse.scale.x = ward.pulse.scale.y = flash;
      ward.crystal.visible = flash > 0 || m.wardStatus(st) === 'Guarding';
      ward.crystal.rotation.y = this.t * 1.1;
      ward.crystal.scale.setScalar(1 + .22 * flash + .045 * Math.sin(this.t * 3 + st.id));
    }
    this.port?.update(this.t,film?.pier);
    // Solve suspension before attaching the occupants, including on replay seeks.
    this.updateVehicles(dt, film);
    // The walking rigs manage their own distance geometry and stay outside
    // the actor batch. Don't build a held-in-reserve model until it's needed.
    const fleet=film?.fleet??m.vehicles;
    const time=film?.time??m.time,site=m.mechs?.drop;
    const contact=site?time-site.impact:Infinity;
    const dropping=site && time>=site.impact-MECH_DESCENT && contact<2.1;
    if(this.airdrop)this.airdrop.root.visible=false;
    for(let i=this.vehicles.length;i<fleet.length;i++){
      const v=fleet[i];
      if(!v.mech) continue;
      const pose=film ? v : this.ride?.pose(v) ?? v;
      const active=dropping && v.id===m.mechs?.personal.id;
      const falling=active && contact<0;
      let rig=this.walkers.get(i);
      if(!falling && (!v.alive || !film && v.driver && v.driver===this.cockpitRider)){
        if(rig)rig.root.visible=false;
      }else{
        if(!rig){
          const personal=v.id===m.mechs?.personal.id;
          rig=new MechView(personal&&m.fleet?m.fleet.mechPaint(v.mech):v.mech);
          this.walkers.set(i,rig);
          this.scene.add(rig.root);
        }
        rig.root.visible=true;
        if(falling){
          rig.root.position.set(site.x,site.y+dropAltitude(contact),site.z);
          rig.root.rotation.y=site.yaw+.63*(1-smoothstep(-1.2,-.07,contact));
        }else{
          rig.root.position.copy(pose.pos);
          rig.root.rotation.y=pose.yaw;
        }
        const twist=active?.48*(1-smoothstep(.19,.77,contact)):0;
        rig.update(dt,pose.speed,v.turretYaw-pose.yaw+twist,falling?-.035:v.turretPitch,
          !!v.driver && time-v.driver.lastShotT<.09,cam.position.distanceTo(rig.root.position),active?contact:undefined);
      }
      if(active){
        if(!this.airdrop){
          this.airdrop=new MechDropView(m.terrain);
          this.scene.add(this.airdrop.root);
        }
        this.airdrop.update(site,contact,rig?.root.visible?rig:undefined,cam,this.particleScale,this.reducedMotion);
      }
    }
    const cx = cam.position.x, cz = cam.position.z;
    // Decorative birds never join the collision or decision systems.
    if (this.flock.length && this.t>=this.nextFlight) {
      this.nextFlight=this.t+1/24;
      this.flock.forEach((bird,i)=>{
        const o=m.objectives[Math.floor(i/2)%m.objectives.length]?.def ?? m.player.pos;
        const a=this.t*0.145+i*0.36, radius=42+5*(i%2);
        const x=o.x+Math.cos(a)*radius, z=o.z+Math.sin(a)*radius;
        bird.visible=(x-cx)**2+(z-cz)**2<195**2;
        if (!bird.visible) return;
        bird.position.set(x,m.terrain.heightAt(o.x,o.z)+17+i%2*2+Math.sin(a*4),z);
        bird.rotation.set(0,Math.PI-a,0.18,'YXZ');
        for(let j=0;j<2;j++) bird.children[j].rotation.z=0.23+Math.sin(this.t*9+i)*0.49*Math.max(0,Math.cos(a*3));
      });
    }
    this.reviving.clear();
    this.soles.mesh.count=0;
    for (const q of film?.people??m.soldiers) if (q.state === 'down' && q.reviver) this.reviving.set(q.reviver,q);
    // Bound the expensive portrait meshes in a packed formation. Use hysteresis
    // at both the crowd and the distance boundary so a small camera motion
    // doesn't repeatedly migrate whole rigs between WebGPU instance groups.
    let localCast = 0;
    if (WOODLAND && this.soldiers.length >= 24) for (let i=0;i<this.soldiers.length;i++) {
      const s=film?.people[i]??this.soldiers[i].s;
      if (!s.spawnCount || s.state==='dead' || s.vehicle || (s.isPlayer && !s.showBody)) continue;
      if ((s.pos.x-cx)**2+(s.pos.z-cz)**2 < 625) localCast++;
    }
    this.crowded = localCast >= (this.crowded ? 18 : 24);
    // A cut into a packed formation can otherwise allocate a full cast on
    // the first frame and immediately retire most of those rigs.
    this.density=Math.max(.94*smoothstep(35,82,localCast),damp(this.density,this.crowded?1:0,4,dt));
    const heroRange = (25-15*this.density)*this.lodScale;
    cam.updateMatrixWorld();
    this.lens.setFromProjectionMatrix(this.clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem);
    const counts=this.animationCounts;
    counts.skipped=counts.solved=counts.distant=0;
    for(const v of this.undead){
      this.bounds.center.copy(v.s.pos).y+=.92;
      if(!this.lens.intersectsSphere(this.bounds)){
        v.root.visible=false;
        continue;
      }
      const added=v.update(dt,time,m.zombies?.frenzy??0,m.zombies?.stunned(v.s),m.zombies?.boss,this.reducedMotion,film?undefined:this.sounds);
      if(added)this.batch?.adopt(added);
    }
    const flight = !film && m.drop?.active ? m.drop : undefined;
    for (let i = 0; i < this.soldiers.length; i++) {
      let v = this.soldiers[i];
      const s = film?.people[i] ?? v.s;
      // Pairs jump in sequence. The rear rows still ride the deck during the first glides.
      const onDeck = flight?.riders.find(r => r.s === s)?.phase === 'aboard';
      const rider = !film ? m.colossus?.platforms.riders.get(s) : undefined;
      const outfit=this.squadOutfit(v.s,s.cls);
      if (v.captain!==v.s.captain||v.finds!==this.findsFor(v.s)||v.outfit!==outfit||WOODLAND && v.cls !== s.cls && CLASS_CHARACTER[v.cls] !== CLASS_CHARACTER[s.cls]) {
        // Class changes, squad transfers and possession can all change the visible outfit.
        v.disposeRig();
        this.batch?.release(v.root);
        this.group.remove(v.root);
        // The paws and cape render outside the batch and own render records too.
        release(v.root);
        const nv = new SoldierView(s,outfit,this.findsFor(v.s));
        nv.s=v.s;
        this.soldiers[i] = v = nv; this.group.add(nv.root); this.batch?.adopt(nv.root);
      } else v.cls = s.cls;
      const bike = s.vehicle?.variant === 'sidecar' ? s.vehicle : null;
      v.root.position.copy(s.pos);
      v.root.rotation.set(0,s.yaw,0,'YXZ');
      const chassis=s.vehicle?this.vehicles.find(q=>q.v.id===s.vehicle?.id)?.chassis:undefined;
      const pose=!film && s.vehicle ? this.ride?.pose(s.vehicle) : undefined;
      const boarding=!s.vehicle?.mech && v.mount.update(s,v.root,seek?.3:dt,chassis,pose);
      const shoulder=s.draggedBy;
      const hide = this.bladeActors.has(s) || (s.vehicle ? !boarding || (!film && s === this.cockpitRider) : s.isPlayer && !s.showBody)
        || !!(shoulder?.carrying && shoulder.isPlayer && !shoulder.showBody)
        || (s.state === 'dead' && s.deadT > 9) || s.spawnCount === 0;
      v.root.visible = !hide;
      if (hide) { v.stopCelebration(); if (s.state === 'alive') v.lie = 0; v.wasHidden = true; continue; }
      // stepping out of a vehicle or spawning: start low and rise
      const revealed=v.wasHidden;
      if (v.wasHidden) {
        v.wasHidden = false;
        if ((s.isPlayer || onDeck) && !s.vehicle && s.state === 'alive') {
          // Preserve the current stance on camera switches and when revealing the crew.
          v.proneK = s.prone ? 1 : 0;
          v.crouchK = s.crouch ? 1 : 0;
          v.moveK = Math.min(1,s.gait.speed/(s.prone?1.2:3.4));
        } else if (s.state === 'alive') v.crouchK = 1;
      }
      // Follow the carrier's final transform after player integration.
      const carrier=s.draggedBy;
      const poseDt=seek?.5:dt;
      if(carrier||s.state==='down'||v.casualty){
        const transfer=v.casualty??=new CasualtyMotion();
        transfer.update(s,v.root,poseDt,seek||revealed);
        if(carrier)v.mount.remember(v.root);
        if(s.state==='alive'&&v.lie<.01)v.casualty=undefined;
      }
      const d2 = (s.pos.x - cx) ** 2 + (s.pos.z - cz) ** 2;
      if(lab)v.root.userData.closeAlly=!!(living.proximity && !film && !m.player.showBody &&
        !s.isPlayer && s.team===m.player.team && d2<9 && !s.vehicle);
      const far = d2 > m.scale.drawRange * m.scale.drawRange;
      const celebration=!far&&s.celebration&&activeCelebration(s,time);
      if(celebration){
        // The distant silhouette has fused arms. Keep a performer articulated
        // across the full draw range, outside the rigid batch for facial morphs.
        const performer=v.rig instanceof FieldCelebrant?v.rig:new FieldCelebrant(s,v.look,this.rigIn.ground,v.rig);
        if(v.rig!==performer){
          v.rig=performer;
          v.root.add(performer.root);
        }
        v.body.visible=false;
        v.poseElapsed=v.moveK=v.lie=v.proneK=v.crouchK=v.kick=0;
        this.groundY=s.pos.y;
        performer.play(s,celebration,time,this.reducedMotion,seek);
        v.animateFinds(dt,this.reducedMotion);
        performer.fieldLoadout(s,this.showCarriedWeapons);
        this.soles.add(performer,d2,performer.contacts);
        counts.solved++;
        continue;
      }
      v.stopCelebration();
      // Keep the front ranks articulated. Stagger changes across a formation
      // as the camera moves, preserving riders and paired interactions.
      const priority=onDeck||rider||s.isPlayer||s.vehicle||s.draggedBy||s.dragging||s.reviver||this.reviving.has(s)
        ||d2<12*12||s.airborne||s.climbing||s.swimming;
      const packed=15.5+(s.id%7)*.42;
      const range=(m.scale.rigRange-(priority?0:this.density)*Math.max(0,m.scale.rigRange-packed))*this.lodScale
        +(v.rig?.root.visible?1.1:0);
      // The distant standing mesh has no separate arms or swim pose.
      // Keep a visible swimmer on the articulated, reduced-detail rig.
      const near = !!s.captain&&!far&&(!this.captainDistanceLod||s.isPlayer) || d2 < range*range || !!s.vehicle && d2 < 22*22 || d2<12*12 || (s.swimming&&!far);
      if (v.rig) v.rig.root.visible = near;
      v.body.visible = !near;
      const knocked = s.state === 'alive' && s.knockdownT > 0;
      const down = s.state !== 'alive' || knocked;
      // Fall quickly on impact, then finish standing up as control returns.
      v.lie = knocked
        ? Math.min(damp(v.lie, 1, 14, dt), smoothstep(0, 0.32, s.knockdownT))
        : damp(v.lie, down ? 1 : 0, down ? 7 : 5, dt);
      // The torso has already unfolded during a combat dive. Transfer
      // that posture to the grounded crawl without a second stance change.
      v.proneK = s.gait.mode==='combatDive'&&s.prone&&!down ? 1 :
        damp(v.proneK, s.prone && !down ? 1 : 0, 6, dt);
      if (far && !down && v.lie < 0.01) { v.root.visible=false; continue; }
      v.crouchK = damp(v.crouchK, (bike || s.crouch) && !down ? 1 : 0, 10, dt);
      const actual=s.gait.active?s.gait.speed:s.speed;
      v.moveK = damp(v.moveK, down || s.vehicle ? 0 : Math.min(1, actual / (s.prone?1.2:3.4)), 13, dt);
      v.kick = film ? Math.max(0,1-(film.time-s.lastShotT)*14) : Math.max(0, v.kick - dt * 14);
      if(seek){
        v.lie=down?1:0;v.proneK=s.prone&&!down?1:0;v.crouchK=(bike||s.crouch)&&!down?1:0;
        v.moveK=down?0:Math.min(1,s.speed/(s.prone?1.2:3.4));
      }
      const ck = v.crouchK, lie = v.lie;
      // Let the torso settle along a bank. Sample along both body axes
      // and reject discontinuities such as the lip of a trench.
      if(lie>.01&&near&&!carrier&&!s.vehicle&&!rider&&!onDeck){
        const x=s.pos.x,y=s.pos.y,z=s.pos.z,c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
        const dz=m.groundAt(x+.68*sn,z+.68*c,y)-m.groundAt(x-.68*sn,z-.68*c,y);
        const dx=m.groundAt(x+.35*c,z-.35*sn,y)-m.groundAt(x-.35*c,z+.35*sn,y);
        const k=smoothstep(.12,.83,lie);
        v.fallPitch=damp(v.fallPitch,Math.abs(dz)<.68?-Math.atan(dz/1.36):0,17,poseDt);
        v.fallRoll=damp(v.fallRoll,Math.abs(dx)<.34?Math.atan(dx/.7):0,17,poseDt);
        v.root.rotation.x=k*v.fallPitch;
        v.root.rotation.z=k*v.fallRoll;
      }else v.fallPitch=v.fallRoll=0;
      const pk = v.proneK * (1 - lie);
      // prone: tip forward onto the chest (downed soldiers fall onto their back instead); leaning rolls the body
      v.body.rotation.x = lie * (Math.PI / 2 - 0.08) - pk * (Math.PI / 2 - 0.12);
      v.body.rotation.z = -s.lean * 0.22 * (1 - lie);
      v.body.position.y = s.vehicle && !down ? (bike && !s.seat ? .565 : .5) - v.pelvisY :
        -0.34 * ck * (1 - lie) + lie * 0.16 + pk * 0.2;
      // The distant standing arm mesh carries field equipment. Keep it stowed aboard.
      v.arms.visible = !s.vehicle;
      v.body.position.z = pk * 0.7;
      if (s.state === 'dead' && s.deadT > 6) v.root.position.y -= (s.deadT - 6) * 0.25;
      // Retain a shadow caster but skip skeletal work beyond a generous
      // frustum margin. Keep animation clocks running in the simulation.
      this.bounds.center.copy(s.pos).y+=.92;
      if(!priority&&!seek&&!down&&lie<.01&&!this.lens.intersectsSphere(this.bounds)){
        if(!v.rig)v.body.visible=true;
        v.poseElapsed=0;
        counts.skipped++;
        continue;
      }
      if (near) {
        v.rig ??= this.createRig(v);
        if (v.rig instanceof CharacterRig) {
          v.rig.sounds=film||this.reducedMotion?undefined:this.sounds;
          if(v.rig.aura)v.rig.aura.reduced=this.reducedMotion;
          const radius = heroRange + (v.rig.detail ? .75 : -.75);
          v.rig.setLod(d2 < radius * radius || s.isPlayer ? 0 : 1);
        }
        const I = this.rigIn;
        I.medium=v.rig instanceof CharacterRig && !v.rig.detail;
        I.playback=!!film;
        I.poise=this.reducedMotion?0:1;
        I.patient=this.reviving.get(s);
        I.using=s.isPlayer?this.playerUsing:!!s.remoteUsing;
        I.aim=s.isPlayer||film||s.remoteUsing!==undefined?s.aimWeight:
          !down&&!s.sprinting&&!s.reloadT&&(s.ai?.seen&&s.ai.target||m.hunt?.guard?.aiming(s))?1:0;
        I.obstruction=0;
        if(!down&&!s.vehicle&&!s.climbing&&!s.swimming&&s.slot.def.kind==='gun'&&(s.isPlayer||d2<10*10)){
          const c=Math.cos(s.yaw),sn=Math.sin(s.yaw),cp=Math.cos(s.pitch);
          const reach=s.prone?s.proneReach:0;
          const x=s.pos.x+s.leanX+c*.12-sn*reach, z=s.pos.z+s.leanZ-sn*.12-c*reach;
          const y=s.pos.y+s.eye-s.leanDrop-(s.prone?.025:.21);
          I.obstruction=equipmentContact(this.sweep,m,x,y,z,
            -sn*cp,Math.sin(s.pitch),-c*cp,s.slot.def.id==='pistol'?.63:.93);
        }
        I.seated=v.mount.seated;
        I.onDeck=onDeck||!!rider?.transfer;
        I.platform=!rider || rider.surface==='ladder' ? undefined :
          rider.surface==='palm' ? rider.unit.palms[rider.hand] : rider.unit.deck;
        I.platformYaw=rider?.unit.yaw;
        this.groundY=s.pos.y;
        v.poseElapsed+=poseDt;
        // Pause only settled mid-distance idles between samples. Feet in
        // motion, turns and all interactions still solve at draw rate.
        if (I.medium && !priority && !down && !s.airborne && !s.swimming && !s.climbing
          && v.lie<.01 && v.proneK<.01 && v.crouchK<.01
          && v.rig.support[0].planted && v.rig.support[1].planted
          && v.moveK<.01 && actual<.01 && s.gait.mode==='idle' && v.kick===0 && s.reloadT<=0
          && m.time-s.impactAt>.85&&m.time-s.throwAt>.5&&s.gestureUntil<m.time
          && v.poseElapsed < (d2>34*34?1/15:1/24)) {
          this.soles.add(v.rig,d2);
          counts.skipped++;
          continue;
        }
        // Only the local Engineer uses a fractional supply clock. Reset
        // the shared input for every other actor, film and seek.
        I.sampleOffset=!film&&!seek&&!flight&&s===m.player&&s.cls==='engineer'&&
          v.rig instanceof CharacterRig&&v.rig.character==='otter' ? sampleOffset : 0;
        I.dt = v.poseElapsed; I.t = film?.time ?? flight?.time ?? m.time; I.lie = lie; I.prone = v.proneK; I.crouch = ck; I.move = v.moveK; I.kick = v.kick; I.reviving = this.reviving.has(s);
        v.poseElapsed=0;
        v.rig.update(s, I);
        v.animateFinds(I.dt,this.reducedMotion);
        if(v.rig instanceof CharacterRig)v.rig.fieldLoadout(s,this.showCarriedWeapons,this.batch??undefined);
        counts.solved++;
        if (!s.vehicle) {
          if (pk>.09) this.soles.crawl(v.rig,s,I,d2);
          else this.soles.add(v.rig,d2);
        }
        continue;
      }
      // Sample slowly changing amplitudes at distance. Evaluate phase at
      // render time so the feet never alias against the reduced update rate.
      counts.distant++;
      if (seek || this.t>=v.distantTime || this.t<v.distantTime-.09) {
        v.distantTime=this.t+1/(d2>85*85?12:20);
        const weight=v.moveK*(s.sprinting?.78:.55);
        v.swing=weight*(s.gait.active?s.gait.forward:1);
        v.side=weight*s.gait.lateral;
      }
      const phase=-Math.cos(s.walkPhase),sw=v.swing*phase;
      // The distant chest and head are fused. Keep the supporting side
      // and opposing shoulder swing readable without adding more joints.
      const clock=film?.time??flight?.time??m.time;
      const free=WOODLAND&&!this.reducedMotion&&!down&&!onDeck&&!s.vehicle&&!s.climbing&&!s.swimming&&!s.airborne
        ? (1-Math.max(pk,ck,lie,s.aimWeight))*smoothstep(.17,.56,clock-s.lastShotT):0;
      const rest=free*(1-smoothstep(.03,.43,v.moveK));
      const load=rest?rest*idleLoad(s.captain?.species??CLASS_CHARACTER[s.cls],s.id,clock):0;
      v.torso.position.x=.038*load;
      v.torso.rotation.x = -(0.14 * ck + (s.sprinting ? 0.24 : 0) + Math.abs(sw) * 0.04) * (1 - lie)+.046*load;
      v.torso.rotation.y=.124*load+.19*sw*free;
      v.torso.position.y = v.pelvisY + Math.abs(phase) * 0.03 * v.moveK;
      if(s.gait.rate>0 && !s.vehicle && !down && ck<.01 && pk<.01 && lie<.01){
        distantWalk(v.legL,v.legR,v.torso.position.y,s.walkPhase,s.gait,smoothstep(.045,.6,actual));
      }else{
        v.legL.matrixAutoUpdate=v.legR.matrixAutoUpdate=true;
        const stride=sw*(1-pk), crawl=.28*pk;
        v.legL.rotation.x=damp(v.legL.rotation.x,s.vehicle?1.22:stride+ck*1.05-lie*.15,32,poseDt);
        v.legR.rotation.x=damp(v.legR.rotation.x,s.vehicle?1.22:-stride-ck*.55+lie*.15,32,poseDt);
        v.legL.rotation.z=damp(v.legL.rotation.z,v.side*phase*(1-pk)-crawl*(1+sw),32,poseDt);
        v.legR.rotation.z=damp(v.legR.rotation.z,-v.side*phase*(1-pk)+crawl*(1-sw),32,poseDt);
      }
      const sprint = s.sprinting && !down ? 1 : 0;
      v.arms.rotation.x = down ? -0.9 * lie : pk > 0.5 ? Math.PI / 2 - 0.2 + s.pitch : s.climbing ? 1.2 + Math.sin(s.pos.y * 4) * 0.3 : s.pitch * (1 - sprint) - sprint * 0.55 + v.kick * 0.04 - v.torso.rotation.x;
      v.arms.rotation.y = sprint * 0.5 + (down ? 0.6 * lie : 0);
      v.arms.position.z = v.kick * 0.03;
      if (down && s.state === 'down') v.torso.rotation.z = Math.sin(this.t * 3 + s.id) * 0.04;
      else v.torso.rotation.z=-.067*load-.041*free*v.moveK*Math.sin(s.walkPhase);
    }
    if (lab && living.enabled.value && living.contact.value && !living.low) {
      for (const {v,root,wheels} of this.vehicles) {
        if (!root.visible || !wheels.length || v.afloat || v.spec.move!=='ground')continue;
        const d2=(root.position.x-cx)**2+(root.position.z-cz)**2;
        if (d2>24**2)continue;
        for (const w of wheels) {
          const p=w.getWorldPosition(this.wheelPoint), ground=m.groundAt(p.x,p.z,p.y);
          const gap=Math.abs(p.y-w.position.y-ground);
          const weight=(1-smoothstep(.06,.24,gap))*(1-smoothstep(15**2,24**2,d2));
          this.soles.wheel(p.x,ground,p.z,root.rotation.y+w.rotation.y,weight);
        }
      }
    }
    this.soles.finish();
    for (let i = 0; i < this.nades.length; i++) {
      const g = film?null:m.grenades[i], n = this.nades[i];
      n.visible = !!g;
      if (g) { n.position.copy(g.pos); if (!g.rest) { n.rotation.x += dt * 9; n.rotation.z += dt * 6; } }
    }
    // objective flags: faction colour, raised by control
    for (let i = 0; i < m.objectives.length; i++) {
      const live=m.objectives[i];
      const o=film?{...live,owner:film.flags[i*3],control:film.flags[i*3+1]}:live, f = this.flags[o.defIdx];
      if (!f) continue;
      if(o.crown) {
        const mesh=this.crowns.get(i)!;
        const broken=film?film.flags[i*3+2]:o.crown.broken;
        mesh.scale.y=broken?0.09:1;
        mesh.rotation.z=broken?0.09:0;
      }
      // an objective your side has not found yet flies a plain, lowered flag
      if (!film&&!m.known(live, m.player.team)) { f.mat.color.set(0xd8d8d8); f.mesh.position.y = f.baseY + 2.6; continue; }
      const k = Math.abs(o.control);
      const side = o.control < 0 ? 0 : 1;
      f.mat.color.set(k < 0.05 ? 0xd8d8d8 : TEAMS[side].accent);
      if (o.owner < 0 && k >= 0.05) f.mat.color.lerp(new THREE.Color(0xd8d8d8), 0.45);
      f.mesh.position.y = f.baseY + 2.6 + 4.6 * (o.owner >= 0 ? 1 : k);
      f.mesh.rotation.y = Math.sin(this.t * 2.2 + i) * 0.22;
    }
    this.batch?.sync();
  }
}
