// Run after both tiers have been captured. Validate the gallery cameras and
// all three archives. Pairs use the saved frames with labels, no retouching.
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { strict as assert } from 'node:assert';
import { chromium } from 'playwright-core';

const root=resolve('docs/ascendant-review');
const data=id=>JSON.parse(readFileSync(join(root,id+'.json'),'utf8'));
const h=data('high'),l=data('low'),p=data('prior-high');
const b=await chromium.launch({channel:'chrome',args:['--disable-gpu']});
try {
  const page=await b.newPage({viewport:{width:1440,height:920}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const base=pathToFileURL(join(root,'index.html')).href;
  await page.goto(base);
  const list=await page.evaluate(()=>views);
  const totals=new Set();
  let count=0;
  for(const {id,map,inside} of list) {
    totals.add(map);
    for(const name of ['main','approach','wide','reverse','overview','detail',...(inside?['inside']:[])]) {
      const fname=id+(name==='main'?'':'-'+name)+'.jpg';
      for(const [label,table] of [['high',h],['low',l],['prior-high',p]]) {
        const row=table[id][name];
        assert(row&&row.map===map&&row.draws>0&&row.triangles>0,label+' '+fname);
        assert(existsSync(join(root,label+'-'+fname)),label+' '+fname);
        const delta=Math.max(...row.pose.map((n,i)=>Math.abs(n-h[id][name].pose[i])));
        if(delta>.001)console.log('Pose delta',label,fname,delta.toFixed(3));
      }
      count++;
    }
    for(const path of ['../realm-review/high-'+id+'.jpg','../district-review/low-'+id+'.jpg',
        id==='warcamp'?'../realm-review/prior-high-warcamp.jpg':'../world-detail/before-'+id+'.jpg'])
      assert(existsSync(join(root,path)),path);
    await page.goto(base+'#'+id);
    await page.waitForFunction(id=>document.getElementById('list').value===id,id);
    await page.evaluate(()=>Promise.all([...document.querySelectorAll('#grid img')].map(img=>img.decode())));
    assert.equal(await page.locator('#angles a[aria-current]').count(),inside?7:6);
    for(const href of await page.locator('#angles a[target]').evaluateAll(links=>links.map(a=>a.getAttribute('href'))))
      assert(existsSync(join(root,href)),href);
  }
  assert.equal(list.length,41);
  await page.goto(base+'#capital/approach');
  await page.getByText('Split view').click();
  await page.locator('#from').selectOption('low');
  assert((await page.getAttribute('#left','src'))==='low-capital-approach.jpg');
  await page.locator('#angles a[aria-current]').last().click();
  await page.waitForFunction(()=>document.querySelector('#right').src.endsWith('capital-inside.jpg'));
  assert.deepEqual(errors,[]);
  console.log(list.length,'scenes',totals.size,'map ids including Warcamp',count,'matched sets');
  const contact=await b.newPage({viewport:{width:1920,height:200}});
  await contact.goto(base);
  for(const [id,angle,caption] of [
    ['street','','Green Valley    /    Market Street'],
    ['capital','-approach','Capital District    /    Palace avenue'],
    ['capital','','Capital District    /    City layout'],
    ['warcamp','','Golden Crown    /    The Warcamp'],
    ['hollowlands','-detail','The Hollowlands    /    Root shrine'],
    ['bellgarden','-approach','Bellgarden    /    Ceremonial gate']
  ]){
    await contact.evaluate(async ([id,angle,title])=>{
      const body=document.body;
      body.style.cssText='margin:0;background:#101c22;color:#f4f2eb;font:600 22px Segoe UI;display:grid;grid-template-columns:1fr 1fr;gap:4px';
      body.replaceChildren();
      for(const [file,text] of [['prior-high','BEFORE'],['high','AFTER']]){
        const panel=document.createElement('div'),cap=document.createElement('div'),tag=document.createElement('span'),pic=new Image();
        cap.style='display:flex;justify-content:space-between;padding:18px 28px';
        tag.textContent=text;
        tag.style='letter-spacing:3px;color:#f4cb84';
        cap.append(title,tag);
        pic.style='display:block;width:100%';pic.src=file+'-'+id+angle+'.jpg';
        panel.append(cap,pic);body.append(panel);
      }
      await Promise.all([...document.images].map(img=>img.decode()));
    },[id,angle,caption]);
    await contact.screenshot({path:join(root,'pair-'+id+angle+'.jpg'),quality:96,fullPage:true});
  }
} finally {await b.close()}

