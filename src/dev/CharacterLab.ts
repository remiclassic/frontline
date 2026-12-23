import {Fighter,ARENA_COMBOS} from '../sim/Melee';
import {MeleeRig} from '../render/MeleeRig';
import {handInspector,previewPose,retargetHand} from './AuthoredHand';
import {chaseView,warcampLights} from './WarcampPreview';
import { defaults, species } from '../core/Captain';
import { Settings } from '../core/Settings';
import { rosterStage } from '../warcamp/RosterStage';
import { CelPreview } from './CelPreview';

import * as T from 'three/webgpu';
import {campProp} from '../warcamp/Residents';
import type {CampRig} from '../warcamp/CampActor';
import {MotionStudy,type Travel,type Action} from './MotionStudy';
import {motionClips} from '../render/creatures/LibraryPose';
import {tailSections} from '../render/creatures/Tails';
import {handV9,poseV9} from './HandV9';
import {islands} from './fox87/Atlas';
import {foxParts} from './FoxParts';
const canvas = document.querySelector<HTMLCanvasElement>('#model')!;
const picker = document.querySelector<HTMLSelectElement>('#species')!;
const zoom = document.querySelector<HTMLInputElement>('#zoom')!;
const select=(id:string)=>document.querySelector<HTMLSelectElement>('#'+id)!;
const overlay=select('overlay'),stats=document.querySelector<HTMLOutputElement>('output#counts')!;
const detail=select('focus');
for(const name of ['Head study','Ear roots','Inner ear','Top down','Left hand','Right hand'])detail.add(new Option(name));
const reaction=document.createElement('select');
reaction.setAttribute('aria-label','Ear response');
for(const name of ['Auto','Relaxed','Alert','Listen left','Listen right','Wind','Crouch','Sprint','Dialogue','Combat'])
  reaction.add(new Option(name==='Auto'?'Ears · Auto':name,name));
