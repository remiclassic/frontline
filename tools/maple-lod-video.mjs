import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync} from 'node:fs'
export async function capture(page,dir){
 await page.evaluate(()=>{
  const {T,r,cam,scene,VegLod,sky,key,treeLevels,treeMat}=window.benchContext
  const {geo,material,shadowProfile}=window.mapleStudy
  shadowProfile(true)
  r.setSize(1280,720)
  cam.aspect=16/9;cam.fov=50;cam.updateProjectionMatrix()
  r.shadowMap.enabled=true;key.castShadow=true;key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-17,right:17,top:17,bottom:-17,far:80})
  key.shadow.camera.updateProjectionMatrix()
  const canvas=document.createElement('canvas')
  canvas.width=1280;canvas.height=720
  const ctx=canvas.getContext('2d')
  const veg=new VegLod()
  veg.setProjection(cam,720)
  const floor=new T.Mesh(new T.PlaneGeometry(500,500),new T.MeshStandardMaterial({color:0x85934b}))
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true
  scene.clear();scene.add(key,sky,key.target,floor);scene.background=new T.Color(0xbcdcea)
  const add=(id,poses)=>{
   const autumn=id==='maple'
   const geos=autumn?[0,1,2,3,4].map(i=>geo('v1',i)):treeLevels(id,false,66,false)
   const mat=i=>autumn?material('v1',i):treeMat
   const batch=veg.add({geos,grass:false,stagger:true,hysteresis:1.5,shadow:[true,true,false,false,false]},new Float32Array(poses.flatMap(p=>new T.Matrix4().makeRotationY(p[2]).setPosition(p[0],0,p[1]).toArray())),new Float32Array(poses.length*3).fill(1),mat(0),true)
   batch.forEach((m,i)=>m.material=mat(i));scene.add(...batch)
   return batch
  }
  const hero=add('maple',[[0,0,0]])
  window.frameAt=i=>{
   const trail=i>=288
   if(i===288){
    const groups=['maple','pine','wisteria','maple','birch','fir']
    groups.forEach((id,k)=>add(id,Array.from({length:20},(_,j)=>{
     const n=6*j+k
     return [(n%2?1:-1)*(4+Math.floor(n%6/2)*6+.9*Math.sin(n)),10-Math.floor(n/6)*6+Math.cos(n)*1.7,n*2.4]
    })))
    scene.fog=new T.FogExp2(0xb3cde2,.014)
   }
   const t=trail?(i-288)/143:i/287
   const d=16*Math.pow(10.875,.5-.5*Math.cos(t*2*Math.PI))
   if(trail){
    cam.position.set(1.96+.46*Math.sin(t*6),1.68+.025*Math.sin(t*54),10-26*t)
    cam.lookAt(3*Math.sin(t*6),4,cam.position.z-13)
   }else{
    cam.position.set(Math.sin(t*6.28)*d*.16,5.45,d)
    cam.lookAt(0,5.45,0)
   }
   cam.updateMatrixWorld()
   veg.update(1/24,cam.position,true)
   r.render(scene,cam)
   ctx.drawImage(r.domElement,0,0)
   const band=hero.findIndex(m=>m.count>0)
   ctx.fillStyle='#101b19de';ctx.fillRect(0,660,1280,60)
   ctx.fillStyle='#fee2a4';ctx.font='bold 21px system-ui'
   ctx.fillText('AUTUMN MAPLE   /   V1',32,698)
   ctx.fillStyle='#fff';ctx.font='20px system-ui'
   ctx.fillText(trail?'Forest path     /     eye height 1.68 m':'LOD '+band+'     /     '+cam.position.length().toFixed(1)+' m     /     '+(t<.5?'retreat':'approach'),780,698)
   return {weight:band<2?hero[band].geometry.attributes.shadowWeight.getX(0):0,band,d:cam.position.length(),jpg:canvas.toDataURL('image/jpeg',.94).split(',')[1]}
  }
 })
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',dir+'traversal.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const changes=[],weights=[]
 try{
  for(let i=0;i<432;i++){
   const {band,d,jpg,weight}=await page.evaluate(i=>window.frameAt(i),i)
   if(i<288)weights.push({i,d,band,weight})
   if(i<288&&band!==changes.at(-1)?.band)changes.push({i,band,d})
   if(!ff.stdin.write(Buffer.from(jpg,'base64')))await once(ff.stdin,'drain')
  }
 }finally{ff.stdin.end()}
 if((await once(ff,'close'))[0])throw Error('Video encoding failed')
 writeFileSync(dir+'weights.json',JSON.stringify(weights))
 writeFileSync(dir+'bands.json',JSON.stringify(changes))
 const picks=changes.filter((x,j)=>x.band===2&&changes[j-1]?.band===1||x.band===1&&changes[j-1]?.band===2).flatMap(x=>[x.i-1,x.i])
 const filter="select='"+picks.map(i=>'eq(n,'+i+')').join('+')+"',crop=220:210:530:255,tile=2x2"
 execFileSync('ffmpeg',['-v','error','-y','-i',dir+'traversal.mp4','-vf',filter,'-frames:v','1','-quality','98',dir+'switch.webp'])
}




