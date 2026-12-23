import {launch,enter} from '../forest-v2/browser.mjs'
const third=process.argv[2]==='third'
import {execFileSync} from 'node:child_process'
const b=await launch()
try{
 const page=await enter(b,'V3','webgl&notouch&quality=high',1280,800,true)
 await page.evaluate(third=>{
  const {camp}=__game
  camp.close()
  camp.alpine.set(19.08,'clear')
  camp.walker.teleport(-79.25,-9.05,1.51)
  camp.walker.poseFirst(!third)
  camp.walker.pitch=.07
 },third)
 await page.waitForTimeout(1800)
 await page.evaluate(()=>{
  const stream=__game.gr.renderer.domElement.captureStream(30)
  window.rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:8500000})
  const chunks=[]
  window.video=new Promise(done=>{
   rec.ondataavailable=e=>chunks.push(e.data)
   rec.onstop=()=>{
    const reader=new FileReader()
    reader.onload=()=>done(reader.result.split(',')[1])
    reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
   }
  })
  rec.start()
 })
 const look=async (angle,pitch,ms)=>page.evaluate(async({angle,pitch,ms})=>{
   const w=__game.camp.walker,a=w.yaw,h=w.pitch,t=performance.now()
   for(;;){
    const f=Math.min(1,(performance.now()-t)/ms),s=f*f*(3-2*f)
    w.yaw=a+(angle-a)*s;w.pitch=h+(pitch-h)*s
    if(f===1)return [w.x,w.z]
    await new Promise(requestAnimationFrame)
   }
 },{angle,pitch,ms})
 console.log(await look(1.51,-.138,1280))
 await page.keyboard.down('w')
 await page.waitForFunction(()=>__game.camp.walker.x< -81.65,null,{timeout:8000})
 await page.keyboard.up('w')
 console.log(await look(.76,-.37,1430))
 await page.waitForTimeout(460)
 console.log(await look(2.24,-.32,2760))
 await page.waitForTimeout(410)
 console.log(await look(1.51,-.125,1250))
 await page.keyboard.down('w')
 await page.waitForFunction(()=>__game.camp.walker.x< -88.3,null,{timeout:8000})
 await page.keyboard.up('w')
 console.log(await look(1.82,-.095,1850))
 const data=await page.evaluate(async()=>{rec.stop();return await video})
 const bytes=Buffer.from(data,'base64')
 console.log(bytes.length)
 execFileSync('ffmpeg',['-y','-loglevel','error','-i','pipe:0','-an','-r','30','-pix_fmt','yuv420p','-c:v','libx264','-crf','18','-movflags','+faststart',third?'output/forest-v3/walk.mp4':'output/forest-v3/eyes.mp4'],{input:bytes})
}finally{await b.close()}
