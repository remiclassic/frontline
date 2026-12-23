import * as T from 'three/webgpu';
import { indexFaces } from '../world/indexFaces';
import { vec3, vertexColor } from 'three/tsl';
import { campPaint } from './CampPaint';
import type { Game } from '../Game';
import type { MechLoadout } from '../core/Mechs';
import { MECH_CHARMS, MECH_COST, MECH_FRAMES } from '../core/Mechs';
import { keyName } from '../core/Bindings';
import { clamp, smoothstep } from '../core/math';
import { MechView } from '../render/MechView';
import { GeoAcc, release, sharedMat, UNIT } from '../world/Geo';
import {ferrule} from './IronwildArtisan';
import {turned} from './Heroic';
import { BAY, TRACK } from './Foundry';
import { button, grid } from './Guide';
import type { Walker } from './Walker';

const sides=[-1,1] as const;
const cameras=['Yard','Assembly','Stride trials'];
const sample:MechLoadout={frame:'scout',paint:'royal',crest:'tower',charm:'none'};
const reserve:MechLoadout={frame:'assault',paint:'ochre',crest:'sun',charm:'none'};
// The east yard sits in the castle's afternoon shadow. Bounce a little
// lamplight off the enamel here without lighting the rest of the map.
// This finish has no cloth or skin rim. Its bounce is constant, so avoid
// evaluating the general CampPaint eye, velvet and glint terms per pixel.
const touchEnamel=campPaint([.37,.3,.245]);
const enamel=sharedMat.clone();
enamel.emissiveNode=vertexColor().rgb.mul(vec3(.37,.3,.245));

/** A full stop before changing direction. The stepper's animation uses the
 * derivative of its displacement, with a short stepping turn on each plate. */
export function trialPose(time:number){
  const phase=time%10, direction=phase<5?1:-1;
  const t=phase%5,run=3.35,k=clamp(t/run,0,1);
  const turn=smoothstep(run,5,t);
  const z=TRACK.z+direction*TRACK.travel*(2*smoothstep(0,1,k)-1);
  const yaw=Math.PI*((direction===1?1:0)+turn);
  const speed=12*TRACK.travel*k*(1-k)/run+Math.sin(Math.PI*turn)*1.62;
  return {z,yaw,speed};
}

function hoist(){
  const a=new GeoAcc(), iron=0x282630, bronze=0xa45024, gold=0xf7bd61;
  a.prim(ferrule(),0,0,0,.69,.59,.69,iron);
  turned(a,'z',0,0,0,[[-.5,.266],[-.4,.32],[.4,.32],[.504,.266]],12,bronze);
  turned(a,'z',0,0,0,[[.5,.231],[.543,.192],[.568,.124]],10,iron);
  a.prim(UNIT.cyl,0,0,.578,.172,.08,.172,gold,Math.PI/2);
  for(const s of sides){
    a.prim(ferrule(),0,-.015,s*.359,.76,.464,.104,bronze);
    for(const t of sides) {
      a.prim(UNIT.cyl,t*.206,.066,s*.427,.236,.084,.236,iron,Math.PI/2);
      a.prim(UNIT.cyl,t*.206,.066,s*.481,.082,.032,.082,gold,Math.PI/2);
    }
    a.box(s*.27,-.306,0,.105,.35,.328,bronze);
  }
  a.prim(UNIT.cyl,0,-.37,0,.293,.47,.293,iron,0,0,Math.PI/2);
  for(let i=-3;i<=3;i++)a.prim(UNIT.cyl,i*.053,-.37,0,.31,.025,.31,gold,0,0,Math.PI/2);
  return new T.InstancedMesh(a.build(),sharedMat,3);
}

/** Two ropes travel with the trolley and meet the handle of the actual model,
 * even when a different frame changes the spacing or the shoulder height. */
