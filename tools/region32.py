"""Controlled desktop Warcamp QA. Separate Chrome process per condition."""
from pathlib import Path
import time,sys,json,subprocess,statistics,threading,http.server,functools
from playwright.sync_api import sync_playwright
phase=sys.argv[1]
v5=phase.startswith('v5')
v33=phase.startswith('v33') or v5
out=Path('output/living-v5/perf' if v5 else 'output/living-v33' if v33 else 'output/living-v32');out.mkdir(exist_ok=True,parents=True)
init="""()=>{
localStorage.setItem('frontline.warcamp.arrival.v1','1')
localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',autoQuality:false,dynRes:false}))
window.events=[];window.loss=[];window.counts={};window.phase='boot'
function wrap(obj,k){
 const fn=obj?.[k];if(!fn)return;
 obj[k]=function(...args){
 const t=performance.now(),res=fn.apply(this,args),dt=performance.now()-t,key=phase+'/'+k;
 counts[key]=(counts[key]||0)+1;
 if(dt>6)events.push([t,k,dt,k==='getProgramParameter'?args[1]:null,new Error().stack?.slice(0,950)])
 if(k==='requestDevice')res.then(d=>d.lost.then(e=>loss.push(e.message)))
 return res
 }}
for(const k of ['getProgramParameter','compileShader','linkProgram','getShaderParameter','getUniformLocation','texSubImage2D','texImage2D','bufferData','bufferSubData','finish','readPixels','getQueryParameter','deleteProgram','deleteBuffer','deleteTexture'])wrap(WebGL2RenderingContext.prototype,k)
if(window.GPUDevice){
 wrap(GPUAdapter.prototype,'requestDevice')
 for(const k of ['createRenderPipeline','createRenderPipelineAsync','createBuffer','createTexture','createShaderModule','createBindGroup'])wrap(GPUDevice.prototype,k)
 for(const k of ['submit','writeTexture','copyExternalImageToTexture'])wrap(GPUQueue.prototype,k)
}
new PerformanceObserver(l=>{for(const e of l.getEntries())events.push([e.startTime,'longFrame',e.duration,e.scripts.map(s=>[s.sourceFunctionName,s.duration,s.sourceURL])])}).observe({type:'long-animation-frame'})
}"""
sample="""()=>{const g=__game,c=g.camp,w=c.walker,r=c.fieldLab?.region,q=r?.gate
window.frames=[];window.resources=[];window.submissions=[];let seen=g.submissions;let t=performance.now();window.begin=t;phase='walk'
function step(){const n=performance.now(),m=g.gr.renderer.info.memory
if(frames.length%60===0)resources.push([n,m.geometries,m.textures,g.col.all.length,r?.nearby.size,q?.peers.size,q?.bytes,performance.memory.usedJSHeapSize,g.gr.scene.children.length])
if(g.submissions!==seen){submissions.push(n);seen=g.submissions}
frames.push([n,n-t,g.frameMs,c.fieldLab?.cpu,w.x,w.z,g.gr.gpuTiming?g.gr.gpuMs:null])
t=n;window.raf=requestAnimationFrame(step)}step()}"""
def run(pw,api,mode):
 rtc=mode.startswith('rtc')
 room='rtc'+str(time.time_ns())
 pair=mode.startswith('pair') or rtc or mode=='cost'
 switches={'mastery':'mastery','mount':'mount','angling':'angling','habitat':'habitat','journal':'journal','hunt':'hunt','combined':'mastery&frontier'}
 extra='&'+switches[mode] if v5 and mode in switches else ''
 if v5 and mode=='cost':extra='&costQA'
 if mode=='pairMastery':extra+='&hunt&huntQA&frontierQA&traverse&mastery'
 rec=mode.endswith('rec')
 name=phase+'-'+api+'-'+mode
 print('start',name,flush=True)
 host=None
 if pair and not rtc:
  host=subprocess.Popen(['node','--input-type=module','-e','import {serve} from "./server/live/regionLab.mjs";serve("tmp/run32-'+str(time.time_ns())+'.json",{mastery:'+str(mode=='pairMastery').lower()+'})'])
 try:
  b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-webgpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
  size={'width':960,'height':540}
  local=b.new_context(viewport=size) if rtc else None
  def client(record):
   ctx=local or b.new_context(viewport=size,**({'record_video_dir':'tmp/rec32','record_video_size':size} if record else {}))
   p=ctx.new_page();p.add_init_script('('+init+')()')
   if phase.startswith('trace') and api=='webgl':
    p.add_init_script('''(()=>{
     const proto=WebGL2RenderingContext.prototype,code=new WeakMap(),pairs=new WeakMap()
     window.slowPrograms=[]
     const {shaderSource,attachShader,createShader,getProgramParameter}=proto,types=new WeakMap()
     proto.createShader=function(k){const s=createShader.call(this,k);if(s)types.set(s,k);return s}
     proto.shaderSource=function(s,source){code.set(s,source);return shaderSource.call(this,s,source)}
     proto.attachShader=function(p,s){const row=pairs.get(p)||[];row[types.get(s)===this.FRAGMENT_SHADER?0:1]=code.get(s);pairs.set(p,row);return attachShader.call(this,p,s)}
     proto.getProgramParameter=function(p,k){const t=performance.now(),v=getProgramParameter.call(this,p,k),ms=performance.now()-t
      if(k===this.LINK_STATUS&&ms>=8&&v&&pairs.has(p)&&this.canvas.id==='game')slowPrograms.push([ms,pairs.get(p)])
      return v}
    })()''')
   p.on('pageerror',lambda e:print('ERROR',str(e)[:200],flush=True))
   stamp=time.monotonic()
   p.goto('http://127.0.0.1:'+('35185' if mode=='prod' else '35183')+'/play.html?camp&notouch&debug&'+api+('' if mode in ('off','prod','v4only') else '&living&region')+('&gateQA' if pair else '')+('&browserHostQA='+room if rtc else '')+('&traverse' if mode in ('v4','v4only') or mode in switches else '')+('&prepareHud' if phase.startswith('v33hud') or v5 else '')+extra,timeout=180000)
   p.wait_for_function('window.__game?.bootMs>0 && __game.camp?.walker'+('&&__game.camp.fieldLab?.region?.gate?.revision>=0' if pair else ''),timeout=240000)
   p.evaluate("()=>{const g=__game;g.camp.alpine.set(14,'clear')}")
   if v5:
    p.wait_for_function('''()=>{const c=__game.camp,q=new URLSearchParams(location.search)
       return (!q.has('traverse')||!!c.routes)&&(!q.has('frontier')||!!(c.ledger&&c.tin&&c.hunt))&&
       (!q.has('mount')||!!c.tin)&&(!q.has('hunt')||!!c.hunt)&&(!q.has('journal')&&!q.has('habitat')||!!c.ledger)}''',timeout=8000)
    if mode=='cost':
     p.evaluate('''()=>{const g=__game.camp.fieldLab.region.gate,base=g.tick;window.costs=[]
      g.tick=function(dt,on){const n=performance.now()
       for(const {actor} of this.peers.values())if(!actor.costWrapped){
        const a=actor.tick;actor.costWrapped=true;actor.tick=function(...args){const t=performance.now();const v=a.apply(this,args);costs.push([t,0,performance.now()-t]);return v}}
       base.call(this,dt,on);costs.push([n,1,performance.now()-n])}}''')
   print('boot',round(time.monotonic()-stamp,2),p.evaluate('()=>[__game.gr.backend,__game.camp.walker.z,__game.settings.data.quality]'),flush=True)
   p.keyboard.press('Shift');p.wait_for_timeout(1500)
   if v33 and p.evaluate('()=>!!__game.camp.page'):p.keyboard.press('Escape');p.wait_for_timeout(500)
   return p
  leader=client(False) if pair else None
  if leader:leader.evaluate(sample)
  if leader and phase.startswith('trace'):
   from region32_trace import Capture
   cap=Capture(b,leader,name+'-join')
  p=client(rec)
  if phase=='v33trace':
   from region32_trace import Capture
   cap=Capture(b,p,name)
   p.keyboard.down('s');p.wait_for_timeout(5000);p.keyboard.up('s');p.wait_for_timeout(300)
   cap.finish(p);b.close();return
  if phase.startswith('trace'):
   if leader:
    cap.finish(leader)
    # Repeat the same guest seat reconnecting. Measure actual replacements
    # through root identity rather than guessing from shared geometry counts.
    gate='__game.camp.fieldLab.region.gate'
    rows=[]
    for n in range(4):
     leader.wait_for_function('()=>'+gate+'.peers.size===1')
     leader.wait_for_timeout(700)
     rows.append(leader.evaluate('()=>{const a=[...'+gate+'.peers.values()][0],g=__game.gr;return [a.actor.root.uuid,g.renderer.info.memory.geometries,g.renderer.info.memory.textures,g.scene.children.length]}'))
     if n!=3:
      p.evaluate('()=>'+gate+'.ws.close()')
      leader.wait_for_function('()=>'+gate+'.peers.size===0')
    (out/(name+'-rejoin.json')).write_text(json.dumps(rows))
   else:
    from region32_trace import Capture
    cap=Capture(b,p,name+'-turn')
    p.keyboard.down('ArrowLeft')
    try:p.wait_for_function('__game.camp.walker.yaw>3.12',timeout=15000)
    finally:p.keyboard.up('ArrowLeft')
    p.keyboard.down('w');p.wait_for_timeout(5600);p.keyboard.up('w')
    cap.finish(p)
    if api=='webgl':
     import gzip
     src=p.evaluate('()=>slowPrograms')
     keys={}
     for ms,pair in sorted(src,key=lambda q:-q[0]):
      if len(pair)==2 and all(pair):keys.setdefault(tuple(pair),ms)
     print('Slow programs',len(keys),[round(x) for x in keys.values()][:12])
     if keys:Path('tmp/region32.gz').write_bytes(gzip.compress(json.dumps(list(keys)[:48]).encode(),mtime=0))
   b.close()
   return
  if rtc:p.wait_for_function('__game.camp.fieldLab.region.gate.ws.link?.readyState==="open"',timeout=20000)
  tags=['first','repeat']
  if (phase=='post' or v33) and mode=='on':tags.append('reload')
  for tag in tags:
   if tag=='reload':
    p.reload(timeout=150000)
    p.wait_for_function('window.__game?.bootMs>0&&__game.camp?.fieldLab?.region',timeout=240000)
    p.evaluate("()=>__game.camp.alpine.set(14,'clear')")
    p.keyboard.press('Shift');p.wait_for_timeout(1500)
   p.bring_to_front();p.evaluate(sample)
   for key in ['s','w']:
    p.keyboard.down(key);p.wait_for_timeout(5000);p.keyboard.up(key);p.wait_for_timeout(300)
    # Interaction prompts vary by mode. Keep the walk free of menu input.
   data=p.evaluate("""()=>{cancelAnimationFrame(raf);return {begin,frames,submissions,resources,events,counts,loss,boot:__game.bootMs,backend:__game.gr.backend,version:navigator.userAgent,loads:performance.getEntriesByType('resource').filter(e=>e.startTime>begin).length}}""")
   (out/(name+'-'+tag+'.json')).write_text(json.dumps(data))
   a=sorted(f[1] for f in data['frames'][1:])
   print(tag,len(a),round(statistics.mean(a),2),round(a[int(len(a)*.95)],2),round(max(a),2),data['frames'][-1][5],data['loss'],flush=True)
  if mode=='cost':
   (out/(name+'-profile.json')).write_text(json.dumps([q.evaluate('costs') for q in [leader,p]]))
  if leader:
   (out/(name+'-leader.json')).write_text(json.dumps(leader.evaluate('()=>({begin,frames,submissions,events,resources,loss,counts})')))
  p.context.close();b.close()
 finally:
  if host:host.terminate();host.wait()
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
if __name__=='__main__':
 with http.server.ThreadingHTTPServer(('127.0.0.1',35185),functools.partial(Quiet,directory='tmp/iw32public' if v33 else 'tmp/v31-review-build')) as server,sync_playwright() as pw:
  threading.Thread(target=server.serve_forever,daemon=True).start()
  for item in sys.argv[2:]:
   try:run(pw,*item.split('/'))
   except Exception as e:print('FAIL',item,str(e)[:400],flush=True)
  server.shutdown()

