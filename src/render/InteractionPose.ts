import { BufferGeometry, Euler, Group, Mesh, Quaternion, Vector3 } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Soldier } from '../sim/Soldier';
import type { RigInput } from './SoldierRig';
import { seatLayout } from './SeatLayout';
import { arsenalItem, type ArsenalItem } from '../core/Arsenal';
import { CLASSES } from '../config';
import { clamp, damp, smoothstep } from '../core/math';
import { GeoAcc } from '../world/Geo';
import { buildModel, gear as buildTool } from './viewmodel/Equipment';
import { metres } from './viewmodel/Tailoring';
import { presentation, type Item } from './viewmodel/Poses';
import { BodyReaction } from './BodyReaction';
import { ActionLayers } from './ActionLayers';
import type { Door } from '../world/Dynamic';

const tools=new Map<Item,BufferGeometry>();
const standardModels=new Map<string,BufferGeometry>();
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

export class InteractionPose {
  readonly reaction=new BodyReaction();
  readonly layers=new ActionLayers();
  private regular?: BufferGeometry;
  private equipped?: BufferGeometry;
  private doorAt=-Infinity;
  private doorLeaf?:Door;
  private handle=new Vector3();
  private use=0;
  private lastSpeed=0;
  private rideLean=0;
  private seatRoll=0;
  private controls?: number;
  private seatTurn=0;
  private work=0;
  private lift=0;
  private brace=0;
  private readonly arms:Map<string,BufferGeometry>;
  constructor(private finish?:number[]){
    this.arms=finish?new Map():standardModels;
  }
  /** The third-person batch has a single mesh per held item. Bake the moving
   * piece into it once per design. Only custom finishes need a local cache. */
  private arm(item:ArsenalItem){
    let geometry=this.arms.get(item.id);
    if(!geometry){
      const {mesh,mag}=buildModel(item.base,undefined,this.finish,item.id===item.base?undefined:item);
      geometry=mag?mergeGeometries([mesh.geometry,mag.geometry.translate(...mag.position.toArray())]):mesh.geometry;
      this.arms.set(item.id,geometry);
    }
    return geometry;
  }
  inspect(t:number) { this.layers.inspect(t); }
  door(t:number, x:number, y:number, z:number, leaf?:Door) {
    this.doorAt=t; this.handle.set(x,y,z); this.doorLeaf=leaf;
  }

