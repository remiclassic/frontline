from release_probe import *
import base64,gzip
tag=sys.argv[1]
server,url=serve('dist-head-41c29' if tag=='baseline' else 'dist-reviewed-qa')
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page(viewport={'width':1280,'height':720})
 p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
 p.add_init_script(init.replace('u<2700','u<4200').replace('u>2100&&u<2450','p.aimWeight>.9&&u<4100').replace('u>3000','u>4400').replace('t-q.tti>6000','t-q.tti>7500')+"""
 window.programs=[]
 const src=new WeakMap(),attached=new WeakMap(),type=new WeakMap(),cs=proto.createShader,ss=proto.shaderSource,attach=proto.attachShader,lp=proto.linkProgram
 proto.createShader=function(t){const sh=cs.call(this,t);type.set(sh,t);return sh}
 proto.shaderSource=function(sh,code){src.set(sh,code);return ss.call(this,sh,code)}
 proto.attachShader=function(program,sh){
 const pair=attached.get(program)||[]
 pair[type.get(sh)===this.FRAGMENT_SHADER?0:1]=src.get(sh);attached.set(program,pair);return attach.call(this,program,sh)}
 proto.linkProgram=function(program){programs.push([performance.now(),attached.get(program),!!window.r07game,!!q.tti]);return lp.call(this,program)}
 """)
 p.goto(url+'/play.html?map=valley&webgl',wait_until='domcontentloaded')
 p.wait_for_function('window.q?.meta',timeout=130000)
 pairs=p.evaluate('programs')
 (base/(tag+'-source.gz')).write_bytes(gzip.compress(json.dumps(pairs).encode()))
 known=json.load(gzip.open('src/render/fieldPost.gz'))
 print('shader matches',[(i,int(t),len(f),len(v),[f,v] in known,match,play) for i,(t,(f,v),match,play) in enumerate(pairs) if len(v)<1800 or play])
 print('actions',p.evaluate('()=>[Math.max(...q.play.map(x=>x[3])),Math.min(...q.play.map(x=>x[4])),Math.max(...q.play.map(x=>x[5])),q.play.at(-1)]'))
 print('slow',p.evaluate('q.blocks.map(([t,d,e,a,b,s])=>[t,d,e,s.includes("captureForeground")])'))
 for angle in [0,90,180]:
  png=p.evaluate("""async angle=>{
   const g=__game,gr=g.gr,r=g.views.actor(g.match.player).rig,cam=gr.camera
   r.force.lids=0
   for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
   const h=r.joints.head,A=angle*Math.PI/180
   const x=cam.position.clone(),q=cam.quaternion.clone(),vec=x.clone()
   return new Promise((ok,no)=>{
   const saved=gr.render
   gr.render=(...args)=>{
   gr.render=saved
   try{
    cam.position.copy(h.localToWorld(vec.set(.66*Math.sin(A),.14,-.66*Math.cos(A))))
    cam.lookAt(h.localToWorld(vec.set(0,.105,0)));saved.apply(gr,args)
    ok(gr.canvas.toDataURL().split(',')[1])
   }finally{cam.position.copy(x);cam.quaternion.copy(q)}
   }})
  }""",angle)
  (base/f'{tag}-{angle}.png').write_bytes(base64.b64decode(png))
 b.close()
server.shutdown()
