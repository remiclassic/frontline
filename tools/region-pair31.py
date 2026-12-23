"""Local two-client smoke test using the Room host and real Warcamp inputs."""
import subprocess,time,json,sys
from playwright.sync_api import sync_playwright
from pathlib import Path
v32='--v32' in sys.argv
out=Path('output/living-v32' if v32 else 'output/living-v31')
out.mkdir(exist_ok=True)
backend=sys.argv[1]
name='pair-'+backend
db='tmp/gate-'+str(time.time_ns())+'.json'
def server():
 return subprocess.Popen(['node','--input-type=module','-e','import {serve} from "./server/live/regionLab.mjs";serve("'+db+'")'])
host=server()
gate='__game.camp.fieldLab.region.gate'
def info(p):
 return p.evaluate('()=>{const g='+gate+';return [g.epoch,g.revision,g.peers.size,g.bytes,__game.camp.walker.z,__game.camp.finds.prompt()]}')
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(channel='chrome',args=['--disk-cache-size=1000000','--media-cache-size=1000000','--disable-gpu-shader-disk-cache','--enable-unsafe-webgpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
  size={'width':960,'height':540}
  def client(record):
   ctx=b.new_context(viewport=size,**({'record_video_dir':str(out),'record_video_size':size} if record else {}))
   p=ctx.new_page()
   p.on('pageerror',lambda e:print('ERROR',e))
   p.on('crash',lambda _:print('Renderer crashed',record))
   p.on('console',lambda m:print('GPU event',record,m.text[:240]) if m.text.startswith('GPU device') else None)
   p.add_init_script('''window.loss=[];window.pipelines=[0,0];if(window.GPUDevice){
    const req=GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice=async function(...a){const d=await req.apply(this,a);
      d.lost.then(e=>{loss.push([e.reason,e.message]);console.log("GPU device lost",e.reason,e.message)});
      d.addEventListener("uncapturederror",e=>console.log("GPU device uncaptured",e.error.message));return d};
    ['createRenderPipeline','createRenderPipelineAsync'].forEach((m,i)=>{const f=GPUDevice.prototype[m];
      GPUDevice.prototype[m]=function(...a){pipelines[i]++;return f.apply(this,a)}});
   }''')
   p.add_init_script("localStorage.setItem('frontline.warcamp.arrival.v1','1')")
   p.goto('http://127.0.0.1:35183/play.html?camp&debug&living&region&gateQA&notouch&'+backend,timeout=150000)
   p.wait_for_function('window.__game?.camp?.fieldLab?.region?.gate?.revision>=0&&__game.bootMs>0',timeout=300000)
   p.keyboard.press('Shift');p.wait_for_timeout(1600)
   print('joined',info(p))
   return p
  def approach(p):
   p.bring_to_front()
   if v32:p.wait_for_timeout(450)
   p.keyboard.down('w')
   try:p.wait_for_function('__game.camp.walker.z<25.12',timeout=80000)
   finally:p.keyboard.up('w')
   p.wait_for_timeout(1900)
   print('approach',info(p))
  a=client(False);approach(a)
  c=client(True)
  t=time.monotonic()
  c.evaluate('()=>{let t=performance.now();window.stats=[];window.base='+gate+'.bytes;function step(n){stats.push([n-t,__game.frameMs,__game.camp.fieldLab.cpu,performance.memory?.usedJSHeapSize]);t=n;requestAnimationFrame(step)}requestAnimationFrame(step)}')
  approach(c)
  c.screenshot(path=str(out/(name+'.jpg')))
  a.keyboard.press('e');c.wait_for_timeout(1700)
  print('first',info(a),info(c))
  if info(c)[1]==0:c.keyboard.press('e')
  c.wait_for_timeout(3600)
  c.keyboard.press('e');c.wait_for_timeout(1300)
  print('second',info(a),info(c))
  def south(p,z):
   p.bring_to_front()
   if v32:p.wait_for_timeout(450)
   for attempt in range(4):
    p.keyboard.down('s')
    try:
     p.wait_for_function('(z)=>__game.camp.walker.z>z',arg=z,timeout=9000 if v32 else 45000)
     break
    except Exception:
     if not v32 or attempt==3:raise
     print('focus retry',info(p))
    finally:p.keyboard.up('s')
    p.wait_for_timeout(400)
   p.wait_for_timeout(1600)
   print('site',info(p))
  def sites(p):
   return p.evaluate("()=>Array.from("+gate+".sites).filter(([id,q])=>q.revision).map(([id,q])=>[id,q.state,q.revision])")
  south(a,47.6);south(c,47.6)
  a.keyboard.press('e');c.keyboard.press('e');c.wait_for_timeout(1100)
  print('harvest',sites(a),sites(c))
  south(c,53.7);c.keyboard.press('e');c.wait_for_timeout(1100)
  print('meal',sites(a),sites(c))
  south(c,60.8);c.keyboard.press('e');c.wait_for_timeout(1100)
  print('cart',sites(a),sites(c))
  if v32:
   expected=sites(c)
   assert expected==sites(a) and len(expected)==4
   # Terminate only the local test transport. The normal reconnect timer
   # must obtain the same seat without forcing an epoch change.
   c.evaluate('()=>'+gate+'.ws.close()')
   a.wait_for_function('()=>'+gate+'.peers.size===0',timeout=9000)
   a.wait_for_function('()=>'+gate+'.peers.size===1',timeout=15000)
   c.wait_for_function('()=>'+gate+'.ws.readyState===1&&'+gate+'.peers.size===1',timeout=12000)
   assert sites(c)==expected and info(c)[0]==1
   print('rejoined',info(c),sites(c))
  c.screenshot(path=str(out/(name+'-cart.jpg')))
  south(c,67.8)
  for i in range(3):c.keyboard.press('e');c.wait_for_timeout(1200)
  print('repair',sites(a),sites(c))
  c.screenshot(path=str(out/(name+'-repair.jpg')))
  expected=sites(a)
  print('GPU leader',a.evaluate('()=>[loss,pipelines]'))
  a.close();c.wait_for_timeout(1600)
  print('handoff',info(c))
  host.terminate();host.wait();host=server()
  c.wait_for_timeout(4300)
  print('restart',info(c))
  print('restored',sites(c))
  assert expected==sites(c)
  south(c,77.6);c.keyboard.press('e');c.wait_for_timeout(1400);print('resumed',info(c),sites(c))
  c.screenshot(path=str(out/(name+'-reconnect.jpg')))
  d=c.evaluate('()=>({stats,loss,pipelines,bytes:'+gate+'.bytes-base,backend:__game.gr.backend})')
  d['state']=info(c);d['sites']=sites(c);d['restored']=expected
  (out/(name+'.json')).write_text(json.dumps(d))
  length=time.monotonic()-t;video=c.video.path();c.context.close();b.close()
  duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',video]))
  subprocess.check_call(['ffmpeg','-loglevel','error','-y','-ss',str(max(0,duration-length-.25)),'-i',video,'-c:v','libx264','-preset','veryfast','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart',out/(name+'.mp4')])
  assert d['state'][0]>=3 and d['state'][1]>=2 and len(d['sites'])==6
finally:
 host.terminate();host.wait()
