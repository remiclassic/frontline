"""Local two-client smoke test using the Room host and real Warcamp inputs."""
import subprocess,time,json,sys
from playwright.sync_api import sync_playwright
from pathlib import Path
out=Path('output/living-v3')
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
   p.add_init_script("localStorage.setItem('frontline.warcamp.arrival.v1','1')")
   p.goto('http://127.0.0.1:35183/play.html?camp&debug&living&region&gateQA&notouch&'+backend,timeout=150000)
   p.wait_for_function('window.__game?.camp?.fieldLab?.region?.gate?.revision>=0&&__game.bootMs>0',timeout=300000)
   p.keyboard.press('Shift');p.wait_for_timeout(1600)
   print('joined',info(p))
   return p
  def approach(p):
   p.bring_to_front()
   p.keyboard.down('w')
   try:p.wait_for_function('__game.camp.walker.z<25.12',timeout=80000)
   finally:p.keyboard.up('w')
   p.wait_for_timeout(1900)
   print('approach',info(p))
  a=client(False);approach(a)
  c=client(backend!='webgl')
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
  a.close();c.wait_for_timeout(1600)
  print('handoff',info(c))
  host.terminate();host.wait();host=server()
  c.wait_for_timeout(4300)
  print('restart',info(c))
  c.keyboard.press('e');c.wait_for_timeout(1800);print('resumed',info(c))
  c.screenshot(path=str(out/(name+'-reconnect.jpg')))
  d=c.evaluate('()=>({stats,bytes:'+gate+'.bytes-base,backend:__game.gr.backend})')
  d['state']=info(c)
  (out/(name+'.json')).write_text(json.dumps(d))
  if backend=='webgl':
   c.context.close();b.close()
   assert d['state'][0]>=3 and d['state'][1]>=2
   sys.exit(0)
  length=time.monotonic()-t;video=c.video.path();c.context.close();b.close()
  duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',video]))
  subprocess.check_call(['ffmpeg','-loglevel','error','-y','-ss',str(max(0,duration-length-.25)),'-i',video,'-c:v','libx264','-preset','veryfast','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart',out/(name+'.mp4')])
  assert d['state'][0]>=3 and d['state'][1]>=2
finally:
 host.terminate();host.wait()
