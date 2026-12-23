from compare import *
import base64,shutil
out=Path('head-contact')/sys.argv[1]
out.mkdir()
with sync_playwright() as pw:
 for kind in sys.argv[2:]:
  if shutil.disk_usage('.').free<2*2**30:raise RuntimeError('insufficient free disk')
  b=launch(pw)
  try:
   a=b.new_page(viewport={'width':960,'height':600})
   url='http://127.0.0.1:52736'
   a.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
   a.on('pageerror',lambda e:print('ERROR',str(e)[:180]))
   a.add_init_script("localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',shoulderAim:true,thirdPerson:true,autoQuality:false,dynRes:false,renderScale:1}))")
   a.goto(url+'/play.html?map=valley&webgl'+('&r07native' if kind.startswith('native') else ''),wait_until='domcontentloaded')
   a.wait_for_function("window.__game?.state==='menu'&&__game.bootMs>0",timeout=120000)
   a.evaluate("()=>{const g=window.g=__game;g.choice.cls='engineer';g.autoDeploy=true;g.startMatch(false)}")
   a.wait_for_function("g.state==='playing'&&g.match.player.showBody",timeout=120000)
   def save(name,data):(out/(kind+'-'+name+'.jpg')).write_bytes(base64.b64decode(data))
   a.expose_function('shot',save)
   a.on('console',lambda m: print(kind,m.text[:220],flush=True) if m.text.startswith('QA') else None)
   q=a.evaluate(Path('contact_ai.js' if sys.argv[1].startswith('ai') else 'contact_sweep.js' if sys.argv[1].startswith('sweep') else 'contact_hold.js' if sys.argv[1].startswith('hold') else 'contact_supply.js' if sys.argv[1].startswith('supply') else 'contact_mount.js' if sys.argv[1].startswith('mount') else 'contact.js').read_text(),kind)
   (out/(kind+'.json')).write_text(json.dumps(q))
  finally:b.close()

