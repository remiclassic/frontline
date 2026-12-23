from compare import *
with sync_playwright() as pw:
 b=launch(pw)
 p=open_game(b,'new','gl')
 p.on('console',lambda m:print(m.text[:200]) if 'Gull Quay' in m.text else None)
 print(p.evaluate("""async()=>{
 const {QuayFilm}=await import('/src/ui/QuayFilm.ts')
 const host=document.createElement('div');document.body.append(host)
 localStorage.setItem('frontline.bell.auto','off')
 const film=new QuayFilm(g,host,{scene:'intro',cls:'rifleman',look:g.views.lookFor('rifleman')},()=>{})
 const rig=film.stage.rivet.rig
 await rig.rivet.ready
 const mesh=rig.rivet.parts.find(n=>n.morphTargetDictionary.Jaw!==undefined)
 const voice=film.voices().length
 window.film=film;window.jaws=[]
 const prev=gr.render.bind(gr);window.restore=()=>{gr.render=prev;film.dispose()}
 gr.render=()=>{film.frame(1/30);jaws.push([film.index,mesh.morphTargetInfluences[mesh.morphTargetDictionary.Jaw],film.rivetNarration])}
 if(voice){film.voice=true}
 film.go(1)
 return [voice,film.beat,rig.rivet.model.visible]
 }"""))
 p.wait_for_timeout(1400)
 p.screenshot(path='quay.jpg')
 print(p.evaluate("""async()=>{film.go(1);for(let i=0;i<15;i++)await frame()
 const result=[Math.max(...jaws.filter(a=>a[0]===1).map(a=>a[1])),jaws.at(-1),!!film.stage]
 restore();return result}"""))
 b.close()
