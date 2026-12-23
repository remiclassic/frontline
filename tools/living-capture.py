from playwright.sync_api import sync_playwright
import sys
out='output/living/'
mobile='touch' in sys.argv
gpu='gpu' in sys.argv
prefix=('touch' if mobile else 'desktop')+('-gpu' if gpu else '-gl')
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',args=['--enable-unsafe-webgpu'])
 size={'width':960,'height':540} if mobile else {'width':1280,'height':720}
 c=b.new_context(viewport=size,has_touch=mobile,is_mobile=mobile,record_video_dir=out,record_video_size=size)
 page=c.new_page()
 page.on('pageerror',lambda e:print('ERROR',e))
 page.add_init_script("""localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',autoQuality:false,dynRes:false}))""")
 page.goto('http://127.0.0.1:35183/play.html?camp&debug&living&nowarm'+('&gpu' if gpu else '&webgl')+('' if mobile else '&notouch'),timeout=180000)
 page.wait_for_function('window.__game?.camp?.finds.living&&__game.bootMs>0',timeout=150000)
 page.evaluate("()=>{const g=__game;g.choice.cls='medic';g.camp.refresh();g.camp.walker.skip();g.camp.alpine.set(14,'clear')}")
 print('ready',page.evaluate('()=>[__game.gr.backend,__game.camp.roaming,!!__game.touch,__game.camp.walker.actor.soldier.cls]'))
 wait=page.wait_for_timeout
 def go(x,z,yaw,pitch=-.28):
  page.evaluate('([x,z,y,p])=>{const w=__game.camp.walker;w.teleport(x,z,y);w.pitch=p}',[x,z,yaw,pitch]);wait(1150)
 def snap(name):
  print(name,page.evaluate("""()=>{const c=__game.camp,l=c.finds.living,w=c.walker;return [w.x,w.z,w.first,c.finds.prompt(),l.log.slice(0,2),l.cpu,l.fire.burning]}"""))
  page.screenshot(path=out+prefix+'-'+name+'.png')
 def use():
  if mobile:page.locator('#wc-use:visible').first.tap(timeout=4000)
  else:page.keyboard.press('e')
  wait(850)
 go(15,14.65,0);snap('pot');use();snap('carry')
 page.evaluate('()=>{__game.camp.walker.yaw=-1.57}');wait(850);snap('side');use();wait(750);snap('key')
 go(-42,-2.55,0);snap('stone');use();snap('held')
 if not mobile:
  page.keyboard.down('w');wait(360);page.keyboard.up('w')
 wait(500);use();wait(700);snap('throw')
 print('judge',page.evaluate("""()=>__game.camp.residents.crowd.filter(q=>q.person.name==='Yew').map(q=>[q.x,q.z])"""))
 go(-36,7,1.57);snap('tree');use();wait(100);snap('fell')
 if mobile:page.locator('[data-camp="view"]:visible').first.tap(timeout=5000)
 else:page.keyboard.press('v')
 wait(800)
 go(-37.44,-15.11,-.94,-.54);snap('crate');use();snap('break');use();snap('collect')
 go(-40,3.68,0,-.63);snap('lantern');use();wait(600);snap('lit');page.evaluate("()=>__game.camp.alpine.set(14,'rain')");wait(1500);snap('rain')
 print('done',page.video.path())
 c.close();b.close()
