import type { Captain } from '../core/Captain';
import * as T from 'three/webgpu';
import type { Game } from '../Game';
import type { ClassId } from '../config';
import type { Look } from '../core/Career';
import type { RegaliaId } from '../core/Regalia';
import type { Profile } from '../loot/Types';
import { CampRig, type Emote } from './CampActor';
import { campLoadout, type CampLoadout } from './CampLoadout';
import { signature } from '../core/Celebrations';
import { SOCIAL_EMOTES } from './Emotes';
import { ViewModel } from '../render/ViewModel';
import { Soldier } from '../sim/Soldier';
import { GeoAcc, release, sharedMat, UNIT } from '../world/Geo';
import { captainFrame } from './CaptainFrame';

export type Exhibit = { captain?:Captain, register?:boolean, cls: ClassId, look: Look, item?: string, vehicle?: T.Object3D, gesture?:string, collection?:RegaliaId, dyes?:number[] };

/** A separate lens in the game's foreground pass. No player camera changes,
 * additional WebGL context or GPU-to-CPU frame copies. */
export class Turntable {
  private readonly view: ViewModel;
  private readonly model = new T.Group();
  private readonly canvas = document.createElement('canvas');
  private readonly backdrop = new T.CanvasTexture(this.canvas);
  private readonly platform: T.Mesh;
  private readonly contact?: T.Mesh<T.CircleGeometry,T.MeshBasicMaterial>;
  private rig?: CampRig;
  private s?: Soldier;
  private loadout?:CampLoadout;
  private gesture?:Emote;
  private duration=0;
  private still=false;
  private elapsed = 0;
  private audioAge=0;
  private width = 1;
  private height = 1;
  private layout = '';
  private target?: HTMLElement;
  private drag = 0;
  private placement = 0;
  private pitch = 0;
  yaw = 0;
  spinning = false;
  private shimmer?: (phase:number)=>void;
  private displayTime=0;

