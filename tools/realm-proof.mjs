// Verify an offline gallery and lay out matched pairs from existing engine captures.
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
const district=process.argv.includes('--district');
const out=district?'docs/district-review/':'docs/realm-review/';
const b=await chromium.launch({channel:'chrome',headless:true});
try{
 const p=await b.newPage({viewport:{width:1536,height:120}});
 await p.goto(pathToFileURL(resolve(out+'index.html')).href);
 const report=tier=>JSON.parse(readFileSync(out+tier+'.json','utf8'));
 const high=report('high'),low=report('low');
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const cases=await p.evaluate(()=>views);
 assert.equal(cases.filter(v=>!v.ref&&v.id!=='warcamp').length,32);
 for(const {id,map} of cases){
   assert.equal(high[id].map,map,id);
   assert.equal(low[id].map,map,id);
   assert.equal(high[id].backend,'WebGPU');
   assert.equal(low[id].backend,'WebGL 2');
   assert(low[id].touch&&!high[id].touch);
   await p.selectOption('#list',id);
   await p.waitForFunction(id=>document.querySelector('#right').getAttribute('src')==='high-'+id+'.jpg',id);
   const size=await p.evaluate(async()=>{
     await Promise.all([...document.images].map(img=>img.decode()));
     const images=[...document.querySelectorAll('#grid img')];
     if(!document.querySelector('#note').textContent||images.length!==4)throw Error('Missing visual review');
     if(images[0].alt.endsWith('Before this pass') && images[0].naturalWidth!==images[2].naturalWidth)throw Error('Unmatched frame sizes');
     return images.slice(2).map(img=>[img.naturalWidth,img.naturalHeight]);
   });
   assert.deepEqual(size,[high[id],low[id]].map(row=>[row.width,row.height]),id);
 }
 await p.click('#two');
 await p.selectOption('#from','low');
 await p.click('#four');
 await p.locator('#grid button').nth(1).click();
 await p.keyboard.press('Escape');
 await p.click('#browse');
 await p.locator('#items button').nth(15).click();
 await p.waitForFunction(()=>location.hash==='#market');
 await p.setViewportSize({width:390,height:844});
 assert.equal(await p.evaluate(()=>document.body.scrollWidth),390);
 assert.deepEqual(errors,[]);
 console.log('Verified all',cases.length,'comparisons and phone layout');
 await p.setViewportSize({width:1536,height:120});
 const pair=async(id,title,stack=false)=>{
   const prior=district && !['boulevard','reverse','aerial','arcade'].includes(id)?'../realm-review/high-':'prior-high-';
   const cards=[prior, 'high-'].map((prefix,i)=>'<figure><figcaption><b>'+(i?'After':'Before')+'</b><span>'+title+'</span><small>WEBGPU &nbsp; / &nbsp; HIGH</small></figcaption><img src="'+prefix+id+'.jpg"></figure>').join('');
   await p.setContent('<style>body{margin:0;background:#101a20;color:#ffefdb;font:17px Segoe UI,Arial;display:grid;grid-template-columns:'+(stack?'1fr':'1fr 1fr')+';gap:3px}figure{margin:0}figcaption{padding:10px 19px;display:flex;align-items:center;background:#15242c;letter-spacing:.035em;gap:16px}b{color:#edc37e;font-size:14px;letter-spacing:.1em;text-transform:uppercase}small{margin-left:auto;color:#b9cbc9;font-size:12px;letter-spacing:.12em}img{width:100%;display:block}</style>'+cards);
   await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
   await p.screenshot({path:out+'pair-'+id+'.jpg',fullPage:true,quality:95});
 };
 await pair('warcamp','The Warcamp',true);
 await pair('market','Pilgrim Market');
 if(district){
   await pair('street','Green Valley · Market Street',true);
   await pair('boulevard','Green Valley · Ultrawide approach',true);
   await pair('bridge','Green Valley · Footbridge');
   await pair('woods','Green Valley · Pasture');
   await pair('coast','Broken Coast');
   await pair('sunspire','Sunspire');
 }
}finally{await b.close()}