function lines(){
  const a=new GeoAcc();
  for(const s of sides){
    a.prim(UNIT.cyl6,.088*s,.5,0,.063,1,.063,0x3e302c);
    for(let i=0;i<12;i++)a.prim(UNIT.cyl6,.088*s,.04+i*.083,0,.092,.035,.092,i%2?0x956039:0x514b53);
  }
  return new T.InstancedMesh(a.build(),sharedMat,3);
}

function lamp(){
  const a=new GeoAcc();
  for(const s of sides)a.box(2.25*s,.195,0,.168,.023,.44,0x92ffd9);
  return new T.Mesh(a.build(),new T.MeshBasicMaterial({vertexColors:true}));
}

// One batch per walker. Leave the frame scale on the batch so the local
// rotation and stretch of a leg never inherit a shear in the normal shader.
class FoundryArmor {
  readonly mesh:T.BatchedMesh;
  private base:T.Object3D;
  private parts:{source:T.Mesh,local:T.Matrix4,parent?:T.Matrix4,id:number}[]=[];
  constructor(model:MechView){
    const sources:T.Mesh[]=[];
    model.root.traverse(o=>{if(o instanceof T.Mesh&&o.material===enamel)sources.push(o)});
    this.base=sources[0].parent!;
    // MechView shares its source geometry with other walkers. Compact only
    // the batch copies, retaining the triangle order and all attribute seams.
    const parts=sources.map(source=>{
      const geo=source.geometry.clone();
      if(!geo.index)indexFaces(geo);
      return geo;
    });
    const batch=this.mesh=new T.BatchedMesh(sources.length,
      parts.reduce((n,g)=>n+g.attributes.position.count,0),
      parts.reduce((n,g)=>n+g.index!.count,0),enamel);
    batch.name='Foundry armor';
    // Let the opaque walkers occlude the workshop interior.
    batch.renderOrder=-2;
    batch.matrixAutoUpdate=false;
    batch.castShadow=batch.receiveShadow=true;
    batch.frustumCulled=false; // Batch bounds change with the pose. Cull each part in each pass.
    batch.perObjectFrustumCulled=true;
    batch.sortObjects=false;
    for(const [i,source] of sources.entries()){
      const id=batch.addInstance(batch.addGeometry(parts[i]));
      const parent=this.parts.find(p=>p.source===source.parent)?.local;
      this.parts.push({source,local:new T.Matrix4(),parent,id});
      source.layers.disableAll(); // Keep the transform hierarchy for hooks and lamps.
    }
  }
  sync(){
    const base=this.base,root=base.parent!,batch=this.mesh;
    root.updateMatrix();base.updateMatrix();
    batch.matrix.multiplyMatrices(root.matrix,base.matrix);
    batch.matrixWorldNeedsUpdate=true;
    for(const {source,local,parent,id} of this.parts){
      source.updateMatrix();
      if(parent)local.multiplyMatrices(parent,source.matrix);
      else local.copy(source.matrix);
      batch.setMatrixAt(id,local);
    }
  }
  dispose(){
    this.mesh.removeFromParent();
    this.mesh.dispose();
  }
}

