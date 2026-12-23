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
 function capture(name,args,deg,verify){
  const pos=cam.position.clone(),rot=cam.quaternion.clone(),fov=cam.fov,v=pos.clone(),a=deg*Math.PI/180
  function render(raw=false){
   g.views.batch?.sync();if(raw)gr.renderer.render(gr.scene,cam);else save.apply(gr,args)
   ctx.drawImage(gr.canvas,(gr.canvas.width-gr.canvas.height)/2,0,gr.canvas.height,gr.canvas.height,0,0,512,512)
   return ctx.getImageData(0,0,512,512).data
  }
  try{
   const y=r.root.worldToLocal(h.getWorldPosition(cam.position.clone())).y-.13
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
 const steps=[
 ['idle',()=>{},()=>p.showBody],
 ['aim',()=>aim(true),()=>p.aimWeight>.94],
 ['fire',()=>{ammo=p.slot.ammo;I.buttons[0]=true},()=>p.slot.ammo<ammo],
 ['reload',()=>{aim(false);I.buttons[0]=false;tap('KeyR')},()=>p.reloadT>0&&p.reloadT<1.4],
 ['ready',()=>{},()=>p.reloadT<=0],
 ['sidearm',()=>{g.pc.pitch=0;tap('Digit2')},()=>p.cur===1],
 ['crouch',()=>tap('KeyC'),()=>p.crouch],
 ['lowAim',()=>{g.pc.pitch=0;aim(true)},()=>p.aimWeight>.94&&m.time>5.85],
 ['primary',()=>{aim(false);tap('Digit1')},()=>p.cur===0],
 ['rise',()=>tap('KeyC'),()=>!p.crouch],
 ['sprint',()=>{I.keys.add('KeyW');I.keys.add('ShiftLeft')},()=>p.sprinting],
 ['stop',()=>I.keys.clear(),()=>!p.sprinting],
 ['sights',()=>{g.settings.data.shoulderAim=false;aim(true)},()=>!p.showBody],
 ['return',()=>aim(false),()=>p.showBody&&p.aimWeight<.05],
 ['down',()=>m.damage(p,10000,null,false,false,'QA'),()=>p.state==='down']]
 let supplied=false,i=0,n=0,start=m.time,fail=[]
 await new Promise((ok,no)=>{
 gr.render=function(...args){
 try{
 const [name,enter,check]=steps[i]
 if(n++===0){start=m.time;enter()}
 const age=m.time-start
 const head=h.getWorldPosition(cam.position.clone()),q=h.getWorldQuaternion(cam.quaternion.clone())
 const rel=r.root.worldToLocal(head)
 log.push([name,m.time,p.cur,p.aimWeight,p.slot.ammo,p.reloadT,p.crouch,p.sprinting,p.state,p.showBody,w.visible,...rel.toArray(),...q.toArray(),...h.position.toArray(),r.rivet?.model?.parent===h,rig()===r,p.pitch,r.interaction.layers.swapPhase,r.interaction.layers.look])
 if(name==='lowAim'){
  if(!supplied && m.time>=4.98&&p.aimWeight>.9){
    if(p.slot.reserve===p.slot.def.reserve)p.slot.reserve--
    supplied=m.resupply(p)
    console.log('QA resupply',supplied,m.time)
  }
  const l=r.interaction.layers
  log.at(-1).push({t:m.time,clip:r.actionPose?.key,gait:p.gait.mode,motion:r.motionPose?.key,mode:r.crouchBlend,pickup:l.pickup,hit:p.impactAt,pose:r.motionWeight,swap:l.swap,wall:l.wall,aim:l.aim,arm:r.interaction.use,shot:p.lastShotT,hp:p.hp,hurt:p.lastHurtT,hips:r.hips.quaternion.toArray(),chest:r.spine.quaternion.toArray(),pelvis:r.hips.position.toArray(),head:h.quaternion.toArray()})
  if((m.time>=4.92&&m.time<=5.13)||(m.time>=5.5&&m.time<=5.63))capture('hold'+n,args,86,false)
 }
 if(p.showBody){
   const root=r.rivet?.model||h
   checks.push([log.length-1,name,contact(root,w),...(r.carried?.parts||[]).map(x=>contact(root,x))])
 }
 if(name==='primary'&&[2,4,7,11].includes(n))capture('swap'+n,args,86,false)
 if((check()&&age>(['fire','down'].includes(name)?.035:.48))||age>3.6||n>300){
 if(!check())fail.push(name)
 if(p.showBody){
 capture(name,args,86,true)
 capture(name,args,-37,false);if(['sidearm','crouch','lowAim','primary'].includes(name))capture(name,args,146,false)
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
 return {map:g.mapId,log,shots,fail,checks}
}

