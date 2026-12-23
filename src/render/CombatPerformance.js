import {Group,Vector3} from 'three/webgpu';
import {smoothstep,clamp,damp} from '../core/math';
import {ArsenalStudy,weapons} from '../dev/IronwildArsenal';
import {bridge} from '../dev/IronwildLiveBridge';

const finishNames={sabre:'Draw cut',shield:'Rim check',longsword:'Descending cross',axe:'Crook and cleave',maul:'Hammer fall',spear:'Long drive',daggers:'Crossing blades',unarmed:'Rising cross'};
const profiles={
 spear:{reach:2.46,damage:26,cost:17,windup:.33,recovery:.37},
 daggers:{reach:1.27,damage:17,cost:10,windup:.195,recovery:.22},
 unarmed:{reach:1.09,damage:14,cost:8,windup:.18,recovery:.23}
};
export const kindOf=f=>f.arsenalKind||(f.shield!=='none'?'shield':f.weapon);
function equip(f,kind,shield){
 if(!f||!Object.hasOwn(weapons,kind))return;
 f.arsenalKind=kind;
 f.weapon=kind==='spear'?'longsword':profiles[kind]||kind==='shield'?'sabre':kind;
 f.shield=kind==='shield'?(shield==='buckler'?'buckler':'kite'):'none';
 if(profiles[kind])Object.defineProperty(f,'stats',{value:{...f.stats,...profiles[kind],name:weapons[kind]},configurable:true});
}
export function prepare(arena){
 const m=arena.match;
 if(!m.player||m.rifleDrill)return;
 equip(m.player,arena.arsenalPick,arena.shield);
 equip(m.fighters[5],arena.arsenalOpponent,'kite');
}
export function rack(arena,changed){
 if(changed)arena.arsenalPick=null;
 const links=arena.root.querySelector('.ar-links');
 if(!links)return;
 const row=document.createElement('div');
 row.className='ar-links';
 for(const [key,label] of [['arsenalPick','Weapon'],['arsenalOpponent','Rival']]){
  const wrap=document.createElement('label'),list=document.createElement('select');
  wrap.textContent=label+' ';
  list.style.cssText='font:inherit;background:#142337;color:#ffe5b1;padding:.35em;border:1px solid #ac925f;border-radius:.3em';
  list.add(new Option(key==='arsenalPick'?'Rack selection':'Default', ''));
  for(const [id,name] of Object.entries(weapons))list.add(new Option(name,id));
  list.value=arena[key]||'';
  list.onchange=()=>{arena[key]=list.value;arena.rack()};
  wrap.append(list);row.append(wrap);
 }
 links.before(row);
 prepare(arena);
 const desc=arena.root.querySelector('.ar-desc');
 if(arena.arsenalPick&&desc){
  const f=arena.match.player,w=f.stats;
  desc.textContent=weapons[arena.arsenalPick]+(f.shield!=='none'?' · '+f.shield:'')+' · '+finishNames[arena.arsenalPick];
  const stats=[w.damage,w.reach.toFixed(2),Number(w.windup.toFixed(3))+' s',w.cost];
  arena.root.querySelectorAll('.ar-stats strong').forEach((node,i)=>node.textContent=stats[i]);
  for(const b of arena.root.querySelectorAll('.ar-weapons button,.ar-shields button'))b.setAttribute('aria-pressed','false');
 }
}

