const {gr,world,terrain}=window.__game
window.__game.camp.close()
const x=12.483,z=-11.426,y=terrain.heightAt(x,z)
const cam=gr.camera,images={}
for(const [name,a,d,h,aim] of [['warcamp',.18,14,2,4.6],['moon',.18,14,2,4.6],['walk',.15,6,1.7,2.2],['square',.8,21,2,4]]){
 window.__game.camp.alpine.set(name==='moon'?23:15,'clear')
 cam.fov=43
 cam.position.set(x-Math.sin(a)*d,y+h,z+Math.cos(a)*d)
 cam.lookAt(x,y+aim,z)
 cam.updateProjectionMatrix()
 cam.updateMatrixWorld()
 world.veg.update(.5,cam.position,true)
 for(let i=0;i<2;i++){
  gr.render()
  images[name]=gr.renderer.domElement.toDataURL()
  await new Promise(resolve=>setTimeout(resolve,180))
 }
}
const walker=window.__game.camp.walker
const views=[]
for(const [name,offset,distance,pitch] of [['first',-.19,9,.26],['near',-.46,4.6,.32]]){
 walker.teleport(x+Math.sin(offset)*distance,z+Math.cos(offset)*distance,offset)
 walker.poseFirst(true)
 walker.pitch=pitch
 walker.tick(1/60,0,0,0,0,false,false)
 cam.updateMatrixWorld()
 world.veg.update(.5,cam.position,true)
 for(let frame=0;frame<3;frame++){
   gr.render()
   images[name]=gr.renderer.domElement.toDataURL()
   await new Promise(resolve=>setTimeout(resolve,100))
 }
 views.push({name,first:walker.first,fov:cam.fov,eye:cam.position.toArray()})
}
window.results={shadowFlags:world.veg.groups.filter(g=>g.meshes[0].userData.veg==='crownpine').map(g=>g.meshes.map(m=>m.castShadow)),views,images,backend:gr.renderer.backend.constructor.name,y,trees:world.veg.groups.filter(g=>g.meshes[0].userData.veg==='crownpine').map(g=>Array.from(g.counts))}
