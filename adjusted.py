from compare import *
import base64
root=Path('head-qa/adjusted');root.mkdir(exist_ok=True)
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
 for hat,style in cases:
  for angle in [0,90]:
   data=a.evaluate("""async ([hat,style,angle])=>{
   const c=document.createElement('canvas');c.width=1152;c.height=864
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
   let i=0
   await new Promise((ok,no)=>{
    gr.render=(...args)=>{
     try{
      const clip=seq[Math.floor(i/6)],u=i%6
      r.playMotion(clip,lib.clipSeconds(clip)*[0,.12,.32,.57,.82,1][u],1/30,false)
      r.force.lids=u===2?1:0
      r.rivet.update(false,u===3?.45:0)
      r.root.updateMatrixWorld(true);g.views.batch?.sync()
      saved.apply(gr,args)
      const head=r.joints.head,model=r.rivet.model
      if(!model.matrixWorld.elements.every(Number.isFinite)||model.parent!==head||!model.visible||rig()!==r)throw Error('detached '+clip)
      if(u===1||u===5){
       const j=Math.floor(i/3),x=j%6*192,y=Math.floor(j/6)*216
       ctx.drawImage(gr.canvas,350,70,580,580,x,y,192,192)
       ctx.fillStyle='#fff';ctx.font='12px sans-serif';ctx.fillText(clip+' '+u,x+3,y+207)
      }
      if(++i===seq.length*6){gr.render=saved;ok()}
     }catch(e){gr.render=saved;no(e)}
    }
   })
   return c.toDataURL('image/jpeg',.92).split(',')[1]
   }""",[hat,style,angle])
   (root/f'{hat}-{angle}.jpg').write_bytes(base64.b64decode(data));print(hat,angle,flush=True)
 expected=a.evaluate("""async()=>{
 const {register,saveIdentity,appearanceOf}=await import('/src/core/Captain.ts')
 const {Career}=await import('/src/core/Career.ts')
 const face=appearanceOf({species:'otter',silk:'pine',coat:'cream',eyewear:'round',left:'jade',right:'amber',ears:'long',pattern:'striped',earring:'hoop'})
 const profile=register({...face,name:'Rivet'})
 profile.presets=[face,null,appearanceOf({species:'fox',coat:'natural',silk:'pine'})]
 if(!saveIdentity(profile,localStorage))throw Error('save')
 localStorage.setItem('frontline.career.v1',JSON.stringify({xp:60000}))
 localStorage.setItem('unrelated','keep')
 if(!new Career(localStorage).setLook('helmet','cap'))throw Error('cap')
 return profile
 }""")
 a.reload(wait_until='domcontentloaded')
 a.wait_for_function("window.r07game?.state==='playing'&&r07game.match.player.showBody",timeout=150000)
 actual=a.evaluate("""async()=>{
 const {loadIdentity}=await import('/src/core/Captain.ts')
 const {Career}=await import('/src/core/Career.ts')
 const profile=loadIdentity(localStorage),helmet=new Career(localStorage).data.look.helmet
 const g=r07game,p=g.match.player
 p.captain=profile.captain
 g.views.playerLooks.set('engineer',{...g.views.lookFor('engineer'),helmet})
 for(let i=0;i<5;i++)await new Promise(r=>requestAnimationFrame(r))
 const r=g.views.actor(p).rig;await r.rivet.ready
 return [profile,helmet,localStorage.getItem('unrelated'),r.rivet.model.visible]
 }""")
 assert actual==[expected,'cap','keep',True]
 print('synthetic reload ok',actual[1:])
 a.screenshot(path=str(root/'restored.jpg'))
 b.close()