// Reuse the two batched equipment meshes. Give the new shapes the exact
// attribute layout and renderer identity of a native arena weapon.
const models=new Map();
function model(template,item,kind){
 if(models.has(kind))return models.get(kind);
 const g=template.clone(),pos=[],color=[];
 for(const m of item.children){
  const a=m.geometry.attributes.position,index=m.geometry.index;
  for(let i=0;i<(index?.count??a.count);i++){
   const j=index?index.getX(i):i;
   pos.push(a.getX(j),a.getY(j)+m.position.y,a.getZ(j));
   color.push(...m.material.color.toArray());
  }
 }
 for(const [name,a] of Object.entries(g.attributes)){
  const data=new a.array.constructor(pos.length/3*a.itemSize);
  const attr=new a.constructor(data,a.itemSize,a.normalized);
  if(name==='position'||name==='color'){
   const src=name==='color'?color:pos;
   for(let i=0;i<src.length;i+=3){
    attr.setXYZ(i/3,src[i],src[i+1],src[i+2]);
    if(a.itemSize===4)attr.setW(i/3,1);
   }
  }
  g.setAttribute(name,attr);
 }
 g.setIndex(null);g.clearGroups();g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
 models.set(kind,g);return g;
}
function copy(dst,src,k=1){
 dst.position.lerp(src.position,k);dst.quaternion.slerp(src.quaternion,k);
}
export function restore(r){
 if(!r.mount)return;
 for(const [item,geometry,visible] of r.mount){item.geometry=geometry;item.visible=visible}
 r.mount=null;
}
function mount(r,props,kind,weight=1){
 if(!profiles[kind])return;
 if(!r.mount)r.mount=[r.weapon,r.shield].map(o=>[o,o.geometry,o.visible]);
 r.ribbon.mesh.visible=false;
 r.weapon.visible=kind!=='unarmed';r.shield.visible=kind==='daggers';
 for(const [i,item] of props.entries()){
  const mesh=i===props.length-1?r.weapon:r.shield;
  mesh.geometry=model(r.mount[0][1],item,kind);
  copy(mesh,item,weight);
 }
}
export function ready(r,f){
 const kind=kindOf(f);
 if(!profiles[kind])return null;
 if(r.extra?.kind!==kind){
  r.extra?.dispose();
  r.extra=new ArsenalStudy(r.character,kind);
 }
 return r.extra.motion;
}
// Catch on the shaft, cross both edges, or close the bare knuckles
// around the chin. Fade out during the opening quarter of a counter.
const guards={
 spear:[-.16,.16,-.39,.13,.045,-.34,.94,.58],
 daggers:[-.14,.18,-.32,.15,.16,-.37,-.44,1.12],
 unarmed:[-.115,.19,-.31,.145,.17,-.26,0,0]
};
export function wield(r,f,dt=0){
 const a=r.extra;
 if(!a||a.kind!==kindOf(f))return;
 const k=a.motion.values,goal=guards[a.kind];
 const guard=f.phase==='guard';
 r.coverWeight=damp(r.coverWeight||0,guard?1:0,guard?21:15,dt);
 const w=r.coverWeight*(f.phase==='windup'?1-smoothstep(0,.38,f.progress):1);
 for(let i=0;i<goal.length;i++)k[5+i]+=(goal[i]-k[5+i])*w;
 if(guard&&f.impact?.kind==='block'){
  const catchWeight=.058*Math.sin(Math.PI*clamp(f.impact.age/.23,0,1));
  k[7]+=catchWeight;k[10]+=catchWeight;
 }
 const old=a.rig;
 a.rig=r;a.f=f;
 try{a.exhibit();mount(r,a.props,a.kind)}finally{a.rig=old}
}

