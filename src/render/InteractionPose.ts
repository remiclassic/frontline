import { carryAccent } from './viewmodel/Handling';
import { PistolSpin } from './viewmodel/PistolSpin';
import { Inspection } from './viewmodel/Inspection';
import { BufferGeometry, Euler, Group, Mesh, Quaternion, Vector3 } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Soldier } from '../sim/Soldier';
import type { Vehicle } from '../sim/Vehicle';
import type { RigInput } from './SoldierRig';
import { seatLayout, usesBars, controlTurn, controlHub } from './SeatLayout';
import { arsenalItem, type ArsenalItem } from '../core/Arsenal';
import type { PaintedLook } from '../core/ArtisanLook';
import type { Paint } from '../core/Lacquer';
import { paintedProp } from './LacquerSurface';
import { clamp, damp, smoothstep } from '../core/math';
import { GeoAcc, sharedMat } from '../world/Geo';
import { LOD } from './creatures/Sculpt';
import { leaderCarbine, woodlandInsert } from './creatures/Fox';
import { buildModel, gear as buildTool } from './viewmodel/Equipment';
import { fieldArms } from './viewmodel/FieldArms';
import { isFieldWeapon } from '../sim/FieldCaches';
import { metres } from './viewmodel/Tailoring';
import { presentation, type Item, type Socket } from './viewmodel/Poses';
import { BodyReaction } from './BodyReaction';
import { ActionLayers } from './ActionLayers';
import { swapPose, type Mounts } from './WeaponSwap';
import type { Door } from '../world/Dynamic';

const tools=new Map<Item,BufferGeometry>();
interface Prop {
  whole:BufferGeometry;
  shell:BufferGeometry;
  insert?:BufferGeometry;
  home:Vector3;
  edge:Vector3;
}
const standardModels=new Map<string,Prop>();
const finishedModels=new WeakMap<number[],Map<string,Prop>>();
const paintedModels=new WeakMap<Paint,Map<string,Prop>>();
function heldArt(id:string){return isFieldWeapon(id)?fieldArms[id]:arsenalItem(id);}
const woodHome=new Vector3(0,-.005,-.13), woodEdge=new Vector3(-.019,-.06,0);
// Hawthorn's original wooden prop has its own geometry, shared by the
// standard woodland rifle. Other designs use the studio's native sockets.
const woodlandRight:Socket={at:[.018,-.061,.025],angles:[-.24,0,0],grip:'wrap'};
const woodlandLeft:Socket={at:[-.028,-.018,-.302],angles:[0,0,0],grip:'barrel'};
function tool(id: Item) {
  let g=tools.get(id);
  if(!g){
    const a=new GeoAcc();
    buildTool(a,id);
    tools.set(id,g=metres(a));
  }
  return g;
}

const target=new Vector3(), delta=new Vector3(), inverse=new Quaternion();
const sight=new Quaternion(), sightAngles=new Euler(0,0,0,'YXZ');
function local(v:Vector3, hips:Group, spine:Group) {
  return v.sub(hips.position).applyQuaternion(inverse.copy(hips.quaternion).invert())
    .sub(spine.position).applyQuaternion(inverse.copy(spine.quaternion).invert());
}

/** The held object owns both sockets. If either exceeds reach, translate
 * the entire object and its sockets together, preserving the grip span. */
function fit(item:Mesh, hands:Vector3[], left:boolean, shoulders:Mesh[], reach:number) {
  for(let pass=0;pass<3;pass++) {
    let done=true;
    for(let i=left?0:1;i<2;i++){
      const length=delta.subVectors(hands[i],shoulders[i].position).length();
      if(length<=reach+.00001)continue;
      delta.multiplyScalar(reach/length-1);
      item.position.add(delta);
      hands[1].add(delta);
      if(left)hands[0].add(delta);
      done=false;
    }
    if(done)break;
  }
}

