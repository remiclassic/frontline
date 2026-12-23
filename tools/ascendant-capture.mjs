// node tools/ascendant-capture.mjs [--tier=low] [--shots=main,wide] [street capital ...]
// One real game load per environment. Review views use fixed time and terrain-relative heights.
import { angles } from './ascendant-angles.mjs';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { globSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { strict as assert } from 'node:assert';

const args=process.argv.slice(2);
const flag=k=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
const out='docs/ascendant-review/';
const ids=args.filter(a=>!a.startsWith('--'));
const views=readFileSync('docs/district-review/views.js','utf8').split('\n')
  .filter(line=>line.startsWith('  {')).map(line=>JSON.parse(line.replace(/,$/,'')));
for(const id of ids)assert(views.some(v=>v.id===id),'Unknown camera '+id);
const base=flag('base');
const shots=flag('shots')?.split(',');
const sources=new Map(base ? JSON.parse(readFileSync(base,'utf8')) :
  globSync('src/**/*.ts').map(f=>[resolve(f).replaceAll('\\','/'),readFileSync(f,'utf8')]));
// Atlas code must match its current assets. The full-screen atlas is
// closed during every environment and hub capture.
if(base)for(const f of sources.keys())if(f.includes('/src/ui/ascendant/'))sources.delete(f);
// Frostfall is a scenario-only map. Expose its real definition to the
// studio without changing map selection or eligibility in the released game.
for(const [f,body] of sources)if(f.endsWith('/src/Game.ts'))
  sources.set(f,body.replace('if (id === FROSTFALL.id && this.frostOrder)','if (id === FROSTFALL.id)'));
const server=await createServer({plugins:[{name:'review-snapshot',enforce:'pre',
  load(id){return sources.get(id.split('?')[0])}}],configFile:false,
  cacheDir:'node_modules/.ascendant-capture',server:{host:'127.0.0.1',watch:null,hmr:false,port:5863},logLevel:'error'});
let browser;
try {
  await server.listen();
  browser=await chromium.launch({channel:'chrome',headless:true});
  for(const tier of flag('tier')?[flag('tier')]:['high','low']){
    assert(['high','low'].includes(tier));
    const high=tier==='high', api=high?'webgpu':'webgl';
    const name=(base?'prior-':'')+tier;
    const page=await browser.newPage({hasTouch:!high});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
    await page.addInitScript(quality=>{
      localStorage.setItem('frontline.warcamp.arrival.v1','1');
      localStorage.setItem('frontline.settings.v1',JSON.stringify({quality,hints:false,autoQuality:false,dynRes:false}));
    },tier);
    for (const v of views.slice(0,41)) {
      const {id,map,weather,scene,view}=v;
      if(ids.length&&!ids.includes(id))continue;
      const camp=id==='warcamp';
      const size=wide=>wide?(high?[1920,720]:[1280,480]):camp?(high?[2043,770]:[1362,514]):(high?[1440,810]:[1024,576]);
      const [width,height]=size(false);
      await page.setViewportSize({width,height});
      const query=new URLSearchParams({[api]:'',[high?'notouch':'touch']:'',nowarm:'',quality:tier});
      if(!camp)for(const [k,val] of Object.entries({step:'',frames:5,clean:'',time:'morning',lens:62,weather,
        map,scene:scene??id,...view&&{view}}))query.set(k,val);
      const url=server.resolvedUrls.local[0]+(camp?'play.html?':'review.html?')+query;
      await page.goto(url,{waitUntil:'commit'});
      if(camp){
        await page.waitForFunction(()=>window.__game?.bootMs>0&&!!__game.camp,null,{timeout:90000});
        await page.evaluate(async()=>{
          const g=window.__game;
          g.camp.close();g.camp.alpine.set(17.65,'clear');
          for(let i=0;i<90;i++)await new Promise(requestAnimationFrame);
          await g.gr.renderer.setAnimationLoop(null);
        });
      }else await page.waitForFunction(()=>document.querySelector('canvas + img')?.naturalWidth,null,{timeout:90000});
      const {primary,interior}=await page.evaluate(camp=>{
        const g=camp?window.__game:window.review.game;
        if(camp)return {primary:[0,2.3,30,0,.09]};
        const {x,y,z,yaw,pitch}=g.fixedCam;
        const distance=s=>Math.hypot(s.x-x,s.z-z);
        const house=g.world.dyn.shells.filter(s=>s.kind==='house'&&s.doors.length&&s.room&&s.w>4&&s.d>4)
          .sort((a,b)=>distance(a)-distance(b))[0];
        const h=(x,z)=>g.terrain.heightAt(x,z);
        const result={primary:[x,y-h(x,z),z,yaw,pitch]};
        if(house&&distance(house)<82) {
          const door=house.doors[0], angle=Math.atan2(house.x-door.x,house.z-door.z);
          const u=house.x+Math.sin(angle)*house.d*.24,v=house.z+Math.cos(angle)*house.d*.24;
          result.interior=[u,house.y+1.58-h(u,v),v,angle+.34,-.09,76];
        }
        return result;
      },camp);
      const survey=angles(id,primary);
      if(interior)survey.inside=interior;
      if(id==='capital')survey.inside=[90,2,-82,0,.155,72];
      const records={};
      for(const [key,pose] of Object.entries(survey)){
        if(shots&&!shots.includes(key))continue;
        const wide=key==='wide';
        const [w,h]=size(wide);
        await page.setViewportSize({width:w,height:h});
        const {jpeg,...row}=await page.evaluate(({camp,pose,key})=>{
          const g=camp?window.__game:window.review.game, gr=g.gr, canvas=g.canvas;
          gr.resize();
          const [x,h,z,yaw,pitch,fov=62]=pose;
          const y=(camp?g.camp.walker.y:g.terrain.heightAt(x,z))+h;
          if (key!=='main') {
            if(camp) {
              gr.camera.position.set(x,y,z);gr.camera.rotation.set(pitch,yaw,0,'YXZ');
              gr.camera.fov=fov;gr.camera.updateProjectionMatrix();
            }else Object.assign(g.fixedCam,{x,y,z,yaw,pitch,fov});
          }
          if(key!=='main') for(let i=0;i<4;i++){
            if(camp)gr.render();else g.frame(g.last+1000/60);
          }
          const jpeg=key==='main'?null:canvas.toDataURL('image/jpeg',.92).split(',')[1];
          return {jpeg,backend:gr.backend,map:camp?'warcamp':window.review.report().map,touch:g.input.touchMode,quality:g.settings.data.quality,
            pose:[...gr.camera.position.toArray(),gr.camera.rotation.y,gr.camera.rotation.x,gr.camera.fov],width:canvas.width,height:canvas.height,
            draws:gr.frameCalls,triangles:gr.frameTris,loadMs:Math.round(g.loadMs),textures:gr.renderer.info.memory.textures};
        },{camp,pose,key});
        assert.equal(row.map,map,id);
        assert.equal(row.backend,high?'WebGPU':'WebGL 2');assert.equal(row.quality,tier);
        assert.equal(row.touch,!high);assert(row.draws>0&&row.triangles>0);
        assert.deepEqual([row.width,row.height],[w,h]);assert(row.pose.every(Number.isFinite),key+' camera');
        assert.deepEqual(errors,[],id+' '+errors.join(' '));
        const file=out+name+'-'+id+(key==='main'?'':'-'+key)+'.jpg';
        if(jpeg)writeFileSync(file,Buffer.from(jpeg,'base64'));else await page.screenshot({path:file,type:'jpeg',quality:94});
        records[key]=row;
      }
      const report=out+name+'.json';
      const all=existsSync(report)?JSON.parse(readFileSync(report,'utf8')):{};
      all[id]=shots?{...all[id],...records}:records;
      writeFileSync(report,JSON.stringify(all,null,2)+'\n');
      console.log(name,id,Object.keys(records).length,records.main?.draws,records.main?.triangles);
    }
    await page.close();
  }
} finally {await browser?.close();await server.close()}
