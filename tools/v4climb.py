"""Real Warcamp controls. Diagnostic access is read-only after character and weather setup."""
import sys,subprocess,json,time
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('output/living-v4')
out.mkdir(exist_ok=True)
mode=sys.argv[1] if len(sys.argv)>1 else 'flight'
record=mode in ['flight','side','first','paired']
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
 p.goto('http://127.0.0.1:35183/play.html?camp&debug&living&region&traverse&'+('webgl' if mode=='webgl' else 'gpu')+'&'+('touch' if touch else 'notouch')+('&gateQA&verticalQA' if mode=='paired' else ''),timeout=180000)
 p.wait_for_function('window.__game?.bootMs>0&&__game.camp.fieldLab?.region&&__game.camp.routes',timeout=180000)
 p.evaluate("()=>{__game.choice.cls='medic';__game.camp.refresh();__game.camp.alpine.set(14,'clear')}")
 key=p.keyboard
 pause=p.wait_for_timeout
 cd=p.context.new_cdp_session(p)
 if not touch:key.press('Shift')
 pause(2600)
 if p.evaluate('()=>!!__game.camp.page'):key.press('Escape');pause(600)
 begin=time.monotonic()
 p.evaluate("""()=>{const w=__game.camp.walker,t=w.traversal,start=performance.now();window.frames4=[]
 window.state4=()=>[performance.now()-start,w.x,w.y,w.z,w.yaw,w.pitch,t.mode,t.stamina,t.hint,w.first,w.velY,__game.camp.page,t.progress].map(n=>typeof n==='number'?+n.toFixed(3):n)
 function log(){frames4.push(state4());requestAnimationFrame(log)}log()}""")
 def show(tag):
  print(tag,p.evaluate('state4()'),flush=True)
  if not record or tag in ('hang','top','glide','flight','high','step','side','failure','land'):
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
  show('start')
  if mode=='paired':
   runner=p
   p=b.new_page(viewport=size,record_video_dir='tmp/v4videos',record_video_size=size)
   p.add_init_script("localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',dynRes:false,autoQuality:false}))")
   p.goto(runner.url,timeout=180000);p.wait_for_function('window.__game?.camp?.fieldLab?.region?.gate?.authority',timeout=140000)
   p.evaluate("()=>__game.camp.alpine.set(14,'clear')")
   key=p.keyboard;key.press('Shift');pause(2200)
   until('s','w.z>=81.5',27000);until('a','w.x<=-6.8');until('ArrowLeft','w.yaw>3.36');until('ArrowUp','w.pitch>.19');key.press('v');pause(800)
   p.evaluate('''()=>{const gate=__game.camp.fieldLab.region.gate;window.remote=[]
    setInterval(()=>{const q=[...gate.peers.values()][0];if(q)remote.push([performance.now(),q.x,q.z,q.flight])},75)}''')
   observer=p;p=runner;key=p.keyboard;p.bring_to_front();pause(900);begin=time.monotonic()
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
  if mode=='paired':pause(950)
  press('Space')
  wait('w.isGrounded&&w.y>22')
  until('w','w.z>=93.35')
  if mode!='paired':press('e')
  pause(700);show('top')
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
  pause(850)
  if mode=='flight':key.down('ArrowUp');pause(185);key.up('ArrowUp');press('v');pause(650);show('flight');pause(650);press('v')
  wait("t.mode!=='glide'",24000)
  move('w',False);pause(850);show('land')
  assert p.evaluate("frames4.filter(q=>q[6]==='glide').length>10")
 except Exception:
  show('failure');raise
 finally:
  if mode=='paired' and 'observer' in locals():
   poses=observer.evaluate('remote')
   print('observer',set(q[3]['mode'] for q in poses),'corrections',p.evaluate('__game.camp.fieldLab.region.gate.corrections'))
   (out/'observer.json').write_text(json.dumps(poses))
   observer.context.close()
  rows=p.evaluate('frames4')
  (out/(mode+'-path.json')).write_text(json.dumps(rows))
  elapsed=time.monotonic()-begin
  p.context.close();b.close()
  if record:
   if mode=='paired' and 'observer' in locals():
    subprocess.run(['ffmpeg','-loglevel','error','-y','-sseof',str(-elapsed),'-i',str(observer.video.path()),'-c:v','libx264','-crf','19','-pix_fmt','yuv420p',str(out/'observer.mp4')],check=True)
   f=str(p.video.path())
   dur=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
   subprocess.run(['ffmpeg','-loglevel','error','-y','-ss',str(max(0,dur-elapsed-.25)),'-i',f,'-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-movflags','faststart',str(out/(mode+'.mp4'))],check=True)
