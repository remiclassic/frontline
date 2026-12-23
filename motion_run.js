async ([kind,tag])=>{
 /*geometry*/
 const contact=await contactCheck(),m=g.match,p=m.player,gr=g.gr,cam=gr.camera,I=g.input,rig=()=>g.views.bladeActors.get(p)?.rig??g.views.actor(p).rig,frame=()=>new Promise(requestAnimationFrame)
 I.fakeLock=true
 const key=(code,on=true)=>gr.canvas.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
 const mouse=(button,on)=>gr.canvas.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button,bubbles:true}))
 const tap=k=>{key(k);key(k,false)}
 const gear=async(hat,style)=>{
  g.views.playerLooks.set('engineer',{...g.views.lookFor('engineer'),helmet:hat})
  const {appearanceOf}=await import('/src/core/Captain.ts')
  p.captain=appearanceOf({species:'otter',coat:'natural',silk:'pine',...style})
 }
 await gear('made-goggles',{eyewear:'round',earring:'hoop'})
 await frame();await frame();await rig().rivet?.ready;await frame()
 await gr.renderer.setAnimationLoop(null)
 g.battleClock.reset()
 let now=g.last,rows=[],shots=[],jobs=[],label='',degrees=82,origin=null,verify=false
 const render=gr.render
 const c=document.createElement('canvas');c.width=c.height=336
 const ctx=c.getContext('2d',{willReadFrequently:true})
 const v=cam.position.clone(),vec=()=>v.clone(),rot=()=>cam.quaternion.clone()
 gr.render=function(...args){
   const r=rig(),h=r.head,w=r.weapon??r.gun,angle=degrees*Math.PI/180
   const pos=cam.position.clone(),q=rot(),f=cam.fov
   const center=origin||r.root.worldToLocal(h.getWorldPosition(vec())).add(v.set(0,-.14,-.13))
   const draw=(raw)=>{
     g.views.batch?.sync()
     if(raw)gr.renderer.render(gr.scene,cam);else render.apply(gr,args)
     ctx.drawImage(gr.canvas,(gr.canvas.width-gr.canvas.height)/2,0,gr.canvas.height,gr.canvas.height,0,0,336,336)
     return ctx.getImageData(0,0,336,336).data
   }
   try{
    cam.fov=p.prone?64:48;cam.updateProjectionMatrix()
    cam.position.copy(r.root.localToWorld(v.set(1.34*Math.sin(angle),p.prone?.95:.16,-1.34*Math.cos(angle)).add(center)))
    cam.lookAt(r.root.localToWorld(center.clone()))
    draw(false)
    jobs.push(shot(label,c.toDataURL('image/jpeg',.87).split(',')[1]))
    const counts=[]
    if(verify){
     const ref=draw(true)
     for(const obj of [null,r.rivet?.model||h,w,r.fabric.mesh,...r.paws.map(x=>x.mesh)]){
      const old=obj?.visible
      if(obj)obj.visible=false
      try{
       const data=draw(true);let n=0
       for(let i=0;i<ref.length;i+=4)if(Math.abs(data[i]-ref[i])+Math.abs(data[i+1]-ref[i+1])+Math.abs(data[i+2]-ref[i+2])>100)n++
       counts.push(n)
      }finally{if(obj)obj.visible=old}
     }
    }
    shots.push({label,counts,degrees})
   }finally{cam.position.copy(pos);cam.quaternion.copy(q);cam.fov=f;cam.updateProjectionMatrix();cam.updateMatrixWorld();g.views.batch?.sync()}
 }
 const step=(dt,name='',check=false)=>{
   label=name;verify=check
   now+=dt*1000
   g.frame(now,!!name)
   const r=rig(),h=r.head,model=r.rivet?.model
   if(g.state!=='playing'||!p.showBody||p.state!=='alive'||!!model===kind.startsWith('native')||model&&(!model.visible||model.parent!==h))throw Error('actor '+[name,g.state,p.state,p.showBody,!!model])
   r.root.updateWorldMatrix(true,true)
   const xyz=o=>r.root.worldToLocal(o.getWorldPosition(vec())).toArray()
   const l=r.interaction.layers,w=r.weapon??r.gun
   return {time:m.time,dt,head:xyz(h),q:h.getWorldQuaternion(rot()).toArray(),w:xyz(w),axis:v.set(0,0,-1).transformDirection(w.matrixWorld).toArray(),slot:p.slot.def.id,held:p.slots[l.heldSlot]?.def.id,gun:w.visible,aim:p.aimWeight,pitch:p.pitch,crouch:p.crouch,prone:p.prone,pick:l.pickup,swap:l.swapPhase,ammo:p.slot.ammo}
 }
 const advance=n=>{for(let i=0;i<n;i++)step(1/60)}
 console.log('QA start',g.mapId,p.cls,p.slots.map(x=>x.def.id),p.pitch)
 advance(12)
 tap('Digit2');advance(42);tap('KeyC');advance(40);mouse(2,true);advance(55)
 console.log('QA ready',p.slot.def.id,p.crouch,p.aimWeight)
 if(!p.crouch||p.aimWeight<.97||p.cur!==1)throw Error('inputs')
 for(const hz of [30,60,120,20]){
  const r=rig()
  advance(30)
  origin=r.root.worldToLocal(r.head.getWorldPosition(vec())).add(v.set(0,-.14,-.13))
  const start=m.time
  p.slot.reserve=Math.min(p.slot.def.reserve-1,p.slot.reserve)
  if(!m.resupply(p))throw Error('resupply')
  const sequence=[]
  for(let i=1;i<=Math.ceil(hz*.7);i++){
   const snap=hz===20?i<=13:i<=hz*.6&&(i%(hz/30)===0||hz===120&&i>=6&&i<=17)
   const row=step(1/hz,snap?'s'+hz+'-'+i:'',i===Math.round(hz*.1))
   if(snap&&[.05,.1,.2,.5].some(t=>Math.abs(i/hz-t)<.001)){
    const head=r.rivet?.model||r.head
    for(const x of r.paws)x.mesh.skeleton.update()
    row.contacts=[r.gun,r.fabric.mesh,...r.paws.map(x=>x.mesh)].map(x=>contact(head,x))
   }
   sequence.push({...row,elapsed:m.time-start})
   if(snap)await frame()
  }
  console.log('QA rate',hz,sequence.length,Math.max(...sequence.map(s=>s.pick)),sequence.at(-1).pick)
  rows.push({hz,sequence})
 }
 origin=null
 if(tag==='final'||tag.startsWith('rates')){
  const fire=p.slot.ammo
  mouse(0,true);advance(4);mouse(0,false);advance(6)
  const spent=p.slot.ammo
  mouse(2,false);advance(12);tap('KeyR');advance(15)
  const reload=p.reloadT
  advance(145)
  if(!(spent<fire&&reload>0&&p.slot.ammo===fire))throw Error('fire/reload '+[fire,spent,reload,p.slot.ammo])
  console.log('QA fire reload',fire,spent,reload,p.slot.ammo)
 }
 /*grid*/
 await Promise.all(jobs)
 return {rows,shots,backend:gr.backend,map:g.mapId}
}
