import * as THREE from 'three/webgpu';
import { cosmetic, type Look } from '../core/Career';
import { arsenalItem } from '../core/Arsenal';
import { GeoAcc, UNIT, release } from '../world/Geo';
import type { Match } from '../sim/Match';
import type { PlayerController } from '../player/PlayerController';
import type { CharacterId } from './creatures/Fox';
import { Cabin } from './Cabin';
import { Layer } from './viewmodel/Layer';
import { Motion, intensity, type Preferences } from './viewmodel/Motion';
import { Controls } from './viewmodel/Controls';
import { Arm } from './viewmodel/Arm';
import { buildModel, buildModels, type Model } from './viewmodel/Equipment';
import { presentation, readTuning, items, OPEN_HAND } from './viewmodel/Poses';
import { flashStar } from './CombatShapes';

export { buildModels };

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
  readonly root=new THREE.Group();
  readonly mount=new THREE.Group();
  readonly motion=new Motion();
  readonly models:Record<string,Model>;
  readonly tuning=readTuning();
  readonly arms:Arm[]=[];
  private readonly offset=new THREE.Vector3();
  private readonly destination=new THREE.Vector3();
  private readonly spare=new THREE.Vector3();
  private readonly flash:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;
  private readonly reloadSpark:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;
  private readonly dot:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;
  private readonly dye?:number[];
  private readonly gloves?:number[];
  private cabin?:Cabin;
  private controls?:Controls;
  private enter=0;
  private pending=0;
  private readonly finish?:number[];
  private readonly charm?:string;
  cur='rifle';

  constructor(private camera:THREE.Camera,_team:number,look:Look|null=null,
    private settings:{data:Preferences}={data:{reducedMotion:false,headBob:1}}){
    this.dye=look?cosmetic('uniform',look.uniform).colors:undefined;
    this.gloves=look?cosmetic('gloves',look.gloves).colors:undefined;
    this.finish=look?cosmetic('camo',look.camo).colors:undefined;
    this.charm=look?.charm;
    this.models=buildModels(this.layer.material,this.finish);
    this.layer.scene.add(this.root);this.root.add(this.mount);
    for(const id of items)this.attach(this.models[id]);
    const ink=flashStar();
    this.flash=new THREE.Mesh(ink,new THREE.MeshBasicMaterial({color:0xffdfa0,vertexColors:true,side:THREE.DoubleSide,depthWrite:false}));
    this.reloadSpark=new THREE.Mesh(ink.clone(),new THREE.MeshBasicMaterial({color:0xccf9df,vertexColors:true,side:THREE.DoubleSide,depthWrite:false}));
    this.flash.name='Muzzle star';this.reloadSpark.name='Magazine seating glint';
    this.flash.visible=this.reloadSpark.visible=false;
    this.dot=new THREE.Mesh(new THREE.CircleGeometry(.0034,8),new THREE.MeshBasicMaterial({color:0xff2610}));
    this.mount.add(this.flash,this.reloadSpark,this.dot);
    this.setCharacter('fox');
    this.root.visible=false;
  }
  private attach(model:Model){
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
    const model=buildModel(item.base,this.layer.material,this.finish,item);
    this.attach(model);
    return this.models[id]=model;
  }
  bind(m:Match){this.motion.bind(m);}
  setCharacter(id:CharacterId){
    if(this.arms[0]?.id===id)return;
    for(const arm of this.arms){this.root.remove(arm.group);arm.dispose();release(arm.group);}
    this.arms.length=0;
    for(const side of [-1,1] as const){
      const arm=new Arm(side,id,this.layer.material,this.dye,this.gloves);
      this.arms.push(arm);this.root.add(arm.group);
    }
  }
  dispose(){
    this.root.removeFromParent();
    for(const arm of this.arms)arm.dispose();
    this.mount.traverse(o=>(o as THREE.Mesh).geometry?.dispose());
    this.cabin?.traverse(o=>(o as THREE.Mesh).geometry?.dispose());
    this.controls?.traverse(o=>(o as THREE.Mesh).geometry?.dispose());
    this.layer.material.dispose();this.flash.material.dispose();this.reloadSpark.material.dispose();this.dot.material.dispose();
    release(this.root);
  }

  get aimDotVisible(){return this.root.visible&&this.mount.visible&&this.dot.visible;}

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
  update(dt:number,pc:PlayerController,m:Match){
    const p=m.player,opt=this.settings.data,vm=this.layer.camera;
    this.layer.resize((this.camera as THREE.PerspectiveCamera).aspect,opt.viewFov);
    const cockpit=!!(pc.cockpit&&p.vehicle&&p.state==='alive');
    this.root.visible=cockpit||(!p.showBody&&!p.vehicle&&!pc.scoped&&p.state==='alive'&&p.knockdownT<=0);
    if(p.vehicle)this.motion.switching=.28;
    if(!this.root.visible||cockpit){
      this.motion.reach=this.motion.flash=this.motion.door=this.motion.inspect=0;
      if(!this.root.visible){this.enter=0;return;}
    }
    this.mount.visible=!cockpit;
    if(this.cabin)this.cabin.visible=cockpit;
    if(this.controls)this.controls.visible=cockpit;
    const amount=intensity(opt);
    if(cockpit){
      if(!this.cabin){
        this.cabin=new Cabin();
        this.cabin.traverse(o=>{if(o instanceof THREE.Mesh)o.material=this.layer.material;});
        this.controls=new Controls(this.layer.material);
        this.root.add(this.cabin,this.controls);
      }
      this.enter=amount?Math.min(1,this.enter+dt*4/amount):1;
      const h=.54/vm.projectionMatrix.elements[5],w=.54/vm.projectionMatrix.elements[0];
      this.cabin.position.set(w*.744,-h*(.804+.45*(1-this.enter)**2),-.54);
      this.cabin.scale.setScalar(Math.min(h*1.49,w*.85));
      this.cabin.pose(p.vehicle!);
      this.controls!.update(dt,p.vehicle!,p.seat===0,this.arms,h,this.enter,amount);
      return;
    }
    this.enter=0;
    const wanted=pc.using&&(pc.treatProg>0||pc.reviveTarget?.reviver===p)?'bandage':p.slot.def.id;
    // Keep the old item in hand during the lowering phase. All gameplay
    // decisions still use the controller's slot and timers.
    if(wanted!==this.cur){
      const treatment=wanted==='bandage'||this.cur==='bandage';
      if(pc.switchT>0||treatment)this.pending+=dt;
      if(this.pending>=.095||(!treatment&&pc.switchT<=.185)){
        this.models[this.cur].mesh.visible=false;
        if(treatment)this.motion.switching=.184;
        this.cur=wanted;this.pending=0;
      }
    }else this.pending=0;
    const id=this.cur,model=this.modelFor(id),pose=presentation(id),motion=this.motion;
    motion.advance(dt,pc,m,this.camera,opt,id,model,this.mount,this.tuning[id]??(model.melee?undefined:this.tuning[model.base]),this.pending);
    const reach=motion.reach;
    const throwing=id==='grenade'&&motion.toss>0;
    const swing=Math.sin(motion.toss/.38*Math.PI);
    model.mesh.visible=reach<.55&&!(throwing&&swing>.38);
    // Hand off from the HUD only once the sight actually covers screen centre.
    const sight=this.spare.copy(model.sight).applyMatrix4(this.mount.matrix);
    this.dot.visible=model.dot&&model.mesh.visible&&pc.ads>.8&&Math.abs(sight.x)<1e-6&&Math.abs(sight.y)<1e-6;
    this.dot.position.copy(model.sight);
    this.flash.position.copy(model.muzzle);
    this.flash.position.z-=.025;
    this.flash.visible=motion.flash>0&&model.mesh.visible&&!!model.mag;
    if(this.flash.visible) {
      const item=arsenalItem(id), arcane=item&&(item.family==='launcher'||item.family==='hunt');
      const sightClearance=1-.42*pc.ads;
      this.flash.material.color.setHex(arcane?item.color:0xffdda3).multiplyScalar(opt.reducedMotion?.66:1);
      this.flash.scale.setScalar((opt.reducedMotion?.084:.142+.052*motion.flash/.045)*sightClearance);
      this.flash.rotation.z=opt.reducedMotion?0:(Math.floor(p.lastShotT*109)%13)*.43;
    }
    const reload=p.reloadT>0&&p.slot.def.reload>0?1-p.reloadT/p.slot.def.reload:0;
    this.reloadSpark.visible=!!model.mag&&model.mesh.visible&&p.slot.def.id===id&&reload>.733&&reload<.804;
    if(this.reloadSpark.visible&&model.mag) {
      this.reloadSpark.position.copy(model.mag.position).add(model.magEdge);
      this.reloadSpark.position.x-=.014;
      this.reloadSpark.rotation.z=.32;
      this.reloadSpark.scale.setScalar((opt.reducedMotion?.029:.055)*Math.sin(Math.PI*(reload-.733)/.071));
    }

    for(let i=0;i<2;i++){
      const arm=this.arms[i],side=arm.side;
      const door=!i&&motion.door>0&&pc.ads<.03&&!p.reloadT&&motion.doorTarget;
      arm.group.visible=!!i||!!pose.left||reach>.26||!!door;
      if(!arm.group.visible)continue;
      const socket=i?pose.right:pose.left??OPEN_HAND;
      const offset=this.offset.set(0,0,0);
      let open=throwing?THREE.MathUtils.smoothstep(swing,.24,.77):0;
      if(!i&&!pose.left)offset.set(-.39,-.21,0);
      if(!i&&motion.magHand>0&&model.mag){
        const k=motion.magHand,arc=Math.sin(Math.PI*k);
        offset.copy(model.mag.position).add(model.magEdge).sub(this.spare.set(...socket.at)).multiplyScalar(k);
        offset.x-=arc*.109;offset.y-=arc*.046;
        open=arc*.64;
      }
      let weight=THREE.MathUtils.smoothstep(reach,.24,.94), pitch=.27;
      if(door){
        const a=door.yaw+door.swing*1.45,half=door.w*.5;
        this.target(door.x-Math.cos(door.yaw)*half+Math.cos(a)*door.w*.78,
          door.y+door.h*.49,door.z+Math.sin(door.yaw)*half-Math.sin(a)*door.w*.78,-.58);
        weight=Math.sin(Math.PI*motion.door/.34);
        open=weight;
      }else if(weight){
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
          const phase=motion.stroke+i*Math.PI;
          const lift=Math.sin(phase)*amount,push=Math.cos(phase)*amount;
          pitch=.08+.31*lift;
          target.set(side*(.216-.064*push),-.141+lift*.084,-.604-.118*push);
        }
      }
      arm.solve(this.mount,socket,offset,open,weight,this.destination,pitch);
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
