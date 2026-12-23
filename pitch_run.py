from compare import *
import base64,shutil
out=Path('head-motion')/sys.argv[1]
out.mkdir()
with sync_playwright() as pw:
 for kind in sys.argv[2:]:
  if shutil.disk_usage('.').free<2*2**30:raise RuntimeError('insufficient free disk')
  b=launch(pw)
  try:
   a=b.new_page(viewport={'width':800,'height':500})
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
   a.evaluate("""()=>{for(const k of ['mousemove','pointermove','wheel'])window.addEventListener(k,e=>{if(e.isTrusted)e.stopImmediatePropagation()},true)}""")
   src=Path('motion_run.js').read_text().replace('/*geometry*/',Path('contactCheck.js').read_text())
   if sys.argv[1].startswith('grid'):
    src=src[:src.index(' for(const hz of')]+Path('motion_grid.js').read_text()+src[src.index(' await Promise.all(jobs)'):]
   src=src.replace('setFromObject(weapon)','setFromObject(weapon,true)')
   if sys.argv[1].startswith('gridCloth'):
    from transfer import extend
    src=extend(src)
   if sys.argv[1].startswith('gridClothDetail'):
    from transfer import detail
    src=detail(src)
   if sys.argv[1].startswith('gridClothOffset'):
    from transfer import probe
    src=probe(src)
   if sys.argv[1].startswith('gridClothStow'):
    from transfer import stow
    src=stow(src)
   if sys.argv[1].startswith('gridClothDrape'):
    from transfer import drape
    src=drape(src)
   if sys.argv[1].startswith('gridClothFull'):
    from transfer import full
    src=full(src)
   if sys.argv[1].startswith('gridClothLast'):
    from transfer import last
    src=last(src)
   if sys.argv[1].startswith('gridPitch'):
    from pitch import build
    original=src;src=build(src)
   if sys.argv[1].startswith('gridPitchClose'):
    from pitch import close
    src=close(original)
   if sys.argv[1].startswith('gridPitchView'):
    from pitch import center
    src=center(original)
   if sys.argv[1].startswith('gridPitchScan'):
    src=src.replace('await mark(code+','await mark(code+').replace('i,draw,check)','i,false,false)')
   if sys.argv[1].startswith('gridPitchFinal'):
    from pitch import final
    src=final(original)
   if sys.argv[1].startswith('gridPitchPaw'):
    from pitch import paw
    src=paw(original,'Quick' in sys.argv[1])
   q=a.evaluate(src,[kind,sys.argv[1]])
   (out/(kind+'.json')).write_text(json.dumps(q))
  finally:b.close()













