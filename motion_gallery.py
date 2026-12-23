from pathlib import Path
import json,sys,html
d=Path('head-motion')
after,grid=sys.argv[1:]
q=json.loads((d/grid/'r07.json').read_text())
before=json.loads((d/'gridProbe'/'r07.json').read_text())
out="""<!doctype html><html lang=en><meta charset=utf-8><title>Engineer | Valley combat</title>
<style>body{font:16px/1.5 system-ui;background:#131b20;color:#e9f4f6;margin:2% auto;width:min(1200px,95%)}h1{margin-bottom:0}a{color:#a6dfe4}section{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}figure{margin:0}img{display:block;width:100%}button,select{padding:.5em;background:#243941;color:white;border:1px solid #90bfc9}input{width:52%}small{color:#a3c7cb}header{position:sticky;top:0;background:#131b20;padding:8px 0}summary{cursor:pointer;margin:12px 0;font-size:18px}figcaption{margin:4px 0} @media(max-width:750px){section{grid-template-columns:repeat(2,1fr)}}</style>
<h1>Engineer · Valley</h1><p>Local WebGL2 samples · <a href="README.md">Methods and limits</a> · <a href="final.txt">Movement data</a></p>
<h2>Crouched supply pickup</h2>
<p>Fixed camera relative to the actor. Use the slider to compare corresponding times. Playback advances through saved frames in slow motion. The 120 Hz detail view includes consecutive frames.</p>
<header><select id="rate"><option value="20">50 ms interval</option><option>30</option><option>60</option><option>120</option><option value="detail">120 Hz detail</option></select> <button id="play">Play</button> <input id="range" type="range" min=0 value=0 aria-label="Sample"> <output id="at"></output></header>"""
def row(paths,labels,live=False):
 global out
 out+='<section>'
 for path,label in zip(paths,labels):
  if not live:assert (d/path).exists()
  out+=f'<figure><figcaption>{html.escape(label)}</figcaption><a href="{path}"><img alt="{html.escape(label)}" '+('class="motion"' if live else 'loading="lazy"')+f' src="{path}"></a></figure>'
 out+='</section>'
labels=['Native · before','Native · revised','R07 · before','R07 · revised']
row([f'{folder}/{s}-s20-1.jpg' for s in ['native','r07'] for folder in ['before',after]],labels,True)
out+="""<script>
const rate=document.querySelector('#rate'),slider=document.querySelector('#range'),at=document.querySelector('#at'),play=document.querySelector('#play')
let timer
function draw(){
 const detail=rate.value==='detail',hz=detail?120:Number(rate.value)
 slider.max=detail?11:hz===20?12:17
 const i=+slider.value,n=detail?6+i:hz===20?1+i:(1+i)*hz/30
 at.value=hz+' Hz · '+(1000*n/hz).toFixed(1)+' ms'
 for(const el of document.querySelectorAll('.motion')){
  const path=el.getAttribute('src').replace(/-s[0-9]+-[0-9]+[.]jpg/,'-s'+hz+'-'+n+'.jpg')
  el.src=path;el.parentNode.href=path
 }
}
play.onclick=()=>{if(timer){clearInterval(timer);timer=null;play.textContent='Play'}else{timer=setInterval(()=>{slider.value=(+slider.value+1)%(+slider.max+1);draw()},210);play.textContent='Pause'}}
slider.oninput=draw;rate.onchange=()=>{slider.value=0;draw()};draw()
</script>
<h2>Combat and equipment</h2><p>Earlier columns include the supply correction but precede the equipment changes. The second pack angle changed after occlusion. Click any image for the saved crop.</p>"""
for r in q['rows'][0]['samples']:
 n=r['name']
 out+='<details '+('open' if n in ['ammoProne','silverHigh','back'] else '')+'><summary>'+html.escape(n+' · '+r['slot']+' · '+str(r['look']))+'</summary>'
 row([f'{folder}/{s}-{n}.jpg' for s in ['native','r07'] for folder in ['gridProbe',grid]],labels)
 out+='</details>'
(d/'index.html').write_text(out,encoding='utf8')
