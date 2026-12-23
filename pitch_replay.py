from compare import launch,sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page()
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
 p.goto(Path('head-motion/pitch.html').resolve().as_uri())
 print(p.evaluate("""async()=>{
 let n=0
 for (const k of kind.options){
 kind.value=k.value
 for(const opt of stepEl.options){
 stepEl.value=opt.value;choose()
 for(const v of layer.options){
 layer.value=v.value;draw()
 await Promise.all([before.decode(),after.decode()]);n+=2
 }
 }}
 return n
 }"""))
 p.click('#next');p.click('#prev')
 assert not errors,errors
 print('PASS')
 b.close()
