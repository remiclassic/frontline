// Smoke the shipped studios, including a complete action/stance selection
// pass and a match HUD. This test does not estimate hardware frame rates.
import {createServer} from 'vite';
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='node_modules/.motion-review/';
mkdirSync(dir,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:5297,watch:null,hmr:false},
  cacheDir:'node_modules/.vite-motion-lab',optimizeDeps:{entries:['motion.html','review.html']}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch({channel:'chrome',headless:true});
  const page=await browser.newPage({viewport:{width:1376,height:842}});
  const errors=[];
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  page.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,240));});
  const base=server.resolvedUrls.local[0];
  for(const api of ['webgl','gpu']){
    await page.goto(base+'motion.html?'+api);
    await page.waitForFunction(()=>document.getElementById('readout').textContent.includes('pairs'),null,{timeout:30000});
    const mode=await page.locator('#mode').textContent();
    console.log(mode);
    assert.ok(mode.includes(api==='gpu'?'WebGPU':'WebGL 2'),mode);
    await page.check('#bones');
    await page.selectOption('#travel','walk');
    await page.waitForFunction(()=>parseFloat(document.querySelector('#clock').textContent)>.42);
    await page.click('#pause');
    await page.screenshot({path:dir+'lab-'+api+'.png'});
    const result=await page.evaluate(()=>{
      const $=id=>document.getElementById(id);
      const set=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new Event('change'));};
      const counts={};
      for(const id of ['travel','action','style','cast','item']){
        const options=Array.from($(id).options,o=>o.value);
        for(const value of options){
          set(id,value);$('step').click();
          if(/NaN|Infinity/.test($('readout').textContent))throw Error(id+' '+value);
        }
        counts[id]=options.length;
        set(id,id==='travel'?'idle':options[0]);
      }
      return counts;
    });
    console.log(result);assert.ok(result.item>60);
    for(const action of ['creature ride','revive','board','moving deck','sit']){
      await page.selectOption('#action',action);
      await page.evaluate(()=>{for(let i=0;i<64;i++)document.querySelector('#step').click();});
      await page.screenshot({path:dir+'lab-'+action+'-'+api+'.png'});
    }
    await page.selectOption('#travel','walk');
    await page.selectOption('#action','reload');
    await page.selectOption('#rate','30');
    assert.equal(new URL(page.url()).searchParams.get('rate'),'30');
    await page.click('#first');
    await page.waitForSelector('#choices select',{timeout:30000});
    assert.equal(await page.locator('#choices select').nth(2).inputValue(),'reload-moving');
    assert.ok((await page.locator('#status').textContent()).includes(api==='gpu'?'WEBGPU':'WEBGL 2'));
    assert.deepEqual(errors,[]);
  }
  await page.goto(base+'review.html?scene=play&map=valley&third&rig&size=6&nowarm&webgl&clean');
  await page.waitForFunction(()=>document.querySelector('pre')?.textContent.includes('solved'),null,{timeout:90000});
  console.log(await page.locator('pre').first().textContent());
  await page.screenshot({path:dir+'live.png'});
  assert.deepEqual(errors,[]);
}finally{await browser?.close();await server.close();}
