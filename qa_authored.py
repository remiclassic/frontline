from compare import *
import base64,wave
events=json.loads(Path('quay-visemes.json').read_text())
phones='Rest AA AA OH EE AA EE OO OH AA OH AA AA TD TD SS SS TD FV TD TD MBP'.split()
cues=[]
sec=0
for e in events:
 dt=e['duration']
 if dt>0:cues.append([round(sec+dt*.45,5),phones[e['id']]])
 sec+=dt
with wave.open('quay-fixture.wav') as w:assert abs(w.getnframes()/w.getframerate()-sec)<.01
Path('head-qa/quay-keys.json').write_text(json.dumps(cues))
with sync_playwright() as pw:
 b=launch(pw)
 p=open_game(b,'new','gl')
 p.mouse.click(230,270)
 print(p.evaluate("""async ([data,cues])=>{
 const {QuayFilm}=await import('/src/ui/QuayFilm.ts')
 const host=document.createElement('div')
 host.id='recording'
 document.body.append(host)
 document.head.appendChild(document.createElement('style')).textContent='body *:not(#game):not(:has(#game)):not(#recording):not(#recording *){visibility:hidden!important} #game,#recording,#recording *{visibility:visible!important}'
 localStorage.setItem('frontline.bell.auto','off')
 const film=new QuayFilm(g,host,{scene:'intro',cls:'rifleman',look:g.views.lookFor('rifleman')},()=>{})
 window.film=film
 const actor=film.stage.rivet.rig
 await actor.rivet.ready
 const mesh=actor.rivet.parts.find(n=>n.morphTargetDictionary.AA!==undefined)
 const read=k=>mesh.morphTargetInfluences[mesh.morphTargetDictionary[k]]
 const media=new Audio(URL.createObjectURL(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'audio/wav'})))
 media.muted=true;window.media=media;window.cues=cues
 await new Promise((ok,no)=>{media.onloadedmetadata=ok;media.onerror=no})
 const saved=gr.render.bind(gr)
 window.samples=[]
 const keys=['AA','EE','FV','OH','OO','SS','TD','MBP']
 window.maximum=()=>Math.max(...keys.map(read))
 gr.render=()=>{
   const t=media.currentTime
   film.frame(1/30)
   samples.push([t,...keys.map(read),read('Jaw')])
 }
 window.restore=()=>{gr.render=saved;film.dispose();URL.revokeObjectURL(media.src)}
 film.go(1)
 const mismatch=await film.playRecording('wrong line',media,cues)
 const ok=await film.playRecording(film.beat[3],media,cues)
 return {mismatch,ok,line:film.beat[3],duration:media.duration,voices:film.voices().length}
 }""",[base64.b64encode(Path('quay-fixture.wav').read_bytes()).decode(),cues]))
 p.wait_for_function('media.currentTime>.65',timeout=10000)
 p.screenshot(path='head-qa/recorded.jpg')
 result=p.evaluate("""async()=>{
 const settle=async()=>{await frame();await frame();await frame()}
 media.pause();await settle();const paused=maximum()
 media.currentTime=2.8;await media.play();await settle();const seek=[media.currentTime,maximum()]
 while(!media.ended)await frame();await settle()
 const end=samples.at(-1),peak=Math.max(...samples.map(a=>Math.max(...a.slice(1,9))))
 await film.playRecording(film.beat[3],media,cues)
 while(media.currentTime<.75)await frame()
 film.go(1);await settle()
 const changed=[film.index,media.paused,maximum()]
 restore()
 return {paused,seek,end,peak,changed}
 }""")
 print(result)
 assert result["paused"]==0 and result["peak"]>0 and max(result["end"][1:])==0 and result["changed"]==[2,True,0]
 Path('head-qa/quay-data.json').write_text(json.dumps(p.evaluate('samples')))
 b.close()
