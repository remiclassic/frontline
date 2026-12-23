from compare import *
import ctypes,time,platform,threading,datetime
def cpu():
 a,b,c=[ctypes.c_ulonglong() for _ in range(3)]
 ctypes.windll.kernel32.GetSystemTimes(*map(ctypes.byref,[a,b,c]))
 mem=(ctypes.c_ulonglong*8)();mem[0]=64;ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(mem))
 return a.value,b.value+c.value,round(mem[2]/1048576)
def monitor(stop,load):
 a,b,m=cpu()
 while not stop.wait(1):
  x,y,m=cpu();load.append([round(100*(1-(x-a)/max(y-b,1))),m]);a,b=x,y
base=Path('head-qa')
init="""localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,dynRes:false,renderScale:1}))
Error.stackTraceLimit=45;window.q={calls:[],frames:[],long:[],blocks:[]}
const links=new WeakMap(),proto=WebGL2RenderingContext.prototype,link=proto.linkProgram
window.programs=[]
const src=new WeakMap(),shader=proto.shaderSource
proto.shaderSource=function(sh,code){src.set(sh,code);return shader.call(this,sh,code)}
proto.linkProgram=function(program){
 const pair=this.getAttachedShaders(program)
 if(!window.r07game&&pair?.length===2)programs.push([src.get(pair.find(x=>this.getShaderParameter(x,this.SHADER_TYPE)===this.FRAGMENT_SHADER)),src.get(pair.find(x=>this.getShaderParameter(x,this.SHADER_TYPE)===this.VERTEX_SHADER))])
links.set(program,performance.now());return link.call(this,program)}
const entered=setInterval(()=>{
 if(window.__game&&!q.game)q.game=performance.now()
 if(window.r07game&&!q.match){q.match=performance.now();clearInterval(entered)}
},10)
new PerformanceObserver(l=>l.getEntries().forEach(e=>q.long.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true})
for(const k of ['getProgramParameter','texSubImage2D','checkFramebufferStatus','linkProgram','compileShader','finish','readPixels']){
 const old=WebGL2RenderingContext.prototype[k]
 WebGL2RenderingContext.prototype[k]=function(...a){const t=performance.now(),ret=old.apply(this,a),dt=performance.now()-t;if(k==='getProgramParameter'&&dt>150)q.blocks.push([t,dt,t-links.get(a[0]),!!this.getExtension('KHR_parallel_shader_compile'),!!window.r07game,Error().stack.slice(0,5500)])
 if(dt>30)q.calls.push([k,Math.round(t),Math.round(dt),k==='getProgramParameter'?a[1]:0]);return ret}
}
let last=0
function tick(){
 const t=performance.now(),g=window.r07game,m=g?.match,p=m?.player
 if(last)q.frames.push([Math.round(t),Math.round(t-last)])
 last=t
 if(g?.state==='playing'&&p?.showBody){
 const rig=g.views.actor(p)?.rig
 if(rig){
 if(!q.ready){q.ready=t;g.input.fakeLock=true;g.input.pressed.add('KeyC')}
 if(rig.rivet?.model?.visible&&!q.attach)q.attach=t
 if(p.crouch&&!q.response)q.response=t
 else if(q.response&&!q.tti)q.tti=t
 if(q.tti&&t-q.tti>4000){const gr=g.gr;q.meta=[gr.backend,gr.gpuName,gr.canvas.width,gr.canvas.height,g.settings.data.quality,gr.prewarmMs,gr.renderer.info.memory.total,performance.memory.usedJSHeapSize];return}
 }}
 requestAnimationFrame(tick)
}
requestAnimationFrame(tick)"""
with sync_playwright() as pw:
 for tag in sys.argv[1:]:
  kind,mode,run=tag.split('-')
  f=base/(tag+'.json')
  if f.exists():continue
  data=Path('../FrontlineR07/public/Rivet07.glb' if kind=='old' else 'public/Rivet07.glb').read_bytes()
  stop=threading.Event();load=[];thread=threading.Thread(target=monitor,args=(stop,load),daemon=True);thread.start()
  b=None;print(tag,flush=True)
  try:
   b=launch(pw);p=b.new_page(viewport={'width':1280,'height':720})
   p.route('**/Rivet07.glb',lambda r:r.fulfill(body=data,content_type='model/gltf-binary'))
   p.add_init_script(init)
   p.goto('http://127.0.0.1:52736/play.html?map=valley&r07test&webgl&noProgramCache&headWarm='+(mode=='default' and '' or mode)+('&r07native' if kind=='native' else ''),wait_until='domcontentloaded',timeout=90000)
   p.wait_for_function('window.q?.meta',timeout=100000)
   import gzip
   pairs=p.evaluate('programs')
   for name in ['campPrograms','regionPrograms']:
    known=json.loads(gzip.decompress(Path('src/render/'+name+'.gz').read_bytes()))
    print(name,[(i,len(pair[0]),known.index(pair) if pair in known else -1) for i,pair in enumerate(pairs) if pair[0] and len(pair[1])<1800])
   (base/'programs.json.gz').write_bytes(gzip.compress(json.dumps(pairs).encode()))
   q=p.evaluate('q');q.update(load=load,os=platform.platform(),version=b.version,at=str(datetime.datetime.now()),size=len(data) if kind!='native' else 0)
   f.write_text(json.dumps(q))
   print(q['meta'],q['tti'],q.get('attach'),flush=True)
  except Exception as e:print(str(e)[:180])
  finally:
   stop.set()
   if b:b.close()

