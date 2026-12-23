import {ornament,worn} from '../living/Ornaments';
import { brassKey } from './Keepsakes';
import { fingers } from './viewmodel/Handling';
import { SpinGlint } from './viewmodel/SpinGlint';
import { InspectionArt } from './viewmodel/InspectionArt';
import { WeaponShimmer } from './viewmodel/WeaponShimmer';
import { GunFX } from './GunFX';
import { coats,silks,type Appearance } from '../core/Captain';
import * as THREE from 'three/webgpu';
import { cosmetic, type Look } from '../core/Career';
import { stitchStyle } from '../core/Stitches';
import { partStyle } from './creatures/stitches/Cache';
import type { PaintedLook } from '../core/ArtisanLook';
import { LacquerSurface } from './LacquerSurface';
import { arsenalItem } from '../core/Arsenal';
import { WEAPON_SLOTS } from '../loot/Types';
import { GeoAcc, UNIT, release } from '../world/Geo';
import type { Match } from '../sim/Match';
import type { PlayerController } from '../player/PlayerController';
import type { CharacterId } from './creatures/Fox';
import { usesBars } from './SeatLayout';
import { Layer } from './viewmodel/Layer';
import { MechCockpit } from './MechCockpit';
import { Motion, intensity, type Preferences } from './viewmodel/Motion';
import { Controls } from './viewmodel/Controls';
import { Arm } from './viewmodel/Arm';
import { SwimHand } from './viewmodel/SwimHand';
import { buildModel, buildModels, type Model } from './viewmodel/Equipment';
import { presentation, readTuning, items, OPEN_HAND } from './viewmodel/Poses';
import { flashStar } from './CombatShapes';
import { fitOrnaments, type FieldFinish } from './LootAppearance';

export { buildModels };

/** A hand can change tasks without ever returning to its grip, for example
 * when lifting a dragged ally. Cross-fade the last solved target into the
 * new task, then leave stationary contacts completely unfiltered. */
class PalmTransition {
  private task='';
  private elapsed=.13;
  private readonly from=new THREE.Vector3();
  private readonly last=new THREE.Vector3();
  private startPitch=0;
  private startOpen=0;
  private startWeight=0;
  private startSwim=0;
  readonly swim=new SwimHand();
  pitch=0;
  open=0;
  weight=0;

  reset(){this.task='';this.weight=this.swim.weight=0;this.elapsed=.13;}

  update(dt:number,task:string,target:THREE.Vector3,pitch:number,open:number,weight:number){
    if(this.task!==task){
      this.elapsed=this.weight>.08?0:.13;
      this.from.copy(this.last);
      this.startPitch=this.pitch;
      this.startOpen=this.open;
      this.startWeight=this.weight;
      this.startSwim=this.swim.weight;
      this.task=task;
    }
    this.swim.weight=task==='swim'?1:0;
    if(this.elapsed<.13){
      this.elapsed+=dt;
      const k=THREE.MathUtils.smoothstep(this.elapsed,0,.13);
      if(task)target.lerp(this.from,1-k);
      else target.copy(this.from);
      pitch=THREE.MathUtils.lerp(this.startPitch,pitch,k);
      open=THREE.MathUtils.lerp(this.startOpen,open,k);
      weight=THREE.MathUtils.lerp(this.startWeight,weight,k);
      this.swim.weight=THREE.MathUtils.lerp(this.startSwim,this.swim.weight,k);
    }
    this.pitch=pitch;
    this.open=open;
    this.weight=weight;
    this.last.copy(target);
  }
}

/** Small cosmetic accessory fixed to the weapon. */
function charmGeo(id: string, small: boolean): THREE.BufferGeometry | null {
  const a = new GeoAcc(), z = small ? 0.02 : 0.02, y = small ? -0.05 : -0.085;
  if (id === 'tape') a.box(0, y, z, 0.04, 0.05, 0.05, 0xb9a77c, 0.3, 0, 0);
  else if (id === 'tag') a.box(-0.027, 0.0, small ? -0.04 : 0.16, 0.004, 0.03, 0.07, 0xd9b23a).box(-0.03, 0.0, small ? -0.04 : 0.16, 0.002, 0.008, 0.05, 0x26282a);
  else if (id === 'ribbon') a.box(-0.028, -0.01, small ? -0.02 : 0.2, 0.004, 0.05, 0.02, 0xb9412f).box(-0.028, -0.01, small ? 0.0 : 0.22, 0.004, 0.05, 0.02, 0xe6e4da).box(-0.028, -0.01, small ? 0.02 : 0.24, 0.004, 0.05, 0.02, 0x3f7fc4);
  else if (id === 'band') a.box(0, small ? 0.0 : -0.02, small ? -0.02 : 0.2, small ? 0.04 : 0.046, small ? 0.06 : 0.096, 0.035, 0xe6e4da).box(-0.025, small ? 0.0 : -0.02, small ? -0.02 : 0.2, 0.004, 0.03, 0.01, 0x3f9a55).box(-0.025, small ? 0.0 : -0.02, small ? -0.02 : 0.2, 0.004, 0.01, 0.03, 0x3f9a55);
  else return null;
  return a.build();
}


