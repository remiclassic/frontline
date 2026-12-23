import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const root='output/crown-v3/'
const read=n=>JSON.parse(fs.readFileSync(root+n+'.json'))
const number=n=>Math.round(n).toLocaleString('en-US')
const plate=(src,title)=>'<figure><a href="'+src+'"><img src="'+src+'" alt="'+title+'" loading="lazy"></a><figcaption>'+title+'</figcaption></figure>'
const pair=(a,b,c,d)=>'<section>'+plate(a+'.jpg',b)+plate(c+'.jpg',d)+'</section>'
const compare=(file,title)=>pair('baseline/'+file,title+' · V2',file,title+' · V3')
const style=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Crown Gate III · Ironwild</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#161618;color:#e4d6bb;font:16px/1.55 system-ui}main{max-width:1550px;margin:auto;padding:3vw 5vw}small{letter-spacing:.2em;color:#c99e5c}h1,h2{font-family:Georgia,serif;color:#ffe0a6;font-weight:400;line-height:1.08}h1{font-size:clamp(44px,6vw,94px);margin:.22em 0}h2{margin:1.25em 0 .5em;font-size:clamp(26px,3.2vw,52px)}a{color:#ffcb76}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,435px),1fr));gap:18px}figure{margin:12px 0}figcaption{padding:8px 0}img,video{width:100%;display:block;border-radius:4px}article{position:relative;overflow:hidden}article img+img{position:absolute;inset:0;clip-path:inset(0 0 0 50%)}input{width:100%;accent-color:#e5ad5f}p{max-width:86ch}div{overflow:auto}table{border-collapse:collapse;width:100%;white-space:nowrap}td,th{padding:12px;text-align:right;border-bottom:1px solid #47392e}td:first-child,th:first-child{text-align:left}nav{display:flex;gap:20px;flex-wrap:wrap;margin-bottom:22px}</style><main><small>FRONTLINE &nbsp; / &nbsp; ASCENDANT &nbsp; / &nbsp; WARCAMP</small>`
const nav='<nav><a href="http://127.0.0.1:5393/play.html?camp&fort">Play locally</a><a href="index.html">Review gallery</a><a href="report.html">Performance and validation</a></nav>'
const lod=read('lod')

const still=style+'<h1>Crown Gate III</h1>'+nav+plate('v3-front.jpg','Exterior approach · Warcamp, clear afternoon')+
'<h2>Timber tier</h2><p>Slide between V2 at left and V3 at right. Open any still at full size.</p><article><img src="v2-front.jpg" alt="V2"><img id="latest" src="v3-front.jpg" alt="V3"></article><input type="range" aria-label="Reveal V2" value="50" oninput="document.getElementById(\'latest\').style.clipPath=\'inset(0 0 0 \'+this.value+\'%)\'">'+
pair('../crown-v2/v1-front','V1 · archived Warcamp capture','v2-front','V2 · frozen build')+
'<section>'+plate('v3-front.jpg','V3 · development build')+plate('concept.png','Approved concept · supplied artwork')+'</section>'+
'<h2>Play and approaches</h2>'+pair('first','First person','third','Third person')+pair('frontQuarter','Front quarter','rearQuarter','Rear quarter')+pair('rear','Courtyard elevation','night','Night lighting')+
'<h2>Craftsmanship</h2>'+[['timber','Joinery'],['corner','Swept eaves'],['roof','Shingles'],['foundation','Stone and gravel'],['tips','Axe cuts'],['logs','Palisade'],['banner','Burgundy and gold'],['crest','Shield and drapery'],['under','Soffit lighting']].map(([file,title])=>compare(file,title)).join('')+
'<h2>Neutral studio</h2><p>Procedural kit geometry under the same neutral lighting. Separate runtime flags, lettering and terrain are omitted.</p>'+compare('paint','Neutral light')+compare('clay','Clay')+compare('clayDetail','Relief')+compare('silhouette','Silhouette')+pair('kit','Modular kit','join','Elevation transition')+
'<h2>Distance and graphics</h2>'+pair('v2-mobile-gl-front','V2 · simulated mobile','v3-mobile-gl-front','V3 · simulated mobile')+'<section><figure><video controls muted loop src="../crown-v2/lod.mp4"></video><figcaption>V2 · archived pullback</figcaption></figure><figure><video controls muted loop src="lod.mp4"></video><figcaption>V3 · pullback</figcaption></figure></section><p>Both clips play at 24 FPS. Live performance is measured separately.</p>'+nav+'</main></html>'
fs.writeFileSync(root+'index.html',still)