detail.after(reaction);
reaction.style.maxWidth="102px";
const surface=document.createElement('canvas');
surface.style.cssText='position:absolute;pointer-events:none;top:0';
canvas.after(surface);
let lab:CelPreview;
const settings=new Settings().data;
const distance=T.MathUtils.clamp(settings.chaseDistance,2,5);
const camp=new URLSearchParams(location.search).get('scene')==='warcamp';
let chase=false,campSun=false;
const stage = await rosterStage(canvas, (renderer,camera,ink) => {
  lab = new CelPreview({
    renderer, camera, artAim: 0, artWarcamp: true, labSettings: settings
  }, canvas, new URLSearchParams({renderStyle:'ink-v83',...Object.fromEntries(new URLSearchParams(location.search))}), ink);
  const hands=handInspector();
  const model=document.createElement('select');
  model.id='foxModel';model.setAttribute('aria-label','Fox model');
  model.add(new Option('Ironwild fox','original'));model.add(new Option('Meshy test fox','meshy'));
  picker.after(model);
  model.add(new Option('Meshy · Source T-pose','rest'));
  let attach:Awaited<ReturnType<typeof import('./MeshyFox').meshyFox>>|undefined;
  model.onchange=async()=>{
    if(model.value==='rest'){select('angle').value='0';select('angle').dispatchEvent(new Event('change'));}
    if(model.value!=='original'&&!attach){
      model.options[1].text='Loading fox…';
      try{attach=await (await import('./MeshyFox')).meshyFox();model.options[1].text='Meshy test fox';}
      catch(e){console.error(e);model.options[1].text='Meshy import failed';model.value='original';}
    }
  };
  const requested=new URLSearchParams(location.search).get('model');
  if(requested==='meshy'||requested==='rest'){model.value=requested;model.dispatchEvent(new Event('change'));}
  const gloves=new Map<string,T.BufferGeometry>();
  lab.addLabSwitch('Warcamp light · 17:39',camp,on=>campSun=on);
  const setChase=lab.addLabSwitch('Gameplay camera · '+distance.toFixed(1)+' m / '+settings.fov+'°',camp,on=>{
    if(on){
      detail.value='';detail.dispatchEvent(new Event('change'));
      select('angle').value='3.14159';select('angle').dispatchEvent(new Event('change'));
    }
    chase=on;
  });
  const studio=()=>{if(chase)setChase(false);};
  detail.addEventListener('change',studio);
  zoom.addEventListener('input',studio);
  canvas.addEventListener('wheel',studio);
  let lighting:ReturnType<typeof warcampLights>|undefined;
  const p=lab.pilot;
  if(!p)return (scene,render)=>lab.draw(scene,undefined,render);
  let duel:{fighter:Fighter;rig:MeleeRig;time:number;last:number;attack:number}|undefined;
  let drawStart=0;
  p.inspect=roots=>{
    let vertices=0, triangles=0;
    const materials=new Set<T.Material>();
    const allocation:Record<string,number>={};
    const skeleton=hands.view.value==='Skeleton';
    const debug=skeleton?5:overlay.selectedIndex;
    surface.hidden=!debug;
    const ctx=surface.getContext('2d')!;
    if(debug){
      surface.width=canvas.clientWidth;surface.height=canvas.clientHeight;
      surface.style.left=canvas.offsetLeft+'px';
      ctx.strokeStyle='#5fffe3';ctx.lineWidth=1.5;
    }
    function project(v:T.Vector3){
      v.project(camera);return [(1+v.x)*surface.width/2,(1-v.y)*surface.height/2] as const;
    }
    for(const root of roots){
      if(debug===4){
        let part=0;
        root.traverse(o=>{
          if(foxParts.get(root)?.get(o)!=='tail'||part>=3)return;
          for(const [y,z,r] of tailSections('fox',part++)){
            const c=o.localToWorld(new T.Vector3(0,y,z));
            const radius=r*o.getWorldScale(new T.Vector3()).x*surface.height*camera.projectionMatrix.elements[5]/(2*camera.position.distanceTo(c));
            ctx.beginPath();ctx.arc(...project(c),radius,0,Math.PI*2);ctx.stroke();
          }
        });
      }
      root.traverseVisible(o=>{
      if(!(o instanceof T.Mesh)||!o.layers.test(camera.layers))return;
      if(Array.isArray(o.material))o.material.forEach(m=>materials.add(m));else materials.add(o.material);
      if(skeleton&&o instanceof T.SkinnedMesh&&o.name.endsWith('wrist')){
        ctx.strokeStyle='#69354a';ctx.fillStyle='#ffca4b';ctx.lineWidth=3;
        for(const b of o.skeleton.bones.slice(1)){
          const xy=project(b.getWorldPosition(new T.Vector3()));
          ctx.beginPath();ctx.moveTo(...xy);ctx.lineTo(...project(b.parent!.getWorldPosition(new T.Vector3())));ctx.stroke();
          ctx.beginPath();ctx.arc(...xy,5,0,2*Math.PI);ctx.fill();ctx.stroke();
        }
      }
      const g=o.geometry,attr=g.attributes.position;
      if(!attr)return;
      let owner:T.Object3D|null=o;
      const parts=foxParts.get(root);
      while(owner&&!parts?.has(owner))owner=owner.parent;
      const group=o.name==='Crown mantle'?'cape':owner?parts?.get(owner)??'other':'other';
      allocation[group]=(allocation[group]??0)+Math.min(g.drawRange.count,g.index?.count??attr.count)/3;
      vertices+=Math.min(attr.count,g.drawRange.count);triangles+=Math.min(g.drawRange.count,g.index?.count??attr.count)/3;
      if(!debug||!foxParts.get(root)?.has(o))return;
      const point=project(o.getWorldPosition(new T.Vector3()));
      if(debug===1&&o.parent){
        ctx.beginPath();ctx.moveTo(...point);ctx.lineTo(...project(o.parent.getWorldPosition(new T.Vector3())));ctx.stroke();
        ctx.fillStyle='white';ctx.fillRect(...point,4,4);
      }else if(debug===2){
        const w=g.attributes.brushWeights;
        for(let i=0;i<attr.count;i+=w?1:5){
          ctx.fillStyle=w?'rgb('+[w.getX(i),w.getY(i),w.getZ(i)].map(x=>Math.round(x*255)).join(',')+')':'#dbc89988';
          ctx.fillRect(...project(new T.Vector3().fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld)),2,2);
        }
      }else if(debug===3){
        g.computeBoundingSphere();
        const s=g.boundingSphere!.clone().applyMatrix4(o.matrixWorld);
        const r=s.radius*surface.height*camera.projectionMatrix.elements[5]/(2*camera.position.distanceTo(s.center));
        ctx.beginPath();ctx.arc(...project(s.center),r,0,Math.PI*2);ctx.stroke();
      }
    });
    }
    stats.dataset.backend=renderer.backend.constructor.name;
    stats.dataset.calls=String(renderer.info.render.drawCalls-drawStart);
    stats.dataset.materials=String(materials.size);
    stats.dataset.deform=String(p.deformMs);
    stats.setAttribute('title',JSON.stringify(allocation));
    stats.textContent=(p.heroic?'G'+p.activeLevel+(p.studio&&p.activeLevel?'.2':p.premium&&p.activeLevel>=2?'.1':'')+'  ':'')+Math.round(triangles)+' tris · '+vertices+' verts'+(p.geometryLevel<0&&p.previewDistance?' · '+p.previewDistance+' m':'');
  };
  const eye=new T.Vector3(),orientation=new T.Quaternion(),aim=new T.Vector3(),point=new T.Vector3();
  let clock=0,last=performance.now();
  return (scene, render) => {
    surface.hidden=true;stats.textContent='';
    reaction.disabled=!p.refined;
    const now=performance.now();
    if(!document.querySelector<HTMLInputElement>('#freeze')!.checked)clock+=Math.min(.08,(now-last)*.001);
    last=now;
    p.earClock=clock;
    const clip=select('motion').value;
    p.earCue=reaction.value!=='Auto'?reaction.value:
      /Sprint|Run/.test(clip)?'Sprint':/Crouch/.test(clip)?'Crouch':clip==='Talk'?'Dialogue':
      /Rifle|Sword|Dodge/.test(clip)?'Combat':'Auto';
    (lighting??=warcampLights(scene,renderer))(campSun);
    const stand=scene.children.find(o=>o.userData.inkHero);
    const melee=picker.value==='fox'&&(clip==='Sabre grip'||clip==='Shield guard');
    const portrait=melee?stand?.children.find(o=>foxParts.has(o)):undefined;
    if(stand&&portrait){
      if(!duel){
        const fighter=new Fighter(0,0,'sabre','kite');
        const soldier=new MotionStudy('fox','idle','none','rifle').soldier;
        soldier.captain={...defaults,name:'Hawthorn',species:'fox'};
        const rig=new MeleeRig(fighter,'leader',{soldier,look:null});
        duel={fighter,rig,time:0,last:clock,attack:.55};
      }
      const dt=clock-duel.last,guard=clip==='Shield guard';
      duel.last=clock;duel.time+=dt;
      const attack=!guard&&duel.time>=duel.attack;
      if(attack)duel.attack=duel.time+2.1;
      duel.fighter.advance(dt,{guard,attack:attack?ARENA_COMBOS.sabre[0]:undefined},[]);
      duel.rig.tick(duel.fighter,dt,duel.time);
      duel.rig.root.position.x=duel.rig.root.position.z=0;
      stand.remove(portrait);stand.add(duel.rig.root);
    }else if(duel){duel.rig.dispose();duel=undefined;}
    const pivot=chase?stand:undefined;
    const scale=pivot?.scale.x??1,floor=pivot?.position.y??0,fov=camera.fov;
    if(pivot){
      eye.copy(camera.position);orientation.copy(camera.quaternion);
      pivot.scale.setScalar(1);pivot.position.y=0;
      pivot.updateMatrixWorld(true);
      chaseView(camera,distance,settings.fov);
    }
    const up=camera.up.clone();
    const study=detail.value;
    const hand=study==='Left hand'||study==='Right hand';
    const custom=hand||study==='Head study'||study==='Ear roots'||study==='Inner ear'||study==='Top down';
    if(custom){
      eye.copy(camera.position);orientation.copy(camera.quaternion);
      scene.traverse(o=>{
        const parts=foxParts.get(o);if(!parts)return;
        if(hand){
          const wrist=o.getObjectByName(study==='Left hand'?'Left wrist':'Right wrist');
          if(wrist){
            wrist.localToWorld(aim.set(0,0,-.018));
            if(hands.angle.selectedIndex){
              const side=study==='Left hand'?-1:1,view=hands.angle.value;
              wrist.localToWorld(aim.set(view==='Thumb'?-.028*side:0,view==='Thumb'?.047:0,0));
              const q=wrist.getWorldQuaternion(new T.Quaternion());
              const dir=new T.Vector3((view==='Back'?1:view==='Edge'?0:-1)*side,view==='Edge'?1:view==='Three-quarter'||view==='Thumb'?.78:0,.03);
              camera.up.set(0,0,1).applyQuaternion(q);
              camera.position.copy(aim).addScaledVector(dir.normalize().applyQuaternion(q),view==='Thumb'?.23:.385);
            }else{camera.position.copy(aim);camera.position.z+=.45;}
            camera.lookAt(aim);camera.updateMatrixWorld();
          }
          return;
        }
        let count=0;aim.set(0,0,0);
        for(const [ear,kind] of parts)if(kind==='ear'){
          if(study==='Inner ear'&&ear.position.x<0)continue;
          point.set(0,study==='Inner ear'?.08:study==='Ear roots'?.018:study==='Top down'?.04:-.015,0);
          aim.add(ear.localToWorld(point));count++;
        }
        if(!count)return;
        aim.divideScalar(count);
        if(study==='Head study')aim.y-=.038;
        if(study==='Inner ear')aim.y+=.018;
        camera.position.copy(aim);
        if(study==='Top down')camera.position.add(point.set(0,1.14,.085));
        else camera.position.z+=study==='Inner ear'?.68:study==='Ear roots'?.77:1.24;
        camera.lookAt(aim);camera.updateMatrixWorld();
      });
    }
    drawStart=renderer.info.render.drawCalls;
    const replacements=new Map<T.SkinnedMesh,T.BufferGeometry>();
    const crowd=new Map<T.SkinnedMesh,T.BufferGeometry>();
    const restore:(()=>void)[]=[];
    try{
    if(hand&&hands.angle.selectedIndex){
      const target=study==='Left hand'?'Left wrist':'Right wrist';
      scene.traverse(o=>{
        if(o instanceof T.Mesh&&o.name!==target){
          const mask=o.layers.mask;
          o.layers.mask=0;restore.push(()=>o.layers.mask=mask);
        }
      });
    }
    if(picker.value==='fox'&&p.balance&&(hands.model.selectedIndex||hands.pose.selectedIndex||hands.view.selectedIndex))scene.traverse(root=>{
      if(!foxParts.has(root))return;
      for(const name of ['Left wrist','Right wrist']){
        const mesh=root.getObjectByName(name) as T.SkinnedMesh|undefined;
        const paw=mesh?.geometry?.userData.paw;
        if(!mesh||!paw||!mesh.visible)continue;
        const original=mesh.geometry,material=mesh.material,bones=mesh.skeleton.bones;
        const saved=bones.map(b=>[b.rotation.clone(),b.position.clone()] as const);
        const inverses=mesh.skeleton.boneInverses.map(b=>b.clone());
        restore.push(()=>{
          mesh.geometry=original;mesh.material=material;
          bones.forEach((b,i)=>{
            b.rotation.copy(saved[i][0]);b.position.copy(saved[i][1]);
            mesh.skeleton.boneInverses[i].copy(inverses[i]);
          });
          mesh.updateMatrixWorld(true);
        });
        previewPose(bones,paw.side,hands.pose.value,clock);
        const fitted=hands.fit(paw.side);
        if(fitted){
          retargetHand(mesh,paw.side,fitted.joints,hands.model.value==='Original');
          replacements.set(mesh,fitted.g);
          if(fitted.small)crowd.set(mesh,fitted.small);
        }else if(hands.model.value==='V9'){
          const key=paw.side+'/'+paw.colour;
          let g=gloves.get(key);
          if(!g){g=handV9(paw.side,paw.colour);islands(g,'glove');gloves.set(key,g);}
          poseV9(mesh,paw.side);replacements.set(mesh,g);
        }else{
          mesh.updateMatrixWorld(true);if(!hands.model.selectedIndex)replacements.set(mesh,original);
        }
      }
    });
    lab.draw(scene, undefined, () => {
    for(const [mesh,g] of replacements){
      const low=!hand&&p.activeLevel===0&&hands.view.value==='Textured'?crowd.get(mesh):undefined;
      mesh.geometry=hands.diagnostic(hands.model.selectedIndex?low??g:mesh.geometry);
      const mat=hands.material(!!low);
      if(mat)mesh.material=mat;
    }
    if(attach&&model.value!=='original'&&picker.value==='fox'){
      const root=stand?.children.find(o=>foxParts.has(o));
      if(root)restore.push(attach(root,model.value==='rest'));
    }
    if (lab.coverageInk) render();
    else renderer.render(scene,camera);
    });}finally{
      camera.up.copy(up);for(const reset of restore)reset();
      if(stand&&portrait&&duel){stand.remove(duel.rig.root);stand.add(portrait);}
      if(pivot){
        pivot.scale.setScalar(scale);pivot.position.y=floor;
        camera.fov=fov;camera.updateProjectionMatrix();
      }
      if(custom||pivot){camera.position.copy(eye);camera.quaternion.copy(orientation);camera.updateMatrixWorld();}
    }
  };
});
for (const animal of species) picker.add(new Option(animal,animal));
picker.value = 'fox';
const spin=document.querySelector<HTMLInputElement>('#spin')!;
spin.onchange=()=>stage.spin(spin.checked);
const freeze=document.querySelector<HTMLInputElement>('#freeze')!;
freeze.onchange=()=>stage.freeze(freeze.checked);
function show() {
  freeze.checked=false;stage.freeze(false);
  lab.setFoxAvailable(picker.value==='fox');
  stage.show(undefined,{...defaults,name:'Hawthorn',species:species[picker.selectedIndex]});
}
picker.onchange = show;
document.querySelector<HTMLButtonElement>('#replay')!.onclick = () => {freeze.checked=false;stage.freeze(false);if(gameplay[motion.value])motion.dispatchEvent(new Event('change'));else stage.replay();};
zoom.oninput = () => stage.zoom(zoom.valueAsNumber / 100);
canvas.onwheel = event => {
  select('focus').value='';stage.focus('');
  event.preventDefault();
  zoom.valueAsNumber -= Math.sign(event.deltaY) * 5;
  stage.zoom(zoom.valueAsNumber / 100);
};
const motion=select('motion');
const gameplay:Record<string,[Travel,Action]>={
  'Walk':['walk','none'],'Sprint':['sprint','none'],'Pistol aim':['idle','aim'],
  'Vault':['vault','none'],'Drive':['idle','drive'],'Melee':['idle','melee'],
  'Strafe left':['strafe left','none'],'Strafe right':['strafe right','none'],'Turn':['pivot','none'],
  'Rifle aim':['idle','aim'],'Rifle fire':['idle','fire'],'Rifle reload':['idle','reload'],
  'Dodge':['dodge','none'],'Throw':['idle','throw'],'Gather pickup':['idle','pickup'],
  'Crouch walk':['crouch walk','none'],'Ladder climb':['ladder','none'],'Swim':['swim','none'],
  'Carry supplies':['walk','supplies'],'Glide':['jump','none']
};
for(const name of ['Idle','Talk','Sabre grip','Shield guard',...Object.keys(gameplay),...motionClips])motion.add(new Option(name,name));
let bearer:CampRig|undefined,supplies:T.Mesh|undefined;
function carry(rig?:CampRig){
  if(bearer===rig)return;
  if(supplies)bearer?.releaseGrip(supplies);
  bearer=rig;
  if(rig)rig.hold(supplies??=campProp('supplies'));
}
motion.onchange=()=>{carry();freeze.checked=false;stage.freeze(false);const clip=gameplay[motion.value];
  if(!clip){stage.motion(['Sabre grip','Shield guard'].includes(motion.value)?'Idle':motion.value);return;}
  const study=new MotionStudy('fox',clip[0],clip[1],motion.value==='Pistol aim'?'pistol':'rifle');
  stage.motion(motion.value,(rig,dt)=>{
    study.step(dt);study.frame.poise=1;
    rig.voiceActive=false;
    if(motion.value==='Glide'){
      study.soldier.airborne=true;
      study.soldier.gait.relaunchTime=0;
      study.soldier.gait.vy=-2;
    }
    const f=study.frame,gliding=motion.value==='Glide',holding=motion.value==='Carry supplies';
    if(holding||gliding)f.poise=0;
    rig.update(study.soldier,f);
    if(holding)carry(rig);
    if(gliding)rig.traversal={mode:'glide',progress:1,handY:0,wallDistance:0,ready:true};
    if(holding||gliding||motion.value==='Swim'||motion.value==='Ladder climb'){
      rig.relax(study.soldier,f.t,dt,f.move,holding?'carry':'idle',false,false,f.ground);
    }
    rig.traversal=undefined;
    rig.root.position.x=rig.root.position.z=0;
  });};
select('angle').onchange=()=>{spin.checked=false;stage.spin(false);stage.angle(Number(select('angle').value));};
select('focus').onchange=()=>{zoom.value='0';stage.zoom(0);stage.focus(select('focus').value);};
zoom.addEventListener('input',()=>{select('focus').value='';stage.focus('');});
show();
if(new URLSearchParams(location.search).get('model')==='rest')stage.angle(0);
else if(chase)stage.angle(Math.PI);
else if(new URLSearchParams(location.search).get('detail')==='hand'){
  select('angle').value='-.36';select('angle').dispatchEvent(new Event('change'));
  detail.value='Left hand';detail.dispatchEvent(new Event('change'));
}else if(new URLSearchParams(location.search).get('detail')==='tail'){
  select('angle').value='2.68';stage.angle(2.68);
  select('focus').value='Tail';stage.focus('Tail');
}