class Gantry {
  private direct=new Map<MechView,T.BufferGeometry[]>();
  private armor=new Map<MechView,FoundryArmor>();
  readonly root=new T.Group();
  private head=hoist();
  private cable=lines();
  private rig=sides.map(side=>({side,hook:new T.Vector3()}));
  private liftParts:T.Mesh[]=[];
  private readonly directGL:boolean;
  private transform=new T.Matrix4();
  private lights=lamp();
  private sparks=new T.InstancedMesh(new T.OctahedronGeometry(.047),new T.MeshBasicMaterial({color:0xffbd55}),36);
  private pose=new T.Object3D();
  private personal?:MechView;
  private spare?:MechView;
  private stage=-1;
  private plate=-1;
  private time=1.1;
  private y:number;
  constructor(private g:Game){
    this.root.name='Mech Foundry';
    this.y=g.terrain.heightAt(BAY.x,BAY.z);
    // One central lift and two shoulder lifts share their geometry. Bound
    // the full travel, including the open arms, instead of the first pose.
    this.head.name='Foundry hoists';
    this.cable.name='Foundry cables';
    for(const part of [this.head,this.cable]){
      indexFaces(part.geometry);
      part.instanceMatrix.setUsage(T.DynamicDrawUsage);
      part.boundingSphere=new T.Sphere(new T.Vector3(BAY.x,this.y+6,BAY.z),7);
    }
    // Touch GL can reuse the ordinary actor program for all six pieces.
    // Share the indexed templates, with the same transforms as the instances.
    this.directGL=!!g.touch&&g.gr.backend==='WebGL 2';
    if(this.directGL){
      for(let i=0;i<3;i++)for(const part of [this.head,this.cable]){
        const mesh=new T.Mesh(part.geometry,sharedMat);
        mesh.matrixAutoUpdate=false;
        this.liftParts.push(mesh);
        this.root.add(mesh);
      }
    }else this.root.add(this.head,this.cable);
    this.sparks.frustumCulled=false;
    this.root.add(this.sparks,this.lights);
    g.gr.scene.add(this.root);
  }
  private lift(index:number,x:number,y:number,z:number){
    const rail=this.y+BAY.rail;
    const head=this.liftParts[index*2],cable=this.liftParts[index*2+1];
    const trolley=(head?.matrix??this.transform).makeTranslation(x,rail,z);
    if(head)head.matrixWorldNeedsUpdate=true;
    else this.head.setMatrixAt(index,trolley);
    const height=rail-y-.35;
    const line=(cable?.matrix??this.transform).makeScale(1,index===0?height:Math.max(.05,height),1).setPosition(x,y,z);
    if(cable)cable.matrixWorldNeedsUpdate=true;
    else this.cable.setMatrixAt(index,line);
  }
  private mount(l:MechLoadout){
    const model=new MechView(l);
    const direct=this.directGL;
    model.root.traverse(o=>{if(o instanceof T.Mesh&&o.material===sharedMat)o.material=direct?touchEnamel:enamel});
    this.root.add(model.root);
    // Touch GL pays a texture lookup for each batched vertex. Keep rigid
    // parts on their native transforms and reuse the camp paint program.
    if(direct){
      const copies:T.BufferGeometry[]=[];
      model.root.traverse(o=>{
        if(!(o instanceof T.Mesh)||o.material!==touchEnamel)return;
        const geo=o.geometry.clone();
        if(!geo.index)indexFaces(geo);
        copies.push(geo);
        o.geometry=geo;
      });
      this.direct.set(model,copies);
      return model;
    }
    const armor=new FoundryArmor(model);
    this.armor.set(model,armor);
    this.root.add(armor.mesh);
    return model;
  }
  private unmount(model?:MechView){
    if(!model)return;
    this.direct.get(model)?.forEach(geo=>geo.dispose());
    this.direct.delete(model);
    this.armor.get(model)?.dispose();
    this.armor.delete(model);
    model.dispose();
  }
  private refresh(){
    const l=this.g.mech;
    const ready=this.personal?.loadout;
    if(!ready||ready.frame!==l.frame||ready.paint!==l.paint||ready.crest!==l.crest){
      this.unmount(this.personal);
      this.personal=this.mount({...l});
    }
    const walker=l.frame==='scout'?reserve:sample;
    if(this.spare?.loadout!==walker){
      this.unmount(this.spare);
      this.spare=this.mount(walker);
    }
  }
  tick(dt:number,testing:boolean){
    this.refresh();
    const reduced=this.g.settings.data.reducedMotion;
    const step=dt*(reduced?.52:1);
    this.time+=step;
    const t=this.time%12,build=testing?this.spare!:this.personal!,trial=testing?this.personal!:this.spare!;
    const fit=smoothstep(.42,4.35,t)*(1-smoothstep(8.62,11.89,t));
    build.root.position.set(BAY.x,this.y+BAY.floor,BAY.z);
    build.root.rotation.y=Math.PI;
    build.update(step,0,0,-.055,false);
    build.assembly(fit);
    const roof=MECH_FRAMES[build.loadout.frame].height*(1+.27*(1-fit));
    this.lift(0,BAY.x,this.y+BAY.floor+roof,BAY.z);
    for(let i=0;i<this.rig.length;i++){
      const {side,hook}=this.rig[i];
      build.shoulderAnchor(side,hook);
      this.lift(i+1,hook.x,hook.y,hook.z);
    }
    if(!this.directGL){
      this.head.instanceMatrix.needsUpdate=true;
      this.cable.instanceMatrix.needsUpdate=true;
    }
    // Two short shower arcs from each shoulder seam after the pins seat.
    const weld=t>=4.32&&t<6.95;
    this.sparks.visible=!reduced&&weld;
    if(this.sparks.visible){
      const o=this.pose;
      for(let i=0;i<36;i++){
        const h=this.rig[i%2].hook,age=(t*1.17+i*.309)%1;
        const spread=Math.sin(i*53)*age*1.34;
        o.position.set(h.x+(BAY.x-h.x)*.32+spread,h.y-.63+age*(1.34+Math.cos(i*2))-4.3*age*age,
          h.z+.56+.94*Math.abs(Math.cos(i))*age);
        o.rotation.z=.5*spread;
        const size=Math.min(1,(t-4.32)*9,(6.95-t)*9)*(1-age*.88);
        o.scale.set(size,size*3.4,size);
        o.updateMatrix();this.sparks.setMatrixAt(i,o.matrix);
      }
      this.sparks.instanceMatrix.needsUpdate=true;
    }
    const {z,yaw,speed}=trialPose(this.time);
    trial.root.position.set(TRACK.x,this.y+TRACK.floor,z);
    trial.root.rotation.y=yaw;
    trial.assembly(1);
    trial.update(step,speed,.18*Math.sin(this.time*1.5),.08*Math.sin(this.time*2),false);
    for(const armor of this.armor.values())armor.sync();
    const plate=Math.round((z-TRACK.z)/.96);
    this.lights.position.set(TRACK.x,this.y,TRACK.z+plate*.96);
    const stage=t<.42?0:t<4.32?1:weld?2:t<8.62?3:4;
    if(!this.g.ui.modalOpen){
      if(this.stage===1&&stage===2)this.g.audio.play('clack','amb',.68,.59,BAY.x,this.y+3,BAY.z,6,24);
      if(this.plate!==plate&&this.stage!==-1)this.g.audio.play('thud','amb',.25,.62,TRACK.x,this.y,z,6,19);
    }
    this.stage=stage;
    this.plate=plate;
    if(testing)return this.time%5>3.35?'Turning':this.time%10<5?'Outbound pass':'Return pass';
    return ['Rigging','Lowering carriage','Setting rivets','Checking joints','Lifting carriage'][stage];
  }
  dispose(){
    this.unmount(this.personal);
    this.unmount(this.spare);
    this.root.removeFromParent();
    this.head.geometry.dispose();this.cable.geometry.dispose();
    this.lights.geometry.dispose();this.lights.material.dispose();
    this.sparks.geometry.dispose();this.sparks.material.dispose();
    release(this.root);
  }
}

