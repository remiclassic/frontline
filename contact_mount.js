async kind=>{
async function contactCheck(){
 const {Ray,Box3,Vector3}=await import('/node_modules/three/build/three.webgpu.js')
 const ray=new Ray(),hit=new Vector3(),box=new Box3()
 function crosses(a,b){
  for(let i=0;i<3;i++){
   ray.origin.copy(a[i]);ray.direction.subVectors(a[(i+1)%3],a[i])
   const len=ray.direction.lengthSq()
   if(len>1e-14&&ray.intersectTriangle(...b,false,hit)&&ray.origin.distanceToSquared(hit)<=len)return true
  }
  return false
 }
 function triangles(mesh,region){
  const g=mesh.geometry,index=g.index,verts=[],result=[]
  function v(i){
   if(index)i=index.getX(i)
   return verts[i]??=mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld)
  }
  for(let i=0,n=index?.count??g.attributes.position.count;i<n;i+=3){
   const t=[v(i),v(i+1),v(i+2)]
   if(box.setFromPoints(t).intersectsBox(region))result.push([box.clone(),t])
  }
  return result
 }
 return function check(root,weapon){
  if(!weapon?.visible||!weapon.parent)return []
  const bounds=new Box3().setFromObject(weapon),hits=[]
  root.traverseVisible(m=>{
   if(!m.isMesh||!m.layers.mask)return
   const b=new Box3().setFromObject(m,true)
   if(!b.intersectsBox(bounds))return
   const ww=triangles(weapon,b)
   if(!ww.length)return
   for(const [bb,t] of triangles(m,bounds)){
    if(ww.some(([wb,u])=>bb.intersectsBox(wb)&&(crosses(t,u)||crosses(u,t)))){
     hits.push(m.name||'unnamed');break
    }
   }
  })
  return hits
 }
}

 const contact=await contactCheck(), checks=[]
 const m=g.match,p=m.player,gr=g.gr,cam=gr.camera,I=g.input,rig=()=>g.views.actor(p).rig,frame=()=>new Promise(requestAnimationFrame)
 I.fakeLock=true
 console.log('QA',g.mapId,p.cls,p.slots.map(x=>x.def.id).join(','),g.settings.data.shoulderAim)
 if(kind.includes('gear')){
   g.views.playerLooks.set('engineer',{...g.views.lookFor('engineer'),helmet:'made-goggles'})
   const {appearanceOf}=await import('/src/core/Captain.ts')
   p.captain=appearanceOf({species:'otter',coat:'natural',silk:'pine',eyewear:'round',earring:'hoop'})
 }
 await frame();await frame()
 const r=rig(),h=r.head,w=r.gun,save=gr.render,log=[],shots=[],pending=[]
 await r.rivet?.ready;await frame()
 if(!!r.rivet?.model===kind.startsWith('native'))throw Error('wrong rig')
 const image=document.createElement('canvas');image.width=image.height=512
 const ctx=image.getContext('2d',{willReadFrequently:true})
 function relY(){return r.root.worldToLocal(h.getWorldPosition(cam.position.clone())).y-.11}
 function capture(name,args,deg,verify){
  const pos=cam.position.clone(),rot=cam.quaternion.clone(),fov=cam.fov,v=pos.clone(),a=deg*Math.PI/180
  function render(raw=false){
   g.views.batch?.sync();if(raw)gr.renderer.render(gr.scene,cam);else save.apply(gr,args)
   ctx.drawImage(gr.canvas,(gr.canvas.width-gr.canvas.height)/2,0,gr.canvas.height,gr.canvas.height,0,0,512,512)
   return ctx.getImageData(0,0,512,512).data
  }
  try{
   const y=relY()
   cam.fov=51;cam.updateProjectionMatrix()
   cam.position.copy(r.root.localToWorld(v.set(1.55*Math.sin(a),y+.22,-.28-1.55*Math.cos(a))))
   cam.lookAt(r.root.localToWorld(v.set(0,y,-.28)))
   render(deg!==86)
   pending.push(shot(name+'-'+deg,image.toDataURL('image/jpeg',.91).split(',')[1]))
   const orig=verify?render(true):null;const diff=b=>{let n=0;for(let i=0;i<b.length;i+=4)if(Math.abs(orig[i]-b[i])+Math.abs(orig[i+1]-b[i+1])+Math.abs(orig[i+2]-b[i+2])>100)n++;return n}
   const counts=[]
   if(verify)for(const x of [null,r.rivet?.model||h,w]){
    const prev=x?.visible
    if(x)x.visible=false
    try{counts.push(diff(render(true)))}finally{if(x)x.visible=prev}
   }
   shots.push([name,deg,...counts])
  }finally{cam.position.copy(pos);cam.quaternion.copy(rot);cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();g.views.batch?.sync()}
 }
 const tap=k=>queueMicrotask(()=>I.pressed.add(k)),aim=b=>I.buttons[2]=b
 let ammo=p.slot.ammo
 console.log('QA source',r.interaction.apply.toString().includes('clear'),r.interaction.apply.toString().includes('pistol'))
 const options=[];const offsets=[0,.025,.05,.075,.1,.125,.15]
 const steps=[
 ['equip',()=>tap('Digit2'),()=>p.cur===1],
 ['kneel',()=>tap('KeyC'),()=>p.crouch],
 ['scope',()=>aim(true),()=>p.aimWeight>.9],
 ...[0,.45,.85,1.15,-.5,0].map((pitch,j)=>['p'+j,()=>{g.pc.pitch=pitch},()=>Math.abs(p.pitch-pitch)<.03]),
 ['primary',()=>{aim(false);tap('Digit1')},()=>p.cur===0]]
 let i=0,n=0,start=m.time,fail=[]
 await new Promise((ok,no)=>{
 gr.render=function(...args){
 try{
 const [name,enter,check]=steps[i]
 if(n++===0){start=m.time;enter()}
 const age=m.time-start
 const head=h.getWorldPosition(cam.position.clone()),q=h.getWorldQuaternion(cam.quaternion.clone())
 const rel=r.root.worldToLocal(head)
 log.push([name,m.time,p.cur,p.aimWeight,p.slot.ammo,p.reloadT,p.crouch,p.sprinting,p.state,p.showBody,w.visible,...rel.toArray(),...q.toArray(),...h.position.toArray(),r.rivet?.model?.parent===h,rig()===r])
 if(p.showBody){
  const root=r.rivet?.model||h,x=r.carried?.parts[0]
  const hand=contact(root,w), tests=[]
  if(x?.visible){
   const origin=x.position.x
   for(const d of offsets){
    x.position.x=origin+d;x.updateMatrixWorld(true)
    tests.push(contact(root,x))
    if(!tests.at(-1).length)break
   }
   x.position.x=origin;x.updateMatrixWorld(true)
  }
  checks.push({name,n,pitch:p.pitch,hand,tests,xyz:w.position.toArray(),aim:r.interaction.layers.aim,look:r.interaction.layers.look,phase:r.interaction.layers.swapPhase,held:r.interaction.layers.heldSlot})
 }
 if((check()&&age>(['fire','down'].includes(name)?.035:.48))||age>3.6||n>300){
 if(!check())fail.push(name)
 if(p.showBody){
 const sling=r.carried?.parts[0]
 if(sling?.visible){
   const x=sling,pos=x.position.clone(),rot=x.rotation.clone(),b=x.geometry.boundingBox
   const height=-b.min.y*x.scale.y-Math.min(.45*1.03,x.scale.y*(b.max.y-b.min.y)*.54)
   x.translateY(-height)
   const anchor=x.position.clone()
   const candidates=[]
   for(const side of [.025,.055,.085])for(const tilt of [-.31,-.15,0,.15,.3])for(const lean of [-.24,-.06,.12,.25]){
     x.position.copy(anchor);x.position.x+=side-.085
     x.rotation.set(lean,0,tilt,'XYZ');x.translateY(height)
     x.updateMatrixWorld(true)
     if(contact(r.rivet?.model||h,x).length===0)candidates.push([side,tilt,lean])
   }
   x.position.copy(pos);x.rotation.copy(rot);x.updateMatrixWorld(true)
   options.push({name,candidates,anchor:anchor.toArray(),rot:rot.toArray(),height})
   console.log('QA clear',name,candidates.length)
 }
 capture(name,args,86,true)
 capture(name,args,146,false);if(['kneel','scope','primary'].includes(name))capture(name,args,-37,false)
 }
 console.log('QA',name,check(),n,p.state,p.showBody,w.visible,JSON.stringify(shots.at(-2)))
 i++;n=0
 }
 save.apply(gr,args)
 if(i===steps.length){gr.render=save;ok()}
 }catch(e){gr.render=save;no(e)}
 }
 })
 await Promise.all(pending)
 return {options,offsets,map:g.mapId,log,shots,fail,checks}
}