  apply(s: Soldier, I: RigInput, hips: Group, spine: Group, gear: Mesh, hands: Vector3[],
        shoulders:Mesh[], reach:number, handling:number) {
    const {dt,t}=I, [left,right]=hands;
    this.reaction.apply(s,I,spine);
    const ride=s.vehicle;
    const blocked=!!(ride||I.seated||s.state!=='alive'||s.knockdownT>0||s.draggedBy||I.lie>.08||
      s.climbing||s.swimming||s.gestureUntil>t||s.dragging||I.reviving||s.vaulting||s.treatT>0);
    this.layers.update(s,I,blocked);
    // The host can change LOD or clothing without rebuilding the armature.
    if(gear.geometry!==this.equipped)this.regular=gear.geometry;
    if(this.regular)gear.geometry=this.regular;
    this.equipped=undefined;
    const held=s.slots[this.layers.heldSlot].def;
    const selected=held.id;
    const entry=selected&&!s.treatT?arsenalItem(selected):undefined;
    // Leave the regular class pose and the crowd's shared meshes intact.
    const arm=entry&&(entry.id!==entry.base||entry.id!==CLASSES[s.cls].slots[0])?entry:undefined;
    if(arm){
      this.equipped=gear.geometry=this.arm(arm);
      if(arm.family==='melee'){
        const age=t-s.lastShotT;
        const arc=age>0&&age<.39?smoothstep(0,.12,age)-smoothstep(.15,.39,age):0;
        gear.rotation.x-=.57+arc*.9;
        gear.rotation.y+=arc*.72;
        gear.position.x-=arc*.19;
      }
    }
    const seated=!!ride && s.state==='alive';
    const speed=ride?.speed??0;
    this.rideLean=damp(this.rideLean,seated?clamp((speed-this.lastSpeed)/Math.max(dt,.001)*.006,-.115,.09):0,10,dt);
    this.seatRoll=damp(this.seatRoll,seated?clamp((ride?.steer??0)*speed*.009,-.105,.105):0,9,dt);
    this.lastSpeed=speed;
    if(!ride&&!I.seated)this.controls=undefined;
    if(s.state!=='alive'||s.knockdownT>0||s.draggedBy||I.lie>.08)return;
    if(ride || I.seated){
      const seat=ride && seatLayout(ride,s.seat);
      const mounted=I.seated??1;
      const driving=s.seat===0, gunner=!!seat?.gunner;
      const yaw=ride && seat?.swivel ? ride.turretYaw-ride.yaw : seat?.yaw??0;
      // Acceleration and cornering act in the chassis frame, even for riders
      // facing across the aisle or turning with a rotating seat.
      const c=Math.cos(yaw), sn=Math.sin(yaw);
      spine.rotation.x+=mounted*(this.rideLean*c+this.seatRoll*sn);
      spine.rotation.z+=mounted*(this.rideLean*sn-this.seatRoll*c);
      const goal=driving||gunner?1:0;
      this.controls=damp(this.controls??goal,goal,20,dt);
      if (ride) {
        const wheel=ride.type!=='atv' && ride.type!=='heli' && ride.variant!=='sidecar' && ride.variant!=='plane';
        this.seatTurn=driving && wheel ? (ride.steer??0)*.33 : 0;
      }
      const turn=this.seatTurn;
      for(let i=0;i<2;i++) {
        const side=i?1:-1;
        // Hands rest on the thighs or reach the two grips. Solve after the
        // body lean so the paws stay on the rim through a turn.
        target.set(side*.16,.595,-.29);
        target.lerp(delta.set(side*.18*Math.cos(turn),.83+side*.18*Math.sin(turn),-.42),this.controls);
        hands[i].lerp(local(target,hips,spine),mounted);
      }
      return;
    }
    if(s.climbing||s.swimming||s.gestureUntil>t)return;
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
      }
      return;
    }
    if(s.vaulting&&s.vaultPoint){
      const point=s.vaultPoint, dx=point.x-s.pos.x,dz=point.z-s.pos.z;
      const z=dx*sn+dz*c;
      const k=this.brace*smoothstep(-.85,-.45,z)*(1-smoothstep(.05,.37,z));
      left.lerp(local(target.set(dx*c-dz*sn-.17,point.y-s.pos.y+.053,z),hips,spine),k);
      return;
    }
    // Keep the same shoulder reach and hand targets through an ordinary
    // jump. Only the vault above transfers a hand to world support.
    if(I.reviving||s.vaulting)return;
    const kind=held.kind;
    const active=s.treatT>0||I.using;
    const id=s.treatT>0?'bandage':kind==='gun'?undefined:kind;
    const {look,swap,aim,wall,toss,pickup}=this.layers;
    this.use=damp(this.use,active?1:0,13,dt);
    if(id){
      this.equipped=gear.geometry=tool(id);
      const lift=id==='optic'?1:0, toolWork=id==='repair'?this.use:0;
      gear.position.set(.028+toolWork*.114,.34+lift*.287+.037*this.use*Math.sin(t*7),-.266-.051*toolWork);
      gear.rotation.set(.11*lift-.24*toolWork,.21*(1-lift),.11*toolWork*Math.cos(t*9),'YXZ');
    }
    {
      // Pose the attachment first. Reproject both grips even during
      // reloads so the working paw alone can release its socket.
      const raise=aim*(1-I.prone);
      const lower=Math.max(wall,swap,toss,pickup*.65);
      gear.position.x-=.059*raise+.07*toss;
      gear.position.y+=look*.156+.102*raise-lower*.148;
      gear.position.z+=lower*.078+look*.034+.029*raise;
      gear.rotation.x-=.72*wall+.17*pickup;
      gear.rotation.y+=look*.51+lower*.39;
      gear.rotation.z+=look*.38-lower*.34;
      spine.rotation.x-=raise*.053+pickup*.24;
      spine.rotation.y+=toss*.195;
      if(!id && arm?.family!=='melee') {
        // Resolve aim in actor space after torso banking, chest twist and
        // ground alignment. Reproject the grips from this final orientation.
        const up=smoothstep(.18,1.05,Math.abs(s.pitch));
        const lock=Math.max(aim,I.prone,Math.abs(s.lean),s.wallBrace,up)
          *(1-Math.max(look,swap,toss,pickup,handling));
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
      gear.updateMatrix();
      if(id||arm){
        const grips=presentation(id??arm!.id);
        right.set(...grips.right.at).applyMatrix4(gear.matrix);
        if(grips.left)left.set(...grips.left.at).applyMatrix4(gear.matrix);
        else left.set(-.194,.15,-.24);
        fit(gear,hands,!!grips.left,shoulders,reach);
      } else {
        right.set(0,-.03,.02).applyMatrix4(gear.matrix);
        const support=s.cls==='medic'||s.cls==='scout'?-.207:-.275;
        left.set(-.018,-.012,support+.084*I.prone).applyMatrix4(gear.matrix);
        fit(gear,hands,true,shoulders,reach);
      }
    }
    this.layers.solve(hands);
    if(s.airborne)return;
    const touch=(t-this.doorAt)/.39;
    if(touch>=0&&touch<1&&!s.reloadT&&!toss){
      const d=this.doorLeaf;
      if(d){
        const turn=d.yaw+d.swing*1.45;
        this.handle.set(d.x+(.78*Math.cos(turn)-.5*Math.cos(d.yaw))*d.w,
          d.y+.49*d.h,d.z+(.5*Math.sin(d.yaw)-.78*Math.sin(turn))*d.w);
      }
      const dx=this.handle.x-s.pos.x,dz=this.handle.z-s.pos.z;
      target.set(dx*c-dz*sn,this.handle.y-s.pos.y,dx*sn+dz*c);
      left.lerp(local(target,hips,spine),Math.sin(touch*Math.PI));
    }
  }
}
