// Run with node tools/warcamp-arrival.mjs [play.html URL] [--returning].
// Fresh context, normal shader preparation, no discarded gameplay frames.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright-core', {
  paths: [process.cwd(), process.cwd() + '/node_modules/.phase8-tools']
}));
const url = new URL(process.argv.slice(2).find(arg => arg.startsWith('http')) ?? 'http://localhost:5173/play.html');
for (const flag of ['camp','debug','notouch']) url.searchParams.set(flag,'');
url.searchParams.delete('nowarm');
const returning = process.argv.includes('--returning');
try {
  const gpu = execFileSync('nvidia-smi',['--query-gpu=utilization.gpu','--format=csv,noheader'],{encoding:'utf8',timeout:3000});
  console.log('GPU use before launch', gpu.trim());
} catch { /* Optional on non-NVIDIA hosts. */ }

const browser = await chromium.launch({channel:'chrome',args:['--disable-gpu-shader-disk-cache']});
try {
  const page = await browser.newPage({viewport:{width:2560,height:1440}});
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  await page.addInitScript(returning => {
    if (returning) localStorage.setItem('frontline.warcamp.arrival.v1','1');
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',dynRes:false,autoQuality:false}));
    let pipelines = 0;
    for (const key of ['createRenderPipeline','createRenderPipelineAsync','createComputePipeline']) {
      const create = GPUDevice.prototype[key];
      GPUDevice.prototype[key] = function(...args) {
        pipelines++;
        return create.apply(this,args);
      };
    }
    const frames = [];
    let previous, cpu, intro, landedFrames = 0;
    // Probe only after a missed frame. Normal runs should not pay for a
    // WebGPU fence per frame. A completed fence during a long gap tells us
    // whether the GPU was still working when the browser stopped presenting.
    let probe, heartbeat;
    function checkGap() {
      if (previous === undefined || probe || performance.now()-previous < 35) return;
      const queue = window.__game?.gr.renderer.backend.device?.queue;
      if (!queue) return;
      const start = performance.now();
      const result = probe = {probeAtMs:Math.round(start-previous), gpuWaitMs:null};
      queue.onSubmittedWorkDone().then(() => {
        result.gpuWaitMs = Math.round(performance.now()-start);
      }, () => { result.deviceLost = true; });
    }
    function sample() {
      const g = window.__game, now = performance.now();
      if (g?.bootMs) {
        if (previous === undefined) {
          heartbeat = setInterval(checkGap, 20);
          const frame = g.frame;
          g.frame = function(...args) {
            const start = performance.now();
            try { return frame.apply(this,args); }
            finally { cpu = performance.now() - start; }
          };
          window.opening = {bootMs:g.bootMs, backend:g.gr.backend, width:g.canvas.width,
            height:g.canvas.height, intro:g.camp.walker.intro, quality:g.settings.data.quality};
        } else if (cpu !== undefined) {
          frames.push({ms:now-previous,cpu,pipelines,intro,probe,hidden:document.hidden});
          probe = undefined;
        } else {
          requestAnimationFrame(sample);
          return;
        }
        cpu = undefined;
        previous = now;
        intro = g.camp.walker.intro;
        pipelines = 0;
        if (frames.length && !frames[frames.length-1].intro) landedFrames++;
        if (frames.length >= 360 && landedFrames >= 120) { clearInterval(heartbeat); window.arrivalFrames = frames; return; }
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  },returning);
  await page.goto(url.href,{waitUntil:'commit'});
  await page.waitForFunction(()=>window.arrivalFrames !== undefined,null,{timeout:180000});
  if (errors.length) throw Error(errors.join('\n'));
  const {opening,frames} = await page.evaluate(()=>({opening:window.opening,frames:window.arrivalFrames}));
  console.log(opening);
  if (opening.intro === returning || opening.width !== 2560 || opening.height !== 1440 ||
      opening.backend !== 'WebGPU' || opening.quality !== 'high') throw Error('Unexpected launch settings');
  function report(label, rows) {
    if (!rows.length) return;
    const percentile = key => rows.map(row=>row[key]).sort((a,b)=>a-b)[Math.floor(rows.length*.95)];
    console.log(label, {
      frames:rows.length, fps:Math.round(rows.length*1000/rows.reduce((s,r)=>s+r.ms,0)),
      p95ms:+percentile('ms').toFixed(2), p95CpuMs:+percentile('cpu').toFixed(2),
      worstMs:+Math.max(...rows.map(r=>r.ms)).toFixed(2),
      overBudget:rows.filter(r=>r.ms>1000/60).length,
      pipelines:rows.reduce((s,r)=>s+r.pipelines,0)
    });
  }
  const stalls = frames.filter(f=>f.ms>=50);
  if (stalls.length) console.log('Slow frames (ms)',stalls.length,
    stalls.sort((a,b)=>b.ms-a.ms).slice(0,5));
  report('Opening',frames.slice(0,45));
  report('Descent',frames.filter(f=>f.intro));
  report('After landing',frames.filter(f=>!f.intro));
} finally { await browser.close(); }