export class FoundryView {
  private gantry?:Gantry;
  private frustum=new T.Frustum();
  private clip=new T.Matrix4();
  private bounds=new T.Sphere(new T.Vector3(39.5,8,BAY.z),10.5);
  private selected=0;
  private viewing=false;
  private label?:HTMLElement;
  constructor(private g:Game){}
  panel(){
    const {mech,settings,touch}=this.g;
    const spec=MECH_FRAMES[mech.frame];
    const key=keyName(settings.data.binds.Enter??'Enter').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    const call=touch?'tap <strong>Call mech</strong>':`press <strong>${this.g.input?.padActive?'LT + Y':key}</strong>`;
    return button('modal:mech','Customize my mech',spec.name+' · '+MECH_CHARMS[mech.charm],'custom',true)+
      grid(button('locker:garage:'+mech.frame,'Mech hangar','Systems & livery','battle'),
        button('locker:forge:mech','Mech parts','Craft frame gear','settings'))+
      button('modal:mechBattles','Mech battles','Mech Clash · Relay Control')+
      `<h3>Foundry cameras</h3><div class="wc-lenses" role="group" aria-label="Foundry cameras">${cameras.map((name,i)=>
        `<button data-camp="lens:${i}" aria-pressed="${i===this.selected}">${name}</button>`).join('')}</div>
      <p class="wc-stage"><strong>${spec.name}</strong><span data-assembly></span></p>
      <p>Earn <strong>${MECH_COST} points</strong> in a battle with vehicles. On foot, ${call} on clear ground to deploy your mech once per battle.</p>`+
      grid(button('go:mechs','Visit yard','Fast travel'),button('track:mechs','Track yard','North of Motor Pool'));
  }
  choose(index:number,panel:HTMLElement,w:Walker){
    if(!cameras[index])return;
    this.selected=index;
    panel.querySelectorAll('button[data-camp^="lens:"]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
    this.frame(panel,w);
  }
  /** Place the live yard in the uncovered part of the screen. The camera
   * never moves the player or alters their first/third person setting. */
  frame(panel:HTMLElement,w:Walker){
    if(!this.viewing){
      this.viewing=true;
      w.visible=false;
      w.tick(0,0,0,0,0,false,false);
    }
    this.label=panel.querySelector<HTMLElement>('[data-assembly]')!;
    const cam=this.g.gr.camera;
    const W=innerWidth,H=innerHeight,r=panel.getBoundingClientRect();
    const portrait=matchMedia('(max-aspect-ratio:11/10), (max-width:560px)').matches;
    const left=portrait?0:r.right, bottom=portrait?r.top:H;
    const [x,y,z,tx,ty,width,height]=[
      [39.5,3.58,-8.35,39.8,4.1,18.9,13.7],
      [38.22,3.12,-14.74,BAY.x,4.13,9.5,9.88],
      [54.2,3.4,-21.4,TRACK.x,2.78,13.6,7.8],
    ][this.selected];
    const floor=this.g.terrain.heightAt(BAY.x,BAY.z);
    cam.position.set(x,y+floor,z);
    cam.lookAt(tx,ty+floor,BAY.z);
    const span=Math.max(height*H/Math.max(1,bottom),width*H/Math.max(1,W-left));
    cam.fov=Math.atan(span/(2*Math.hypot(tx-x,ty-y,BAY.z-z)))*360/Math.PI;
    cam.setViewOffset(W,H,-left*.5,(H-bottom)*.5,W,H);
  }
  close(w:Walker){
    if(!this.viewing)return;
    this.viewing=false;
    this.label=undefined;
    this.g.gr.camera.clearViewOffset();
    w.visible=true;
    w.tick(0,0,0,0,0,false,false);
  }
  tick(dt:number){
    const camera=this.g.gr.camera,p=camera.position;
    // The arrival vista is behind the palisade. Avoid building hidden rigs
    // at boot or while the fitting screen owns the foreground pass.
    const fitting=!!this.g.gr.previewLayer;
    let visible=this.viewing&&!fitting;
    if(!fitting&&!visible&&p.x>25&&Math.hypot(p.x-BAY.x,p.z-BAY.z)<48){
      camera.updateMatrixWorld();
      this.clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      visible=this.frustum.setFromProjectionMatrix(this.clip,camera.coordinateSystem).intersectsSphere(this.bounds);
    }
    if(!visible){if(this.gantry)this.gantry.root.visible=false;return}
    const rig=this.gantry??=new Gantry(this.g);
    rig.root.visible=true;
    const stage=rig.tick(dt,this.selected===2);
    if(this.label&&this.label.textContent!==stage)this.label.textContent=stage;
  }
  dispose(){this.gantry?.dispose()}
}
