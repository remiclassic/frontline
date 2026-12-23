import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const root='output/crown-v4/'
const read=n=>JSON.parse(fs.readFileSync(root+n+'.json'))
const number=n=>Math.round(n).toLocaleString('en-US')
const plate=(src,title)=>'<figure><a href="'+src+'"><img src="'+src+'" alt="'+title+'" loading="lazy"></a><figcaption>'+title+'</figcaption></figure>'
const pair=(a,b,c,d)=>'<section>'+plate(a+'.jpg',b)+plate(c+'.jpg',d)+'</section>'
const compare=(file,title)=>pair('baseline/'+file,title+' · V3',file,title+' · V4')
const style=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Crown Gate IV · Ironwild</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#161618;color:#e4d6bb;font:16px/1.55 system-ui}main{max-width:1550px;margin:auto;padding:3vw 5vw}small{letter-spacing:.2em;color:#c99e5c}h1,h2{font-family:Georgia,serif;color:#ffe0a6;font-weight:400;line-height:1.08}h1{font-size:clamp(44px,6vw,94px);margin:.22em 0}h2{margin:1.25em 0 .5em;font-size:clamp(26px,3.2vw,52px)}a{color:#ffcb76}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,435px),1fr));gap:18px}figure{margin:12px 0}figcaption{padding:8px 0}img,video{width:100%;display:block;border-radius:4px}article{position:relative;overflow:hidden}article img+img{position:absolute;inset:0;clip-path:inset(0 0 0 50%)}input{width:100%;accent-color:#e5ad5f}p{max-width:86ch}div{overflow:auto}table{border-collapse:collapse;width:100%;white-space:nowrap}td,th{padding:12px;text-align:right;border-bottom:1px solid #47392e}td:first-child,th:first-child{text-align:left}nav{display:flex;gap:20px;flex-wrap:wrap;margin-bottom:22px}</style><main><small>FRONTLINE &nbsp; / &nbsp; ASCENDANT &nbsp; / &nbsp; WARCAMP</small>`
const nav='<nav><a href="http://127.0.0.1:54984/play.html?camp&fort">Play locally</a><a href="index.html">Review gallery</a><a href="report.html">Performance and validation</a></nav>'
const lod=read('lod')


