import { BufferGeometry, Group, Mesh, Quaternion, Vector3 } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Soldier } from '../sim/Soldier';
import type { RigInput } from './SoldierRig';
import { seatLayout } from './SeatLayout';
import { arsenalItem, type ArsenalItem } from '../core/Arsenal';
import { CLASSES } from '../config';
import { clamp, damp, smoothstep } from '../core/math';
import { GeoAcc } from '../world/Geo';
import { FIGURE } from './creatures/Figure';
import { CLASS_CHARACTER } from './creatures/Species';
import { buildModel, gear as buildTool } from './viewmodel/Equipment';
import { metres } from './viewmodel/Tailoring';
import { presentation, type Item } from './viewmodel/Poses';

const tools=new Map<Item,BufferGeometry>();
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
function local(v:Vector3, hips:Group, spine:Group) {
  return v.sub(hips.position).applyQuaternion(inverse.copy(hips.quaternion).invert())
    .sub(spine.position).applyQuaternion(inverse.copy(spine.quaternion).invert());
}

/** The held object owns both sockets. If either exceeds reach, translate
 * the entire object and its sockets together, preserving the grip span. */
function fit(s:Soldier, item:Mesh, hands:Vector3[], left:boolean) {
  const f=FIGURE[CLASS_CHARACTER[s.cls]??'fox'];
  const reach=f.arm+f.fore-.005;
  for(let pass=0;pass<3;pass++) {
    let done=true;
    for(let i=left?0:1;i<2;i++){
      target.set(i?f.shoulder:-f.shoulder,.47*f.torso,0);
      const length=delta.subVectors(hands[i],target).length();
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
  private regular?: BufferGeometry;
  private equipped?: BufferGeometry;
  private inspectAt=-Infinity;
  private doorAt=-Infinity;
  private handle=new Vector3();
  private use=0;
  private lastSpeed=0;
  private rideLean=0;
  private seatRoll=0;
  private controls?: number;
  private seatTurn=0;
  private lastSlot=-1;
  private swapAt=-Infinity;
  private work=0;
  private brace=0;
  private readonly arms=new Map<string,BufferGeometry>();
  constructor(private finish?:number[]){}
  /** The third-person batch has a single mesh per held item. Bake the moving
   * piece into it once per equipped design and keep this cache on the rig. */
  private arm(item:ArsenalItem){
    let geometry=this.arms.get(item.id);
    if(!geometry){
      const {mesh,mag}=buildModel(item.base,undefined,this.finish,item.id===item.base?undefined:item);
      geometry=mag?mergeGeometries([mesh.geometry,mag.geometry.translate(...mag.position.toArray())]):mesh.geometry;
      this.arms.set(item.id,geometry);
    }
    return geometry;
  }
  inspect(t:number) { this.inspectAt=t; }
  door(t:number, x:number, y:number, z:number) { this.doorAt=t; this.handle.set(x,y,z); }

  apply(s: Soldier, I: RigInput, hips: Group, spine: Group, gear: Mesh, hands: Vector3[]) {
    const {dt,t}=I, [left,right]=hands;
    const ride=s.vehicle;
    // The host can change LOD or clothing without rebuilding the armature.
    if(gear.geometry!==this.equipped)this.regular=gear.geometry;
    if(this.regular)gear.geometry=this.regular;
    this.equipped=undefined;
    const selected=s.slot?.def.id;
    const entry=selected&&!s.treatT?arsenalItem(selected):undefined;
    // Leave the regular class pose and the crowd's shared meshes intact.
    const arm=entry&&(entry.id!==entry.base||s.isPlayer&&entry.id!==CLASSES[s.cls].slots[0])?entry:undefined;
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
        } else if(s.carrying){
          target.set(side*.356,hips.position.y+.45+i*.062,.068);
        } else {
          // The casualty trails the moving root. Bend the arm back toward
          // its near shoulder without translating either collision volume.
          target.set(side*.205+clamp(x,-.15,.15),hips.position.y+.052,clamp(z-.6,.19,.43));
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
    if(I.reviving||s.vaulting||I.prone>.08)return;
    const kind=s.slot.def.kind;
    const active=s.treatT>0||I.using;
    const id=s.treatT>0?'bandage':kind==='gun'?undefined:kind;
    if(this.lastSlot!==s.cur){
      if(this.lastSlot>=0)this.swapAt=t;
      this.lastSlot=s.cur;
    }
    const checking=(t-this.inspectAt)/2.4, switching=(t-this.swapAt)/.32;
    const look=checking>=0&&checking<1?Math.sin(Math.PI*checking):0;
    const swap=switching>=0&&switching<1?Math.sin(Math.PI*switching):0;
    this.use=damp(this.use,active?1:0,13,dt);
    if(id){
      this.equipped=gear.geometry=tool(id);
      const lift=id==='optic'?1:0, toolWork=id==='repair'?this.use:0;
      gear.position.set(.028+toolWork*.114,.34+lift*.287+.037*this.use*Math.sin(t*7),-.266-.051*toolWork);
      gear.rotation.set(.11*lift-.24*toolWork,.21*(1-lift),.11*toolWork*Math.cos(t*9),'YXZ');
    }
    if(s.reloadT<=0){
      gear.position.y+=look*.18-swap*.17;
      gear.position.z+=swap*.052+look*.034;
      gear.rotation.y+=look*.51;
      gear.rotation.z+=look*.38-swap*.34;
      gear.updateMatrix();
      if(id||arm){
        const grips=presentation(id??arm!.id);
        right.set(...grips.right.at).applyMatrix4(gear.matrix);
        if(grips.left)left.set(...grips.left.at).applyMatrix4(gear.matrix);
        else left.set(-.194,.15,-.24);
        fit(s,gear,hands,!!grips.left);
      } else {
        right.set(0,-.03,.02).applyMatrix4(gear.matrix);
        const support=s.cls==='medic'||s.cls==='scout'?-.207:-.275;
        left.set(-.018,-.012,support).applyMatrix4(gear.matrix);
        fit(s,gear,hands,true);
      }
    }
    if(s.airborne)return;
    const touch=(t-this.doorAt)/.39;
    if(touch>=0&&touch<1){
      const dx=this.handle.x-s.pos.x,dz=this.handle.z-s.pos.z;
      target.set(dx*c-dz*sn,this.handle.y-s.pos.y,dx*sn+dz*c);
      left.lerp(local(target,hips,spine),Math.sin(touch*Math.PI));
    }
  }
}