  private collection?:RegaliaId;
  private dyes?:number[];
  private readonly register:boolean;
  private closeup=false;
  private focusY=0;
  private focusSpan=1;
  zoom(closeup:boolean){
    if(this.closeup===closeup)return;
    this.closeup=closeup;
    this.layout='';
    this.platform.visible=!closeup;
  }
  constructor(private game: Game, spec: Exhibit) {
    this.register=!!spec.register;
    this.collection=spec.collection;
    this.dyes=spec.dyes;
    const {gr} = game;
    const vm = this.view = new ViewModel(gr.camera,0,spec.look,game.settings);
    vm.root.visible = true;
    vm.mount.visible = false;
    for (const arm of vm.arms) arm.group.visible = false;
    const {scene, camera} = vm.layer;
    camera.far = 50;
    camera.fov = 28;
    this.backdrop.colorSpace = T.SRGBColorSpace;
    // Keep the live plaza behind fitting previews. Registration has no world
    // camera, so it still needs the self-contained studio backdrop.
    scene.background = this.register ? this.backdrop : null;
    // Keep dye previews readable even at midnight or in rain.
    scene.remove(vm.layer.key, vm.layer.sky, vm.layer.rim);
    const key = new T.DirectionalLight(0xffe3be,3.2);
    const rim = new T.DirectionalLight(0xffc578,4);
    const fill = new T.DirectionalLight(0xbacff8,1.25);
    key.position.set(-.87,1.1,1.5);
    rim.position.set(.46,.58,-1);
    fill.position.set(1,.5,.3);
    scene.add(key,rim,fill,new T.HemisphereLight(0xf4efe4,0xc2a482,1.43),this.model);

    let object: T.Object3D;
    if (spec.vehicle) {
      object = spec.vehicle.clone();
      // The ground course hides display-only vehicles. Show the preview
      // before measuring it, without changing the course or hidden parts.
      object.visible = true;
      object.position.set(0,0,0);
      object.rotation.set(0,0,0);
      this.yaw = Math.PI - .86;
      this.pitch = .27;
    } else if (spec.item) {
      const model=vm.modelFor(spec.item);
      object = model.mesh.clone();
      // The clone shares geometry with this turntable's private viewmodel.
      this.shimmer=model.pulse;
      if(model.melee)object.rotation.x=-Math.PI/2;
      object.visible = true;
      this.yaw = Math.PI/2 - .16;
      this.pitch = .19;
    } else {
      const s = this.s = new Soldier(1,'',0,spec.cls);
      s.state = 'alive';
      s.captain=spec.captain;
      this.rig = new CampRig(s,spec.look,true,true);
      this.loadout=campLoadout(spec.cls);
      // Frame the resting model once. A crouch, kick or paw in the air
      // should never change the zoom or the height of the platform.
      this.pose(.016);
      if(spec.gesture)this.replay(spec.gesture);
      object = this.rig.root;
      this.yaw = Math.PI + .23;
      this.pitch = .11;
    }
    const radius = this.rig ? .76 : 1.08;
    const a = new GeoAcc();
    for (const [y,w,h,col] of [[-.07,1,.14,0x302b25],[-.015,1.01,.022,0xcb9142],[-.126,1.01,.016,0xa86a2e],[0,.97,.014,0x625038],[.006,.94,.014,0x332e2b]]) {
      a.prim(UNIT.cyl16,0,y,0,radius*w*2,h,radius*w*2,col);
    }
    for (let i=0; i<32; i++) {
      const angle = i * Math.PI / 16;
      a.box(Math.sin(angle)*radius*.89,.014,Math.cos(angle)*radius*.89,.012,.004,i%4?.04:.097,0xd89f51,0,angle);
    }
    this.platform = new T.Mesh(a.build(),sharedMat);
    this.platform.visible = this.register || !!spec.item;
    scene.add(this.platform);
    this.fit(object,!!spec.item);
    if (!this.register) {
      // A soft contact patch anchors the exhibit in the foreground lens
      // without changing the plaza's light rig or adding a shadow pass.
      const disk = new T.CircleGeometry(spec.vehicle ? 1.06 : .83,32);
      const alpha = new Float32Array(disk.attributes.position.count * 4).fill(1);
      for(let i=7;i<alpha.length;i+=4) alpha[i]=0;
      disk.setAttribute('color',new T.BufferAttribute(alpha,4));
      this.contact=new T.Mesh(disk,new T.MeshBasicMaterial({
        color:0x28172d,vertexColors:true,transparent:true,depthWrite:false,opacity:.78
      }));
      this.contact.rotation.x=-Math.PI/2;
      this.contact.position.y=this.platform.position.y-(spec.item ? .15 : 0);
      scene.add(this.contact);
      if(spec.item)this.platform.scale.set(.69,1,.69);
    }
    if(!this.register)gr.viewmodel = vm;
  }

  // Keep the light rig, layer, canvas texture and plinth across changes.
  changeCaptain(captain:Captain,look:Look){
    if(!this.register||!this.rig||!this.s)return;
    this.rig.dispose();
    this.rig.root.removeFromParent();
    release(this.rig.root);
    this.s.captain=captain;
    this.rig=new CampRig(this.s,look,true,true);
    this.fit(this.rig.root,false);
  }

