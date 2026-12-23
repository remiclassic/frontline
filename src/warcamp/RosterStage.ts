import {foxParts} from '../dev/FoxParts';
import { pass, reference, screenUV, uniform } from 'three/tsl';
import { FIGURE } from '../render/creatures/Figure';
import { gameInk } from '../render/GameInk';
import * as T from 'three/webgpu';
import { signature } from '../core/Celebrations';
import { SOCIAL_EMOTES } from './Emotes';
import { Settings } from '../core/Settings';
import { CampRig, type Emote } from './CampActor';
import { captainFrame } from './CaptainFrame';
import { Soldier } from '../sim/Soldier';
import { CLASS_CHARACTER } from '../sim/CreatureMovement';
import { Career, DEFAULT_LOOK } from '../core/Career';
import { hunterLook,loadHunter } from '../core/Hunts';
import { slotStore } from '../core/CaptainStorage';
import type { CaptainSlot, Captain } from '../core/Captain';
import type { ClassId } from '../config';
import { release } from '../world/Geo';

class PortraitRig extends CampRig {
  settle(age:number){
    const glance=Math.max(0,Math.sin(age*.87)-.68);
    this.head.rotation.y+=glance*.54;
    this.spine.rotation.z+=.022+.016*Math.sin(age*1.57);
    this.spine.rotation.x+=.012*Math.sin(age*2.24);
  }
}

type PortraitLab = (renderer:T.WebGPURenderer,camera:T.PerspectiveCamera,ink:ReturnType<typeof gameInk>['ink']) =>
  (scene:T.Scene,render:()=>void)=>void;