// Rider space follows the same seat yaw as SeatMotion and VehicleInterior.
// Only occupied rigs need persistent handovers between cabin stations.
class SeatContact {
  vehicle:Vehicle|null=null;
  seat=-1;
  spawn=-1;
  speed=0;
  yaw=0;
  turn=0;
  lean=0;
  roll=0;
  age=1;
  grip:'wheel'|'bar'|'upright'|'lap'='lap';
  readonly from=[new Vector3(),new Vector3()];
  readonly last=[new Vector3(),new Vector3()];
}
// The vehicle controls stay in rider space even when the chest banks.
const rim:Socket={at:[0,0,0],angles:[-.04,0,0],grip:'wrap'};
const handlebars:Socket[]=[-1,1].map(side=>({at:[0,0,0],angles:[0,0,side*Math.PI/2],grip:'wrap'}));
const resting:Socket[]=[-1,1].map(side=>({at:[0,0,0],angles:[-.17,side*.13,-side*1.15],grip:'carry'}));

export class InteractionPose {
  readonly reaction=new BodyReaction();
  readonly layers=new ActionLayers();
  readonly spin=new PistolSpin();
  readonly flourish=new Inspection();
  mounts?:Mounts;
  readonly elbowLift=[0,0];
  readonly relaxed=[0,0];
  readonly freeHands=[new Vector3(),new Vector3()];
  readonly transferGrip:Socket={at:[0,0,0],angles:[0,0,0],grip:'wrap'};
  readonly sockets:(Socket|undefined)[]=[undefined,undefined];
  readonly release=[0,0];
  // Contact strength follows the same envelope as the solved wrist.
  readonly press=[0,0];
  readonly grasp=[0,0];
  private readonly supportSocket:Socket={at:[0,0,0],angles:[0,0,0],grip:'barrel'};
  elbow=0;
  private regular?: BufferGeometry;
  private equipped?: BufferGeometry;
  private doorAt=-Infinity;
  private doorLeaf?:Door;
  private handle=new Vector3();
  private use=0;
  private rider?:SeatContact;
  private work=0;
  private lift=0;
  private brace=0;
  private readonly arms:Map<string,Prop>;
  readonly insert=new Mesh(woodlandInsert(),sharedMat);
  constructor(private finish?:number[],private paints?:PaintedLook['paints']){
    // The same wardrobe palette is used by the walker, fittings and squad.
    this.arms=finish?(finishedModels.get(finish)??new Map()):standardModels;
    if(finish)finishedModels.set(finish,this.arms);
    this.insert.visible=false;
    this.insert.castShadow=true;
  }
  /** Most frames use one rigid, batched prop. Reuse the same two
   * component meshes on the frames when the parts move independently. */
  private arm(item:ArsenalItem | typeof fieldArms[keyof typeof fieldArms]){
    const paint=this.paints?.[item.id];
    let cache=this.arms,key=item.id;
    if(paint){
      cache=paintedModels.get(paint)??new Map();
      paintedModels.set(paint,cache);
      key=[item.id,...this.finish??[]].join('.');
    }
    let prop=cache.get(key);
    if(!prop){
      const level=LOD.level;
      let model;
      try{
        // Keep the profile and major enamel panels on nearby actors.
        LOD.level=1;
        model=item.family==='field'?buildModel(item.id):buildModel(item.base,undefined,this.finish,item);
      }finally{LOD.level=level;}
      const {mesh,mag,magPos,magEdge}=model;
      const shell=paintedProp(mesh.geometry,paint),insert=mag?paintedProp(mag.geometry,paint):undefined;
      const whole=insert?mergeGeometries([shell,insert.clone().translate(...magPos.toArray())]):shell;
      prop={whole,shell,insert,home:magPos,edge:magEdge};
      cache.set(key,prop);
    }
    return prop;
  }
  defaultModel(id:string,fallback:BufferGeometry){
    this.regular=fallback;
    this.equipped=undefined;
    const item=heldArt(id);
    return item&&id!=='rifle'?(this.equipped=this.arm(item).whole):
      (this.equipped=paintedProp(fallback,this.paints?.[id]));
  }
  /** Look up the complete prop without changing the hand or its reload state. */
  carriedModel(id:string,woodland:BufferGeometry){
    const item=heldArt(id);
    return item && (id==='rifle'?paintedProp(woodland,this.paints?.[id]):this.arm(item).whole);
  }
  inspect(t:number) { this.layers.inspect(t); }
  door(t:number, x:number, y:number, z:number, leaf?:Door) {
    this.doorAt=t; this.handle.set(x,y,z); this.doorLeaf=leaf;
  }