function bones(r){
 return [r.hips,r.spine,r.head,...r.legU,...r.legL,...r.boot,...r.armU,...r.armL,...r.paws.map(p=>p.mesh),r.weapon,r.shield,...r.ears,...r.tail];
}
function participant(r){
 const kind=kindOf(r.owner);
 return {rig:r,kind,props:kind==='spear'?[r.weapon]:kind==='daggers'?[r.shield,r.weapon]:[]};
}
function bind(r,from,props,group){
 const parts=bones(r),targets=bones(from),actor=participant(r);
 const apply=bridge(actor,from,props,group);
 const pos=new Vector3(),turn=r.root.quaternion.clone();
 let previous=-1;
 return (phase,weight)=>{
  // An interpolated draw or a paused frame can sample the same key more
  // than once. Do not repeatedly blend the source pose toward the entry.
  if(phase<1&&phase!==previous)apply(smoothstep(0,1,phase),phase);
  previous=phase;
  from.root.getWorldPosition(pos);from.root.getWorldQuaternion(turn);
  r.root.position.lerp(pos,weight);r.root.quaternion.slerp(turn,weight);
  for(let i=0;i<parts.length;i++)if(targets[i])copy(parts[i],targets[i],weight);
  mount(r,props,actor.kind,weight);
  r.ribbon.mesh.visible=false;
  r.root.updateMatrixWorld(true);
  for(const paw of r.paws)paw.mesh.skeleton.update();
 };
}
const pairs=new WeakMap();
export function cameraBeat(cam,e,side){
 const p=e.frame-e.impact;
 const heavy=e.source.weapon==='maul'||e.source.weapon==='axe';
 const load=smoothstep(-18,-2,p)*(1-smoothstep(0,16,p));
 const impulse=p<0?0:Math.sin(p*1.25)*Math.exp(-.42*p);
 const push=(heavy?.27:.18)*load-.072*impulse;
 cam.translateZ(-push);
 cam.translateY(.027*impulse);
 cam.rotateZ(side*.009*impulse);
}
function create(e,a,b){
 const kind=kindOf(e.source);
 const other=b.infantry&&!b.weapon.visible?'unarmed':kindOf(e.target);
 const x=new ArsenalStudy(a.character,kind,'execution',b.character,other,
  kind==='shield'?e.source.shield:e.target.shield);
 const move=x.execution,group=new Group();
 const yaw=e.yaw,dx=-Math.sin(yaw)*move.distance,dz=-Math.cos(yaw)*move.distance;
 const p=a.root.position,q=b.root.position;
 const place=(start,end,span,limit)=>clamp(start+.55*(end-start-span),-limit-Math.min(0,span),limit-Math.max(0,span));
 const field=!!a.infantry;
 group.position.set(place(p.x,q.x,dx,field?Infinity:10),field?p.y:0,place(p.z,q.z,dz,field?Infinity:8));
 group.rotation.y=yaw;
 group.add(x.rig.root,move.other.root);group.updateMatrixWorld(true);
 const pair={x,move,group,frame:-1,a,b,
  attack:bind(a,x.rig,x.props,group),receive:bind(b,move.other,move.defenderProps,group)};
 pairs.set(e,pair);
 a.performance=b.performance=pair;
 return pair;
}
export function release(r){
 const pair=r.performance;
 if(!pair)return;
 pair.a.performance=pair.b.performance=null;
 pair.x.dispose();
}
export function perform(rigs){
 let active;
 for(const r of rigs){
  if(!r)continue;
  const e=r.owner?.execution;
  if(r.performance&&r.performance!==pairs.get(e))release(r);
  if(!r.root.visible)continue;
  if(r.downPose&&r.owner===r.downPose.owner&&!r.owner.hp){
   const dst=bones(r);
   r.downPose.pose.forEach((o,i)=>copy(dst[i],o));
   r.root.position.copy(r.downPose.position);r.root.quaternion.copy(r.downPose.rotation);
   r.root.updateMatrixWorld(true);
   continue;
  }
  if(!e||r.owner!==r.downPose?.owner)r.downPose=null;
  if(e&&r.canFinish)(active??=new Map()).set(r.owner,r);
 }
 if(!active)return;
 for(const [fighter,a] of active){
  const e=fighter.execution,b=active.get(e.target);
  if(e.source!==fighter||!b)continue;
  let p=pairs.get(e);
  if(!p||p.a!==a||p.b!==b||p!==a.performance)p=create(e,a,b);
  const {x,move,group}=p;
  // Retiming is visual only. Sample the contact key even when a slow
  // frame crosses it. Leave the authoritative damage and KO events alone.
  const before=e.frame<e.impact;
  const n=Math.min(move.end,Math.floor(before?move.impact*e.frame/e.impact:
   move.impact+(move.end-move.impact)*(e.frame-e.impact)/Math.max(1,e.end-e.impact)));
  for(let i=p.frame+1;i<=n;i++){
   if(i<n&&i!==move.impact&&i!==move.impact+1&&n-i>3)continue;
   x.rig.root.rotation.set(0,0,0);move.other.root.rotation.set(0,Math.PI,0);
   move.step(i);p.frame=i;
  }
  const phase=Math.min(1,n/Math.min(39,move.impact-21));
  p.attack(phase,1-smoothstep(move.end-22,move.end,n));
  p.receive(phase,1);
  if(!b.infantry&&n>=move.impact+move.duration){
   if(!b.downPose)b.downPose={owner:b.owner,pose:bones(b).map(o=>({position:o.position.clone(),quaternion:o.quaternion.clone()})),position:b.root.position.clone(),rotation:b.root.quaternion.clone()};
   else bones(b).forEach((o,i)=>copy(b.downPose.pose[i],o));
  }
  if(n>=move.impact-5&&n<=move.impact+7){
   a.contactPoint=x.rig.root.localToWorld(move.point.clone());
  }
 }
}
