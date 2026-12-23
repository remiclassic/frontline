from compare import *
import time
kind,api,secs,tag=sys.argv[1].split('-')
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path=exe,args=['--enable-precise-memory-info','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
 p=open_game(b,kind,api)
 p.evaluate("""()=>{
 const bots=m.soldiers.filter(s=>s!==p&&s.team===p.team).slice(0,3)
 window.spawn=()=>bots.forEach((s,i)=>{s.cls='engineer';s.respawnT=0;m.spawn(s,'hq',{x:p.pos.x+2,z:p.pos.z-2+i*1.4,yaw:p.yaw+Math.PI})})
 const attached=performance.now()
 spawn()
 window.s={ready,attached,prewarm:gr.prewarmMs,api:gr.backend,device:gr.gpuName,quality:g.settings.data.quality,waitGL,times:[],snap:[]}
 let last=0
 function step(){
   const t=performance.now()
   if(last)s.times.push(Math.round((t-last)*10)/10)
   last=t;requestAnimationFrame(step)
 }
 requestAnimationFrame(step)
 window.snapshot=()=>{
   const mem=gr.renderer.info.memory
   s.snap.push([Math.round(performance.now()),mem.total,mem.texturesSize,performance.memory.usedJSHeapSize,g.views.soldiers.filter(v=>v.rig?.rivet?.model?.visible).length,gr.canvas.width,gr.canvas.height])
   return s
 }
 }""")
 for i in range(int(secs)//5+1):
  if i:p.wait_for_timeout(5000)
  d=p.evaluate('snapshot()')
  print(i,len(d['times']),d['snap'][-1],flush=True)
  Path(sys.argv[1]+'.json').write_text(json.dumps(d))
  if i and i%3==0 and i*5<int(secs):p.evaluate('spawn()')
 b.close()
