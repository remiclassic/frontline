"""Long Warcamp walk. Playwright touch emulation or keyboard. Time is real elapsed."""
import time,sys,json,atexit,shutil,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
touch='touch' in sys.argv
pad='pad' in sys.argv
target=int(sys.argv[1])*60
frontier='frontier' in sys.argv
out=Path('output/living-v5/endurance' if frontier else 'output/living-v33' if 'v33' in sys.argv else 'output/living-v32')
out.mkdir(exist_ok=True,parents=True)
mode='touch' if touch else 'pad' if pad else 'desktop'
stone='stone' in sys.argv
if stone:mode+='-stone'
if frontier or 'v33' in sys.argv:mode+='-'+str(target//60)
if 'stabilize' in sys.argv:mode+='-stable'
guard='frameGuard' in sys.argv
if guard:mode+='-guard'
# One read-only telemetry process for the entire session. Never request a
# power setting or change clock speeds. Sampling does not block page input.
if 'telemetry' in sys.argv and shutil.which('nvidia-smi'):
 metrics_file=(out/(mode+'-gpu.csv')).open('w')
 monitor=subprocess.Popen(['nvidia-smi','--query-gpu=timestamp,name,temperature.gpu,clocks.gr,utilization.gpu,power.draw,memory.used','--format=csv,nounits','-l','30'],stdout=metrics_file)
 @atexit.register
 def close_monitor():
  if monitor.poll() is None:monitor.terminate()
  monitor.wait()
  metrics_file.close()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-webgpu'])
 p=b.new_page(viewport={'width':960,'height':540},is_mobile=touch,has_touch=touch)
 p.on('pageerror',lambda e:print('ERROR',e))
 p.add_init_script("""localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',dynRes:false,autoQuality:false}));window.loss=[]
 if(window.GPUDevice){const request=GPUAdapter.prototype.requestDevice;GPUAdapter.prototype.requestDevice=async function(...args){const d=await request.apply(this,args);d.lost.then(e=>loss.push(e.message));return d}}""")
 if pad:
  p.add_init_script('''window.pad32={connected:true,mapping:"standard",axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
   Object.defineProperty(navigator,'getGamepads',{value:()=>[pad32]})''')
 def press(*buttons):
  for val in (True,False):
   p.evaluate('([buttons,val])=>buttons.forEach(i=>pad32.buttons[i]={pressed:val,value:+val})',[buttons,val]);p.wait_for_timeout(250)
 p.goto('http://127.0.0.1:35183/play.html?camp&debug&gpu&living&region&'+('prepareHud&' if 'prepareHud' in sys.argv else '')+('frameGuard&' if guard else '')+('traverse&mastery&frontier&' if frontier else '')+('touch' if touch else 'notouch'),timeout=160000)
 p.wait_for_function('window.__game?.bootMs>0&&__game.camp.fieldLab?.region',timeout=180000)
 if frontier:p.wait_for_function('()=>{const c=__game.camp;return c.routes&&c.tin&&c.hunt&&c.ledger&&c.walker.traversal.mastery}',timeout=10000)
 cd=p.context.new_cdp_session(p)
 p.evaluate("()=>{__game.choice.cls='medic';__game.camp.refresh();__game.camp.alpine.set(14,'clear')}")
 if not touch:p.keyboard.press('Shift')
 p.wait_for_timeout(2500)
 start=time.monotonic()
 p.evaluate("""()=>{const g=__game,f=g.camp.fieldLab,r=f.region,w=g.camp.walker
 const tick=g.camp.tick;let updates=[],previous=performance.now()
 g.camp.tick=function(...args){const n=performance.now();updates.push(n-previous);previous=n;return tick.apply(this,args)}
 window.log32=[];let t=performance.now(),u=t,a=[],total=0,initial=t,submitted=g.submissions,last=t,draws=[],render=0,cpu=0
 function step(){
 const n=performance.now(),d=n-t;t=n;a.push(d);total+=d
 if(submitted!==g.submissions){draws.push(n-last);last=n;submitted=g.submissions}
 render+=g.renderMs;cpu+=g.frameMs
 if(n-u>=10000){
  draws.sort((a,b)=>a-b);updates.sort((a,b)=>a-b)
  const m=g.gr.renderer.info.memory
  a.sort((a,b)=>a-b)
  log32.push({updates:updates.length,updateWorst:updates[updates.length-1],updateStalls:updates.filter(d=>d>100).length,draws:draws.length,draw95:draws[Math.floor(draws.length*.95)],drawWorst:draws[draws.length-1],drawStalls:draws.filter(d=>d>100).length,weather:g.wx,hidden:document.hidden,render:render/a.length,cpu:cpu/a.length,seconds:n/1000,elapsed:(n-initial)/1000,sceneRoots:g.gr.scene.children.length,mode:w.traversal?.mode,stamina:w.traversal?.stamina,networkBytes:r.gate?.bytes??0,frames:a.length,mean:total/a.length,p95:a[Math.floor(a.length*.95)],p99:a[Math.floor(a.length*.99)],worst:a[a.length-1],stalls:a.filter(x=>x>100).length,heap:performance.memory.usedJSHeapSize,geometries:m.geometries,textures:m.textures,textureBytes:m.texturesSize,attributeBytes:m.attributesSize+m.indexAttributesSize,totalBytes:m.total,programs:m.programs,colliders:g.col.all.length,sites:r.nearby.size,actors:g.gr.scene.children.filter(o=>o.userData.celActor).length,loose:f.loose.length,cargo:f.cargo.length,flying:+!!f.flying,items:f.items.length,simulation:f.cpu,x:w.x,z:w.z})
  u=n;a=[];updates=[];draws=[];render=cpu=total=0
 }
 requestAnimationFrame(step)}step()}""")
 def state():return p.evaluate('()=>{const c=__game.camp,w=c.walker;return [w.x,w.z,w.first,c.finds.prompt(),c.page]}')
 def snap(name):p.screenshot(path=str(out/(mode+'-'+name+'.jpg')))
 def button(id):
  loc=p.locator('[data-camp="'+id+'"]:visible').first
  if touch:loc.tap(timeout=4000)
  else:loc.click(timeout=4000)
  p.wait_for_timeout(600)
 def use(delay=1600):
  print('use',state(),flush=True)
  if pad:press(3)
  elif touch:button('interact' if p.locator('#wc-use:visible').count() else 'action')
  else:p.keyboard.press('e')
  p.wait_for_timeout(delay)
 def walk(z,axis='z',retry=0):
  idx=0 if axis=='x' else 1
  inc=state()[idx]<z
  if pad:p.evaluate('([idx,dy])=>pad32.axes[idx]=dy',[idx,1 if inc else -1])
  elif touch:
   box=p.locator('#wc-stick').bounding_box()
   def move(kind,dy=0):
    cd.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[] if kind=='touchEnd' else [dict(x=box['x']+box['width']/2+(dy if idx==0 else 0),y=box['y']+box['height']/2+(dy if idx==1 else 0))]))
   move('touchStart');move('touchMove',39 if inc else -39)
  else:
   key=('s' if inc else 'w') if idx else ('d' if inc else 'a')
   p.keyboard.down(key)
  try:p.wait_for_function('(z)=>__game.camp.walker.'+axis+('>=' if inc else '<=')+'z',arg=z+(-.55 if inc else .55) if guard else z,timeout=35000,polling=16 if guard else 'raf')
  finally:
   if pad:p.evaluate('(idx)=>pad32.axes[idx]=0',idx)
   elif touch:move('touchEnd')
   else:p.keyboard.up(key)
  p.wait_for_timeout(350)
  if abs(state()[idx]-z)>1.3:
   if guard and retry<3:
    print('correcting travel with keyboard',state()[idx],z)
    return walk(z,axis,retry+1)
   raise RuntimeError(str(state()))
 stats=[]
 milestones=set()
 def report():
  metrics={q['name']:q['value'] for q in cd.send('Performance.getMetrics')['metrics'] if q['name'] in ['JSEventListeners','Nodes','Documents','JSHeapUsedSize']}
  stats.append([time.monotonic()-start,metrics])
  d=p.evaluate('()=>({log32,loss,book:__game.camp.fieldLab.notes.book,backend:__game.gr.backend})')
  d.update(frontier=frontier,prepareHud='prepareHud' in sys.argv,metrics=stats,elapsed=time.monotonic()-start)
  path=out/(mode+'-endurance.json')
  fresh=path.with_suffix('.partial')
  fresh.write_text(json.dumps(d));fresh.replace(path)
  if frontier:
   for minutes in (60,120,180):
    if d['elapsed']>=minutes*60 and minutes not in milestones:
     (out/(mode+'-at-'+str(minutes)+'.json')).write_text(json.dumps(d));milestones.add(minutes)
  print(round(d['elapsed']),state(),metrics,flush=True)
 cd.send('Performance.enable')
 try:
  print('start',state());snap('start')
  if pad:
   press(10,11);print('view',state());snap('view');press(10,11)
  elif touch:
   button('view');print('view',state());snap('view');button('view')
  if stone:
   walk(8.4);walk(-13.7,'x');walk(1.3);walk(-32.15,'x');walk(-49.95)
   snap('pick');use(450)
   assert p.evaluate('()=>__game.camp.fieldLab.carrying')
   walk(-34.55,'x');snap('carry');use(1200);snap('thrown')
   assert not p.evaluate('()=>__game.camp.fieldLab.carrying')
   print('patrol',p.evaluate('()=>__game.camp.fieldLab.region.scouts.map(q=>q.mode)'))
   sys.exit(0)
  walk(47.3);snap('herbs');use(2250)
  walk(53.4);use()
  if not state()[4]:use()
  button('taste:0');button('taste:1');snap('meal')
  if touch:
   print(p.locator('[data-camp]:visible').evaluate_all("els=>els.map(x=>x.dataset.camp)"))
   for _ in range(3):
    if not state()[4]:break
    p.locator('[data-camp="back"]:visible').last.tap(timeout=5000)
    p.wait_for_timeout(850)
   assert not state()[4],state()
  else:p.keyboard.press('Escape')
  p.wait_for_timeout(800)
  walk(60.6);use(2100)
  walk(67);snap('machine')
  for i in range(4):use(1800)
  snap('lift');walk(77.4);use()
  walk(87.3);report()
  k=0
  while time.monotonic()-start<target:
   hour,weather=[(14,'clear'),(22,'rain'),(6,'clear')][k%3]
   p.evaluate('([h,w])=>__game.camp.alpine.set(h,w)',[hour,weather])
   walk(28);walk(47.4);use(900);walk(87.3);k+=1;report()
 except Exception:
  snap('stop');raise
 finally:
  report();b.close()

