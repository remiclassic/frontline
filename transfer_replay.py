from compare import launch,sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page()
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
 p.goto(Path('head-motion/transfer.html').resolve().as_uri())
 print(p.evaluate("""async()=>{
 const results=[]
 for(const opt of run.options){
  run.value=opt.value;run.onchange()
  let n=0
  for(let i=0;i<=+bar.max;i++){
   bar.value=i;bar.oninput()
   for(const o of Array.from(part.options).map(o=>o.value)){
    part.value=o;part.onchange()
    await Promise.all([a.decode(),b.decode()])
    n+=2
   }
  }
  results.push([run.value,n])
 }
 return results
 }"""))
 p.click('#play');p.wait_for_function("bar.value==='0'",timeout=3500);p.click('#play')
 assert not errors,errors
 print('PASS')
 b.close()
