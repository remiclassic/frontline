from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,time,json
out=Path('output/living-v2');out.mkdir(exist_ok=True)
version=sys.argv[1]
with sync_playwright() as pw:
 for backend in sys.argv[2:]:
  name=version+'-'+backend
  browser=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-webgpu'])
  size={'width':1280,'height':720}
  ctx=browser.new_context(viewport=size,record_video_dir=str(out),record_video_size=size)
  start=time.monotonic()
  page=ctx.new_page()
  page.on('pageerror',lambda e:print('ERROR',e))
  page.add_init_script("""localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',autoQuality:false,dynRes:false}))""")
  page.goto('http://127.0.0.1:35183/play.html?camp&debug&living&nowarm&notouch&'+version+'&'+backend,timeout=170000)
  page.wait_for_function('window.__game?.camp?.finds.living&&__game.bootMs>0',timeout=150000)
  # Place the QA character at the approach before warmup. All recorded movement uses keys.
  page.evaluate("""()=>{const g=__game;g.choice.cls='medic';g.camp.refresh();g.camp.alpine.set(14,'clear');const w=g.camp.walker;if(location.search.includes('garden'))w.teleport(-6.4,14.3,0);else if(location.search.includes('timber'))w.teleport(-36,7,1.57);else w.teleport(-42,-2.55,location.search.includes('echo')?1.15:0);w.pitch=location.search.includes('timber')?-.29:-.19}""")
  page.wait_for_timeout(2500)
  print(name,'START',time.monotonic()-start,page.video.path())
  page.evaluate("""()=>{const g=__game;window.samples=[];let prev=performance.now();function sample(now){samples.push([now-prev,g.frameMs,g.gr.gpuTiming?g.gr.gpuMs:null,g.camp.finds.living.cpu]);prev=now;window.raf=requestAnimationFrame(sample)}window.raf=requestAnimationFrame(sample)}""")
  def walk(z):
   page.keyboard.down('w')
   try: page.wait_for_function('(z)=>__game.camp.walker.z<=z',arg=z,timeout=15000)
   finally: page.keyboard.up('w');print('walk',page.evaluate('()=>__game.camp.walker.z'))
   page.wait_for_timeout(550)
  def use():
   print('Use',page.evaluate('()=>[__game.camp.walker.z,__game.camp.finds.prompt()]'))
   page.keyboard.press('e');page.wait_for_timeout(1100)
  if version=='garden':
   def click(id):
    page.locator('[data-camp="'+id+'"]:visible').first.click(timeout=5000)
    page.wait_for_timeout(1050)
   page.wait_for_timeout(1000);use();page.wait_for_timeout(2800)
   walk(4.92);use()
   print('page',page.evaluate("()=>[__game.camp.page,__game.camp.walker.x,document.querySelector('#wc-panel')?.innerText]"))
   page.screenshot(path=str(out/'hearth.png'))
   click('kitchen');click('taste:0');click('taste:2')
   page.screenshot(path=str(out/'stew.png'))
   click('keepsakes');click('pin:4')
   page.screenshot(path=str(out/'collection.png'))
   print('book',page.evaluate('()=>__game.camp.fieldLab.notes.book'))
   page.wait_for_timeout(1600)
  elif version=='echo':
   page.wait_for_timeout(1200);use();page.wait_for_timeout(1300);use();page.wait_for_timeout(2000)
   print('book',page.evaluate('()=>__game.camp.fieldLab.notes.book'))
  elif version=='timber':
   page.wait_for_timeout(1000);use();page.wait_for_timeout(2800)
   page.screenshot(path=str(out/'timber.png'))
   print('crates',page.evaluate("()=>__game.camp.fieldLab.items.filter(q=>q.tag).map(q=>[q.tag,q.mesh.visible])"))
   page.wait_for_timeout(1600)
  else:
   page.wait_for_timeout(1200);use();walk(-3.15);use();page.wait_for_timeout(2200)
   page.keyboard.press('v');page.wait_for_timeout(900);use();page.wait_for_timeout(1500)
  data=page.evaluate("""()=>{cancelAnimationFrame(raf);return {backend:__game.gr.backend,samples,events:__game.camp.finds.living.log}}""")
  print(name,len(data['samples']),data['backend'],data['events'],time.monotonic()-start)
  (out/(name+'.json')).write_text(json.dumps(data))
  ctx.close();browser.close()