export class ViewModel {
  readonly layer=new Layer();
  private readonly gunFX=new GunFX(this.layer.scene,true);
  private fxShot=-Infinity;
  readonly root=new THREE.Group();
  readonly mount=new THREE.Group();
  readonly motion=new Motion();
  private readonly glint=new SpinGlint();
  private readonly crest=new InspectionArt();
  private readonly shimmer=new WeaponShimmer();
  readonly models:Record<string,Model>;
  readonly tuning=readTuning();
  readonly arms:Arm[]=[];
  private readonly palms=[new PalmTransition(),new PalmTransition()];
  private readonly offset=new THREE.Vector3();
  private readonly destination=new THREE.Vector3();
  private readonly spare=new THREE.Vector3();
  private readonly flash:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;
  private readonly reloadSpark:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;
  private aligned = false;
  private armLook:Look|null=null;
  private armStyle='';
  private readonly lacquer=new LacquerSurface(this.layer.shimmer);
  private paints?:PaintedLook['paints'];
  private mechCabin?:MechCockpit;
  private controls?:Controls;
  private enter=0;
  private pending=0;
  private stow=0;
  private glowUntil=-1;
  private glowId='';
  private readonly finish?:number[];
  private readonly charm?:string;
  cur='rifle';

  constructor(private camera:THREE.Camera,_team:number,look:Look|null=null,
    private settings:{data:Preferences}={data:{reducedMotion:false,headBob:1}},
    private readonly wearKey=false){
    this.finish=look?cosmetic('camo',look.camo).colors:undefined;
    this.charm=look?.charm;
    this.models=buildModels(this.layer.equipment,this.finish);
    this.layer.scene.add(this.root);this.root.add(this.mount);
    this.mount.userData.inkWeapon=true;
    for(const id of items)this.attach(this.models[id]);
    const ink=flashStar();
    this.flash=new THREE.Mesh(ink,new THREE.MeshBasicMaterial({color:0xffdfa0,vertexColors:true,side:THREE.DoubleSide,depthWrite:false}));
    this.reloadSpark=new THREE.Mesh(ink.clone(),new THREE.MeshBasicMaterial({color:0xccf9df,vertexColors:true,side:THREE.DoubleSide,depthWrite:false}));
    this.flash.name='Muzzle star';this.reloadSpark.name='Magazine seating glint';
    this.flash.visible=this.reloadSpark.visible=false;
    this.mount.add(this.flash,this.reloadSpark,this.glint,this.crest,this.shimmer);
    this.setCharacter('fox',look);
    this.root.visible=false;
  }
  private readonly token=worn('weapon');
  private attach(model:Model){
    if(this.token!==undefined&&model.mag){
      const trinket=ornament(this.token,model.base==='pistol'?.43:.69,this.layer.material);
      trinket.position.set(-.039,-.012,model.base==='pistol'?-.092:.047);
      trinket.rotation.y=-1.27;
      model.mesh.add(trinket);
    }
    if(this.wearKey&&model.mag){
      const key=new THREE.Mesh(brassKey(),this.layer.material);
      key.name='Quartermaster’s key';
      key.position.set(-.037,-.015,model.base==='pistol'?-.03:.115);
      key.rotation.y=-Math.PI/2;
      key.scale.setScalar(model.base==='pistol'?.42:.65);
      model.mesh.add(key);
    }
    if(this.charm&&model.mag){
      const g=charmGeo(this.charm,model.base==='pistol');
      if(g)model.mesh.add(new THREE.Mesh(g,this.layer.material));
    }
    model.mesh.visible=false;
    this.mount.add(model.mesh);
  }
  /** Build only the selected arm, including when the camp previews a single item. */
  modelFor(id:string):Model{
    if(Object.hasOwn(this.models,id))return this.models[id];
    const item=arsenalItem(id);
    if(!item)throw new Error('No equipment model for '+id);
    const model=buildModel(item.base,this.layer.equipment,this.finish,item);
    this.lacquer.show(model,this.paints?.[id]);
    this.attach(model);
    return this.models[id]=model;
  }
  bind(m:Match){
    this.motion.bind(m);
    const pulse=(id:string)=>{
      this.glowId=id;
      this.glowUntil=m.time+.58;
    };
    m.ev.on('huntGift',pulse);
    m.ev.on('shot',e=>{
      if(e.s===m.player&&e.def&&arsenalItem(e.def.id)?.family==='launcher')pulse(e.def.id);
    });
    m.ev.on('swing',e=>{if(e.s===m.player&&e.def?.id==='winterblade')pulse('winterblade');});
    if (m.loot) for (const slot of WEAPON_SLOTS) {
      const item=m.loot.gear[slot];
      if (item) fitOrnaments(this.modelFor(item.baseId),{item,mods:m.loot.mods[item.id],moduleElement:m.loot.inlays?.[item.id]});
    }
    m.ev.on('control',({player})=>this.resetPresentation(player.slot.def.id));
    m.ev.on('spawn',s=>{if(s===m.player)this.resetPresentation(s.slot.def.id);});
  }
  private preview?:FieldFinish;
  private clearPreview?:()=>void;
  practiceFinish(finish?:FieldFinish){
    if (finish===this.preview) return;
    this.clearPreview?.();
    this.preview=finish;
    this.clearPreview=finish && fitOrnaments(this.modelFor(finish.item.baseId),finish);
  }
  /** A new owner or studio seek starts a fresh presentation. Ordinary
   * slot changes still play the outgoing item's entire holster phase. */
  resetPresentation(id:string){
    this.glint.visible=false;
    this.crest.visible=false;
    this.shimmer.visible=false;
    this.fxShot=-Infinity;this.gunFX.clear();
    this.models[this.cur].pulse?.(-1);
    this.glowUntil=-1;
    this.models[this.cur].mesh.visible=false;
    this.modelFor(id);
    this.cur=id;
    this.pending=this.enter=this.stow=0;
    this.palms[0].reset();this.palms[1].reset();
    // Preserve the object subscribed to the match event bus.
    Object.assign(this.motion,new Motion());
  }
  setCharacter(id:CharacterId,look=this.armLook,captain?:Appearance){
    const paints=(look as PaintedLook|null)?.paints;
    if(this.paints!==paints){
      this.paints=paints;
      for(const [key,model] of Object.entries(this.models))this.lacquer.show(model,paints?.[key]);
    }
    const skin=look?.helmet==='dawnwoken'||look?.helmet==='graveking'?look.helmet:undefined;
    const style=look?[partStyle(look.uniform),partStyle(look.gloves),skin,captain?.coat,captain?.silk].join('.'):captain?captain.coat+':'+captain.silk:'';
    this.armLook=look;
    if(this.arms[0]?.id===id&&this.armStyle===style)return;
    this.armStyle=style;
    const dye=look?cosmetic('uniform',look.uniform).colors:undefined;
    const gloves=look?cosmetic('gloves',look.gloves).colors:undefined;
    for(const arm of this.arms){this.root.remove(arm.group);arm.dispose();release(arm.group);}
    this.arms.length=0;
    for(const side of [-1,1] as const){
      const arm=new Arm(side,id,this.layer.material,dye,gloves,skin,stitchStyle(look?.gloves),
        captain?coats[captain.coat]?.fur:undefined,captain?silks[captain.silk][0]:undefined);
      // Camp poses the hands directly, outside the battle update loop.
      const rune=arm.rune;
      if(rune)rune.onBeforeRender=()=>rune.pulse(performance.now()*.001,intensity(this.settings.data));
      this.arms.push(arm);this.root.add(arm.group);
    }
  }
  dispose(){
    this.lacquer.dispose();
    this.glint.material.dispose();
    this.crest.material.dispose();
    this.shimmer.material.dispose();
    this.mechCabin?.dispose();
    this.root.removeFromParent();
    for(const arm of this.arms)arm.dispose();
    this.mount.traverse(o=>(o as THREE.Mesh).geometry?.dispose());
    this.gunFX.dispose();this.layer.equipment.dispose();this.layer.material.dispose();this.flash.material.dispose();this.reloadSpark.material.dispose();
    release(this.root);
  }