  begin(s:Soldier,I:RigInput){
    const blocked=!!(s.vehicle||I.seated||s.state!=='alive'||s.knockdownT>0||s.draggedBy||I.lie>.08||
      s.climbing||s.swimming||s.gestureUntil>I.t||s.dragging||I.reviving||s.vaulting||s.treatT>0||
      s.gait.mode==='roll'||s.gait.mode==='combatDive'||s.gait.mode==='scramble');
    this.layers.update(s,I,blocked);
  }
  apply(s: Soldier, I: RigInput, hips: Group, spine: Group, gear: Mesh, hands: Vector3[],
        shoulders:Mesh[], reach:number, handling:number) {
    const {dt,t}=I, [left,right]=hands;
    this.spin.sample('',0,0);
    this.flourish.sample('',0,0);
    this.insert.visible=false;
    this.sockets.fill(undefined);this.release.fill(0);this.elbow=0;
    this.elbowLift.fill(0);
    this.relaxed.fill(0);
    this.press.fill(0);this.grasp.fill(0);
    this.reaction.apply(s,I,spine);
    const ride=s.vehicle;
    // The host can change LOD or clothing without rebuilding the armature.
    if(gear.geometry!==this.equipped)this.regular=gear.geometry;
    if(this.regular)gear.geometry=this.regular;
    this.equipped=undefined;
    const held=s.slots[this.layers.heldSlot].def;
    const selected=held.id;
    const empty=s.holstered&&this.layers.fromSlot<0&&!s.treatT;
    const entry=selected&&!s.treatT&&!empty?heldArt(selected):undefined;
    if(empty)gear.visible=false;
    const arm=entry&&entry.id!=='rifle'?entry:undefined;
    if(entry?.id==='rifle'&&this.paints?.rifle)
      this.equipped=gear.geometry=paintedProp(gear.geometry,this.paints.rifle);
    if(arm){
      this.equipped=gear.geometry=this.arm(arm).whole;
      if(arm.family==='melee'){
        const age=t-s.lastShotT;
        const arc=age>0&&age<.39?smoothstep(0,.12,age)-smoothstep(.15,.39,age):0;
        gear.rotation.x-=.57+arc*.9;
        gear.rotation.y+=arc*.72;
        gear.position.x-=arc*.19;
      }
    }
    if(!ride&&!I.seated&&this.rider)this.rider.vehicle=null;
    if(s.state!=='alive'||s.knockdownT>0||s.draggedBy||I.lie>.08)return;
    if(ride || I.seated){
      const r=this.rider??=new SeatContact();
      const mounted=I.seated??1;
      // Resolve a seat change from the last displayed hand positions. A
      // second change may interrupt either hand before the other arrives.
      if(ride){
        const seat=seatLayout(ride,s.seat);
        const speed=ride.speed??0;
        const fresh=ride!==r.vehicle||s.spawnCount!==r.spawn||dt>.25;
        if(fresh){
          r.age=1;
          r.lean=r.roll=0;
          r.speed=speed;
        }else if(r.seat!==s.seat){
          r.from[0].copy(r.last[0]);r.from[1].copy(r.last[1]);
          r.age=0;
        }
        r.vehicle=ride;r.seat=s.seat;r.spawn=s.spawnCount;
        const bar=usesBars(ride);
        r.grip=s.seat===0&&!ride.freighter ? bar?'bar':'wheel'
          :seat?.gunner ? seat.swivel?'bar':'upright' : 'lap';
        r.yaw=seat?.swivel?ride.turretYaw-ride.yaw:seat?.yaw??0;
        r.turn=s.seat===0&&!ride.freighter?controlTurn(ride):0;
        // Entering a moving vehicle is not an acceleration event.
        const accel=dt>0?(speed-r.speed)/dt:0;
        const steer=(ride.steer??0)*speed;
        r.lean=damp(r.lean,clamp(accel*.006,-.115,.09),10,dt);
        r.roll=damp(r.roll,clamp(steer*.009,-.105,.105),9,dt);
        if(dt>0)r.speed=speed;
      }
      // Keep the outgoing station on exit. Compose lateral and longitudinal
      // inertia in the rider's frame before converting either hand target.
      r.age+=dt;
      const c=Math.cos(r.yaw),sn=Math.sin(r.yaw),lap=r.grip==='lap';
      const pitch=r.lean*c+r.roll*sn, bank=r.lean*sn-r.roll*c;
      const transfer=4*mounted*(1-mounted);
      spine.rotation.x+=mounted*pitch-.14*transfer;
      spine.rotation.z+=mounted*bank;
      spine.rotation.y+=mounted*r.turn*.17+.083*transfer;
      this.elbow=mounted*(lap?-.31:-.14)+transfer*.18;
      if(!gear.visible){
        // The stowed item's frame now carries the wrist orientations.
        // Counter-rotate the torso so only the rim turns the gloves.
        gear.quaternion.multiplyQuaternions(hips.quaternion,spine.quaternion).invert();
        if(r.grip==='bar')gear.rotateY(r.turn);else gear.rotateZ(r.turn);
      }
      const turnX=controlHub.radius*Math.cos(r.turn),turnY=controlHub.radius*Math.sin(r.turn);
      for(let i=0;i<2;i++) {
        const side=i?1:-1;
        const switchK=smoothstep(i*.055,.255+i*.055,r.age);
        const switchArc=4*switchK*(1-switchK);
        const weight=clamp(mounted-side*transfer*.105,0,1);
        if(lap){
          // The loaded side braces on the thigh. The unloaded hand yields.
          const give=Math.max(0,side*bank);
          target.set(side*.16+.084*bank,.595+.027*give,-.29+.125*pitch+.074*give);
        }else if(r.grip==='bar')target.set(side*turnX,controlHub.height,-controlHub.forward-side*turnY);
        else target.set(side*turnX,controlHub.height+side*turnY,-controlHub.forward);
        if(switchK<1){
          target.lerp(r.from[i],1-switchK);
          target.y+=.075*switchArc;
          target.z+=.061*switchArc;
        }
        r.last[i].copy(target);
        hands[i].lerp(local(target,hips,spine),weight);
        hands[i].y+=transfer*(i?.065:.114);
        hands[i].x+=side*.057*transfer;
        if(!gear.visible){
          this.sockets[i]=lap?resting[i]:r.grip==='bar'?handlebars[i]:rim;
          this.release[i]=Math.max(1-weight,switchArc,lap?.6:0);
        }
        // Protract the shoulder only as the short arm approaches extension.
        // Cap the correction so extreme chassis turns cannot break the rig.
        const shoulder=shoulders[i].position;
        const length=delta.subVectors(hands[i],shoulder).length();
        if(length>reach)shoulder.addScaledVector(delta,Math.min(length-reach,.048)*weight/length);
      }
      return;
    }
    if(s.climbing||s.swimming)return;
    // Root-space points below are converted after additive motion, so the
    // hands track their supports when the hips roll or the medic leans.
    const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
    const patient=I.patient;
    const aid=!!patient && I.reviving;
    this.brace=damp(this.brace,s.vaulting&&s.vaultPoint?1:0,22,dt);
    this.work=damp(this.work,aid||s.dragging?1:0,13,dt);
    this.lift=clamp(this.lift+(s.dragging&&s.carrying?1:-1)*dt/.395,0,1);
    if(aid||s.dragging){
      gear.visible=false;
      const other=(patient??s.dragging)!;
      const dx=other.pos.x-s.pos.x,dz=other.pos.z-s.pos.z;
      const x=dx*c-dz*sn,z=dx*sn+dz*c;
      if(aid)spine.rotation.y+=clamp(Math.atan2(-x,-z),-.73,.73)*this.work;
      for(let i=0;i<2;i++){
        const side=i?1:-1;
        if(aid){
          const press=Math.sin(other.reviveProg*Math.PI*6+i*.32);
          target.set(x+side*.083,other.pos.y-s.pos.y+.32+.037*press,z+.09);
        } else {
          // The casualty trails the moving root. Bend the arm back toward
          // its near shoulder without translating either collision volume.
          target.set(side*.205+clamp(x,-.15,.15),hips.position.y+.052,clamp(z-.6,.19,.43));
          const lift=smoothstep(0,1,this.lift);
          target.lerp(delta.set(side*.356,hips.position.y+.45+i*.062,.068),lift);
          target.x+=side*4*lift*(1-lift)*.084;
        }
        hands[i].lerp(local(target,hips,spine),this.work);
        if(aid)this.press[i]=this.work;
        else this.grasp[i]=this.work;
      }
      return;
    }
    if(s.vaulting&&s.vaultPoint){
      const point=s.vaultPoint, dx=point.x-s.pos.x,dz=point.z-s.pos.z;
      const z=dx*sn+dz*c;
      const k=this.brace*smoothstep(-.85,-.45,z)*(1-smoothstep(.05,.37,z));
      left.lerp(local(target.set(dx*c-dz*sn-.17,point.y-s.pos.y+.053,z),hips,spine),k);
      this.press[0]=k;
      return;
    }
    // Keep the same shoulder reach and hand targets through an ordinary
    // jump. Only the vault above transfers a hand to world support.
    if(I.reviving||s.vaulting)return;
    if(empty){
      this.layers.solve(hands);
      this.relaxed.fill(1);
      this.release.fill(1);
      this.reachDoor(s,I,hips,spine,left,c,sn);
      return;
    }
    const kind=held.kind;
    const active=s.treatT>0||I.using;
    const id=s.treatT>0?'bandage':kind==='gun'?undefined:kind;
    const {look,swap,aim,wall,toss,pickup}=this.layers;
    this.use=damp(this.use,active?1:0,13,dt);
    const grips=presentation(id??selected);
    const compact=arm?.family==='pistol';
    if(compact&&!id&&look>.01&&!s.reloadT&&!aim&&!swap&&!I.using&&s.lastShotT<s.inspectAt){
      this.spin.sample(s.slot.def.id,this.layers.inspectPhase,Math.min(1,look*1.05));
    }
    const standing=(1-I.prone)*(1-handling);
    this.elbow=standing*clamp((grips.weight-1)*.42-(compact?.22:0),-.29,.22);
    if(!id){
      const short=clamp((.58-reach)/.09,0,1);
      gear.position.y+=standing*((compact?.054:.019)-(grips.weight-1)*.09-.078*short);
      gear.position.x+=standing*(compact?-.072:.017+.022*short);
      gear.position.z-=standing*(compact?.128:.026);
      // Turn the inspected side to the light, hold, then tip it back.
      const u=this.layers.inspectPhase;
      if(arm?.family!=='melee')carryAccent(gear,s,look,u,this.layers.reload,this.layers.reloadPhase);
      gear.rotation.y+=look*(.28*smoothstep(.17,.34,u)-.63*smoothstep(.45,.66,u));
      gear.rotation.x+=look*(.24-.37*smoothstep(.26,.57,u));
      gear.rotation.z+=look*(.19-.46*smoothstep(.5,.67,u));
      if(!compact&&look>0){
        this.flourish.sample(selected,u,look*(1-this.layers.reload)*(1-swap));
        this.flourish.carry(gear);
      }
    }
    if(id){
      this.equipped=gear.geometry=tool(id);
      const lift=id==='optic'?1:0, toolWork=id==='repair'?this.use:0;
      gear.position.set(.028+toolWork*.114,.34+lift*.287+.037*this.use*Math.sin(t*7),-.266-.051*toolWork);
      // In prone the local Z axis points up. Lift the pack off the
      // ground and place it outside the muzzle before solving both grips.
      if(s.cls==='engineer' && this.mounts?.character==='otter' && id==='ammo'){
        gear.position.x+=.22*I.prone;
        gear.position.y+=.21*I.prone;
        gear.position.z+=.205*I.prone;
      }
      gear.rotation.set(.11*lift-.24*toolWork,.21*(1-lift),.11*toolWork*Math.cos(t*9),'YXZ');
    }
    {
      // Pose the attachment first. Reproject both grips even during
      // reloads so the working paw alone can release its socket.
      const raise=aim*(1-I.prone);
      // A supply handoff uses the free paw. Keep the aimed pistol on
      // the sight line while the chest and free paw continue to move.
      const receive=s.cls==='engineer' && this.mounts?.character==='otter' && selected==='pistol' && !id
        ? pickup*(1-aim) : pickup;
      const lower=Math.max(wall,this.mounts?0:swap,toss,receive*.65);
      gear.position.x-=.059*raise+.07*toss;
      gear.position.y+=look*.156+.102*raise-lower*.148;
      gear.position.z+=lower*.078+look*.034+.029*raise;
      // Keep the lowered otter muzzle clear of the pistol slide. Move
      // the receiver before grip projection and release as aim comes up.
      if(s.cls==='engineer' && this.mounts?.character==='otter' && selected==='pistol' && !id){
        // Inspection raises the receiver toward the face, including just after a swap.
        const clear=I.crouch*(1-aim)*standing*(1-swap);
        gear.position.x+=.086*clear;
        gear.position.y-=(.06+.058*look)*clear;
      }
      gear.rotation.x-=.72*wall+.17*receive;
      gear.rotation.y+=look*.51+lower*.39;
      gear.rotation.z+=look*.38-lower*.34;
      spine.rotation.x-=raise*.053+pickup*.24;
      spine.rotation.y+=toss*.195;
      if(!id && arm?.family!=='melee') {
        // Resolve aim in actor space after torso banking, chest twist and
        // ground alignment. Reproject the grips from this final orientation.
        const up=smoothstep(.18,1.05,Math.abs(s.pitch));
        const lock=Math.max(aim,I.prone,Math.abs(s.lean),s.wallBrace,up)
          *(1-Math.max(look,swap,toss,receive,handling));
        if(lock>.001) {
          const tuck=wall*(1-aim)*(1-I.kick);
          inverse.multiplyQuaternions(hips.quaternion,spine.quaternion).invert();
          sight.setFromEuler(sightAngles.set(s.pitch+.05*I.kick+tuck*.72*(1-up),.28*tuck,
            -.115*s.lean-.12*tuck-.06*I.prone));
          gear.quaternion.slerp(inverse.multiply(sight),lock);
          gear.position.z+=.034*s.wallBrace*(1-I.prone)+.026*aim*I.prone;
        }
      }
      if(kind==='grenade'&&toss>.4)gear.visible=false;
      // Bring the item inside the forearms before the shoulder takes
      // weight. Resolve both palms from the same moving sockets below.
      if(s.gait.roll) {
        const phase=s.gait.rollPhase;
        const pitch=.35+.49*(1-smoothstep(.16,.35,Math.min(phase,1-phase)));
        gear.position.lerp(target.set(.065,.31,-.24),s.gait.roll);
        gear.quaternion.slerp(sight.setFromEuler(sightAngles.set(pitch,.16,-.31)),s.gait.roll);
      }
      const r=this.sockets[1]=id||arm?grips.right:woodlandRight;
      let l=id||arm?grips.left:woodlandLeft;
      if(l?.grip==='barrel'){
        // Retarget the supporting palm along the underside. Shorter arms
        // otherwise pull the whole prop (and the other wrist) into the body.
        target.set(-r.at[0],-.03-r.at[1],.02-r.at[2]).applyQuaternion(gear.quaternion);
        gear.position.addScaledVector(target,I.prone);
        const close=this.supportSocket;
        const span=Math.max(l.at[2],-clamp(.177+(reach-.49)*.76,.177,.29));
        close.at[0]=l.at[0];close.at[1]=l.at[1];
        close.at[2]=span+(Math.max(l.at[2],-.19)-span)*I.prone;
        close.angles=l.angles;l=close;
      }
      this.sockets[0]=l;
      // Keep the unscoped SMR sight beside the muzzle as prone pitch
      // changes. Fit both hands to the translated prop before the transfer.
      if(s.cls==='engineer' && this.mounts?.character==='otter' && selected==='smr' && !id)
        gear.position.x+=.13*I.prone*(1-aim)*smoothstep(.06,.22,Math.abs(s.pitch));
      gear.updateMatrix();
      right.set(...r.at).applyMatrix4(gear.matrix);
      if(l)left.set(...l.at).applyMatrix4(gear.matrix);
      else left.set(-.194,.15,-.24);
      if(l&&this.flourish.weight){
        const k=this.flourish.spread;
        left.add(target.set(-.048*k,-.071*k,-.65*this.flourish.travel).applyQuaternion(gear.quaternion));
      }
      if(this.spin.spread){
        left.x-=.135*this.spin.spread;
        left.y-=.107*this.spin.spread;
        right.addScaledVector(target.set(.034,.01,-.014).applyQuaternion(gear.quaternion),this.spin.spread);
      }
      fit(gear,hands,!!l,shoulders,reach);
    }
    if(this.mounts&&this.layers.fromSlot>=0&&gear.visible){
      swapPose(this,this.mounts,s,spine,gear,hands,shoulders,reach,woodlandRight,I.prone);
      return;
    }
    this.layers.solve(hands);
    this.release[0]=Math.max(this.layers.reload,pickup,this.spin.spread,this.flourish.spread);
    this.release[1]=Math.max(toss,.52*this.spin.spread);
    if(!I.medium&&!id&&this.layers.reloadPhase>=0&&this.layers.reload>.001&&entry){
      const prop=arm?this.arm(arm):undefined;
      if(!arm||prop?.insert){
        // The exchange starts and finishes on the moving item, with the
        // middle of the curve authored in spine space, near the pouch.
        const u=this.layers.reloadPhase,empty=!s.slot.ammo;
        const start=empty?.1:.12,end=empty?.64:.74;
        const hold=smoothstep(0,start,u)*(1-smoothstep(end,empty?.77:.87,u));
        const swing=smoothstep(start,start+.154,u)*(1-smoothstep(end-.17,end,u));
        const edge=prop?.edge??woodEdge,home=prop?.home??woodHome;
        const part=this.insert;
        this.equipped=gear.geometry=prop?.shell??paintedProp(leaderCarbine(true),this.paints?.rifle);
        part.geometry=prop?.insert??paintedProp(woodlandInsert(),this.paints?.rifle);part.visible=true;
        target.addVectors(home,edge).applyQuaternion(gear.quaternion).add(gear.position);
        left.lerp(target,hold*(1-swing));
        left.x-=swing*.042;
        left.z+=swing*(.043-.083*smoothstep(.32,.61,u));
        this.release[0]=Math.max(0,this.release[0]-.65*hold);
        // Keep the prop on the *reachable* edge, even on the shortest rig.
        delta.subVectors(left,shoulders[0].position).clampLength(0,reach);
        left.addVectors(shoulders[0].position,delta);
        part.rotation.set(-.23*swing,.32*swing,-.39*swing);
        part.position.copy(home);
        if(swing>0)part.position.copy(left).sub(gear.position).applyQuaternion(inverse.copy(gear.quaternion).invert())
          .sub(delta.copy(edge).applyQuaternion(part.quaternion));
      }
    }
    this.reachDoor(s,I,hips,spine,left,c,sn);
  }
  private reachDoor(s:Soldier,I:RigInput,hips:Group,spine:Group,left:Vector3,c:number,sn:number){
    if(s.airborne)return;
    const touch=(I.t-this.doorAt)/.39;
    if(touch>=0&&touch<1&&!s.reloadT&&!this.layers.toss){
      const d=this.doorLeaf;
      if(d){
        const turn=d.yaw+d.swing*1.45;
        this.handle.set(d.x+(.78*Math.cos(turn)-.5*Math.cos(d.yaw))*d.w,
          d.y+.49*d.h,d.z+(.5*Math.sin(d.yaw)-.78*Math.sin(turn))*d.w);
      }
      const dx=this.handle.x-s.pos.x,dz=this.handle.z-s.pos.z;
      target.set(dx*c-dz*sn,this.handle.y-s.pos.y,dx*sn+dz*c);
      const contact=Math.sin(touch*Math.PI);
      left.lerp(local(target,hips,spine),contact);
      this.grasp[0]=contact;
      this.release[0]=Math.max(this.release[0],contact);
    }
  }
}
