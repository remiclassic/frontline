from release_probe import *
server,url=serve(sys.argv[1])
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page(viewport={'width':1366,'height':768})
 p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
 p.on('pageerror',lambda e:print('ERROR',str(e)[:100]))
 p.add_init_script("if(!localStorage.getItem('frontline.settings.v1'))localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,dynRes:false,renderScale:1}))")
 p.set_default_timeout(45000)
 def click(css):p.locator(css).first.click()
 def snap(name):p.screenshot(path=str(base/'recheck'/(name+'.jpg')))
 def profiles():return p.evaluate("""()=>Object.keys(localStorage).filter(k=>k.endsWith('frontline.captain.v1')).map(k=>JSON.parse(localStorage[k])).filter(v=>v?.captain).map(v=>[v.captain.name,v.captain.species,v.captain.eyewear,v.presets?.[0]?.eyewear])""")
 try:
  p.goto(url+'/play.html?captain&webgl',wait_until='domcontentloaded')
  for i,(name,animal) in enumerate([('Willow','otter'),('Fern','fox')]):
   click('[data-create]')
   p.get_by_text('Skip intro',exact=False).first.click()
   click('[data-species='+animal+']')
   if not i:
    click('[data-tab=Style]');click('[data-eyewear=round]')
    print('locked',p.locator('[data-keepsake]:disabled').count())
    assert p.locator('[data-keepsake]:disabled').count()
    click('[data-tab=Presets]');click('[data-store="0"]')
    click('[data-tab=Style]');click('[data-eyewear=none]')
    click('[data-tab=Presets]');click('[data-load="0"]')
    click('[data-tab=Style]')
    assert p.locator('[data-eyewear=round]').get_attribute('aria-pressed')=='true'
    snap('picker')
   click('[data-act=next]')
   if not i:
    p.locator('#cc-name').fill('   ');click('button[type=submit].cc-gold')
    assert p.locator('#cc-name').get_attribute('aria-invalid')=='true' and not profiles()
    snap('invalid')
   p.locator('#cc-name').fill(name);click('button[type=submit].cc-gold')
   p.wait_for_function("n=>Object.keys(localStorage).some(k=>k.endsWith('frontline.captain.v1')&&JSON.parse(localStorage[k])?.captain?.name===n)",arg=name)
   print('saved',profiles())
   p.reload(wait_until='domcontentloaded')
   p.locator('[data-slot]').first.wait_for()
   assert p.locator('[data-slot]').count()==i+1
  snap('slots')
  click('[aria-label="Play Willow"]')
  p.wait_for_function("window.__game?.identity?.captain.name==='Willow'")
  print('restored',profiles())
  assert ['Willow','otter','round','round'] in profiles()
  p.reload(wait_until='domcontentloaded')
  click('[aria-label="Play Fern"]')
  p.wait_for_function("window.__game?.identity?.captain.name==='Fern'")
  print('PASS',profiles())
 except Exception:
  print(p.locator('body').inner_text()[:300]);snap('slot-error');raise
 finally:b.close();server.shutdown()

