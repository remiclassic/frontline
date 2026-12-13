import * as THREE from 'three/webgpu';
import { cosmetic, type Look } from '../core/Career';
import { GeoAcc, UNIT, release } from '../world/Geo';
import type { Match } from '../sim/Match';
import type { PlayerController } from '../player/PlayerController';
import type { CharacterId } from './creatures/Fox';
import { Cabin } from './Cabin';
import { Layer } from './viewmodel/Layer';
import { Motion, type Preferences } from './viewmodel/Motion';
import { Arm } from './viewmodel/Arm';
import { buildModels } from './viewmodel/Equipment';
import { presentation, readTuning, items, OPEN_HAND, type Item } from './viewmodel/Poses';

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
  readonly models:ReturnType<typeof buildModels>;
  readonly tuning=readTuning();
  readonly arms:Arm[]=[];
  private readonly offset=new THREE.Vector3();
  private readonly destination=new THREE.Vector3();
  private readonly spare=new THREE.Vector3();
  private readonly flash:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;
  private readonly dot:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;
  private readonly dye?:number[];
  private cabin?:Cabin;
  private enter=0;
  private pending=0;
  cur:Item='rifle';

  constructor(private camera:THREE.Camera,_team:number,look:Look|null=null,
    private settings:{data:Preferences}={data:{reducedMotion:false,headBob:1}}){
    this.dye=look?cosmetic('uniform',look.uniform).colors:undefined;
    this.models=buildModels(this.layer.material,look?cosmetic('camo',look.camo).colors:undefined);
    this.layer.scene.add(this.root);this.root.add(this.mount);
    for(const id of items){
      const model=this.models[id];
      if(look&&model.mag){
        const g=charmGeo(look.charm,id==='pistol');
        if(g)model.mesh.add(new THREE.Mesh(g,this.layer.material));
      }
      model.mesh.visible=false;this.mount.add(model.mesh);
    }
    this.flash=new THREE.Mesh(new GeoAcc().prim(UNIT.cone4,0,0,-.09,.093,.2,.093,0xffffff,-Math.PI/2).build(),new THREE.MeshBasicMaterial({color:0xffcb64}));
    this.dot=new THREE.Mesh(new THREE.CircleGeometry(.0034,8),new THREE.MeshBasicMaterial({color:0xff2610}));
    this.mount.add(this.flash,this.dot);
    this.setCharacter('fox');
    this.root.visible=false;
  }
  bind(m:Match){this.motion.bind(m);}
  setCharacter(id:CharacterId){
    if(this.arms[0]?.id===id)return;
    for(const arm of this.arms){this.root.remove(arm.group);arm.dispose();release(arm.group);}
    this.arms.length=0;
    for(const side of [-1,1] as const){
      const arm=new Arm(side,id,this.layer.material,this.dye);
      this.arms.push(arm);this.root.add(arm.group);
    }
  }
  dispose(){
    this.root.removeFromParent();
    for(const arm of this.arms)arm.dispose();
    this.mount.traverse(o=>(o as THREE.Mesh).geometry?.dispose());
    this.cabin?.traverse(o=>(o as THREE.Mesh).geometry?.dispose());
    this.layer.material.dispose();this.flash.material.dispose();this.dot.material.dispose();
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
    if(!this.root.visible){this.motion.reach=0;this.motion.flash=0;this.enter=0;return;}
    this.mount.visible=!cockpit;
    if(this.cabin)this.cabin.visible=cockpit;
    if(cockpit){
      if(!this.cabin){
        this.cabin=new Cabin();
        this.cabin.traverse(o=>{if(o instanceof THREE.Mesh)o.material=this.layer.material;});
        this.root.add(this.cabin);
      }
      this.enter=opt.reducedMotion?1:Math.min(1,this.enter+dt*4);
      const h=.54/vm.projectionMatrix.elements[5],w=.54/vm.projectionMatrix.elements[0];
      this.cabin.position.set(w*.744,-h*(.804+.45*(1-this.enter)**2),-.54);
      this.cabin.scale.setScalar(Math.min(h*1.49,w*.85));
      this.cabin.pose(p.vehicle!);
      for(const arm of this.arms)arm.group.visible=false;
      return;
    }
    this.enter=0;
    const wanted=pc.treatProg>0&&pc.using?'bandage':p.slot.def.id as Item;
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
    const id=this.cur,model=this.models[id],pose=presentation(id),motion=this.motion;
    motion.advance(dt,pc,m,this.camera,opt,id,model,this.mount,this.tuning[id],this.pending);
    const reach=motion.reach;
    const throwing=id==='grenade'&&motion.toss>0;
    const swing=Math.sin(motion.toss/.38*Math.PI);
    model.mesh.visible=reach<.56&&!(throwing&&swing>.38);
    // Hand off from the HUD only once the sight actually covers screen centre.
    const sight=this.spare.copy(model.sight).applyMatrix4(this.mount.matrix);
    this.dot.visible=model.dot&&model.mesh.visible&&pc.ads>.8&&Math.abs(sight.x)<1e-6&&Math.abs(sight.y)<1e-6;
    this.dot.position.copy(model.sight);
    this.flash.position.copy(model.muzzle);
    this.flash.visible=motion.flash>0&&model.mesh.visible&&!!model.mag;

    for(let i=0;i<2;i++){
      const arm=this.arms[i],side=arm.side;
      arm.group.visible=!!i||!!pose.left||reach>.56;
      if(!arm.group.visible)continue;
      const socket=reach>.56?OPEN_HAND:i?pose.right:pose.left??pose.right;
      const offset=this.offset.set(0,0,0);
      let open=reach>.56?1:throwing?THREE.MathUtils.smoothstep(swing,.24,.77):0;
      if(!i&&motion.magHand>0&&model.mag){
        const k=motion.magHand,arc=Math.sin(Math.PI*k);
        offset.copy(model.mag.position).add(model.magEdge).sub(this.spare.set(...socket.at)).multiplyScalar(k);
        offset.x-=arc*.109;offset.y-=arc*.046;
        open=arc*.64;
      }
      const phase=(p.climbing?motion.rung:motion.stroke)+i*Math.PI,amp=opt.reducedMotion?0:1;
      const lift=Math.sin(phase)*amp,push=Math.cos(phase)*amp;
      if(p.climbing)this.destination.set(side*.165,-.09+lift*.13,-.59+push*.07);
      else if(p.vaulting)this.destination.set(side*.19,-.172,-.585);
      else this.destination.set(side*(.24-.055*push),-.17+lift*.07,-.57-.16*push);
      arm.solve(this.mount,socket,offset,open,THREE.MathUtils.smoothstep(reach,.56,1),this.destination);
    }
  }
}