const runs=['v2','v3','v2-mobile-gl','v3-mobile-gl']
const rows=runs.map((name,i)=>{
 const a=read(name)
 return '<tr><td><a href="'+name+'.json">'+['V2','V3','V2 touch simulation','V3 touch simulation'][i]+'</a></td><td>'+a.backend+'</td>'+[a.fps.toFixed(1),a.frameMs.toFixed(2),number(a.calls),number(a.tris),a.materials,(a.memory.total/1048576).toFixed(1),(a.heap/1048576).toFixed(1)].map(x=>'<td>'+x+'</td>').join('')+'</tr>'
}).join('')
const original=read('baseline/lod')
const report=style+'<h1>Validation and performance</h1>'+nav+
'<h2>Matched courtyard view</h2><div><table><tr><th>Run</th><th>Backend</th><th>FPS</th><th>ms/frame</th><th>Draws</th><th>Triangles</th><th>Materials</th><th>Renderer MiB</th><th>Heap MiB</th></tr>'+rows+'</table></div>'+
'<p>Each row links to raw counters. Fresh headless Chrome sessions, clear afternoon at 15:00, 49° field of view, viewer two metres above the avenue at (0, 16). Both versions ran on the same laptop. WebGPU used High at 1366 × 768. WebGL2 used Medium at 844 × 390 with touch emulation and a device pixel ratio of one. No physical phone or tablet was tested.</p>'+
'<p>Dynamic resolution off, 25 warmup frames and 90 live animation intervals. Draw and triangle totals include the entire frame. Materials are unique references on visible objects before frustum rejection. Renderer allocations and JS heap are separate estimates. The readback timing includes JPEG encoding and is excluded from FPS. Single runs with live NPCs and differing background load cannot establish a sustained speed change.</p>'+
'<h2>Detail budget</h2><p>V2 contained '+number(original.near)+' near and '+number(original.far)+' distant triangles. V3 contains '+number(lod.near)+' near and '+number(lod.far)+' distant triangles, a '+(100*(1-lod.far/lod.near)).toFixed(1)+'% reduction across its transition. Counts include the tagged groups and doors, multiplied by instance count. Shared world batches, flags and labels are separate. The switch distance remains 45 m on desktop and 28 m on touch. Groups drop at 155 m. The additional 1024 × 1024 grain and weave sheet is shared by the fortification material. Flat wall sections still instance complete bays.</p>'+
'<h2>What changed</h2><p>The towers, approach, two-sided crest, travel lane and six perimeter runs keep their V2 placement. A shared painted atlas follows the length of each beam. Selected posts have chipped bevels and carved end grain. The cut surfaces of the palisade now use the log perimeter and an offset ridge. The blunt rope-bound support posts remain visually distinct.</p>'+
'<p>The V2 soffit had little reflected light and its detailed timber faces pointed sideways. V3 turns the painted faces down and adds a local fill weight to the soffit and eaves. The global lighting and ink pipeline are unchanged. Stonework stays confined to small footings. Contact shading comes from the recessed joints, existing shadows and dark ground beds. The concept still has more painterly wear, uneven stone edges and stronger directional sunlight.</p>'+
'<h2>Checks</h2><p>TypeScript passed. Eleven targeted suites passed 85 of 88 tests, including both detail levels, deterministic vertices and atlas coordinates, gate clearance, visitor and Walker checks. The three failures also reproduced with the frozen V2 source. The merchant sightline test at warcampAvenue.test.ts line 28 hits one object. The western practice floor at (−50, −33) and marked road at (−32.179, −9.018) fail the existing warcampWorld checks. These remain open.</p>'+
'<p>Collision declarations, pathfinding, networking and gate interactions were left intact. Live multiplayer and physical mobile hardware were not exercised. Chrome logged the pre-existing Vite portrait import warnings. No production deployment.</p>'+
'<h2>Local review</h2><p>Run node tools/fort-local.mjs 5393 and open /play.html?camp&amp;fort. Omit &amp;fort for the original. To recapture, run node tools/fort-v3.mjs separately for v2, v2-mobile-gl, v3 and v3-mobile-gl, then node tools/fort-v3-gallery.mjs. The V2 source snapshot sits in this review folder. The adjacent crown-v2 folder supplies the archived V1 still and V2 pullback.</p>'+nav+'</main></html>'
fs.writeFileSync(root+'report.html',report)
if(!fs.existsSync(root+'lod.mp4')||fs.statSync(root+'lod89.jpg').mtimeMs>fs.statSync(root+'lod.mp4').mtimeMs)execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','24','-i',root+'lod%d.jpg','-c:v','libx264','-threads','3','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',root+'lod.mp4'])
for(const html of [still,report])for(const [,file] of html.matchAll(/(?:href|src)="([^"]+)"/g))if(!file.startsWith('http')&&!fs.existsSync(root+file))throw Error(file)

