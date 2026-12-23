exec(open('paired.py').read().split('with sync_playwright()')[0])
import http.server,functools,collections
base=Path('head-release')
class Handler(http.server.SimpleHTTPRequestHandler):
 def translate_path(self,path):
  orig=Path(super().translate_path(path))
  if orig.name.startswith('fieldPost-') and orig.suffix=='.gz' and getattr(self.server,'trial',False):
   return str(base/'trial.gz')
  if not orig.exists() and self.directory in ('dist-native-qa','dist-final-qa'):
   candidate=Path('dist-head-41c29')/orig.relative_to(self.directory)
   if candidate.is_file() and candidate.suffix not in ('.js','.html','.css'):return str(candidate)
  return str(orig)
 def log_message(self,*args):pass
def serve(folder):
 h=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=folder))
 threading.Thread(target=h.serve_forever,daemon=True).start()
 return h,'http://127.0.0.1:'+str(h.server_port)
init=init.replace("if(last)q.frames", """if(!window.r07game&&window.__game?.bootMs>0&&__game.state==='menu'){
 const game=window.r07game=window.__game
 q.phases=[]
 for(const [obj,keys] of [[game,['startMatch','createMatch','loadMap','deploy','settleShaders']],[game.gr,['prepareView','prewarm','warmView','settleView','draw','render']],[game.gr.renderer,['compileAsync']]]){
 for(const key of keys){
 const orig=obj[key];if(typeof orig!=='function')continue
 obj[key]=function(...args){
 const gl=game.gr.renderer.backend.gl
 let query
 if(key==='draw'&&!q.query){
   const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
   q.query=ext?'waiting':'unavailable'
   if(ext&&!gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){
    query=gl.createQuery()
    gl.beginQuery(ext.TIME_ELAPSED_EXT,query)
    window.timerExt=ext
   }
 }
 const a=performance.now(),val=orig.apply(this,args),end=performance.now()
 if(query){
   const ext=window.timerExt
   gl.endQuery(ext.TIME_ELAPSED_EXT)
   function read(){
    if(gl.getParameter(ext.GPU_DISJOINT_EXT))q.query='disjoint'
    else if(gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))q.query=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6
    else return setTimeout(read,100)
    gl.deleteQuery(query)
   }
   setTimeout(read,100)
 }
 if(end-a>20||key!=='render'&&key!=='draw')q.phases.push([key,a,end])
 if(val?.then)val.then(()=>q.phases.push([key+' total',a,performance.now()]),()=>{})
 return val}
 }}
 game.choice.cls='engineer';game.settings.data.thirdPerson=true;game.autoDeploy=true;game.startMatch(true)
 }
 if(last)q.frames""").replace("g=window.r07game","g=window.r07game").replace("t-q.tti>4000","t-q.tti>6000").replace("if(!q.ready){","""if(q.tti){
 const u=t-q.tti
 if(u>500&&u<1500)g.input.keys.add('KeyW');else g.input.keys.delete('KeyW')
 if(u>1700&&u<2700)g.input.buttons[2]=true;else g.input.buttons[2]=false
 g.input.buttons[0]=u>2100&&u<2450
 if(u>3000&&!q.reloaded){g.input.pressed.add('KeyR');q.reloaded=1}
 if(!q.play)q.play=[]
 q.play.push([Math.round(u),p.pos.x,p.pos.z,p.aimWeight,p.slot.ammo,p.reloadT,p.crouch])
 }
 if(!q.ready){""")
init=init.replace('&&p?.showBody','&&(p?.showBody||q.tti)').replace("'KeyC'",'"KeyC"').replace('if(!q.ready){q.ready=t;g.input.fakeLock=true;g.input.pressed.add("KeyC")}', 'if(!q.ready)q.ready=t;if(!p.crouch&&!q.tti){g.input.fakeLock=true;g.input.pressed.add("KeyC")}')
init=init.replace('u<2700','u<5100').replace('u>2100&&u<2450','p.aimWeight>.92&&p.slot.ammo>26&&u<5100').replace('u>3000','u>5300').replace('t-q.tti>6000','t-q.tti>8400')
init+="""
q.poll=[];q.timer=[]
const poll=proto.clientWaitSync
proto.clientWaitSync=function(...a){
 const t=performance.now(),value=poll.apply(this,a)
 if(window.r07game)q.poll.push([t,performance.now()-t,value])
 return value
}
const flush=proto.flush
proto.flush=function(...a){
 const t=performance.now(),v=flush.apply(this,a)
 if(window.r07game)q.timer.push(['flush',t,performance.now()-t])
 return v
}
"""
if __name__=='__main__':
 with sync_playwright() as pw:
  for tag in sys.argv[1:]:
   path=base/(tag+'.json')
   if path.exists():continue
   print(tag,flush=True)
   folder={'native':'dist-native-qa','packed':'dist-head-41c29','trial':'dist-trial-qa','final':'dist-final-qa','frustum':'dist-frustum-qa','reviewed':'dist-reviewed-qa','procedural':'dist-procedural-qa'}[tag.split('-')[0]]
   server,url=serve('dist-head-41c29' if tag.startswith('trial') else folder);server.trial=tag.startswith('trial')
   stop=threading.Event();load=[];threading.Thread(target=monitor,args=(stop,load),daemon=True).start()
   b=launch(pw)
   try:
    p=b.new_page(viewport={'width':1280,'height':720})
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
    p.on('pageerror',lambda e:print('error',str(e)[:220]))
    p.add_init_script(init)
    cd=p.context.new_cdp_session(p);cd.send('Profiler.enable');cd.send('Profiler.setSamplingInterval',{'interval':2000});cd.send('Profiler.start')
    origin=p.evaluate('performance.timeOrigin+performance.now()')
    p.goto(url+'/play.html?map=valley&webgl',wait_until='domcontentloaded',timeout=80000)
    p.wait_for_function('window.q?.meta',timeout=70000)
    profile=cd.send('Profiler.stop')['profile']
    profile['navOffset']=p.evaluate('performance.timeOrigin')-origin
    (base/(tag+'.cpuprofile')).write_text(json.dumps(profile))
    q=p.evaluate('window.q');q.update(load=load,os=platform.platform(),version=b.version,at=str(datetime.datetime.now()))
    path.write_text(json.dumps(q))
    print(q.get('query'),q['meta'],q['tti'],q.get('attach'),sorted(q['frames'],key=lambda a:-a[1])[:4])
    print([[k,round(a),round(e-a)] for k,a,e in q['phases'] if e-a>90][:18])
   except Exception as e:print(str(e)[:250],p.evaluate("()=>[window.__game?.state,window.q?.ready,document.body.innerText.slice(0,120)]"))
   finally:stop.set();b.close();server.shutdown();server.server_close()



