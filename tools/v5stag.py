"""V5 Crownpine clockwork stag ride. Only keyboard input moves the player.
Run python -u tools/v5stag.py gpu [--probe] with the local camp lab running.
"""
import base64, json, math, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('output/living-v5');out.mkdir(exist_ok=True,parents=True)
backend='webgl' if 'webgl' in sys.argv else 'gpu'
probe='--probe' in sys.argv
name='stag-'+backend+('-probe' if probe else '-final')
size={'width':1280,'height':720}
errors=[];events=[];held=set()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-webgpu','--autoplay-policy=no-user-gesture-required'])
 ctx=b.new_context(viewport=size,**({} if probe else {'record_video_dir':str(out),'record_video_size':size}))
 p=ctx.new_page()
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("""localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',autoQuality:false,dynRes:false,toggleSprint:false}))""")
 p.goto('http://127.0.0.1:35183/play.html?camp&debug&living&region&traverse&mount&notouch&'+backend,timeout=240000)
 p.wait_for_function("window.__game?.bootMs>0&&__game.camp.tin&&__game.camp.walker.traversal",timeout=300000)
 p.evaluate("()=>{const g=__game;g.choice.cls='medic';g.camp.refresh();g.camp.alpine.set(14,'clear')}")
 p.keyboard.press('Shift');p.wait_for_timeout(2000)
 p.evaluate("""()=>{const g=__game,c=g.audio.ctx,d=c.createMediaStreamDestination();g.audio.master.connect(d);window.audio=[];window.rec=new MediaRecorder(d.stream);rec.ondataavailable=e=>audio.push(e.data);rec.start();window.begin=performance.now();window.samples=[];let last=begin;function step(t){const w=g.camp.walker;samples.push([t-last,w.x,w.y,w.z,w.yaw,w.traversal.mode,g.camp.tin.pace.stamina,w.first,g.camp.tin.pace.gait,g.camp.tin.v.speed]);last=t;window.raf=requestAnimationFrame(step)}window.raf=requestAnimationFrame(step)}""")
 start=time.monotonic()
 def state():
  return p.evaluate('()=>{const c=__game.camp,w=c.walker;return [w.x,w.z,w.yaw,w.traversal.mode,w.y,w.first,c.tin?.prompt(),c.page]}')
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
 failed=None
 def interact(tag):
  p.keyboard.press('e');p.wait_for_timeout(1750);mark(tag,True)
 try:
  mark('spawn',True)
  turn(math.pi-.003)
  go(-.08,41.3);mark('arrival',True)
  assert 'Inspect' in state()[6]
  interact('inspect');interact('repair')
  assert 'Ride' in state()[6]
  p.keyboard.press('q');p.wait_for_timeout(400)
  p.get_by_placeholder('Search Warcamp').fill('Camp discoveries',timeout=3000)
  p.wait_for_timeout(500)
  for action in ['discoveries','keepsakes','tack:n1','tack:d1']:
   p.locator('[data-camp="'+action+'"]:visible').first.click(timeout=3800)
   p.wait_for_timeout(600)
  mark('tack',True)
  p.keyboard.press('q');p.wait_for_timeout(900)
  assert 'Bramble' in state()[6]
  interact('saddle')
  assert p.evaluate('!!__game.camp.walker.ride')
  def ride_to(z,sprint=False):
   deadline=time.monotonic()+6
   while state()[1]<z:
    if time.monotonic()>deadline:raise RuntimeError(('road blocked',state()))
    x=state()[0]
    keys('w',*(['Shift'] if sprint else []),*(['a' if x<0 else 'd'] if abs(x)>.48 else []))
    p.wait_for_timeout(33)
  keys('w');p.wait_for_timeout(520);mark('walk',True)
  ride_to(48);mark('trot',True)
  p.keyboard.press('v');ride_to(55);mark('first',True)
  ride_to(65,True)
  p.keyboard.press('v');ride_to(72,True);mark('sprint',True)
  ride_to(81,True)
  keys();p.wait_for_timeout(620);mark('crest',True)
  keys('a');p.wait_for_timeout(570);mark('side',True)
  keys();p.wait_for_timeout(450)
  turn(0);go(0,44,True,1.2);mark('return',True)
  interact('dismount')
  assert p.evaluate('!__game.camp.walker.ride&&!!__game.camp.fieldLab.notes.book.mount')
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
   subprocess.check_call(['ffmpeg','-loglevel','error','-y','-ss',str(max(0,duration-length-.2)),'-i',video,'-i',out/(name+'.weba'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart','-shortest',out/(name+('-partial' if failed else '')+'.mp4')])
 if failed:raise failed
