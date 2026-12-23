// node tools/loading-review.mjs dist current webgl
// Production build only. Uses an isolated Chrome profile. Keep HTTP and driver
// caches active, and record both initial and repeat loads in that profile.
import {createRequire} from 'node:module'
import {preview} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const [outDir='dist',mode='current',backend='webgl']=process.argv.slice(2)
if(!/^[a-z0-9-]+$/i.test(mode)||!['webgl','gpu'].includes(backend))throw Error('Expected a label and webgl or gpu')
const natural=process.argv.includes('--natural')
const useGPU=backend==='gpu'
mkdirSync('output/trees',{recursive:true})
const server=await preview({configFile:false,build:{outDir},preview:{port:5925,host:'127.0.0.1'}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-automation']})
try{
  const cdp=await browser.newBrowserCDPSession()
  const {gpu}=await cdp.send('SystemInfo.getInfo')
  const args=(await cdp.send('Browser.getBrowserCommandLine')).arguments.filter(x=>/swiftshader|angle|gpu|vsync|headless|frame-rate/.test(x))
  const report={mode,natural,gpuRequested:useGPU,version:browser.version(),args,devices:gpu.devices,status:gpu.featureStatus,runs:[]}
  console.log(report.version,gpu.devices.map(x=>x.deviceString))
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
  const net=await page.context().newCDPSession(page)

  const counters=async()=>Object.fromEntries((await net.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))

  await page.addInitScript(()=>{if(location.protocol==='http:'){
    localStorage.setItem('frontline.warcamp.arrival.v1','1')
    const proto=WebGL2RenderingContext.prototype,counts=window.loadStats={shaders:0,links:0,wait:0,waitMax:0}
    for(const [method,key] of [['compileShader','shaders'],['linkProgram','links'],['getProgramParameter','wait']]){
      const original=proto[method]
      proto[method]=function(...args){let t=performance.now();let r=original.apply(this,args);const d=performance.now()-t;if(key==='wait'){counts.wait+=d;counts.waitMax=Math.max(counts.waitMax,d)}else counts[key]++;return r}
    }
  }})

  for(const kind of ['camp','camp','map=valley','map=valley']){
    await page.goto(server.resolvedUrls.local[0]+'play.html?'+(useGPU?'webgpu':'webgl')+'&touch&quality=low&'+kind,{waitUntil:'commit'})
    await page.waitForFunction(()=>window.__game?.bootMs>0,null,{timeout:180000})
    const result=await page.evaluate(async(natural)=>{
      let g=window.__game,boot=g.bootMs,map=g.loadMs
      const warm={...window.loadStats}
      let last=performance.now(),durations=[]
      for(let i=0;i<(natural?600:80);i++){await new Promise(requestAnimationFrame);const t=performance.now();durations.push(t-last);last=t}
      return {frames:durations.length,over50:durations.filter(t=>t>50).length,backend:g.gr.backend,cam:!!g.camp,boot,map,warm,end:window.loadStats,quality:g.gr.q.post,marks:performance.getEntriesByType('mark').map(x=>[x.name,Math.round(x.startTime)]).slice(-20),worst:Math.max(...durations),first:durations[0],res:performance.getEntriesByType('resource').length}
    },natural)
    if(errors.length)throw Error(errors.join('\n'))
    if(result.backend!==(useGPU?'WebGPU':'WebGL 2')||result.cam!==(kind==='camp'))throw Error('Unexpected backend or destination')
    report.runs.push(result)
    console.log(kind,result.backend,result.boot,'ms, worst early frame',result.worst,'ms')
    writeFileSync('output/trees/load-'+mode+(useGPU?'-gpu':'')+'.json',JSON.stringify(report))
    await page.screenshot({path:'output/trees/play-'+mode+'-'+(useGPU?'gpu':'gl')+report.runs.length+'.png'})
    if(!natural){
      await page.goto('about:blank')
      await net.send('HeapProfiler.collectGarbage')
    }
  }
}finally{await browser.close();await server.close()}

