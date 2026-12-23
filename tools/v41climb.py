"""Real Warcamp controls. Diagnostic access is read-only after character and weather setup."""
import sys,json,time,base64
from v41capture import encode
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('output/living-v41')
out.mkdir(exist_ok=True)
mode=sys.argv[1] if len(sys.argv)>1 else 'flight'
shared=mode=='expedition'
if shared:
 import subprocess,atexit
 host=subprocess.Popen(['node','--input-type=module','-e','import {serve} from "./server/live/regionLab.mjs";serve("tmp/flight-"+Date.now()+".json",{mastery:true})'])
 atexit.register(host.terminate)
record=mode in ['flight','side','first']
pad=mode=='pad'
touch=mode=='touch'
size=dict(width=1280,height=720)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-webgpu','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows'])
 p=b.new_page(viewport=size,has_touch=touch,is_mobile=touch,**(dict(record_video_dir='tmp/v4videos',record_video_size=size) if record else {}))
 p.on('pageerror',lambda e:print('ERROR',str(e)[:180]))
 p.add_init_script("""localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',dynRes:false,autoQuality:false}));""")
 if pad:p.add_init_script('''window.pad32={connected:true,mapping:"standard",axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
 Object.defineProperty(navigator,'getGamepads',{value:()=>[pad32]})''')
 p.goto('http://127.0.0.1:35183/play.html?camp&debug&living&region&traverse&mastery&'+('webgl' if mode=='webgl' else 'gpu')+('&gateQA&frontierQA&hunt&huntQA&prepareHud' if shared else '')+'&'+('touch' if touch else 'notouch'),timeout=180000)
 p.wait_for_function('window.__game?.bootMs>0&&__game.camp.fieldLab?.region&&__game.camp.routes',timeout=180000)
 p.evaluate("()=>{__game.choice.cls='medic';__game.camp.refresh();__game.camp.alpine.set(14,'clear')}")
 key=p.keyboard
 pause=p.wait_for_timeout
 cd=p.context.new_cdp_session(p)
 if not touch:key.press('Shift')
 pause(2600)
 if p.evaluate('()=>!!__game.camp.page'):key.press('Escape');pause(600)
 failed=True
 if record:
  p.evaluate('''()=>{const g=__game,d=g.audio.ctx.createMediaStreamDestination();g.audio.master.connect(d);
   window.audio=[];window.rec=new MediaRecorder(d.stream);rec.ondataavailable=e=>audio.push(e.data);rec.start()}''')
 begin=time.monotonic()
 p.evaluate("""()=>{const w=__game.camp.walker,t=w.traversal,start=performance.now();window.frames4=[]
 window.state4=()=>[performance.now()-start,w.x,w.y,w.z,w.yaw,w.pitch,t.mode,t.stamina,t.hint,w.first,w.velY,__game.camp.page,t.progress,t.lift,t.bank].map(n=>typeof n==='number'?+n.toFixed(3):n)
 function log(){frames4.push(state4());requestAnimationFrame(log)}log()}""")
 def show(tag):
  print(tag,p.evaluate('state4()'),flush=True)
  if shared:print('authority',p.evaluate('()=>{const g=__game.camp.fieldLab.region.gate;return [g.corrections,g.authority]}'),flush=True)
  if not record or tag in ('spawn','bank','rising','hang','top','glide','flight','high','step','side','failure','land'):
   p.screenshot(path=str(out/(mode+'-'+tag+'.jpg')),quality=93)
 def wait(expr,timeout=6000):
  p.wait_for_function('()=>{const w=__game.camp.walker,t=w.traversal;return '+expr+'}',timeout=timeout)
 def event(kind,x=0,y=0):
  cd.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[] if kind=='End' else [dict(x=x,y=y)]))
 def press(k):
  if pad:
   for value in (True,False):
    p.evaluate('([n,v])=>pad32.buttons[n]={pressed:v,value:+v}',[dict(Space=0,v=1,e=3)[k],value]);pause(90)
  elif touch:p.locator('[data-camp='+dict(Space='jump',v='view',e='interact' if p.locator('#wc-use:visible').count() else 'action')[k]+']:visible').first.tap(timeout=2500)
  else:key.press(k)
 def move(k,on=True):
  if pad:
   axis,v={'w':(1,-1),'s':(1,1),'a':(0,-1),'d':(0,1),'ArrowLeft':(2,-.76),'ArrowRight':(2,.76)}[k]
   p.evaluate('([i,v])=>pad32.axes[i]=v',[axis,v if on else 0])
  elif touch:
   if not on:return event('End')
   box=p.locator('#wc-stick').bounding_box()
   x=box['x']+box['width']/2;y=box['y']+box['height']/2
   event('Start',x,y);event('Move',x+dict(a=-39,d=39).get(k,0),y+dict(w=-39,s=39).get(k,0))
  else:(key.down if on else key.up)(k)
 def until(k,expr,timeout=7500):
  move(k)
  try:wait(expr,timeout)
  finally:move(k,False)
  pause(330)
 def turn(target):
  if touch:
   gain=.005
   for _ in range(6):
    yaw=p.evaluate('state4()[4]');err=target-yaw
    if abs(err)<.029:return
    dx=max(-380,min(380,-err/gain))
    x=1000 if dx<0 else 590
    event('Start',x,285);event('Move',x+dx,285);event('End');pause(270)
    delta=p.evaluate('state4()[4]')-yaw
    if delta:gain=abs(delta/dx)
   return
  if target>p.evaluate('state4()[4]'):until('ArrowLeft','w.yaw>'+str(target-.017))
  else:until('ArrowRight','w.yaw<'+str(target+.017))
 try:
  show('spawn')
  until('s','w.z>=83.75',27000)
  show('approach')
  until('a','w.x<=-3.86')
  turn(3.14159)
  until('w','w.z>=89.23')
  if mode=='first':press('v');pause(500)
  show('wall')
  press('Space');wait("t.mode==='mantle'||t.mode==='hang'",1800)
  if p.evaluate("state4()[6]==='hang'"):press('Space')
  pause(170);show('step')
  wait('w.isGrounded&&w.y>16.3')
  until('w','w.z>=91.45')
  show('upper')
  press('Space');pause(340)
  until('w','w.y>=20.12')
  show('high')
  if mode=='side':
   turn(4.32);show('side');pause(800);turn(3.14159)
  until('w',"t.mode==='hang'")
  show('hang')
  press('Space')
  wait('w.isGrounded&&w.y>22')
  until('w','w.z>=93.35')
  press('e')
  pause(700);show('top')
  if shared:assert p.evaluate('__game.camp.fieldLab.region.gate.finds.cairn')
  turn(0)
  pause(900)
  if touch:press('Space');pause(80);move('w')
  else:move('w');pause(100);press('Space')
  wait("t.hint.includes('Open Ironwing')",3000)
  if touch:move('w',False)
  press('Space');wait("t.mode==='glide'",1500)
  if touch:move('w')
  if mode=='flight':
   key.down('ArrowDown');pause(185);key.up('ArrowDown');pause(500)
  else:pause(690)
  show('glide')
  wait('t.lift>2.3',1800)
  show('rising')
  if mode=='flight':
   key.down('d');pause(270);show('bank');key.up('d');key.down('a');pause(250);key.up('a')
   assert p.evaluate('frames4.some(q=>Math.abs(q[14])>.12)')
  else:pause(590)
  if mode=='flight':key.down('ArrowUp');pause(185);key.up('ArrowUp');press('v');pause(650);show('flight');pause(650);press('v')
  assert p.evaluate('frames4.some(q=>q[6]==="glide"&&q[10]>1)')
  wait("t.mode!=='glide'",24000)
  move('w',False);wait('w.isGrounded',4000);pause(950);show('land')
  assert p.evaluate("frames4.filter(q=>q[6]==='glide').length>10")
  if shared:
   assert p.evaluate('()=>{const g=__game.camp.fieldLab.region.gate,w=__game.camp.walker;return !g.corrections&&g.authority.mode==="walk"&&Math.hypot(w.x-g.authority.x,w.z-g.authority.z)<1}')
  failed=False
 except Exception:
  show('failure');raise
 finally:
  elapsed=time.monotonic()-begin
  rows=p.evaluate('frames4')
  (out/(mode+'-path.json')).write_text(json.dumps(rows))
  if record:
   data=p.evaluate("""async()=>{await new Promise(r=>{rec.onstop=r;rec.stop()});const f=new FileReader();return await new Promise(r=>{f.onload=()=>r(f.result);f.readAsDataURL(new Blob(audio))})}""")
   (out/(mode+'.weba')).write_bytes(base64.b64decode(data.split(',')[1]))
  p.context.close();b.close()
  if record:encode(p.video.path(),out,mode,elapsed,failed)
