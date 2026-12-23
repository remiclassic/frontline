import json,sys,time,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('output/living-stable')
with sync_playwright() as pw:
 for mode in sys.argv[1:]:
  with_flags=mode.endswith('-active')
  code=mode.split('-')[0]
  b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-webgpu']+(['--disable-gpu-vsync'] if 'vsync' in mode else [])+(['--disable-frame-rate-limit'] if 'uncapped' in mode else [])+(['--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows'] if with_flags else []))
  p=b.new_page(viewport={'width':960,'height':540})
  if code!='blank':
   p.add_init_script('''localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',dynRes:false,autoQuality:false}))''')
   p.goto('http://127.0.0.1:35183/play.html?camp&living&region&prepareHud&notouch&debug&'+('webgl' if code=='gl' else 'gpu')+('&traverse&mastery&frontier' if code!='v4' else '&traverse')+('&frameGuard' if 'guard' in mode else ''),timeout=180000)
   p.wait_for_function('window.__game?.bootMs>0&&__game.camp.fieldLab?.region',timeout=240000)
   p.keyboard.press('Shift');p.wait_for_timeout(2500)
  p.evaluate('''()=>{
    let t=performance.now(),u=t,s=t,w=t;
    window.raw={raf:[],timer:[],long:[],worker:[],submitted:[]};
    if(window.__game){
      const g=__game.gr,draw=g.render,c=__game.camp,tick=c.tick;
      raw.ticks=[];c.tick=function(...args){raw.ticks.push(performance.now()-s);return tick.apply(this,args)};
      g.render=function(...args){const v=draw.apply(this,args);raw.submitted.push(performance.now()-s);return v}
    }
    new PerformanceObserver(l=>{for(const e of l.getEntries())raw.long.push([e.startTime-s,e.duration,e.scripts.map(v=>[v.sourceFunctionName,v.duration])])}).observe({type:'long-animation-frame'});
    const worker=new Worker(URL.createObjectURL(new Blob(['let last=performance.now();setInterval(()=>{let n=performance.now();if(n-last>80)postMessage(n-last);last=n},10)'],{type:'text/javascript'})));
    worker.onmessage=e=>raw.worker.push(e.data)
    setInterval(()=>{const n=performance.now();if(n-u>80)raw.timer.push([n-s,n-u]);u=n},10);
    function frame(){const n=performance.now(),g=window.__game;raw.raf.push([n-s,n-t,g?.frameMs,g?.renderMs,g?.submissions,document.hidden]);t=n;requestAnimationFrame(frame)}frame();
  }''')
  p.wait_for_timeout(25000)
  q=p.evaluate('raw')
  (out/(mode+'.json')).write_text(json.dumps(q))
  a=[r[1] for r in q['raf'][1:]]
  print(mode,len(a),round(statistics.median(a),1),round(max(a),1),sum(x>100 for x in a),len(q['timer']),len(q['worker']),len(q['long']),flush=True)
  if q['submitted']:
   gaps=[b-a for a,b in zip(q['submitted'],q['submitted'][1:])]
   print('submitted',len(gaps)+1,round(statistics.median(gaps),1),round(max(gaps),1),sum(x>100 for x in gaps),flush=True)
  if q.get('ticks'):
   gaps=[b-a for a,b in zip(q['ticks'],q['ticks'][1:])]
   print('camp updates',len(gaps)+1,round(statistics.median(gaps),1),round(max(gaps),1),sum(x>100 for x in gaps),flush=True)
  b.close()
