// Focused browser pass. A running Vite server can be shared with animation-perf.
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const base=process.argv[2]||'http://127.0.0.1:5173/';
const dir='node_modules/.dec14-review/';
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 for(const api of ['webgl','gpu']){
  const page=await browser.newPage({viewport:{width:1376,height:842}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/GPUValidationError|Invalid CommandBuffer|shader error|Post-processing failed/i.test(m.text()))errors.push(m.text().slice(0,250));});
  await page.goto(new URL('motion.html?'+api+'&travel=idle&action=aim&speed=0.25',base).href);
  await page.waitForFunction(()=>parseFloat(document.querySelector('#clock')?.textContent)>.34);
  assert.match(await page.locator('#mode').textContent(),api==='webgl'?/WebGL 2/:/WebGPU/);
  await page.click('#pause');
  await page.uncheck('#contacts');
  const paused=await page.textContent('#clock');
  await page.check('#close');
  assert.equal(await page.textContent('#clock'),paused);
  for(const [cast,action,item,travel,frames] of [
     ['fox','aim','rifle','idle',45],['rabbit','inspect','pistol','walk',105],
     ['beaver','reload','lmg','back left',87],['squirrel','aim','dmr','idle',46],
     ['otter','wave','rifle','idle',84],['stag','salute','rifle','idle',74],
     ['badger','none','rifle','cobbles',87],['owl','field rally','rifle','idle',78],
     ['rabbit','incapacitated','rifle','idle',42],['rabbit','incapacitated','rifle','idle',161]]){
    if(travel==='cobbles'){await page.uncheck('#close');await page.check('#contacts');}
    await page.evaluate(([cast,action,item,travel,n])=>{
      const $=id=>document.getElementById(id);
      $('cast').value=cast;$('travel').value=travel;$('item').value=item;$('action').value=action;
      $('reset').click();
      for(let i=0;i<n;i++)$('step').click();
    },[cast,action,item,travel,frames]);
    const read=await page.textContent('#readout');
    console.log(api,cast,action,read.match(/Peak held .*/)?.[0]);
    assert.doesNotMatch(read,/NaN|Infinity/);
    const name=action==='incapacitated'?cast+'-'+action+'-'+frames:cast;
    await page.locator('main').screenshot({path:dir+api+'-'+name+'.png'});
  }
  if(process.argv.includes('--movies')){
    await page.click('#compare');
    await page.waitForFunction(()=>document.querySelector('video').currentTime>0);
    await page.click('#slow');
    assert.equal(await page.locator('video').evaluate(v=>v.playbackRate),.25);
    await page.click('#next');
    for(const title of ['Footwork','First person','Performances']){
      await page.getByRole('button',{name:title,exact:true}).click();
      await page.waitForFunction(()=>document.querySelector('video').currentTime>0);
    }
    await page.click('#dismiss');
    assert.equal(await page.textContent('#pause'),'Play');
  }
  await page.close();
  assert.deepEqual(errors,[]);
 }
}finally{await browser.close();}
