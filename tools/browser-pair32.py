"""Two local Chrome tabs, normal Warcamp controls. No Node host or live accounts."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json,uuid,time,subprocess
out=Path('output/living-v32')
out.mkdir(parents=True,exist_ok=True)
backend=sys.argv[1] if len(sys.argv)>1 else 'webgl'
assert backend in ('webgl','gpu')
room=uuid.uuid4().hex
name='browser-pair-'+backend+'-'+room[:6]
url='http://127.0.0.1:35183/play.html?camp&debug&living&region&gateQA&notouch&browserHostQA='+room+'&'+backend
gate='__game.camp.fieldLab.region.gate'
errors=[]
start=time.monotonic()
events=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-webgpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
 size={'width':960,'height':540}
 record='--video' in sys.argv
 ctx=b.new_context(viewport=size,**({'record_video_dir':str(out),'record_video_size':size} if record else {}))
 ctx.add_init_script("localStorage.setItem('frontline.warcamp.arrival.v1','1')")
 def client():
  p=ctx.new_page()
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:print(m.text[:200],flush=True) if m.type=='error' else None)
  p.goto(url,timeout=200000)
  p.wait_for_function('window.__game?.camp?.fieldLab?.region?.gate?.revision>=0&&__game.bootMs>0',timeout=300000)
  p.keyboard.press('Shift')
  return p
 def wait(p,expr):
  p.wait_for_function('()=>{const g='+gate+';return '+expr+'}',timeout=45000)
 def log(tag,*pages):
  row=[tag,round(time.monotonic()-start,2)]
  for p in pages:
   row.append(p.evaluate("""()=>{const g="""+gate+""";return {epoch:g.epoch,leader:!!g.ws.host,rtc:g.ws.link?.readyState,clients:g.peers.size,position:__game.camp.walker.z,backend:__game.gr.backend,bytes:g.bytes,grants:JSON.parse(localStorage.getItem(g.ws.key)).grants.length,objects:[...g.sites].filter(([id,q])=>q.revision).map(([id,q])=>[id,q.revision,q.state])}}"""))
  events.append(row);print(row,flush=True)
  (out/(name+'.json')).write_text(json.dumps(dict(events=events,errors=errors),indent=2))
  assert all(q['grants']==0 for q in row[2:])
  return row
 def walk(p,z):
  p.bring_to_front()
  north=z<27
  key='w' if north else 's'
  p.wait_for_timeout(450)
  for attempt in range(4):
   p.keyboard.down(key)
   try:
    p.wait_for_function('(z)=>__game.camp.walker.z'+('<' if north else '>')+'z',arg=z,timeout=8500)
    break
   except Exception:
    log('input retry',p)
    if attempt==3:raise
   finally:p.keyboard.up(key)
   p.wait_for_timeout(500)
  p.wait_for_timeout(1800)
  log('arrived',p)
  wait(p,'!!g.prompt()')
 def use(p,key,rev):
  p.bring_to_front()
  p.keyboard.press('e')
  wait(p,"g.sites.get('"+key+"')?.revision==="+str(rev))
  p.wait_for_timeout(600)
 try:
  a=client();walk(a,25.1);use(a,'gate',1);log('gate',a)
  c=client()
  wait(c,"g.ws.link?.readyState==='open'&&g.revision===1")
  wait(a,"g.ws.link?.readyState==='open'")
  log('late join',a,c)
  demo=time.monotonic()
  walk(c,25.1);use(c,'gate',2);wait(a,'g.revision===2')
  log('guest ring',a,c)
  c.screenshot(path=str(out/(name+'-gate.jpg')))
  walk(a,47.6);walk(c,47.6)
  a.keyboard.press('e');c.keyboard.press('e')
  for p in [a,c]:wait(p,"g.sites.get('site0')?.state==='spent'")
  row=log('contested harvest',a,c)
  assert row[2]['objects']==row[3]['objects'] and ['site0',1,'spent'] in row[2]['objects']
  walk(c,53.6);use(c,'site1',1)
  walk(c,60.7);use(c,'site2',1)
  walk(c,67.6)
  for stage in (1,2,3):use(c,'site3',stage)
  wait(a,"g.sites.get('site3')?.revision===3")
  pre=log('repair',a,c)
  assert pre[2]['objects']==pre[3]['objects']
  c.screenshot(path=str(out/(name+'-repair.jpg')))
  a.close()
  wait(c,'!!g.ws.host&&g.epoch===2')
  post=log('guest now hosting',c)
  assert pre[2]['objects']==post[2]['objects']
  walk(c,77.6);use(c,'site4',1);log('continued after migration',c)
  c.screenshot(path=str(out/(name+'-memorial.jpg')))
  duration=time.monotonic()-demo
  video=c.video.path() if record else None
  c.close()
  r=client();wait(r,'g.epoch===3')
  restored=log('fresh client after all tabs closed',r)
  assert restored[2]['objects']==events[-2][2]['objects']
 finally:
  ctx.close();b.close()
 if video:
  seconds=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',video]))
  subprocess.check_call(['ffmpeg','-loglevel','error','-ss',str(max(0,seconds-duration-.35)),'-i',video,'-c:v','libx264','-crf','22','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',out/(name+'.mp4')])
