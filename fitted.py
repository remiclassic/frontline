from compare import *
import base64
def sheet(p,label,entries):
 for i in range(0,len(entries),16):
  batch=entries[i:i+16]
  data=p.evaluate("""async batch=>{
    const c=document.createElement('canvas');c.width=960;c.height=252*Math.ceil(batch.length/4)
    const ctx=c.getContext('2d')
    const base=g.views.lookFor('engineer')
    for(let [j,item] of batch.entries()){
      const [name,hat,style,clip,angle,lid,shape]=item
      if(!clip){
        g.views.playerLooks.set('engineer',{...base,helmet:hat})
        p.captain=style?{species:'otter',coat:'natural',silk:'pine',name:'Rivet',...style}:undefined
      }
      window.r07angle=angle
      await frame();await frame()
      let r=rig()
      if(r.rivet)await r.rivet.ready
      if(!r.rivet?.model)throw Error('native fallback '+name)
      r.force.lids=lid
      if(clip&&r.rivet.speech)r.rivet.speech.stop()
      if(shape)r.rivet.speech.play({currentSrc:'fixture',currentTime:0},[{time:0,pose:{[shape]:1}}])
      else r.rivet.speech.stop()
      await new Promise((ok,fail)=>{
        const render=gr.render
        gr.render=(...args)=>{
          gr.render=render
          try{
            if(clip){r.playMotion(clip,window.library.clipSeconds(clip)*.47,1/30);r.root.updateMatrixWorld(true);g.views.batch?.sync()}
            render.apply(gr,args)
            const h=r.joints.head
            if(!h.matrixWorld.elements.every(Number.isFinite))throw Error(name+' invalid matrix')
            const x=j%4*240,y=Math.floor(j/4)*252,a=gr.canvas,k=a.height*.67
            ctx.drawImage(a,(a.width-k)/2,(a.height-k)/2,k,k,x,y,240,232)
            ctx.fillStyle='#141c28';ctx.fillRect(x,y+232,240,20)
            ctx.fillStyle='white';ctx.font='13px sans-serif';ctx.fillText(name,x+6,y+247,228)
            ok()
          }catch(e){fail(e)}
        }
      })
    }
    return c.toDataURL('image/jpeg',.94).split(',')[1]
  }""",batch)
  name=f'fit-{label}{i//16}.jpg'
  Path(name).write_bytes(base64.b64decode(data))
  print(name,len(batch),flush=True)
if __name__=='__main__':
 with sync_playwright() as pw:
  b=launch(pw)
  p=open_game(b,'new','gl','&r07view=0')
  hats,clips=p.evaluate("""async()=>{
    const {stitches}=await import('/src/core/Stitches.ts'),{armorDyes}=await import('/src/core/ArtisanLook.ts')
    window.library=await import('/src/render/creatures/LibraryPose.ts')
    return [['standard','cap','boonie','beret','visor','graveking','dawnwoken','royal-dawn','royal-eclipse','royal-wildwood','made-hood','made-goggles',...Object.keys(armorDyes).map(k=>'made-'+k),...stitches.filter(s=>s.style[0]).map(s=>'stitch-'+s.id)],library.motionClips]
  }""")
  print(hats,len(clips))
  sheet(p,'hats',[[hat,hat,None,None,a,0,None] for a in [0,90,180] for hat in hats])
  styles=[dict(coat='cream',pattern='striped',eyewear='round',left='jade',ears='long'),dict(coat='silver',eyewear='patch',marking='diamond',ears='short'),dict(coat='midnight',hood='hood',earring='gold' if False else 'hoop',eyewear='monocle'),dict(coat='russet',pattern='mask',whiskers='curled',earring='feather',tuft='crest'),dict(scar='twin',notch='double',cheeks='fluffy',ornament='rose'),dict(coat='copper',marking='blaze',earring='steel',pattern='piebald'),dict(pattern='brindle',coat='smoke',whiskers='fan',ears='tilted'),dict(pattern='spotted',coat='biscuit',marking='patch',ornament='leaf')]
  sheet(p,'faces',[[str(i)+' '+str(a),'standard',s,None,a,0,None] for a in [0,90,180,-90] for i,s in enumerate(styles)])
  sheet(p,'mouth',[[k+' '+str(l),'standard',None,None,0,l,k] for l in [0,.5,1] for k in ['AA','EE','OH','OO','SS','TD','MBP','FV']])
  sheet(p,'motion',[[k,'standard',None,k,a,0,None] for a in [90,0,180] for k in clips])
  b.close()