  get aimDotVisible(){return this.root.visible&&this.mount.visible&&this.aligned;}

  muzzleWorld(out:THREE.Vector3){
    const model=this.models[this.cur];
    if(!this.root.visible||!this.mount.visible||!model.mesh.visible||!model.mag)return false;
    // Reproject the visual origin into the world lens, preserving its depth.
    out.copy(model.muzzle).applyMatrix4(this.mount.matrix);
    const world=this.camera.projectionMatrix.elements,view=this.layer.camera.projectionMatrix.elements;
    out.x*=view[0]/world[0];out.y*=view[5]/world[5];
    this.camera.localToWorld(out);
    return true;
  }
  update(dt:number,pc:PlayerController,m:Match,control?:THREE.Object3D){
    const p=m.player,opt=this.settings.data,vm=this.layer.camera;
    this.gunFX.update(dt);
    this.layer.resize((this.camera as THREE.PerspectiveCamera).aspect,opt.viewFov);
    const cockpit=!!(pc.cockpit&&p.vehicle&&p.state==='alive');
    if(this.mechCabin)this.mechCabin.root.visible=false;
    const treating=pc.using&&(pc.treatProg>0||pc.reviveTarget?.reviver===p);
    const empty=p.holstered&&!treating;
    const drawing=!empty&&this.stow>0;
    // Lower the actual item once. Entering first person with empty hands
    // must not bring it back into view, even for a single frame.
    this.stow=empty?(this.root.visible&&this.mount.visible?Math.min(1,this.stow+dt/.15):1):0;
    const free=this.stow>=1;
    const reaching=p.climbing||p.swimming||p.vaulting||!!p.dragging||p.gait.scramble>0;
    this.root.visible=cockpit||(!m.blades?.active&&!p.showBody&&!p.vehicle&&!pc.scoped&&p.state==='alive'&&p.knockdownT<=0&&(!free||reaching));
    if(p.vehicle)this.motion.switching=.28;
    this.gunFX.root.visible=this.root.visible&&!cockpit;
    if(!this.root.visible||cockpit){
      this.pending=0;
      this.motion.hidden(dt);
      this.palms[0].reset();this.palms[1].reset();
      if(!this.root.visible){this.enter=0;return;}
    }
    this.mount.visible=!cockpit;
    const amount=intensity(opt);
    for(const arm of this.arms)arm.group.visible=!(cockpit && p.vehicle?.mech);
    if(cockpit && p.vehicle?.mech){
      const v=p.vehicle;
      if(!this.mechCabin){
        this.mechCabin=new MechCockpit(p.vehicle.mech);
        this.root.add(this.mechCabin.root);
      }
      this.mechCabin.root.visible=true;
      this.mechCabin.update(dt,v.speed,pc.swayX*14,v.hp/v.spec.hp,
        m.time-p.lastShotT<.08,vm.aspect,vm.fov,amount);
      return;
    }
    if(cockpit){
      // Passenger and sight cameras must not draw an imaginary steering bar.
      if(!control||p.seat!==0){this.root.visible=false;this.enter=0;return;}
      this.enter=amount?Math.min(1,this.enter+dt*4/amount):1;
      vm.fov=(this.camera as THREE.PerspectiveCamera).fov;
      vm.updateProjectionMatrix();
      this.controls??=new Controls();
      this.controls.update(control,this.camera,this.arms,usesBars(p.vehicle!),this.enter);
      return;
    }
    this.enter=0;
    const wanted=treating?'bandage':p.slot.def.id;
    // Keep the old item in hand during the lowering phase. All gameplay
    // decisions still use the controller's slot and timers.
    if(empty){
      this.pending=.095*this.stow;
    }else if(wanted!==this.cur){
      const treatment=wanted==='bandage'||this.cur==='bandage';
      if(pc.switchT>0||treatment)this.pending+=dt;
      if(drawing||this.pending>=.095||(!treatment&&pc.switchT<=.185)){
        this.models[this.cur].pulse?.(-1);
        this.models[this.cur].mesh.visible=false;
        if(treatment)this.motion.switching=.184;
        this.cur=wanted;this.pending=0;
      }
    }else this.pending=0;
    const id=this.cur,model=this.modelFor(id),pose=presentation(id),motion=this.motion;
    if(model.pulse){
      const active=this.glowId===id&&m.time<this.glowUntil;
      const still=!intensity(opt)||('quality' in opt&&opt.quality==='low');
      model.pulse(still||!active?-1:1-(this.glowUntil-m.time)/.58);
    }
    if(model.setCharge && p.slot.def.id===id)model.setCharge(p.slot.ammo/p.slot.def.mag);
    motion.advance(dt,pc,m,this.camera,opt,id,model,this.mount,this.tuning[id]??(model.melee?undefined:this.tuning[model.base]),this.pending);
    this.glint.sample(motion.spin);
    const reach=motion.reach;
    const throwing=id==='grenade'&&motion.toss>0;
    const swing=Math.sin(motion.toss/.38*Math.PI);
    model.mesh.visible=!free&&reach<(motion.action==='scramble'?.88:.55)&&!(throwing&&swing>.38);
    this.crest.sample(motion.flourish,this.mount,model.mesh.visible&&motion.inspect>0&&!this.pending);
    const accent=Math.max(motion.spin.present,motion.flourish.weight,motion.seatPulse);
    const visibility=1-THREE.MathUtils.smoothstep(pc.ads,.02,.65);
    const state=this.layer.shimmer.value.set(m.time,amount,accent,visibility);
    this.shimmer.sample(model,this.mount,state,!this.pending&&motion.flash<=0&&
      !('quality' in opt&&opt.quality==='low'),1-motion.inspect/2.8);
    // Track alignment for preview diagnostics. The HUD owns the sight throughout.
    const sight=this.spare.copy(model.sight).applyMatrix4(this.mount.matrix);
    this.aligned=model.dot&&model.mesh.visible&&pc.ads>.8&&Math.abs(sight.x)<1e-6&&Math.abs(sight.y)<1e-6;
    this.flash.position.copy(model.muzzle);
    this.flash.position.z-=.025;
    this.flash.visible=id!=='emberwake'&&motion.flash>0&&model.mesh.visible&&!!model.mag;
    if(this.flash.visible&&p.lastShotT!==this.fxShot){
      const point=this.flash.position.clone().applyMatrix4(this.mount.matrix);
      if(this.gunFX.fire(id,point,0,!!opt.reducedMotion,pc.ads))this.fxShot=p.lastShotT;
    }
    if(this.fxShot===p.lastShotT)this.flash.visible=false;
    if(this.flash.visible) {
      const item=arsenalItem(id), arcane=item&&(item.family==='launcher'||item.family==='hunt');
      const sightClearance=1-.42*pc.ads;
      this.flash.material.color.setHex(id==='shatterbell'?0x72ecff:arcane?item.color:0xffdda3).multiplyScalar(opt.reducedMotion?.66:1);
      this.flash.scale.setScalar((opt.reducedMotion?.084:.142+.052*motion.flash/.045)*sightClearance);
      this.flash.rotation.z=opt.reducedMotion?0:(Math.floor(p.lastShotT*109)%13)*.43;
    }
    this.reloadSpark.visible=!!model.mag&&model.mesh.visible&&p.slot.def.id===id&&motion.seatPulse>.001;
    if(this.reloadSpark.visible&&model.mag) {
      this.reloadSpark.position.copy(motion.magPoint);
      this.reloadSpark.position.x-=.014;
      this.reloadSpark.rotation.z=.32;
      this.reloadSpark.scale.setScalar((opt.reducedMotion?.029:.055)*motion.seatPulse);
    }

    for(let i=0;i<2;i++){
      const arm=this.arms[i],side=arm.side,palm=this.palms[i];
      if(motion.time===0)palm.reset();
      const door=!i&&motion.door>0&&pc.ads<.03&&!p.reloadT&&motion.doorTarget;
      arm.group.visible=!!i||!!pose.left||reach>.26||!!door||palm.weight>.005;
      if(free&&reach<.26)arm.group.visible=false;
      if(!arm.group.visible)continue;
      const socket=i?pose.right:pose.left??OPEN_HAND;
      const offset=this.offset.set(0,0,0);
      let open=throwing?THREE.MathUtils.smoothstep(swing,.24,.77):0;
      if(!i&&!pose.left)offset.set(-.39,-.21,0);
      if(!i&&motion.magHand>0&&model.mag){
        const k=motion.magHand,arc=Math.sin(Math.PI*k);
        offset.copy(motion.magPoint).sub(this.spare.set(...socket.at)).multiplyScalar(k);
        // Clear the underside before sweeping across. The broad case rests
        // on an open palm, narrower pieces close into the curled fingers.
        offset.x-=arc*arc*.091;offset.y-=arc*.121;
        const flat=model.magEdge.x<-.04?.95:.13;
        open=THREE.MathUtils.lerp(flat*k,1,THREE.MathUtils.smoothstep(arc,0,.65));
      }
      open=fingers(motion.support,i,offset,open);
      const spin=i?motion.spin.spread:motion.support.cradle;
      if(spin){
        if(i)offset.x+=.042*spin*spin;
        else{
          offset.x-=.066*spin;
          offset.y-=.017*spin;
          offset.z-=.092*spin;
          open+=(.84-open)*spin;
        }
      }
      let weight=motion.action==='scramble'?THREE.MathUtils.smoothstep(reach,i?.04:0,i?.99:.88):
        THREE.MathUtils.smoothstep(reach,.24,.94), pitch=.27,task='';
      if(i && motion.toss>0 && !throwing && !weight){
        // A quick throw leaves the equipped item in the supporting paw.
        // The throwing paw follows through independently and comes back
        // to the same moving socket without changing the selected slot.
        const t=1-motion.toss/.38;
        task='throw';
        weight=THREE.MathUtils.smoothstep(t,0,.32)*(1-THREE.MathUtils.smoothstep(t,.53,1));
        const arc=Math.sin(Math.PI*t)*amount;
        this.destination.set(.215-.088*arc,-.162+.158*arc,-.447-.261*arc);
        open=weight;
        pitch=.16+.31*arc;
      }else if(door){
        task='door';
        const a=door.yaw+door.swing*1.45,half=door.w*.5;
        this.target(door.x-Math.cos(door.yaw)*half+Math.cos(a)*door.w*.78,
          door.y+door.h*.49,door.z+Math.sin(door.yaw)*half-Math.sin(a)*door.w*.78,-.58);
        weight=Math.sin(Math.PI*motion.door/.34);
        open=weight;
      }else if(weight){
        task=motion.action;
        const target=this.destination;
        open=weight;
        if(motion.action==='climb'){
          // Hands alternate by one 34 cm rung. Hold through mid-stance and
          // release only for the short swing, including when descending.
          const rung=(motion.rung+i)*.5, f=rung-Math.floor(rung);
          const swing=THREE.MathUtils.smoothstep(f,.55,1);
          const lift=(swing-f+.275)*.68;
          const arc=Math.sin(Math.PI*swing)*amount;
          target.set(side*(.164+.026*arc),-.059+lift*amount,-.59+.084*arc);
          pitch=.69-.45*arc;
          open*=.24+.76*arc;
        }else if(motion.action==='scramble'){
          // The free paw catches first. Keep both spread on the same
          // world lip, then peel away one at a time as the hips pass it.
          const t=motion.scramble, q=motion.ledge, edge=motion.alongLedge;
          const push=THREE.MathUtils.smoothstep(t,.22,.8)*amount;
          const hand=side*(.207-.024*push);
          this.target(q.x+hand*edge.x,q.y+.025,q.z+hand*edge.z,-.615+.12*push);
          target.x=side*THREE.MathUtils.clamp(side*target.x,.11,.204);
          pitch=-.06-.32*push;
          open=weight*(.72+.28*push);
        }else if(motion.action==='vault'){
          const press=motion.vault*amount;
          pitch=-.19;
          if(p.vaultPoint){
            const q=p.vaultPoint;
            this.target(q.x+side*.19*Math.cos(p.yaw),q.y,q.z-side*.19*Math.sin(p.yaw),-.63+.17*press);
          }else target.set(side*.19,-.126-.08*press,-.63+.17*press);
        }else if(motion.action==='carry'||motion.action==='drag'){
          const carry=motion.action==='carry';
          target.set(side*(carry?.274:.19),carry?-.155:-.22,carry?-.394:-.57);
          open*=.25;
        }else{
          pitch=palm.swim.pose(target,side,motion.stroke+i*Math.PI,motion.swimDrive,amount);
        }
      }
      palm.update(dt,task,this.destination,pitch,open,weight);
      arm.solve(this.mount,socket,offset,palm.open,palm.weight,this.destination,palm.pitch,motion.support,palm.swim);
    }
  }

  /** Match a world anchor's projection through the independent equipment lens.
   * Limit the reach to the lower viewport when outside the arm's working area. */
  private target(x:number,y:number,z:number,depth:number){
    const ray=this.destination.set(x,y,z);
    this.camera.worldToLocal(ray);
    const world=this.camera.projectionMatrix.elements,view=this.layer.camera.projectionMatrix.elements;
    const k=depth/Math.min(-.28,ray.z);
    ray.set(THREE.MathUtils.clamp(ray.x*k*world[0]/view[0],-.32,.32),
      THREE.MathUtils.clamp(ray.y*k*world[5]/view[5],-.22,.02),depth);
  }
}
