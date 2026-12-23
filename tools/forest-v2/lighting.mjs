import {launch,enter} from './browser.mjs'
import {writeFileSync} from 'node:fs'
const b=await launch()
try{
 const p=await enter(b,'V2','webgl&notouch&quality=high',1522,1032)
 for(const [name,hour,pitch,h,yaw,x,z,fov] of [
  ['gold',18.1,.105,1.67,1.49,-79.48,-9.16,64],
  ['twilight',19.08,.113,1.81,1.54,-79.18,-9.09,62],
  ['aurora',21,.085,1.68,1.51,-79.43,-9,63]
 ]){
  const raw=await p.evaluate(async([hour,pitch,h,yaw,x,z,fov])=>{
   __game.camp.alpine.set(hour,'clear')
   pose(x,z,yaw,pitch,h,fov)
   await settle()
   frame()
   return __game.gr.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]
  },[hour,pitch,h,yaw,x,z,fov])
  writeFileSync('output/forest-v2/'+name+'.jpg',Buffer.from(raw,'base64'))
 }
}finally{await b.close()}
