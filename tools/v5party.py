"""Real controls. Run from repository root with lab serving port 35183.
party starts its own local dedicated fixture. touch and pad use browser emulation.
"""
import time,os,json,sys,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
mode=sys.argv[1];assert mode in ('party','touch','pad','combined')
out=Path('output/living-v5');out.mkdir(exist_ok=True)
touch=mode=='touch';pad=mode=='pad';party=mode=='party'
host=None
if party:
 host=subprocess.Popen(['node','--input-type=module','-e','import {serve} from "./server/live/regionLab.mjs";serve("tmp/trail-"+Date.now()+".json",{frontier:true,mastery:true})'])
url='http://127.0.0.1:35183/play.html?camp&living&region&debug&prepareHud&gpu&'+('touch' if touch else 'notouch')+('&gateQA&hunt&huntQA&frontierQA&mastery&traverse' if party else '&traverse&mastery&frontier')
size=dict(width=1152,height=648)
base='__game.camp'
gate=base+'.fieldLab.region.gate'
log=[];errors=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-webgpu','--autoplay-policy=no-user-gesture-required','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows'])
  def open_page(video=False):
   p=b.new_page(viewport=size,has_touch=touch,is_mobile=touch,**(dict(record_video_dir='tmp/v5video',record_video_size=size) if video else {}))
   p.on('pageerror',lambda e:errors.append(str(e)[:180]))
   p.add_init_script("""localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',autoQuality:false,dynRes:false}))""")
   if pad:p.add_init_script("""window.pad5={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[pad5]})""")
   p.goto(url,timeout=150000)
   p.wait_for_function('window.__game?.bootMs>0&&__game.camp?.tin&&__game.camp.hunt&&'+(gate+'.stable' if party else base+'.routes&&__game.camp.ledger'),timeout=95000)
   p.evaluate("()=>{__game.choice.cls='medic';__game.camp.refresh();__game.camp.alpine.set(14,'clear')}")
   if not touch:p.keyboard.press('Shift')
   p.wait_for_timeout(2200)
   if p.evaluate('!!__game.camp.page'):p.keyboard.press('Escape');p.wait_for_timeout(600)
   return p
  def walk(q,end):
   if touch:
    r=q.locator('#wc-stick').bounding_box();cd=q.context.new_cdp_session(q)
    def drag(k,d=0):
     cd.send('Input.dispatchTouchEvent',dict(type='touch'+k,touchPoints=[] if k=='End' else [dict(x=r['x']+r['width']/2,y=r['y']+r['height']/2+d)]))
    drag('Start');drag('Move',39)
   elif pad:q.evaluate('pad5.axes[1]=1')
   else:q.keyboard.down('s')
   try:q.wait_for_function('__game.camp.walker.z>'+str(end),timeout=14000)
   finally:
    if touch:drag('End')
    elif pad:q.evaluate('pad5.axes[1]=0')
    else:q.keyboard.up('s')
   q.wait_for_timeout(800)
  def button(view=False):
   if touch:
    control='view' if view else 'interact' if p.locator('#wc-use:visible').count() else 'action'
    p.locator('[data-camp="'+control+'"]:visible').first.tap(timeout=3500)
   elif pad:
    for down in (True,False):
     p.evaluate('([ids,d])=>ids.forEach(i=>pad5.buttons[i]={value:+d,pressed:d})',[[10,11] if view else [3],down]);p.wait_for_timeout(150)
   else:p.keyboard.press('v' if view else 'e')
   p.wait_for_timeout(1200)
  if party:
   q=open_page(True)
   walk(q,36.3);q.keyboard.down('a');q.wait_for_function('__game.camp.walker.x< -3.9');q.keyboard.up('a')
   q.keyboard.down('ArrowLeft');q.wait_for_function('__game.camp.walker.yaw>3.63');q.keyboard.up('ArrowLeft')
   q.keyboard.press('v');q.wait_for_timeout(800)
  p=open_page(party)
  start=time.monotonic()
  def mark(tag):
   row=[tag,round(time.monotonic()-start,2),*p.evaluate('()=>{const c=__game.camp,w=c.walker;return [w.x,w.z,w.first,!!w.ride,c.tin.prompt(),c.page,c.fieldLab.region.gate?.stable?.phase,c.fieldLab.notes.book.mount?.name]}')]
   print(row,flush=True);log.append(row);p.screenshot(path=str(out/(mode+'-'+tag+'.jpg')))
   if party:q.screenshot(path=str(out/('peer-'+tag+'.jpg')))
  try:
   mark('spawn')
   walk(p,41.2);mark('stable')
   button()
   if not party:button()
   mark('fixed');button();mark('ride')
   assert p.evaluate('!!__game.camp.walker.ride')
   if party:
    q.wait_for_function('()=>[...'+gate+'.peers.values()].some(q=>q.actor.mounted)',timeout=5000)
    assert p.evaluate('!__game.camp.fieldLab.notes.book.mount')
   button(True);mark('view');assert p.evaluate('__game.camp.walker.first')
   button(True);walk(p,54);mark('travel')
   button();mark('park');assert not p.evaluate('!!__game.camp.walker.ride')
   if party:assert q.evaluate(gate+'.stable.phase')=='ready'
   if touch:
    p.locator('[data-camp=quick]:visible').first.tap(timeout=4000);p.wait_for_timeout(500)
    p.locator('[data-camp=fieldguide]').first.tap(timeout=3000);p.wait_for_timeout(650);mark('journal')
   assert not errors,errors
  except Exception:
   mark('stop');raise
  finally:
   (out/(mode+'-checks.json')).write_text(json.dumps(dict(log=log,errors=errors)))
   dt=time.monotonic()-start
   for page in ([q,p] if party else [p]):page.context.close()
   b.close()
   if party:
    for page,name in [(p,'rider'),(q,'watcher')]:
     subprocess.run(['ffmpeg','-loglevel','error','-y','-sseof',str(-dt),'-i',str(page.video.path()),'-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p',str(out/('party-'+name+'.mp4'))],check=True)
finally:
 if host:host.terminate();host.wait()
