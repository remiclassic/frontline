"""Stationary QA viewpoints only. No video is recorded by this script."""
from playwright.sync_api import sync_playwright
from pathlib import Path
out=Path('output/living-v3')
with sync_playwright() as pw:
 for label in ['after','before']:
  browser=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-webgpu','--disk-cache-size=1000000','--disable-gpu-shader-disk-cache'])
  p=browser.new_page(viewport={'width':960,'height':540})
  p.add_init_script("localStorage.setItem('frontline.warcamp.arrival.v1','1')")
  p.on('pageerror',lambda e:print('ERROR',e))
  p.goto('http://127.0.0.1:35183/play.html?camp&debug&living&nowarm&notouch&gpu'+('&region' if label=='after' else ''),timeout=150000)
  p.wait_for_function("window.__game?.camp?.fieldLab&&__game.bootMs>0",timeout=200000)
  p.evaluate("()=>{const g=__game;g.choice.cls='medic';g.camp.refresh();g.camp.alpine.set(14,'clear')}")
  for name,x,z,yaw in [('ridge',-1,57,3.14),('watch',-37,-52,0),('woods',-46,61,2.32),('east',93,-32,-1.57),('river',91,20,3.14)]:
   if name!='ridge' and (out/(label+'-'+name+'.jpg')).exists():continue
   p.evaluate("([x,z,yaw])=>{const w=__game.camp.walker;w.teleport(x,z,yaw);w.pitch=z===57?.06:-.19}",[x,z,yaw])
   if label=='after':
    site={'ridge':3,'watch':11,'woods':7,'east':16,'river':18}[name]
    p.wait_for_function('(i)=>__game.camp.fieldLab.region?.nearby.has(i)',arg=site,timeout=60000)
   p.wait_for_timeout(2500)
   p.screenshot(path=str(out/(label+'-'+name+'.jpg')),quality=84)
   print(label,name)
  browser.close()
