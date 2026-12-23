"""Run with the local development server. Only keyboard and UI inputs move the player."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,sys,base64,subprocess
out=Path('output/living-v3')
out.mkdir(exist_ok=True)
backend=sys.argv[1]
route=sys.argv[2] if len(sys.argv)>2 else 'road'
warm='--warm' in sys.argv
name=route+'-'+backend+('-warm' if warm else '')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--disk-cache-size=1000000','--media-cache-size=1000000','--disable-gpu-shader-disk-cache','--enable-unsafe-webgpu','--autoplay-policy=no-user-gesture-required'])
 size={'width':1280,'height':720}
 if route=='watch' or (warm and backend=='gpu'):size={'width':960,'height':540}
 record=backend!='webgl'
 ctx=b.new_context(viewport=size,**({'record_video_dir':str(out),'record_video_size':size} if record else {}))
 p=ctx.new_page()
 p.on('pageerror',lambda e:print('ERROR',e))
 p.add_init_script("""localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',autoQuality:false,dynRes:false}));window.tasks=[];new PerformanceObserver(l=>tasks.push(...l.getEntries().map(e=>[e.startTime,e.duration,e.scripts?.map(s=>[s.sourceFunctionName,s.duration,s.sourceURL])]))).observe({type:'long-animation-frame',buffered:true})""")
 if backend=='webgl':
  p.add_init_script("""window.slow=[];for(const key of ['compileShader','linkProgram','getProgramParameter','getShaderParameter','getUniformLocation','texImage2D','texSubImage2D','bufferData','readPixels','clientWaitSync','finish','getQueryParameter','getParameter']){const cls=WebGL2RenderingContext.prototype,fn=cls[key];if(fn)cls[key]=function(...args){const a=performance.now(),r=fn.apply(this,args),ms=performance.now()-a;if(ms>8)slow.push([a,key,ms]);return r}}""")
 p.goto('http://127.0.0.1:35183/play.html?camp&living&region&debug&notouch&'+('' if warm else 'nowarm&')+backend,timeout=250000)
 p.wait_for_function('window.__game?.camp?.fieldLab?.region&&__game.bootMs>0',timeout=280000)
 p.evaluate("()=>{const g=__game;g.choice.cls='medic';g.camp.refresh();g.camp.alpine.set(14,'clear')}")
 p.keyboard.press('Shift');p.wait_for_timeout(2500)
 p.evaluate("""()=>{const g=__game,c=g.audio.ctx,d=c.createMediaStreamDestination();g.audio.master.connect(d);window.audio=[];window.rec=new MediaRecorder(d.stream);rec.ondataavailable=e=>audio.push(e.data);rec.start();window.samples=[];window.begin=performance.now();let t=begin;function step(now){const w=g.camp.walker;samples.push([now-t,g.frameMs,g.camp.fieldLab.cpu,w.x,w.z,performance.memory?.usedJSHeapSize,g.gr.gpuTiming?g.gr.gpuMs:null]);t=now;window.raf=requestAnimationFrame(step)}window.raf=requestAnimationFrame(step)}""")
 start=time.monotonic()
 def state():
  return p.evaluate('()=>{const w=__game.camp.walker;return [w.x,w.z,w.yaw,__game.camp.finds.prompt(),__game.camp.page]}')
 def shot(n):
  print(n,round(time.monotonic()-start,1),state())
  if record:p.screenshot(path=str(out/(name+'-'+n+'.jpg')))
 def walk(key,cond,timeout=18000):
  p.keyboard.down(key)
  try:p.wait_for_function('()=>{const w=__game.camp.walker;return '+cond+'}',timeout=timeout)
  finally:p.keyboard.up(key)
  p.wait_for_timeout(350)
 def use(delay=1300):
  print('use',state());p.keyboard.press('e');p.wait_for_timeout(delay)
 def click(id):
  p.locator('[data-camp="'+id+'"]:visible').first.click(timeout=7500);p.wait_for_timeout(950)
 try:
  shot('start')
  if route=='watch':
   walk('w','w.z<8.4');walk('a','w.x< -13.7');walk('w','w.z<1.3');walk('a','w.x< -32.15');shot('lane')
   walk('w','w.z< -49.95');shot('stone');use()
   walk('a','w.x< -34.55');use()
   print('patrol',p.evaluate('()=>__game.camp.fieldLab.region.scouts.map(q=>[q.mode,q.x,q.z])'))
   shot('patrol');walk('w','w.z< -57.8');walk('a','w.x< -37.1');use();shot('ledger')
  if route=='road':
   walk('ArrowLeft','w.yaw>3.115',22000);shot('gate')
   def south(z):
    p.keyboard.down('w')
    t=time.monotonic()
    while time.monotonic()-t<18:
     x,cur,*_=state()
     if cur>=z:break
     for k,go in [('a',x<-.37),('d',x>.37)]:
      (p.keyboard.down if go else p.keyboard.up)(k)
     p.wait_for_timeout(60)
    for k in ['w','a','d']:p.keyboard.up(k)
    p.wait_for_timeout(450)
   south(46.9);shot('herbs');use(2400)
   south(53.3);shot('camp');use()
   if not state()[4]:use()
   click('taste:0');click('taste:1');shot('meal');p.keyboard.press('Escape');p.wait_for_timeout(600)
   if warm and backend=='gpu':
    south(56.7);walk('ArrowUp','w.pitch>.045',3500);shot('tow-view')
   south(60.4);shot('cart');use(2400)
   south(67);shot('frame')
   for i in range(4):use(1950)
   shot('lift')
   if warm and backend=='gpu':walk('ArrowDown','w.pitch<-.15',3500)
   south(77);shot('cairn');use(2000);shot('relic')
 except Exception as e:
  print(e);shot('stop')
 p.wait_for_timeout(900)
 print('book',p.evaluate('()=>__game.camp.fieldLab.notes.book'))
 data=p.evaluate("""async()=>{cancelAnimationFrame(raf);const end=performance.now();await new Promise(r=>{rec.onstop=r;rec.stop()});const f=new FileReader();const a=await new Promise(r=>{f.onload=()=>r(f.result);f.readAsDataURL(new Blob(audio))});return {a,begin,end,samples,backend:__game.gr.backend,slow:window.slow??[],tasks:tasks.filter(q=>q[0]>=begin),resources:performance.getEntriesByType('resource').filter(e=>e.startTime>=begin).map(e=>[e.name,e.duration,e.transferSize])}}""")
 (out/(name+'.weba')).write_bytes(base64.b64decode(data.pop('a').split(',')[1]))
 (out/(name+'.json')).write_text(json.dumps(data))
 if not record:ctx.close();b.close();sys.exit(0)
 video=p.video.path();ctx.close();b.close()
 length=(data['end']-data['begin'])/1000
 duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',video]))
 print(video,duration,length)
 subprocess.check_call(['ffmpeg','-loglevel','error','-y','-ss',str(max(0,duration-length-.18)),'-i',video,'-i',out/(name+'.weba'),'-c:v','libx264','-preset','veryfast','-crf','26','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart','-shortest',out/(name+'.mp4')])
