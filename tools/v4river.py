"""V4 continuous walk and swim. Only keyboard input moves the player.
Run python -u tools/v4river.py gpu [--probe] with the local camp lab running.
"""
import base64, json, math, subprocess, sys, time
from pathlib import Path
from living_capture import start_frame
from playwright.sync_api import sync_playwright
angling='--angling' in sys.argv
out=Path('output/living-v5' if angling else 'output/living-v4');out.mkdir(exist_ok=True,parents=True)
backend='webgl' if 'webgl' in sys.argv else 'gpu'
probe='--probe' in sys.argv
name=('kingfisher-' if angling else 'river-')+backend+('-probe' if probe else '-final')
size={'width':1280,'height':720}
errors=[];events=[];held=set()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-webgpu','--autoplay-policy=no-user-gesture-required'])
 ctx=b.new_context(viewport=size,**({} if probe else {'record_video_dir':str(out),'record_video_size':size}))
 p=ctx.new_page()
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("""localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',autoQuality:false,dynRes:false,toggleSprint:false}))""")
 p.goto('http://127.0.0.1:35183/play.html?camp&debug&living&region&traverse&notouch&'+('habitat&journal&angling&prepareHud&' if angling else '')+backend,timeout=240000)
 p.wait_for_function("window.__game?.bootMs>0&&__game.camp.routes&&__game.camp.walker.traversal",timeout=100000)
 p.evaluate("()=>{const g=__game;g.choice.cls='medic';g.camp.refresh();g.camp.alpine.set(location.search.includes('angling')?7.35:14,'clear')}")
 p.keyboard.press('Shift');p.wait_for_timeout(2000)
 p.evaluate("""()=>{const g=__game,c=g.audio.ctx,d=c.createMediaStreamDestination();g.audio.master.connect(d);window.audio=[];window.rec=new MediaRecorder(d.stream);rec.ondataavailable=e=>audio.push(e.data);rec.start();window.begin=performance.now();window.samples=[];let last=begin;function step(t){const w=g.camp.walker;samples.push([t-last,w.x,w.y,w.z,w.yaw,w.traversal.mode,w.traversal.stamina,w.first]);last=t;window.raf=requestAnimationFrame(step)}window.raf=requestAnimationFrame(step)}""")
 start=time.monotonic()
 def state():
  return p.evaluate('()=>{const c=__game.camp,w=c.walker;return [w.x,w.z,w.yaw,w.traversal.mode,w.y,w.first,c.routes?.prompt(),c.page]}')
 def mark(tag,shot=False):
  row=[round(time.monotonic()-start,2),tag,*state()]
  events.append(row);print(row,flush=True)
  if shot:p.screenshot(path=str(out/(name+'-'+tag+'.jpg')),quality=92)
 def keys(*want):
  new=set(want)
  for k in held-new:p.keyboard.up(k)
  for k in new-held:p.keyboard.down(k)
  held.clear();held.update(new)
 def turn(yaw):
  keys()
  for _ in range(40):
   a=state()[2];d=math.atan2(math.sin(yaw-a),math.cos(yaw-a))
   if abs(d)<.043:break
   keys('ArrowLeft' if d>0 else 'ArrowRight')
   p.wait_for_timeout(max(16,min(230,int(400*abs(d)))))
  keys();p.wait_for_timeout(250)
 def go(x,z,sprint=False,precision=.48):
  best=math.inf;last=time.monotonic()
  while True:
   xx,zz,a,*_=state();dx=x-xx;dz=z-zz;dist=math.hypot(dx,dz)
   if dist<precision:break
   if best-dist>.2:best=dist;last=time.monotonic()
   if time.monotonic()-last>5:
    keys();raise RuntimeError(('blocked going to',x,z,state()))
   side=dx*math.cos(a)-dz*math.sin(a);fwd=-dx*math.sin(a)-dz*math.cos(a)
   inputs=[]
   if abs(side)>max(.22,min(.42*dist,.95)):inputs.append('d' if side>0 else 'a')
   if abs(fwd)>max(.22,min(.42*dist,.95)):inputs.append('w' if fwd>0 else 's')
   if sprint and dist>2.2 and 'w' in inputs:inputs.append('Shift')
   keys(*inputs);p.wait_for_timeout(48 if dist>1.3 else 24)
  keys();p.wait_for_timeout(175);mark('waypoint')
 def channel(z):
  return 116+6*math.sin(z*math.pi/40)+3*math.cos(z*math.pi/80) if z>-134 else 121-4*min(1,max(0,(-z-146)/16))
 def swim(target):
  direction=1 if state()[1]<target else -1
  best=math.inf;last=time.monotonic()
  while True:
   x,z,a,mode,*_=state();remain=(target-z)*direction
   if remain<.33:break
   if best-remain>.3:last=time.monotonic();best=remain
   if time.monotonic()-last>6:keys();raise RuntimeError(('swim blocked',state()))
   dx=channel(z+direction*1.1)-x
   side=dx*math.cos(a)-direction*math.sin(a)
   keys('w',*(['a' if side<0 else 'd'] if abs(side)>.39 else []))
   p.wait_for_timeout(62)
  keys();p.wait_for_timeout(320)
 failed=None
 try:
  mark('spawn',True)
  go(0,8,True);go(13.8,8);go(13.8,1)
  turn(-math.pi/2);go(31.5,1,True)
  turn(0);go(31.5,-37.4,True)
  turn(-math.pi/2);go(49,-37.4,True);go(52,-40.5)
  go(95,-40,True);mark('bridge',True)
  turn(0);go(95,-52,True)
  if angling:
   turn(-math.pi/2);go(105.15,-55);turn(-2.18)
   keys('ArrowDown');p.wait_for_timeout(290);keys()
   mark('watch',True)
   p.wait_for_timeout(3800);mark('drink',True);p.wait_for_timeout(5200);mark('bank',True)
   go(104,-48);turn(-math.pi/2);go(108.5,-48)
   p.wait_for_timeout(1200)
   print('prompt',p.evaluate("()=>[__game.camp.river.shoreTarget(),__game.camp.ledger.prompt(),__game.cues.riverHare]"))
   p.keyboard.press('e');p.wait_for_timeout(600)
   assert p.evaluate('__game.camp.river.active')
   mark('rod',True);p.keyboard.press('e');p.wait_for_timeout(800);mark('cast',True)
   p.wait_for_function("__game.camp.river.timer.state==='bite'",timeout=8500)
   p.wait_for_timeout(245);mark('bite',True);p.keyboard.press('e')
   p.wait_for_timeout(300);mark('reel',True);p.wait_for_timeout(1450)
   p.keyboard.press('e');p.wait_for_timeout(750);mark('rest',True)
   assert p.evaluate("__game.camp.hearth.data.catches===1&&__game.camp.river.timer.state==='ready'")
   p.keyboard.press('Escape');p.wait_for_timeout(900)
   p.keyboard.press('Escape');p.wait_for_timeout(850)
   p.locator('[data-camp=fieldguide]').first.click(timeout=3000);p.wait_for_timeout(800)
   p.locator('[data-camp="fieldguide:shore"]').first.click(timeout=3000);p.wait_for_timeout(1800)
   mark('journal',True);p.wait_for_timeout(1800)
   print(p.evaluate("__game.camp.hearth.data.fishRecords"))
  else:
   turn(-math.pi/2);go(channel(-52),-52);mark('entry',True)
   turn(0);swim(-78);mark('current',True)
   assert state()[3]=='swim'
   p.keyboard.press('v');p.wait_for_timeout(800);swim(-95);mark('first',True)
   p.keyboard.press('v');p.wait_for_timeout(750);swim(-129);mark('falls',True)
   swim(-149);mark('grotto',True);swim(-160)
   go(116.4,-164);mark('ledger',True)
   assert state()[6] and 'ledger' in state()[6]
   p.keyboard.press('e');p.wait_for_timeout(1850);mark('read',True);p.wait_for_timeout(2300)
   assert p.evaluate("()=>__game.camp.fieldLab.notes.book.found.includes(7)")
   turn(math.pi);go(117,-159);swim(-145);mark('exit',True)
   swim(-121);mark('return',True)
   assert state()[3]=='swim'
 except Exception as e:
  failed=e;keys();mark('stop',True);print(e)
 finally:
  keys();p.wait_for_timeout(1000)
  data=p.evaluate("""async()=>{cancelAnimationFrame(raf);const end=performance.now();await new Promise(r=>{rec.onstop=r;rec.stop()});const f=new FileReader();const a=await new Promise(r=>{f.onload=()=>r(f.result);f.readAsDataURL(new Blob(audio))});return {a,begin,end,samples,backend:__game.gr.backend,book:__game.camp.fieldLab.notes.book}}""")
  (out/(name+'.weba')).write_bytes(base64.b64decode(data.pop('a').split(',')[1]))
  data.update(events=events,errors=errors,success=failed is None)
  (out/(name+'.json')).write_text(json.dumps(data))
  video=p.video.path() if not probe else None
  ctx.close();b.close()
  if video:
   length=(data['end']-data['begin'])/1000
   duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',video]))
   subprocess.check_call(['ffmpeg','-loglevel','error','-y','-ss',str(start_frame(video,out/(name+"-spawn.jpg"),duration-length)),'-i',video,'-i',out/(name+'.weba'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart','-shortest',out/(name+('-partial' if failed else '')+'.mp4')])
 if failed:raise failed
