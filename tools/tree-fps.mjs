// node tools/tree-fps.mjs [baseline snapshot directory] [woods|meadow]
// On hybrid Windows CPUs, python tools/tree-fps-windows.py accepts the same arguments.
// Real-time ABBA test in one Chrome process. Keep the browser visible to its
// scheduler by reusing a single tab. The snapshot and current build share assets.
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {createServer} from 'vite'
import {mkdirSync,readFileSync,globSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const out='output/trees/'
const baseline=process.argv[2]??'node_modules/.tree-round5'
const scene=process.argv[3]??'woods'
if(!['woods','meadow'].includes(scene))throw new Error('Expected woods or meadow')
const mask=process.env.TREE_CPU_MASK
const prefix=out+'round5-'+scene+(mask?'-controlled':'')+'-fps'
mkdirSync(out,{recursive:true})
const versions=[baseline,'.'].map(root=>
  new Map(globSync('src/**/*.ts',{cwd:root}).map(f=>[resolve(f).replaceAll('\\','/'),readFileSync(resolve(root,f),'utf8')]))
)
let source=versions[0]
if(!source.size)throw new Error('Missing baseline source in '+baseline+'/src')
const server=await createServer({configFile:false,logLevel:'error',optimizeDeps:{entries:['review.html','play.html']},
  plugins:[{name:'tree-profile',enforce:'pre',load(id){return source.get(id.split('?')[0])}}],
  server:{host:'127.0.0.1',watch:null,hmr:false,port:5901},cacheDir:'node_modules/.trees-before'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-automation']})
try{
  const cdp=await browser.newBrowserCDPSession()
  const {gpu}=await cdp.send('SystemInfo.getInfo')
  const args=(await cdp.send('Browser.getBrowserCommandLine')).arguments.filter(x=>/swiftshader|angle|gpu|vsync|headless|frame-rate/.test(x))
  const report={scene,baseline,version:browser.version(),args,devices:gpu.devices,status:gpu.featureStatus,runs:[]}
  console.log(report.version,gpu.devices.map(x=>x.deviceString))
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  page.on('pageerror',e=>console.error(e.message))
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
  const net=await page.context().newCDPSession(page)
  await net.send('Performance.enable')
  const counters=async()=>Object.fromEntries((await net.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
  await net.send('Network.setCacheDisabled',{cacheDisabled:true})
  await page.addInitScript(()=>{if(location.protocol==='http:')localStorage.setItem('frontline.warcamp.arrival.v1','1')})
  for(const version of [0,1,1,0]){
    await page.goto('about:blank')
    // Keep discarded documents out of the next sample. Never collect in a
    // game page. In-page GC and all slow frames still count toward the result.
    let cleanup
    if(report.runs.length){
      const before=await net.send('Runtime.getHeapUsage')
      const start=performance.now()
      await net.send('HeapProfiler.collectGarbage')
      const after=await net.send('Runtime.getHeapUsage')
      cleanup={before,after,ms:performance.now()-start}
    }
    const idle=await page.evaluate(async()=>{
      const samples=[]
      let last
      for(let i=0;i<=125;i++){
        const t=await new Promise(requestAnimationFrame)
        if(i>5)samples.push(t-last)
        last=t
      }
      return samples
    })
    if(source!==versions[version]){
      source=versions[version]
      server.moduleGraph.invalidateAll()
    }
    const url=server.resolvedUrls.local[0]+'review.html?webgl&touch&nowarm&quality=low&clean&time=morning&lens=62&weather=clear&map=valley&scene=woods&gpu'+(scene==='meadow'?'&view=-83,1.68,205,-1.12,.08':'')
    await page.goto(url,{waitUntil:'commit'})
    await page.waitForFunction(()=>!!window.review?.game,null,{timeout:150000})
    if(mask){
      const {processInfo}=await cdp.send('SystemInfo.getProcessInfo')
      const ids=processInfo.filter(p=>p.type==='renderer').map(p=>Number(p.id))
      const masks=execFileSync('powershell.exe',['-NoProfile','-Command',
        `Get-Process -Id ${ids.join(',')} | ForEach-Object { $_.ProcessorAffinity.ToInt64() }`],
        {windowsHide:true,encoding:'utf8'}).trim().split(/\s+/)
      if(!ids.length || masks.length!==ids.length || masks.some(m=>BigInt(m)!==BigInt(mask)))
        throw new Error('Chrome did not inherit the requested CPU affinity: '+masks)
      report.cpuMask=mask
    }
    const startCounters=await counters()
    const row=await page.evaluate(async()=>{
      const g=window.review.game,r=g.gr,gl=r.renderer.domElement.getContext('webgl2')
      const ext=gl.getExtension('WEBGL_debug_renderer_info')
      const adapter=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
      const frames=[]
      // Time identical work on the renderer thread outside the measured interval.
      // Keep the result observable, and use the median to limit timer noise.
      function probe(){
        let hash=321
        const times=[]
        for(let i=0;i<9;i++){
          const start=performance.now()
          for(let n=0;n<720000;n++)hash=Math.imul(hash^n,16777619)
          times.push(performance.now()-start)
        }
        return {hash,ms:times.sort((a,b)=>a-b)[4]}
      }
      let warmProbe
      let last,start,wall,queries,startUTC
      for(let i=0;i<=720;i++){
        const t=await new Promise(requestAnimationFrame)
        if(i===60)warmProbe=probe()
        if(i===120){startUTC=new Date().toISOString();start=performance.now();queries=r.gpuSamples.length}
        if(i>120)frames.push([t-last,performance.now()-wall,g.renderMs,g.frameMs,r.frameTris,r.frameCalls,r.shadowTick,document.hidden])
        last=t
        wall=performance.now()
      }
      return {startUTC,endUTC:new Date().toISOString(),adapter,elapsed:performance.now()-start,frames,warmProbe,endProbe:probe(),width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,
        camera:g.fixedCam,quality:g.settings.data.quality,shadows:r.sun.castShadow,gpu:r.gpuSamples.slice(queries)}
    })
    const avg=a=>a.reduce((x,y)=>x+y,0)/a.length
    if(scene==='meadow' && (row.camera.x!==-83 || row.camera.z!==205))throw new Error('Unexpected meadow camera')
    const dt=row.frames.map(x=>x[0]).sort((a,b)=>a-b)
    const stats={idle:1000/avg(idle),fps:1000/avg(dt),wallFPS:600000/row.elapsed,p50:dt[299],p95:dt[569],p99:dt[593],
      low:1000/avg(dt.slice(594)),render:avg(row.frames.map(x=>x[2])),tris:avg(row.frames.map(x=>x[4])),
      calls:avg(row.frames.map(x=>x[5])),gpuMs:row.gpu.length?avg(row.gpu):null}
    console.log(version,row.adapter,stats)
    const endCounters=await counters()
    const browserWork={}
    for(const key of ['RecalcStyleCount','RecalcStyleDuration','LayoutCount','LayoutDuration'])
      browserWork[key]=endCounters[key]-startCounters[key]
    report.runs.push({version,cleanup,idle,stats,browserWorkIncludingWarmup:browserWork,...row})
    const probes=report.runs.flatMap(r=>[r.warmProbe.ms,r.endProbe.ms])
    report.warnings=[]
    if(Math.max(...probes)>Math.min(...probes)*1.25)
      report.warnings.push('CPU probe times vary by over 25%. Host speed changed during the comparison.')
    for(const version of [0,1]){
      const fps=report.runs.filter(r=>r.version===version).map(r=>r.stats.fps)
      if(fps.length===2 && Math.max(...fps)>Math.min(...fps)*1.10)
        report.warnings.push('Repeated '+(version?'current':'baseline')+' FPS differs by over 10%.')
    }
    writeFileSync(prefix+'.json',JSON.stringify(report))
    const table=['| Run | Idle Hz | FPS | 1% low | P50 ms | P95 ms | P99 ms | Render CPU ms | GPU ms | Draw calls | Triangles |',
      '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
    for(const [i,run] of report.runs.entries()){
      const t=run.stats
      const values=[t.idle,t.fps,t.low,t.p50,t.p95,t.p99,t.render,t.gpuMs,t.calls,t.tris]
      table.push('| '+['A1','B1','B2','A2'][i]+' | '+values.map((v,k)=>v==null?'N/A':v.toFixed(k===9?0:k===6||k===7?2:1)).join(' | ')+' |')
    }
    if(report.warnings.length){
      table.push('',...report.warnings,'Avoid attributing this timing difference to the code change.')
      console.warn(report.warnings.join(' '))
    }
    writeFileSync(prefix+'.md',table.join('\n')+'\n')
  }
}finally{await browser.close();await server.close()}
