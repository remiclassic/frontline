// node tools/realm-capture.mjs [warcamp market ...] [--tier=high|low] [--base=path/to/snapshot.json]
// Match the world-detail cameras. Review frames are deterministic structure
// checks, never performance measurements. Use realm-profile for frame timing.
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { globSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { strict as assert } from 'node:assert';

const args=process.argv.slice(2);
const flag=k=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
const out=flag('dir')?flag('dir')+'/':'docs/realm-review/';
const ids=args.filter(a=>!a.startsWith('--'));
const views=readFileSync(out+'views.js','utf8').split('\n')
  .filter(line=>line.startsWith('  {')).map(line=>JSON.parse(line.replace(/,$/,'')));
for(const id of ids)assert(views.some(v=>v.id===id),'Unknown camera '+id);
const base=flag('base');
const sources=new Map(base ? JSON.parse(readFileSync(base,'utf8')) :
  globSync('src/**/*.ts').map(f=>[resolve(f).replaceAll('\\','/'),readFileSync(f,'utf8')]));
// Frostfall is a scenario-only map. Expose its real definition to the
// studio without changing map selection or eligibility in the released game.
for(const [f,body] of sources)if(f.endsWith('/src/Game.ts'))
  sources.set(f,body.replace('if (id === FROSTFALL.id && this.frostOrder)','if (id === FROSTFALL.id)'));
const server=await createServer({plugins:[{name:'review-snapshot',enforce:'pre',
  load(id){return sources.get(id.split('?')[0])}}],configFile:false,
  cacheDir:'node_modules/.realm-capture',server:{host:'127.0.0.1',watch:null,hmr:false,port:5847},logLevel:'error'});
let browser;
try {
  await server.listen();
  browser=await chromium.launch({channel:'chrome',headless:true});
  for(const tier of flag('tier')?[flag('tier')]:['high','low']){
    assert(['high','low'].includes(tier));
    const high=tier==='high', api=high?'webgpu':'webgl';
    const name=(base?'prior-':'')+tier, report=out+name+'.json';
    const page=await browser.newPage({hasTouch:!high});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
    await page.addInitScript(quality=>{
      localStorage.setItem('frontline.warcamp.arrival.v1','1');
      localStorage.setItem('frontline.settings.v1',JSON.stringify({quality,hints:false,autoQuality:false,dynRes:false}));
    },tier);
    for(const {id,scene,map,weather,view,wide} of views){
      if(ids.length&&!ids.includes(id))continue;
      const camp=id==='warcamp';
      const [width,height]=wide?(high?[1920,720]:[1280,480]):camp?(high?[2043,770]:[1362,514]):(high?[1440,810]:[1024,576]);
      await page.setViewportSize({width,height});
      const query=new URLSearchParams({[api]:'',[high?'notouch':'touch']:'',nowarm:'',quality:tier});
      if(!camp) {
        for(const [k,v] of Object.entries({step:'',frames:5,clean:'',time:'morning',lens:wide?54:62,weather,
          map,scene:scene??id,...view&&{view}}))query.set(k,v);
      }
      const url=server.resolvedUrls.local[0]+(camp?'play.html?':'review.html?')+query;
      await page.goto(url,{waitUntil:'commit'});
      if(camp){
        await page.waitForFunction(()=>window.__game?.bootMs>0&&!!__game.camp,null,{timeout:90000});
        await page.evaluate(async()=>{
          const g=window.__game;
          g.camp.close();g.camp.alpine.set(17.65,'clear');
          for(let i=0;i<90;i++)await new Promise(requestAnimationFrame);
        });
      }else await page.waitForFunction(()=>document.querySelector('canvas + img')?.naturalWidth,null,{timeout:90000});
      const row=await page.evaluate(camp=>{
        const g=camp?window.__game:window.review.game, r=g.gr;
        return {backend:r.backend,quality:g.settings.data.quality,touch:g.input.touchMode,
          map:camp?'warcamp':window.review.report().map,
          draws:r.frameCalls,triangles:r.frameTris,geometries:r.renderer.info.memory.geometries,
          textures:r.renderer.info.memory.textures,loadMs:Math.round(g.loadMs)};
      },camp);
      assert.equal(row.map,map,id);
      assert.equal(row.quality,tier);
      assert.equal(row.backend,high?'WebGPU':'WebGL 2');
      assert.equal(row.touch,!high);
      assert(row.draws>0&&row.triangles>0);
      assert.deepEqual(errors,[],id+' '+errors.join(' '));
      await page.screenshot({path:out+name+'-'+id+'.jpg',quality:94,type:'jpeg'});
      const records=existsSync(report)?JSON.parse(readFileSync(report,'utf8')):{};
      records[id]={width,height,...row};
      writeFileSync(report,JSON.stringify(records,null,2)+'\n');
      console.log(name,id,row.draws,row.triangles);
    }
    await page.close();
  }
} finally {await browser?.close();await server.close()}
