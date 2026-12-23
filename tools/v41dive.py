"""V4 continuous walk and swim. Only keyboard input moves the player.
Run python -u tools/v4river.py gpu [--probe] with the local camp lab running.
"""
import base64, json, math, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
from v41capture import encode
out=Path('output/living-v41');out.mkdir(exist_ok=True,parents=True)
backend='webgl' if 'webgl' in sys.argv else 'gpu'
probe='--probe' in sys.argv
shared='--mastery' in sys.argv
if shared:
 import atexit
 host=subprocess.Popen(['node','--input-type=module','-e','import {serve} from "./server/live/regionLab.mjs";serve("tmp/falls-"+Date.now()+".json",{mastery:true})'])
 atexit.register(host.terminate)
name=('shared-dive-' if shared else 'dive-')+backend+('-probe' if probe else '-final')
size={'width':1280,'height':720}
errors=[];events=[];held=set()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-webgpu','--autoplay-policy=no-user-gesture-required'])
 ctx=b.new_context(viewport=size,**({} if probe else {'record_video_dir':str(out),'record_video_size':size}))
 p=ctx.new_page()
 p.on('pageerror',lambda e:(errors.append(str(e)),print(str(e)[:200],flush=True)))
 p.add_init_script("""localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',autoQuality:false,dynRes:false,toggleSprint:false}))""")
 p.goto('http://127.0.0.1:35183/play.html?camp&debug&living&region&traverse&mastery&notouch&'+backend+('&gateQA&frontierQA&hunt&huntQA&prepareHud' if shared else ''),timeout=240000)
 p.wait_for_function("window.__game?.bootMs>0&&__game.camp.routes&&__game.camp.walker.traversal",timeout=300000)
 p.evaluate("()=>{const g=__game;g.choice.cls='medic';g.camp.refresh();g.camp.alpine.set(14,'clear')}")
 p.keyboard.press('Shift');p.wait_for_timeout(2000)
 p.evaluate("""()=>{const g=__game,c=g.audio.ctx,d=c.createMediaStreamDestination();g.audio.master.connect(d);window.audio=[];window.rec=new MediaRecorder(d.stream);rec.ondataavailable=e=>audio.push(e.data);rec.start();window.begin=performance.now();window.samples=[];let last=begin;function step(t){const w=g.camp.walker;samples.push([t-last,w.x,w.y,w.z,w.yaw,w.traversal.mode,w.traversal.stamina,w.first]);last=t;window.raf=requestAnimationFrame(step)}window.raf=requestAnimationFrame(step)}""")
 start=time.monotonic()
 def state():
  return p.evaluate('()=>{const c=__game.camp,w=c.walker;return [w.x,w.z,w.yaw,w.traversal.mode,w.y,w.first,c.routes?.prompt(),c.page]}')
 def mark(tag,shot=False):
  row=[round(time.monotonic()-start,2),tag,*state()]
  if shared:
   info=p.evaluate('()=>{const g=__game.camp.fieldLab.region.gate,a=g.authority;return [g.corrections,a?.x,a?.y,a?.z,a?.mode,g.finds]}')
   row.append(info)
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
  if '--mountain' in sys.argv:
   name=('shared-ridge-' if shared else 'ridge-')+backend+('-probe' if probe else '-final')
   mark('spawn',True)
   turn(math.pi);go(0,83.85,True)
   turn(math.pi/2);go(-33,83.85,True);go(-69,84.33,True);go(-94.6,84.4,True)
   mark('foothills',True)
   keys('w');p.keyboard.press('Space');p.wait_for_timeout(1250);mark('scramble',True)
   assert state()[3]=='climb'
   while state()[0]>-107 and state()[3]=='climb':p.wait_for_timeout(130)
   keys();p.wait_for_timeout(250);mark('ascent',True)
   if state()[3]=='climb':p.keyboard.press('Backslash');p.wait_for_timeout(500)
   go(-115.34,81.1);mark('press',True)
   p.keyboard.press('e');p.wait_for_timeout(1800)
   turn(-1.72);mark('view',True)
   keys('w');p.wait_for_timeout(375);p.keyboard.press('Backslash');p.wait_for_timeout(580);mark('slide',True)
   assert state()[3]=='slide'
   p.wait_for_timeout(1540);keys('s');p.wait_for_timeout(310);keys();mark('brake',True)
   assert state()[3]=='walk'
   p.wait_for_timeout(850)
  else:
   mark('spawn',True)
   go(0,8,True);go(13.8,8);go(13.8,1)
   turn(-math.pi/2);go(31.5,1,True)
   turn(0);go(31.5,-37.4,True)
   turn(-math.pi/2);go(49,-37.4,True);go(52,-40.5)
   go(95,-40,True);mark('bridge',True)
   turn(0);go(95,-52,True)
   turn(-math.pi/2);go(channel(-52),-52);mark('entry',True)
   turn(0);swim(-78);mark('current',True)
   assert state()[3]=='swim'
   swim(-85);p.keyboard.press('Space');p.wait_for_timeout(1400);mark('dive',True)
   assert state()[3]=='dive'
   swim(-92.7);mark('arch',True)
   assert state()[6]
   p.keyboard.press('e');p.wait_for_timeout(1200);mark('cache',True)
   assert p.evaluate("()=>__game.camp.fieldLab.region.gate.finds.arch&&!__game.camp.fieldLab.notes.book.found.includes(12)" if shared else "()=>__game.camp.fieldLab.notes.book.found.includes(12)")
   p.keyboard.press('v');p.wait_for_timeout(800);swim(-103);mark('first',True)
   p.keyboard.press('Space');p.wait_for_timeout(1600);mark('surface',True)
   p.keyboard.press('v');p.wait_for_timeout(750);swim(-129);mark('falls',True)
   swim(-149);mark('grotto',True);swim(-160)
   go(116.4,-164);mark('ledger',True)
   assert state()[6] and 'ledger' in state()[6]
   p.keyboard.press('e');p.wait_for_timeout(1850);mark('read',True);p.wait_for_timeout(2300)
   assert p.evaluate("()=>__game.camp.fieldLab.region.gate.finds.ledger&&!__game.camp.fieldLab.notes.book.found.includes(7)" if shared else "()=>__game.camp.fieldLab.notes.book.found.includes(7)")
   go(120.1,-163.7);mark('chamber',True)
   for i in range(3):
    p.keyboard.press('e');p.wait_for_timeout(1350)
   mark('bell',True)
   assert p.evaluate("()=>__game.camp.fieldLab.region.gate.finds.chime&&!__game.camp.fieldLab.notes.book.found.includes(29)" if shared else "()=>__game.camp.fieldLab.notes.book.found.includes(29)")
   turn(math.pi);go(117,-159);swim(-145);mark('exit',True)
   swim(-121);mark('return',True)
   assert state()[3]=='swim'
  if shared:assert p.evaluate('__game.camp.fieldLab.region.gate.corrections===0')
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
   encode(video,out,name,length,failed)
 if failed:raise failed
