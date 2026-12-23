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
   const now=performance.now();film.frame((now-(window.lastTick??now))/1000);window.lastTick=now
   samples.push([t,...keys.map(read),read('Jaw')])
 }
 window.restore=()=>{gr.render=saved;film.dispose();URL.revokeObjectURL(media.src)}
 film.go(1)

 window.tts=[]
 const record=()=>tts.push([performance.now(),film.index,!!film.speaking,film.stage.rivetNarration,read('Jaw')])
 window.timer=setInterval(record,35)
 return film.beat
 }""",[base64.b64encode(Path('quay-fixture.wav').read_bytes()).decode(),cues]))
 p.wait_for_function('film.voices().length>0',timeout=10000)
 p.locator('#recording button').filter(has_text='Read aloud').click()
 p.wait_for_timeout(6500)
 print(p.evaluate('()=>[film.voices().length,tts.length,tts.filter(a=>a[3]).length,Math.max(...tts.filter(a=>a[3]).map(a=>a[4])),tts.at(-1)]'))
 p.evaluate('()=>{film.age=0;film.voice=true;film.read()}')
 p.wait_for_timeout(800)
 before=p.evaluate('()=>{const before=tts.at(-1); film.age=12;film.frame(1/60);return before}')
 print(before)
 p.wait_for_timeout(400)
 after=p.evaluate('()=>{clearInterval(timer);restore();return tts.at(-1)}')
 print(after)
 assert before[2] and before[3] and before[4]>0 and after[2:]==[False,False,0]
 Path('head-qa/read-aloud.json').write_text(json.dumps(p.evaluate('tts')))
 b.close()

