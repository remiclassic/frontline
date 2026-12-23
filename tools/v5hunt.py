"""V5 western ridge walk, hunt and report. Only keyboard input moves the player.
Run python -u tools/v5hunt.py gpu [--probe] [--pair] with the local camp lab running.
"""
import base64, json, math, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('output/living-v5');out.mkdir(exist_ok=True,parents=True)
backend='webgl' if 'webgl' in sys.argv else 'gpu'
probe='--probe' in sys.argv
integrated='--mastery' in sys.argv
pair=integrated or '--pair' in sys.argv
name=('hunt-mastery-' if integrated else 'hunt-pair-' if pair else 'hunt-')+backend+('-probe' if probe else '-final')
size={'width':1280,'height':720}
errors=[];events=[];held=set()
if pair:
 import atexit
 room='tmp/ridge-'+str(time.time_ns())+'.json'
 host=subprocess.Popen(['node','--input-type=module','-e','import {serve} from "./server/live/regionLab.mjs";serve("'+room+'",{hunt:true,vertical:false,frontier:false,mastery:'+str(integrated).lower()+'}).on("listening",()=>console.log("ready"))'],stdout=subprocess.PIPE,text=True)
 atexit.register(host.terminate)
 if host.stdout.readline().strip()!='ready':raise RuntimeError('Ridge room failed to start')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--enable-unsafe-webgpu','--autoplay-policy=no-user-gesture-required'])
 ctx=b.new_context(viewport=size,**({} if probe else {'record_video_dir':str(out),'record_video_size':size}))
 def monitor(page):
  def attach(ws):
   if '35184' not in ws.url:return
   def sent(data):
    q=json.loads(data)
    if q.get('t')=='hunt':print('request',q,flush=True)
   ws.on('framesent',sent)
  page.on('websocket',attach)
 p=ctx.new_page();monitor(p)
 p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE',str(e)[:120])))
 p.add_init_script("""localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',autoQuality:false,dynRes:false,toggleSprint:false}))""")
 p.goto('http://127.0.0.1:35183/play.html?camp&debug&living&region&hunt&notouch&'+backend+('&gateQA&huntQA&frontierQA&traverse&mastery&prepareHud' if integrated else '&gateQA&huntQA' if pair else ''),timeout=240000)
 p.wait_for_function("window.__game?.bootMs>0&&__game.camp.hunt&&__game.camp.fieldLab?.region",timeout=300000)
 p.evaluate("()=>{const g=__game;g.choice.cls='medic';g.camp.refresh();g.camp.alpine.set(14,'clear')}")
 p.keyboard.press('Shift');p.wait_for_timeout(2000)
 if pair:p.wait_for_function('__game.camp.hunt.state',timeout=22000)
 p.evaluate("""()=>{const g=__game,c=g.audio.ctx,d=c.createMediaStreamDestination();g.audio.master.connect(d);window.audio=[];window.rec=new MediaRecorder(d.stream);rec.ondataavailable=e=>audio.push(e.data);rec.start();window.begin=performance.now();window.samples=[];let last=begin;function step(t){const w=g.camp.walker;samples.push([t-last,w.x,w.y,w.z,w.yaw,g.camp.hunt.state?.stage,g.camp.hunt.state?.hp,w.first]);last=t;window.raf=requestAnimationFrame(step)}window.raf=requestAnimationFrame(step)}""")
 start=time.monotonic()
 def state():
  return p.evaluate('()=>{const c=__game.camp,w=c.walker;return [w.x,w.z,w.yaw,c.hunt.state?.stage,w.y,w.first,c.hunt.prompt(),c.page,c.hunt.state?.hp,w.pitch]}')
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
  for _ in range(16):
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
   if abs(side)>max(.22,min(.42*dist,.52 if pair else .95)):inputs.append('d' if side>0 else 'a')
   if abs(fwd)>max(.22,min(.42*dist,.95)):inputs.append('w' if fwd>0 else 's')
   if sprint and dist>2.2 and 'w' in inputs:inputs.append('Shift')
   keys(*inputs);p.wait_for_timeout(48 if dist>1.3 else 24)
  keys();p.wait_for_timeout(175);mark('waypoint')

 def press(k='e',ms=730):
  p.keyboard.press(k,delay=85);p.wait_for_timeout(ms)
 def stage(n):
  if pair and n in (1,2,4):
   for _ in range(9):
    if state()[3]>=n:break
    p.wait_for_timeout(550)
    if state()[3]<n:press()
  p.wait_for_function('()=>__game.camp.hunt.state.stage==='+str(n),timeout=4300)
 def aim(pitch):
  for i in range(10):
   diff=pitch-state()[9]
   if abs(diff)<.025:break
   keys('ArrowUp' if diff>0 else 'ArrowDown');p.wait_for_timeout(max(12,min(160,int(550*abs(diff)))));keys();p.wait_for_timeout(120)
 def approach():
  turn(math.pi);go(0,75.55,not pair,.30)
  turn(math.pi/2);go(-79,75.65,not pair)
  go(-89.4,78.15);p.wait_for_timeout(1750 if pair else 920)
 def strike():
  turn(math.pi/2)
  aim(.3)
  go(-114.4,79.3)
  if pair:p.wait_for_timeout(650)
  mark('den',True)
  if not state()[5]:press('v')
  aim(.31)
  for i in range(24):
   if state()[3]>=3:break
   if 'Wounded' in (state()[6] or ''):
    go(-101.7,79.5);p.wait_for_timeout(900);press();go(-114.4,79.3)
   press('e',530)
   if i in (1,5,9):mark('strike'+str(i),True)
  stage(3);mark('fallen',True)
 def switch(page):
  global p
  keys();p=page;p.bring_to_front();p.wait_for_timeout(650)
 def companion():
  global p
  main=p
  q=b.new_page(viewport=dict(width=880,height=495))
  monitor(q)
  q.on('pageerror',lambda e:errors.append('Companion '+str(e)))
  q.add_init_script("""localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',toggleSprint:false}))""")
  q.goto(main.url,timeout=180000)
  q.wait_for_function('window.__game?.bootMs>0&&__game.camp.hunt?.state',timeout=180000)
  switch(q);press('Shift',1550);approach()
  mark('ally-tracks',True)
  press();stage(1)
  go(-90,75.5);go(-99,75.5);go(-101.6,77.5);p.wait_for_timeout(750)
  switch(main)
  return q
 failed=None
 main=p
 try:
  if pair:ally=companion()
  mark('start')
  approach()
  mark('tracks',True)
  if not pair:press()
  stage(1)
  go(-90,75.5);go(-99,75.5);go(-101.8,79.15);p.wait_for_timeout(680)
  press();stage(2);mark('camp',True)
  if pair:
   switch(ally);stage(2);go(-113.8,77.7);p.wait_for_timeout(850)
   for _ in range(3):press()
   mark('companion',True);assert 0<state()[8]<180
   switch(main)
   assert main.evaluate('()=>[...__game.camp.fieldLab.region.gate.peers.values()].some(q=>q.strike>0&&Number.isFinite(q.yaw))')
  strike()
  if pair:
   ally.wait_for_function('__game.camp.hunt.state.stage===3',timeout=4000)
   assert not p.evaluate('()=>__game.camp.fieldLab.notes.book.frontierHunt')
   ally.close()
  if state()[5]:press('v')
  aim(-.15);turn(-math.pi/2)
  go(-101,75.6,not pair);go(-80,75.6,not pair)
  go(-73,75.6);go(0,75.6,not pair)
  turn(0);go(0,27,not pair);p.wait_for_timeout(800)
  mark('return',True);press();stage(4);mark('report',True)
  if not pair:assert p.evaluate('()=>__game.camp.fieldLab.notes.book.frontierHunt===4')
  else:
   assert not p.evaluate('()=>__game.camp.fieldLab.notes.book.frontierHunt')
   roomstate=json.loads(Path(room+('.mastery' if integrated else '.hunt')).read_text())
   assert roomstate['expedition']['stage']==4 and not roomstate['grants']
   assert len(roomstate['expedition']['seats'])==2
 except Exception as e:
  failed=e;keys();mark('stop',True);print(e);switch(main)
 finally:
  keys();p.wait_for_timeout(1000)
  data=p.evaluate("""async()=>{cancelAnimationFrame(raf);const end=performance.now();await new Promise(r=>{rec.onstop=r;rec.stop()});const f=new FileReader();const a=await new Promise(r=>{f.onload=()=>r(f.result);f.readAsDataURL(new Blob(audio))});return {a,begin,end,samples,backend:__game.gr.backend,book:__game.camp.fieldLab.notes.book}}""")
  (out/(name+'.weba')).write_bytes(base64.b64decode(data.pop('a').split(',')[1]))
  data.update(events=events,errors=errors,success=failed is None)
  if pair:
   saved=json.loads(Path(room+('.mastery' if integrated else '.hunt')).read_text())
   data['authority']={'stage':saved.get('expedition',{}).get('stage'),'grants':saved['grants'],
       'connections':len(saved['seats']),'actions':[q['seq'] for q in saved['seats']]}
   print('room summary',data['authority'])
  (out/(name+'.json')).write_text(json.dumps(data))
  ctx.close();video=p.video.path() if not probe else None
  b.close()
  if video:
   length=(data['end']-data['begin'])/1000
   duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',video]))
   trim=max(0,next((e[0] for e in events if e[1]=='start'),0)-1) if pair else 0
   subprocess.check_call(['ffmpeg','-loglevel','error','-y','-ss',str(max(0,duration-length-.2+trim)),'-i',video,'-ss',str(trim),'-i',out/(name+'.weba'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart','-shortest',out/(name+('-partial' if failed else '')+'.mp4')])
 if failed:raise failed