  private fit(object:T.Object3D,item:boolean){
    if(this.rig&&!this.gesture){
      // The rig origin is the ground between the boots. Keep that point on
      // the spindle even when the tail swings out to one side.
      const frame=captainFrame(this.rig.character,object.scale.y);
      this.model.add(object);
      this.model.scale.setScalar(frame.scale);
      this.model.position.y=this.platform.position.y=frame.floor;
      // Leave room for carried weapons and headgear in the fitting room.
      this.width=frame.width+(this.register?0:.24);
      this.height=frame.height+(this.register?0:.16);
      if(this.closeup&&(this.focusY!==frame.focusY||this.focusSpan!==frame.focusSpan))this.layout='';
      this.focusY=frame.focusY;
      this.focusSpan=frame.focusSpan;
      return;
    }
    const radius=this.rig?.76:1.08;
    object.updateMatrixWorld(true);
    const bounds = new T.Box3(), box = new T.Box3();
    object.traverseVisible(part => {
      if (!(part instanceof T.Mesh)) return;
      const g = part.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      if (g.boundingBox) bounds.union(box.copy(g.boundingBox).applyMatrix4(part.matrixWorld));
    });
    const size = bounds.getSize(new T.Vector3());
    const diameter = Math.hypot(size.x,size.z);
    const scale = 2 / Math.max(size.y,diameter,.01);
    object.position.sub(bounds.getCenter(new T.Vector3()));
    this.model.add(object);
    this.model.scale.setScalar(scale);
    this.height = scale * size.y;
    this.width = scale * diameter;
    this.placement = item ? Math.min(-.42,-this.height/2-.05) : -this.height/2;
    this.platform.position.y=this.placement;
    // Balance the visual centre of the figure and plinth inside the lens.
    const lift = this.rig ? .145 : .11;
    this.model.position.y = lift;
    this.platform.position.y += lift;
    this.height = Math.max(this.height, this.rig ? 0 : 1.28) + .35;
    this.width = Math.max(this.width,radius*2,this.gesture?2.05:0);
    this.layout='';
  }

  replay(id:string|undefined=this.gesture) {
    if(!id)return;
    const move=signature(id)??SOCIAL_EMOTES.find(m=>m.id===id);
    if(!move)return;
    this.gesture=move.id;
    this.duration=move.duration;
    this.elapsed=0;
    this.audioAge=0;
    this.still=false;
  }

  refreshLoadout(profile:Profile) {
    if(!this.s)return;
    this.loadout=campLoadout(this.s.cls,profile);
    this.still=false;
  }

  private pose(dt: number) {
    if (!this.s || !this.rig || !this.loadout) return;
    const reduced=this.game.settings.data.reducedMotion;
    if(this.register)this.rig.quiet=true;
    this.elapsed += dt;
    if(this.rig.aura)this.rig.aura.reduced=reduced;
    this.rig.update(this.s,{dt,t:this.elapsed,lie:0,prone:0,crouch:0,move:0,kick:0,reviving:false,
      poise:this.gesture?0:1,ground:()=>0});
    if(this.register){
      this.rig.relax(this.s,this.elapsed,dt,0,'idle',reduced,false,()=>0,this.elapsed,0,true);
    }else if(this.gesture) {
      const age=reduced?1:Math.min(this.elapsed%(this.duration+.55),this.duration);
      this.rig.relax(this.s,this.elapsed,dt,0,this.gesture,reduced,false,()=>0,age);
    } else {
      this.rig.preview(this.elapsed,dt,reduced);
    }
    this.rig.wearLoadout(this.loadout,!this.register&&!this.dyes&&this.game.settings.data.showCarriedWeapons!==false);
  }

