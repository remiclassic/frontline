import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const dir='output/forest-v3/', rock=readFileSync('src/world/Outcrop.ts')
const lines=['# Warcamp | Stone and understory','',
'Local study C. The gallery includes interactive clay, detail and rotating views. V2 and V3 share a camera. V1 is an archival view from a different site. The reference crop is the supplied target. The field captures are game frames.',
'','## Complete forest scene','',
'Chrome, fixed path and time per pair, ten warm-up pairs then 48 paired frames alternating dressing on and off. Values below use the complete scene with dressing on. Each version ran separately. Time includes waiting for GPU completion. These short samples can reflect other desktop activity, especially on the emulated touch profile. They do not establish a speedup or physical phone performance.',
'','| Profile | Version | Mean ms | Median ms | p95 ms | Calls | Triangles | Study buffers MiB | Renderer attributes + textures MiB | Dev transfer MiB |','|---|---|---:|---:|---:|---:|---:|---:|---:|---:|']
for(const [p,label] of Object.entries({desktop:'WebGL2 High 1320x888',gpu:'WebGPU High 1320x888',touch:'WebGL2 Low 844x390 touch emulation'})){
 let prev
 for(const v of ['V2','V3']){
  const file=v+'-'+p+'.json'
  const {status:s,metrics:[,m]}=JSON.parse(readFileSync(dir+file))
  const values=[m.mean,m.median,m.p95,m.calls,m.triangles,s[1].bytes/2**20,(s[5][0]+s[5][1])/2**20,s[4]/2**20]
  const row=(key,arr)=>lines.push('| '+[label,key,...arr.map((x,i)=>x.toFixed(i===4?0:2))].join(' | ')+' |')
  row('['+v+']('+file+')',values)
  if(prev)row('Change',values.map((x,i)=>x-prev[i]))
  prev=values
 }
}
lines.push('','Study buffers count generated mesh and instance data. The RGBA ground map increases from 512 to 1024 pixels per side, adding 3 MiB before mipmaps, about 4 MiB with a complete mip chain. Renderer counters overlap these categories and exclude driver overhead. Do not sum the columns.',
'','No additional external model or texture downloads. Both review routes share development modules. The dedicated rock source is '+rock.length+' bytes, '+gzipSync(rock).length+' bytes gzipped. Resource Timing transfer totals include unrelated loading and cache effects. Their difference does not isolate V3 code size.',
'','## Reproduce','',
'From the project root run node tools/grove/serve.mjs and open http://127.0.0.1:5197/tools/forest-v3/. Run node tools/forest-v3/run.mjs then node tools/forest-v3/report.mjs to refresh the stills and measurements. Use node tools/forest-v3/walk.mjs for traversal. Keep this study local pending art review.')
writeFileSync(dir+'review.md',lines.join('\n')+'\n')
