from pathlib import Path
def edit(p,a,b):
 p=Path(p);s=p.read_text('utf8');assert a in s,a;p.write_text(s.replace(a,b,1),'utf8')
edit('src/render/creatures/Faces.ts','function goggles(','export function goggles(')
edit('src/render/creatures/CharacterRig.ts','    if(character===\'fox\'&&!variant){',"""    if(character==='otter' && !variant && s.isPlayer) {
      (window as any).rivet=this
      import('../../../preview.js').then(m=>m.mount(this, wardrobe)).catch(console.error)
    }
    if(character==='fox'&&!variant){""")
edit('src/main.ts','const choice = selectCaptain();',"const choice = Promise.resolve('normal' as const);")
edit('src/main.ts','await game.boot(entry);',"""await game.boot(entry);
  const q=new URLSearchParams(location.search)
  if(!q.has('menu')){
    game.choice.cls=q.has('fox')?'rifleman':'engineer'
    game.settings.data.thirdPerson=true
    ;(game as any).autoDeploy=true
    game.startMatch(true)
  }""")
edit('src/Game.ts','this.views = new EntityViews(this.gr.scene, m, this.world.flags, outfits',"""const hat=new URLSearchParams(location.search).get('hat')
    if(hat&&['standard','cap','beret','boonie','visor'].includes(hat))outfits.get('engineer')!.helmet=hat
    this.views = new EntityViews(this.gr.scene, m, this.world.flags, outfits""")
edit('src/Game.ts','      this.gr.render(glass?',"""      const w=window as any,r=w.rivet,c=this.gr.camera
      r?.faceUpdate?.()
      const saved=w.angle && r?.root.visible && this.match?.player.showBody ? [c.position.clone(),c.quaternion.clone()] : null
      if(saved){
        const h=r.head, t=h.localToWorld(new THREE.Vector3(0,.10,0))
        const a=w.angle*Math.PI/180
        c.position.copy(h.localToWorld(new THREE.Vector3(.79*Math.sin(a),.14,-.79*Math.cos(a))))
        c.lookAt(t)
      }
      this.gr.render(glass?""")
edit('src/Game.ts','      if(import.meta.env.DEV)this.submissions++;',"""      if(saved){c.position.copy(saved[0]);c.quaternion.copy(saved[1]);c.updateMatrixWorld()}
      if(import.meta.env.DEV)this.submissions++;""")
s=Path('../RivetSpeech07/module.js').read_text('utf8').splitlines()
Path('preview.js').write_text('\n'.join(s[:9]+s[46:67])+"""
export async function mount(r,look){
 const q=new URLSearchParams(location.search),hat=look?.helmet||'standard'
 if(q.has('native')||!['standard','cap','beret','boonie','visor'].includes(hat))return
 const o=(await get('seven',async()=>(await new GLTFLoader().loadAsync('/Rivet07.glb')).scene)).clone()
 o.rotation.y=Math.PI;o.scale.setScalar(.365);o.position.set(0,.034,.006)
 for(const k of [...(q.has('bare')?[]:[hat==='standard'?'standard':'lower']),...(hat==='standard'?[]:[hat])])o.add(new T.Mesh(gear(k),r.head.material))
 const parts=[]
 o.traverse(n=>{if(n.morphTargetDictionary)parts.push(n)})
 fitNeck(r)
 for(const n of [r.head,r.expression,r.lids,...r.ears])n.layers.mask=0
 r.head.add(o)
 r.r07=o
 r.faceUpdate=()=>{for(const n of parts){
 const i=n.morphTargetDictionary.Blink
 if(i!=null)n.morphTargetInfluences[i]=r.lids.visible?r.lids.scale.y:0
 }}
}
""",'utf8')
edit('src/main.ts','const choice = Promise.resolve(\'normal\' as const);',"""window.addEventListener('keydown',e=>{if(e.code==='KeyJ'){const w=window as any;w.angle=({0:360,360:90,90:180,180:0} as any)[w.angle||0]}})
  const choice = Promise.resolve('normal' as Awaited<ReturnType<typeof selectCaptain>>);""")