const strip=(key,title)=>'<h3>'+title+'</h3><section class="three">'+['A','B','C'].map((k,i)=>plate(key+'-'+k+'.jpg',k+' · '+['Vertex shading','Illustrated atlas','Atlas, vertex shading and baked AO'][i])).join('')+'</section>'
const split=(a,b)=>'<article><img src="'+a+'.jpg" alt="'+a+'"><img src="'+b+'.jpg" alt="'+b+'"></article><input type="range" aria-label="Reveal left image" value="50" oninput="this.previousElementSibling.lastElementChild.style.clipPath=\'inset(0 0 0 \'+this.value+\'%)\'">'
const page=style+'<style>.three{grid-template-columns:repeat(3,minmax(0,1fr))}h3{font:normal 24px Georgia;color:#efc790}figure{min-width:0}@media(max-width:860px){.three{grid-template-columns:1fr}}</style><h1>Crown Gate IV</h1>'+nav+
'<nav><a href="#study">Material trials</a><a href="#light">Lighting</a><a href="#camp">Game cameras</a></nav>'+
plate('v4-front.jpg','V4 · afternoon exterior, rendered in Warcamp')+
'<h2>V3 and V4</h2><p>Move the divider to reveal V3 on the left and V4 on the right. Select any still for full resolution.</p>'+split('v3-front','v4-front')+
'<section>'+plate('concept.png','Approved artwork · supplied reference')+plate('v4-front.jpg','V4 · actual gameplay environment')+'</section>'+
'<h2 id="study">Controlled material trials</h2><p>Each row uses the same mesh, camera and studio lights. These are isolated renders of the game modules. V4 uses C with more variation in how the wall logs sample the grain sheet. This bench shows all three treatments using the final palette.</p>'+
strip('wall','Palisade test bay')+strip('gate','Full structure')+strip('wood','Chestnut and walnut')+strip('roof','Shingle edges')+strip('iron','Iron straps')+strip('brass','Shield rim')+strip('stone','Foundation blocks')+strip('fabric','Woven standards')+
'<h2 id="light">Lighting and surface diagnostics</h2>'+compare('paint','Neutral studio')+compare('exterior','Warcamp daylight')+compare('night','Night')+
pair('gate-ao','Baked ambient occlusion only · contrast enhanced','wall-ao','Palisade occlusion only · contrast enhanced')+
pair('gate-ids','Material assignments · gate','wall-ids','Material assignments · palisade')+
'<p>Brown indicates timber, tan indicates exposed cuts, blue indicates iron and gold indicates brass. Red marks roof tiles, teal marks fabric, lavender marks stone and gray marks unmodified vertex colors.</p>'+
pair('only-timber','Timber','only-metal','Aged brass')+pair('only-iron','Iron','only-stone','Stone')+pair('only-roof','Shingles','only-cloth','Fabric')+pair('ink-on','Warcamp · scenery ink on','ink-off','Warcamp · scenery ink off')+split('ink-on','ink-off')+
'<p><a href="atlas.png">Inspect the 1024 × 1024 color atlas</a></p><h2 id="camp">In Warcamp</h2>'+
pair('first-treatment','First hybrid · before metal and pigment adjustments','v4-front','Final hybrid')+compare('timber','Timber joinery')+compare('corner','Brass and shingles')+compare('foundation','Stone')+compare('iron','Iron')+compare('tips','Axe cuts')+compare('banner','Banner')+compare('crest','Crest and lettering')+compare('under','Underside')+
pair('first','First-person camera','third','Third-person camera')+pair('frontQuarter','Exterior','rearQuarter','Courtyard')+
pair('v3-mobile-gl-front','V3 · touch simulation','v4-mobile-gl-front','V4 · touch simulation')+
'<video muted loop controls preload="metadata" src="lod.mp4"></video><p>V4 distance transition · 24 FPS playback</p>'+nav+'</main></html>'
fs.writeFileSync(root+'index.html',page)