  private frame(r: DOMRect) {
    const w=innerWidth,h=innerHeight, x=r.left+r.width/2,y=r.top+r.height/2;
    const key=[x,y,r.width,r.height,w,h].join(',');
    if (this.layout === key) return;
    this.layout = key;
    const lens = this.view.layer.camera;
    const span = this.closeup?this.focusSpan*Math.max(.94*h/r.height,.88*h/r.width):
      Math.max(this.height*h/r.height,this.width*h/r.width)*1.095;
    const d = span/(2*Math.tan(lens.fov*Math.PI/360));
    const aim=this.closeup?this.focusY:0;
    lens.position.set(0,aim+d*Math.sin(this.pitch),d*Math.cos(this.pitch));
    lens.lookAt(0,aim,0);
    lens.far = d + 6;
    lens.setViewOffset(w,h,w/2-x,h/2-y,w,h);
    if (!this.register) return;
    // The instrument dial follows the centre of the clear preview area.
    const ctx = this.canvas.getContext('2d')!;
    // A texture keeps its original GPU allocation when the display rotates.
    // Draw in CSS coordinates on a fixed square texture at every aspect.
    this.canvas.width = this.canvas.height = 1024;
    ctx.scale(1024/w,1024/h);
    const radius = Math.min(r.width,r.height)*.45;
    const g=ctx.createRadialGradient(x,y,0,x,y,Math.max(w*.52,radius*1.7));
    const tint=this.register?['#ac7950','#333442']:this.dyes?this.dyes.slice(0,2).map(n=>'#'+new T.Color(n).multiplyScalar(.52).getHexString()):
      this.gesture?['#936239','#30213b']:this.collection&&{dawn:['#976942','#39262a'],wildwood:['#347865','#172e31'],eclipse:['#625197','#24203c']}[this.collection];
    g.addColorStop(0,tint?.[0]??'#565969');
    g.addColorStop(.48,tint?.[1]??'#262d39');
    g.addColorStop(1,'#0e1119');
    ctx.fillStyle=g;
    ctx.fillRect(0,0,w,h);
    ctx.translate(x,y);
    ctx.strokeStyle=this.collection||this.gesture?'#f1ca7757':'#f1ca7737';
    if(this.register||this.collection||this.gesture||this.dyes) {
      // A quiet constellation of diamond flecks around the illuminated dais.
      for(let i=1;i<=92;i++){
        const a=i*2.4,d=radius*(.64+(i*37%71)/86),s=i%5===0?3:1.25;
        ctx.save();
        ctx.translate(Math.sin(a)*d,Math.cos(a)*d);
        ctx.scale(1,1.6);ctx.rotate(Math.PI/4);
        ctx.fillStyle=i%5===0?'#fff2ba9c':'#ffeabc55';
        ctx.fillRect(-s/2,-s/2,s,s);
        ctx.restore();
      }
    }
    for (const factor of [1,1.043]) {
      ctx.beginPath();
      ctx.arc(0,0,radius*factor,0,Math.PI*2);
      ctx.stroke();
    }
    for (let i=0;i<96;i++) {
      ctx.beginPath();
      ctx.moveTo(0,radius);
      ctx.lineTo(0,radius*(i%8?1.027:1.078));
      ctx.stroke();
      ctx.rotate(Math.PI/48);
    }
    this.backdrop.needsUpdate = true;
  }

  tick(dt:number,celebrationPreview=false) {
    const el=document.getElementById(this.register?'captain-turn':'wc-turn');
    if(!el) return;
    if (el !== this.target) {
      this.target=el;
      el.onpointerdown = e => { el.setPointerCapture(e.pointerId); this.drag=e.clientX; };
      el.onpointermove = e => {
        if (!el.hasPointerCapture(e.pointerId)) return;
        this.yaw += (e.clientX - this.drag)*.015;
        this.drag = e.clientX;
      };
    }
    const r=el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    this.frame(r);
    // Sound plays once per selection or Replay. Keep real elapsed time even
    // when reduced motion samples six poses to settle on a single frame.
    if(celebrationPreview&&this.gesture&&dt>0&&this.audioAge<this.duration){
      this.audioAge+=dt;
      this.game.audio?.celebration?.(this.gesture,this.audioAge,dt,undefined,.85);
    }
    if (this.spinning) this.yaw += dt*.61;
    const reduced=this.game.settings.data.reducedMotion;
    if(this.shimmer){
      this.displayTime=(this.displayTime+dt)%4.6;
      const calm=reduced||this.game.settings.data.quality==='low';
      this.shimmer(calm||this.displayTime>1.25?-1:this.displayTime/1.25);
    }
    if(this.gesture&&reduced) {
      if(!this.still)for(let i=0;i<6;i++)this.pose(.08);
      this.still=true;
    } else {
      this.still=false;
      this.pose(reduced?0:dt);
    }
    this.model.rotation.y=this.yaw;
    if(this.register)this.view.layer.render(this.game.gr.renderer,true);
  }

  dispose() {
    const gr=this.game.gr;
    if (gr.viewmodel===this.view) gr.removeViewmodel();
    this.rig?.dispose();
    release(this.model);
    this.platform.geometry.dispose();
    this.contact?.geometry.dispose();
    this.contact?.material.dispose();
    release(this.platform);
    this.backdrop.dispose();
    this.view.dispose();
  }
}