export async function rosterStage(canvas:HTMLCanvasElement, createLab?:PortraitLab){
  const renderer=new T.WebGPURenderer({canvas,trackTimestamp:!!createLab&&location.search.includes('timing'),alpha:true,antialias:true,forceWebGL:!!createLab&&new URLSearchParams(location.search).has('webgl')});
  await renderer.init();
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.05;
  renderer.setClearColor(0,0);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  const scene=new T.Scene(),pivot=new T.Group(),camera=new T.PerspectiveCamera(35,1,.08,20);
  const {ink,lighting}=gameInk(renderer);
  ink.warcamp.value=1;
  const lab=createLab?.(renderer,camera,ink);
  const viewportHeight=uniform(1080);
  const portrait=pass(scene,camera,{samples:0});
  portrait.setMRT(ink.worldMask);
  const pipeline=new T.RenderPipeline(renderer);
  const color=portrait.getTextureNode('output');
  pipeline.outputNode=ink.worldContours(color,portrait.getTextureNode('inkMask'),
    portrait.getTextureNode('depth'),screenUV,reference('near','float',camera),
    reference('far','float',camera),false,color,viewportHeight);
  camera.position.set(0,.19,3.5);
  camera.lookAt(0,.07,0);
  scene.add(pivot,new T.HemisphereLight(0xfff9ee,0xb0bace,1.75));
  const sun=new T.DirectionalLight(0xffe2bc,3.05),rim=new T.DirectionalLight(0xabcfff,1.34);
  sun.position.set(-1.5,1.55,2.4);rim.position.set(1,1,-1);scene.add(sun,rim);
  let rig:PortraitRig|undefined,s:Soldier,time=0,last=0,raf=0,angle=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const minimal=new Settings().data.reducedMotion||reduced.matches;
  const cache=new Map<string,{rig:PortraitRig,s:Soldier,action:Emote,duration:number}>();
  let action:Emote='salute', duration=2.5,hold=0,velocity=0,visible=false,paused=false;
  let motion='Idle',focus='',zoom=0,targetY=.07,targetZ=3.61;
  let gameplay:((rig:CampRig,dt:number)=>void)|undefined;
  let frozen=false,spin=false;
  const aim=new T.Vector3();
  function moveCamera(blend:number){
    aim.set(0,0,0);
    if(import.meta.env.DEV&&lab&&rig&&focus==='Tail'){
      const parts=foxParts.get(rig.root);
      if(parts){
        let joint=0;
        for(const [mesh,part] of parts)if(part==='tail'&&++joint===3){
          mesh.getWorldPosition(aim);break;
        }
      }
    }
    camera.position.x+=(aim.x-camera.position.x)*blend;
    camera.position.y+=(targetY+.12-camera.position.y)*blend;
    camera.position.z+=(targetZ+aim.z-camera.position.z)*blend;
    camera.lookAt(camera.position.x,camera.position.y-.12,aim.z);
  }
  function frameCamera(){
    if(!rig)return;
    const frame=captainFrame(rig.character,rig.root.scale.y);
    // Allow for crests, antlers and the near side of broad heads in perspective.
    const extra={fox:0,rabbit:.03,stag:.12,otter:.12,badger:.095,beaver:.17,squirrel:.13,owl:.14}[rig.character];
    const margin=extra+Math.max(0,rig.root.scale.y-1);
    const center=.07+margin*.54;
    targetY=center+(frame.focusY-center)*zoom;
    const full=Math.max(3.66+margin*2.8,3.45/camera.aspect),face=Math.max(frame.focusSpan,1.04/camera.aspect)/.63;
    targetZ=full+(face-full)*zoom;
    if(focus){targetY=focus==='Boots'?-.61:focus==='Tail'?-.29:.29;targetZ=focus==='Tail'?Math.max(1.95,2.1/camera.aspect):1.92;}
    if(focus==='Portrait'||focus==='Eyes'){
      targetY=frame.focusY+(focus==='Eyes'?.01:.04);
      targetZ=focus==='Eyes'?.65:1.12;
    }
    if(minimal||!visible)moveCamera(1);
    camera.updateProjectionMatrix();
    if(minimal)time=duration;
  }
  const resize=new ResizeObserver(([entry])=>{
    const {width:w,height:h}=entry.contentRect;
    visible=w>0&&h>0;
    if(!visible)return;
    renderer.setSize(w,h,false);
    viewportHeight.value=Math.min(window.innerHeight,2*h)*renderer.getPixelRatio();
    camera.aspect=w/h;
    frameCamera();
  });
  resize.observe(canvas);
  const modals=new MutationObserver(()=>{paused=!!document.querySelector('#cloud-panel[open],#cs-delete[open]');});
  modals.observe(document.body,{childList:true,attributes:true,attributeFilter:['open'],subtree:true});
  function clear(){
    cancelAnimationFrame(raf);
    pivot.clear();rig=undefined;hold=velocity=0;
    canvas.hidden=true;
  }
  function draw(now:number){
    if(!rig)return;
    raf=requestAnimationFrame(draw);
    if(!visible||document.hidden||paused)return;
    if(!lab&&minimal&&!hold&&Math.abs(velocity)<.01&&Math.abs(angle-pivot.rotation.y)<.001&&time>duration+.2)return;
    const dt=Math.min(.05,(now-last)/1000);last=now;
    if(!frozen)time+=dt;
    moveCamera(1-Math.exp(-10*dt));
    velocity+=(hold*2.6-velocity)*(1-Math.exp(-12*dt));
    if(spin){
      angle+=dt*Math.PI/4;
      pivot.rotation.y=angle;
    }
    angle+=velocity*dt;
    pivot.rotation.y+=(angle-pivot.rotation.y)*(minimal?1:1-Math.exp(-14*dt));
    if(!frozen&&gameplay)gameplay(rig,dt);
    else if(!frozen){
      rig.update(s,{dt,t:time,lie:0,prone:0,crouch:0,move:0,kick:0,reviving:false,poise:0,ground:()=>0});
      const idle=time>=duration;
      const age=idle?time-duration:time;
      if(lab)rig.voiceActive=motion==='Talk';
      rig.relax(s,time,dt,0,motion==='Talk'?'talk':idle?'idle':action,minimal,false,()=>0,age,0,idle);
      if(motion!=='Idle'&&motion!=='Talk')rig.playMotion(motion as Parameters<CampRig['playMotion']>[0],Math.max(0,time-duration),dt);
      else if(idle&&!minimal)rig.settle(age);
    }
    ink.projectionY.value=camera.projectionMatrix.elements[5];
    if(lab)lab(scene,()=>pipeline.render());
    else lighting.draw(scene,undefined,()=>pipeline.render(),true);
  }
  let x=0;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);x=e.clientX;};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle+=(e.clientX-x)*.016;x=e.clientX;}};
  return {
    show(slot?:CaptainSlot,draft?:Captain,careerOverride?:Career){
      const same=draft&&rig?.character===draft.species;
      const oldTime=time,oldAngle=angle;
      if(draft&&rig){rig.dispose();release(rig.root);}
      clear();
      const captain=draft??slot?.identity?.captain;
      if(!captain)return;
      const hit=slot&&cache.get(slot.id);
      if(hit)({rig,s,action,duration}=hit);
      else {
      const role=(Object.keys(CLASS_CHARACTER) as ClassId[]).find(k=>CLASS_CHARACTER[k]===captain.species)!;
      const reader={getItem:(k:string)=>slot?slotStore(localStorage,slot.id).getItem(k):null};
      const saved=careerOverride??new Career(reader),career=saved.data;
      const id=saved.celebrationFor(captain.species);
      const move=signature(id)??SOCIAL_EMOTES.find(m=>m.id===id);
      action=move?.id??'salute';duration=Math.min(4.5,move?.duration??2.5);
      const look=draft?{...DEFAULT_LOOK}:hunterLook(career.look,loadHunter({...reader,setItem:()=>{}}),career.regalia?.equipped,role);
      s=new Soldier(1,'',0,role);s.state='alive';s.captain=captain;
      rig=new PortraitRig(s,look,true,true);
      rig.enablePortraitContact();
      if(slot)cache.set(slot.id,{rig,s,action,duration});
      }
      const frame=captainFrame(rig.character,rig.root.scale.y);
      pivot.scale.setScalar(frame.scale);pivot.position.y=frame.floor+.025;
      pivot.rotation.y=angle=same?oldAngle:Math.PI-.36;
      const f=FIGURE[rig.character];
      pivot.userData.celActor=true;
      pivot.userData.inkHero=true;
      pivot.userData.inkActorHeight=f.thigh+f.shin+f.torso+.45;
      pivot.add(rig.root);
      canvas.hidden=false;
      frameCamera();
      if(!same)moveCamera(1);
      time=minimal||lab?duration:same?oldTime:0;last=performance.now();
      if(!same&&!minimal)canvas.animate([{opacity:0,transform:"translateX(8px)"},{opacity:1,transform:"none"}],{duration:190});
      raf=requestAnimationFrame(draw);
    },
    motion(value:string,pose?:typeof gameplay){gameplay=pose;motion=value;time=duration;},
    focus(value:string){focus=value;frameCamera();},
    spin(value:boolean){spin=value;},
    angle(value:number){pivot.rotation.y=angle=Math.PI+value;velocity=0;},
    freeze(value:boolean){frozen=value;},
    zoom(value:number){zoom=value;frameCamera();},
    turn(direction:number){angle+=direction*Math.PI/4;},
    hold(direction:number){hold=direction;},
    replay(){time=minimal||motion!=='Idle'?duration:0;},
    dispose(){if(rig&&!cache.size){rig.dispose();release(rig.root);}clear();resize.disconnect();modals.disconnect();for(const {rig} of cache.values()){rig.dispose();release(rig.root);}cache.clear();pipeline.dispose();portrait.dispose();renderer.dispose();}
  };
}