const names=['v3','v4','v3-mobile-gl','v4-mobile-gl']
const rows=names.map((name,i)=>{
 const a=read(name)
 return '<tr><td><a href="'+name+'.json">'+['V3','V4','V3 touch simulation','V4 touch simulation'][i]+'</a></td><td>'+a.backend+'</td>'+[a.fps.toFixed(1),a.frameMs.toFixed(2),number(a.calls),number(a.tris),a.materials,a.memory.textures,(a.memory.texturesSize/1048576).toFixed(2),(a.memory.total/1048576).toFixed(1)].map(x=>'<td>'+x+'</td>').join('')+'</tr>'
}).join('')
const base=read('baseline/lod')
const report=style+'<h1>Material review</h1>'+nav+
'<h2>Why the hybrid was selected</h2><p>A makes bevels and changes in surface direction visible but leaves the broad faces of the timber nearly uniform. B supplies grain and wear inside those faces. C adds baked contact shading around the rails, window posts and overhangs. The largest difference is from A to B. C adds depth without another texture or runtime occlusion pass. The bake uses an approximate 16 cm grid when the mesh is built. It increases construction work, which is outside the frame sample.</p>'+
'<p>V3 used one vertex-colored Lambert material and a lightly tinted grain sheet. Its fill term was based on vertex color, so shadowed faces lost much of the variation in the sheet. V4 uses the textured diffuse color for local reflected light. The window and lamp contribution is kept separate. The first hybrid looked too blue on the fittings under the existing sky. A warmer iron ramp and reduced blue in the edge response corrected that cast.</p>'+
'<p>Different surfaces share a shader. Iron and brass use different painted highlight bands and orientation-based highlights. The stone, fabric, timber and shingles use separate color ramps, edge wear and surface patterns. These are baked stylized responses, without separate physically based roughness or metallic maps. The 1024 × 1024 atlas replaces the previous map. Its top strip contains the material swatches and the rest contains seven grain runs. The sign uses the shared lettering sheet.</p>'+
'<h2>Lighting controls</h2><p>The studio trials use a fixed orthographic camera per row, directional light, hemisphere fill and identical vertex positions. The isolated occlusion pass shows a contrast-enhanced visualization of local voxel occupancy baked into near-mesh colors. It is an approximation within each mesh, so nearby objects in a different batch cannot occlude it. The gray regions in the material masks use the underlying vertex colors. The Warcamp ink comparison changes only the scenery depth width from 0.8 to zero for the captured frames. Character ink, color grading, lighting and postprocessing stay enabled. The width is restored after capture. The ink changes contours, while broad timber shading and knots remain visible in both images. The central 800 × 300 crop measured 41.6 dB PSNR between the saved JPEG frames. This is a small overall pixel difference, not a measure of art quality. No global renderer changes were made.</p>'+
'<h2>Matched camera measurements</h2><div><table><tr><th>Run</th><th>Renderer</th><th>FPS</th><th>ms/frame</th><th>Draws</th><th>Triangles</th><th>Materials</th><th>Textures</th><th>Texture MiB</th><th>Renderer MiB</th></tr>'+rows+'</table></div>'+
'<p>Click the version for raw counters. Fresh headless Chrome sessions, NVIDIA GeForce RTX 4070 Laptop GPU, fixed courtyard camera (0, 2 m above terrain, 16), 49° field of view, clear weather at 15:00. WebGPU at High 1366 × 768 and WebGL2 at Medium 844 × 390 with touch emulation and DPR 1. No physical mobile device was tested.</p>'+
'<p>Each frame sample covers 90 live animation intervals after 25 warmup frames, with dynamic resolution off. Draws and triangles are whole-frame means. Materials count visible references before frustum rejection. Memory is a renderer estimate. JPEG readback is separate. These are single samples with background load and moving NPCs. Throughput varied significantly from earlier sessions. A separate capture and regression tests overlapped part of the V4 desktop run. The timing differences cannot be attributed to materials alone.</p>'+
'<p>Tagged fortification geometry including instances and leaves went from '+number(base.near)+' to '+number(lod.near)+' near triangles and from '+number(base.far)+' to '+number(lod.far)+' distant triangles. The sign corner insets account for the added faces. The gate, towers, log bodies, roof, signs and fabric retain the existing architectural dimensions. The shared sign sheet, ground and separate flags are excluded from these geometry counts.</p>'+
'<h2>Regression checks</h2><p>TypeScript passed. Eleven targeted suites passed 86 of 89 tests. The new material checks verify that A, B and C preserve sample positions, produce bounded texture coordinates and finite colors and apply the occlusion bake only to C. The same three failures reproduced on the frozen V3 code. The merchant sightline at warcampAvenue.test.ts line 28 hits one object. The existing western practice-floor check at (−50, −33) and marked-road check at (−32.179, −9.018) also fail. These issues remain open.</p><p>Collision volumes, travel behavior, navigation and network state were left in place. Live multiplayer was not exercised. Vite reported the existing portrait import warnings. No production deployment.</p>'+
'<h2>Local review</h2><p>Start with node tools/fort-local.mjs 54984 and open /play.html?camp&amp;fort. For the unmodified production gate, omit &amp;fort. Run node tools/fort-study.mjs for the prototype bench. Run node tools/fort-v4.mjs once per capture name (v3, v3-mobile-gl, v4, v4-mobile-gl), then node tools/fort-v4-gallery.mjs for the local pages. The frozen V3 source is in the review folder.</p>'+nav+'</main></html>'
fs.writeFileSync(root+'report.html',report)
if(!fs.existsSync(root+'lod.mp4')||fs.statSync(root+'lod89.jpg').mtimeMs>fs.statSync(root+'lod.mp4').mtimeMs)execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','24','-i',root+'lod%d.jpg','-c:v','libx264','-threads','3','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',root+'lod.mp4'])
for(const html of [page,report])for(const [,file] of html.matchAll(/(?:href|src)="([^"]+)"/g))if(!file.startsWith('#')&&!file.startsWith('http')&&!fs.existsSync(root+file))throw Error(file)



