async kind=>{
 const m=g.match,p=m.player,gr=g.gr,cam=gr.camera
 const ai=m.soldiers.find(s=>s.ai&&s.team===p.team&&s.cls==='engineer')
 if(!ai)throw Error('no allied Engineer in match')
 const forward=cam.getWorldDirection(cam.position.clone())
 const pos=p.pos.clone().addScaledVector(forward,2.5)
 m.spawn(ai,'hq',{x:pos.x,z:pos.z,yaw:p.yaw})
 const frame=()=>new Promise(requestAnimationFrame)
 const actor=()=>g.views.actor(ai)
 for(let n=0;n<60&&(!actor()?.rig||!actor().root.visible);n++)await frame()
 const r=actor().rig
 await r.rivet?.ready;await frame()
 if(!r||r.character!=='otter'||!!r.rivet?.model===kind.startsWith('native'))throw Error('wrong actor')
 const save=gr.render,log=[],pending=[],shots=[]
 const image=document.createElement('canvas');image.width=image.height=448
 const ctx=image.getContext('2d',{willReadFrequently:true})
 function capture(args,name){
  const pos=cam.position.clone(),q=cam.quaternion.clone(),fov=cam.fov,v=r.head.getWorldPosition(pos.clone())
  const x=r.rivet?.model||r.head
  function draw(raw){
   g.views.batch?.sync()
   if(raw)gr.renderer.render(gr.scene,cam);else save.apply(gr,args)
   ctx.drawImage(gr.canvas,(gr.canvas.width-gr.canvas.height)/2,0,gr.canvas.height,gr.canvas.height,0,0,448,448)
   return ctx.getImageData(0,0,448,448).data
  }
  try{
   cam.fov=53;cam.updateProjectionMatrix()
   const dir=pos.clone().set(1.38,.88,-.66).applyQuaternion(actor().root.quaternion)
   cam.position.copy(v).add(dir);cam.lookAt(v.x,v.y-.14,v.z)
   draw(false)
   pending.push(shot(name,image.toDataURL('image/jpeg',.92).split(',')[1]))
   const baseline=draw(true),counts=[]
   for(const part of [null,x,r.gun]){
    const old=part?.visible
    try{
     if(part)part.visible=false
     const pixels=draw(true);let n=0
     for(let i=0;i<pixels.length;i+=4)if(Math.abs(pixels[i]-baseline[i])+Math.abs(pixels[i+1]-baseline[i+1])+Math.abs(pixels[i+2]-baseline[i+2])>100)n++
     counts.push(n)
    }finally{if(part)part.visible=old}
   }
   shots.push([name,ai.state,r.gun.visible,...counts])
   console.log('QA',JSON.stringify(shots.at(-1)))
  }finally{cam.position.copy(pos);cam.quaternion.copy(q);cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();g.views.batch?.sync()}
 }
 let start=m.time,phase=0
 await new Promise((ok,no)=>{
 gr.render=function(...args){
  try{
   const t=m.time-start
   if(actor().rig!==r||r.rivet&&r.rivet.model?.parent!==r.head)throw Error('lost head')
   log.push([m.time,ai.state,actor().lie,actor().root.visible,r.gun.visible,...r.head.getWorldPosition(cam.position.clone()).toArray()])
   if(phase===0){capture(args,'alive');phase++;m.damage(ai,10000,null,false,false,'QA');start=m.time}
   else if(ai.state!=='down')throw Error(ai.state)
   else if(t>[0,.08,.3,.9][phase])capture(args,'fall'+phase++)
   save.apply(gr,args)
   if(phase===4){gr.render=save;ok()}
  }catch(e){gr.render=save;no(e)}
 }
 })
 await Promise.all(pending)
 return {map:g.mapId,log,shots}
}
