from compare import launch,sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=launch(pw)
 a=b.new_page()
 errors=[]
 a.on('pageerror',lambda x:errors.append(str(x)))
 a.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
 a.goto((Path('head-motion')/'index.html').resolve().as_uri())
 for rate in ['20','30','60','120','detail']:
  a.select_option('#rate',rate)
  n=a.evaluate("""async()=>{
   const x=document.getElementById('range')
   for(let i=0;i<=+x.max;i++){
    x.value=i;x.dispatchEvent(new Event('input'))
    await Promise.all([...document.querySelectorAll('.motion')].map(el=>el.decode()))
   }
   return +x.max+1
  }""")
  print(rate,n)
 a.click('#play');a.wait_for_function("document.querySelector('#range').value==='0'",timeout=6000);a.click('#play')
 a.evaluate("""async()=>{for(const el of document.querySelectorAll('details'))el.open=true
 for(const img of document.images){img.loading='eager';await img.decode()}}""")
 print('details',a.locator('details').count(),'errors',errors)
 assert not errors
 b.close()
