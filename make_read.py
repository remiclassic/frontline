from pathlib import Path
s=Path('authored.py').read_text().split(' const mismatch')[0]
s+="""
 window.tts=[]
 const record=()=>tts.push([performance.now(),film.index,!!film.speaking,film.stage.rivetNarration,maximum()])
 window.timer=setInterval(record,35)
 return film.beat
 }"""+'"""'+""",[base64.b64encode(Path('quay-fixture.wav').read_bytes()).decode(),cues]))
 p.wait_for_function('film.voices().length>0',timeout=10000)
 p.locator('#recording button').filter(has_text='Read aloud').click()
 p.wait_for_timeout(6500)
 print(p.evaluate('()=>[film.voices().length,tts.length,tts.filter(a=>a[3]).length,Math.max(...tts.filter(a=>a[3]).map(a=>a[4])),tts.at(-1)]'))
 p.evaluate('film.read()')
 p.wait_for_timeout(800)
 print(p.evaluate('()=>{const before=tts.at(-1); film.go(1);film.silence();return before}'))
 p.wait_for_timeout(400)
 print(p.evaluate('()=>{clearInterval(timer);restore();return tts.at(-1)}'))
 Path('read-aloud.json').write_text(json.dumps(p.evaluate('tts')))
 b.close()
"""
Path('readaloud.py').write_text(s)
