from compare import *
import base64
root=Path('head-release/motion');root.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=launch(pw)
 a=b.new_page(viewport={'width':1280,'height':720})
 a.add_init_script("localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,dynRes:false,renderScale:1}))")
 a.on('pageerror',lambda e:print('ERROR',str(e)[:180]))
 a.route('**/Rivet07.glb',lambda r:r.abort())
 a.goto('http://127.0.0.1:52736/play.html?map=valley&r07test&webgl&r07view=0',wait_until='domcontentloaded')
 a.wait_for_function("window.r07game?.state==='playing'&&r07game.match.player.showBody",timeout=150000)
 print('abort',a.evaluate("""async()=>{
 const g=r07game,m=g.match,p=m.player,gr=g.gr
 Object.assign(window,{g,m,p,gr,rig:()=>g.views.actor(p).rig,frame:()=>new Promise(r=>requestAnimationFrame(()=>r()))})
 const r=rig();await r.rivet.ready
 if(r.rivet.model||r.head.layers.mask!==1)throw Error('lost fallback')
 return r.character
 }"""))
 a.unroute('**/Rivet07.glb')
 print('retry',a.evaluate("""async()=>{
 for(const cls of ['rifleman','engineer']){
  p.cls=cls;p.respawnT=0;m.spawn(p,'hq')
  await frame();await frame()
  if(cls==='rifleman'&&rig().rivet)throw Error('class bleed')
 }
 await rig().rivet.ready;await frame()
 if(!rig().rivet.model?.visible)throw Error('failed retry')
 window.lib=await import('/src/render/creatures/LibraryPose.ts')
 return [rig().character,p.spawnCount]
 }"""))
 cases=[['standard',{}],['boonie',dict(eyewear='round',earring='hoop',ears='long',pattern='striped')],['made-hood',dict(hood='hood',ornament='leaf',eyewear='monocle',whiskers='fan')],['graveking',dict(scar='twin',tuft='crest',ears='tilted')],['dawnwoken',dict(ears='long',coat='cream',cheeks='fluffy')],['made-goggles',dict(eyewear='round',earring='hoop',notch='double',pattern='mask')]]
 for hat,style in [cases[1],cases[2],cases[3],cases[-1]]:
  for angle in ([70] if hat=='made-hood' else [20]):
   data=a.evaluate("""async ([hat,style,angle])=>{
   const c=document.createElement('canvas');c.width=1536;c.height=1296
   const ctx=c.getContext('2d')
   g.views.playerLooks.set('engineer',{...g.views.lookFor('engineer'),helmet:hat})
   const {appearanceOf,validAppearance}=await import('/src/core/Captain.ts')
   const face={species:'otter',coat:'natural',silk:'pine',...style}
   if(!validAppearance(face))throw Error(JSON.stringify(face))
   p.captain=appearanceOf(face);window.r07angle=angle
   await frame();await frame()
   const r=rig();await r.rivet.ready
   if(!r.rivet.model?.visible)throw Error('missing '+hat)
   const saved=gr.render,seq=['Sprint_Loop','Slide_Start','Slide_Loop','Slide_Exit','Crouch_Idle_Loop','Jump_Start','Jump_Loop','Jump_Land','Roll','ClimbUp_1m','Fixing_Kneeling','OverhandThrow']
   const timeline=seq.flatMap((k,j)=>{
    const n=Math.ceil(lib.clipSeconds(k)*30)
    return Array.from({length:n+1},(_,f)=>[k,f,n,j])
   })
   let i=0,prev=null,peak=0
   await new Promise((ok,no)=>{
    gr.render=(...args)=>{
     try{
      const [clip,u,n,k]=timeline[i]
      r.playMotion(clip,u/30,1/30,false)
      r.force.lids=u===2?1:0
      r.rivet.update(false,u===3?.45:0)
      r.root.updateMatrixWorld(true);g.views.batch?.sync()
      saved.apply(gr,args)
      const head=r.joints.head,model=r.rivet.model
      if(!model.matrixWorld.elements.every(Number.isFinite)||model.parent!==head||!model.visible||rig()!==r)throw Error('detached '+clip)
      const xyz=model.matrixWorld.elements.slice(12,15)
      if(prev)peak=Math.max(peak,Math.hypot(...xyz.map((x,j)=>x-prev[j])))
      prev=xyz
      const col=[1,Math.floor(n*.33),Math.floor(n*.66),n].indexOf(u)
      if(col>=0){
       const j=k*4+col,x=j%8*192,y=Math.floor(j/8)*216
       ctx.drawImage(gr.canvas,350,70,580,580,x,y,192,192)
       ctx.fillStyle='#fff';ctx.font='12px sans-serif';ctx.fillText(clip+' '+u,x+3,y+207)
      }
      if(++i===timeline.length){gr.render=saved;ok()}
     }catch(e){gr.render=saved;no(e)}
    }
   })
   return [timeline.length,peak,c.toDataURL('image/jpeg',.92).split(',')[1]]
   }""",[hat,style,angle])
   (root/f'{hat}-{angle}.jpg').write_bytes(base64.b64decode(data[2]));print(hat,angle,data[:2],flush=True)
 b.close()
