"""Two disposable browser profiles. Start only after installing PGlite to PGLITE_DIR."""
import os,json,subprocess,time
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('output/living-v33')
out.mkdir(exist_ok=True)
host=subprocess.Popen(['node','-e',"""process.stdin.once('data',()=>process.emit('SIGTERM'));import('./server/live/warcampAccountLab.mjs')"""],stdin=subprocess.PIPE)
g='__game.camp.fieldLab.region.gate'
try:
 with sync_playwright() as pw:
  if host.poll() is not None:raise RuntimeError('host failed')
  b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-webgpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
  def client(n):
   p=b.new_page(viewport={'width':960,'height':540})
   p.on('pageerror',lambda e:print('ERROR',str(e)[:120]))
   p.add_init_script("localStorage.setItem('frontline.warcamp.arrival.v1','1')")
   p.goto('http://127.0.0.1:35183/play.html?camp&debug&gpu&living&region&gateQA&notouch&accountQA='+str(n),timeout=150000)
   p.wait_for_function('window.__game?.camp?.fieldLab?.region?.gate?.account?.current',timeout=95000)
   p.keyboard.press('Shift');p.wait_for_timeout(2300)
   print(n,'bound',flush=True)
   return p
  peer=client(1);p=client(0);p.bring_to_front()
  def state(q):
   return q.evaluate('()=>{const g='+g+',s=g.account.current;return [s.epoch,s.version,s.seq,g.w.x,g.w.z,s.position,g.sites.get("site0"),g.prompt(),g.bytes,g.peers.size]}')
  try:
   before=state(p);print(before)
   for attempt in range(6):
    if p.evaluate('!!__game.camp.page'):p.keyboard.press('Escape');p.wait_for_timeout(400)
    p.keyboard.down('s')
    try:
     p.wait_for_function('__game.camp.walker.z>47.25',timeout=6000);break
    except Exception:
     print('interrupted',state(p),p.evaluate('[__game.camp.page,__game.input?.exploring]'))
     p.screenshot(path=str(out/'account-interrupt.jpg'))
    finally:p.keyboard.up('s')
   else:raise RuntimeError('walk failed')
   p.wait_for_function('()=>{const g='+g+';return g.account.near(g.w.x,g.w.z)}',timeout=9000)
   print('claim',state(p));p.keyboard.press('e')
   peer.wait_for_function(g+'.sites.get("site0").revision===1',timeout=6000)
   p.wait_for_timeout(1100);p.keyboard.press('e');p.wait_for_timeout(1400)
   p.screenshot(path=str(out/'harvest.jpg'))
   after=state(p);seen=state(peer);print(after,seen)
   assert after[2]==before[2]+1 and seen[2]==0 and after[6]==seen[6]
   (out/'account-client.json').write_text(json.dumps(dict(before=before,after=after,peer=seen)))
  finally:
   print('last',state(p));b.close()
finally:
 host.communicate(b'quit',timeout=30)
