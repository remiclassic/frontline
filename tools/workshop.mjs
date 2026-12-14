// Run with node tools/workshop.mjs [--touch] using a fresh Chrome profile.
import { createRequire } from 'node:module';
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const touch=process.argv.includes('--touch');
const out='node_modules/.workshop-checks/'+(touch?'touch':'desktop')+'/';
mkdirSync(out,{recursive:true});
const server=await createServer({cacheDir:'node_modules/.vite-guild',server:{port:5387,host:'127.0.0.1',watch:null,hmr:false},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1366,height:768},isMobile:touch,hasTouch:touch});
  page.setDefaultTimeout(55000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,200))}});
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',dynRes:false})));
  const click=async sel=>{
    const el=page.locator(sel+':visible').first();
    await (touch?el.tap():el.click());
  };
  const act=(a,v)=>click('[data-act="work-'+a+'"]'+(v?'[data-v="'+v+'"]':''));
  const snap=async name=>{
    await page.waitForTimeout(260);
    await page.screenshot({path:out+name+'.jpg',quality:90});
    console.log(name);
  };
  const ready=()=>page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0);
  const data=()=>page.evaluate(()=>JSON.parse(localStorage['frontline.hunter.v1']));
  const resource=async key=>{
    await act('tab','gather');
    await act('visit',key);
    await page.waitForTimeout(300);
    if(touch)await click('#wc-use');
    else await page.keyboard.press('e');
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem('frontline.hunter.v1')||'{}').works?.timers[key]>0,key,{timeout:8000});
    await click('#wc-craft');
  };
  try{
    await page.goto(server.resolvedUrls.local[0]+'play.html?camp&nowarm'+(touch?'&touch&webgl':'&notouch'));
    await ready();
    await page.keyboard.press('p');
    await click('#wc-panel [data-camp=close]');
    await snap('camp');
    await click('#wc-craft');
    await snap('workshop');
    await act('find','Iron ingot');
    await act('find','Iron ore');
    await snap('gather');
    await resource('ore1');
    await act('tab','build');
    await act('make','smith');
    assert.equal((await data()).works.buildings.smith,1);
    await snap('build');
    await resource('wood1');
    await act('tab','craft');
    await act('kind','refine');
    await act('make','planks');
    assert.equal((await data()).inventory.Planks,3);
    await resource('herb1');
    await act('tab','craft');
    await act('kind','meal');
    await act('select','medicine');
    await act('make','medicine');
    await act('equip','medicine');
    assert.equal((await data()).works.packed,'medicine');
    await snap('provision');
    await resource('wood2');
    await resource('fish1');
    await act('tab','journey');
    await act('send','tidebreaker');
    assert.equal((await data()).works.journeys.length,1);
    await snap('expedition');
    await act('tab','skills');
    await snap('skills');
    await act('tab','pack');
    await snap('warehouse');
    await page.reload();
    await ready();
    assert.equal((await data()).works.packed,'medicine');
    assert.equal((await data()).works.journeys[0].route,'tidebreaker');
    assert.equal((await data()).works.buildings.smith,1);
    // Advance the return time and supply the example inventory only in this disposable profile.
    await page.evaluate(()=>{
      const key='frontline.hunter.v1',record=JSON.parse(localStorage[key]);
      record.works.journeys[0].returnAt=Date.now()-1000;
      Object.assign(record.inventory,{Thornhide:12,'Iron ingot':20,'Forest resin':6,Leather:15});
      localStorage[key]=JSON.stringify(record);
    });
    await page.keyboard.press('p');
    await click('#wc-panel [data-camp=close]');
    await click('#wc-craft');
    await act('tab','journey');
    await act('claim','tidebreaker');
    assert.equal((await data()).inventory['Ocean scales'],3);
    await act('tab','craft');
    await act('kind','armor');
    await snap('blacksmith');
    await act('make','thornback');
    const armor=await data();
    assert.equal(armor.works.armor,'thornback');
    assert.deepEqual(['Thornhide','Iron ingot','Forest resin','Leather'].map(k=>armor.inventory[k]),[4,8,2,9]);
    await click('.wsClose');
    await snap('equipped');
    await click('#wc-hunts');
    await click('[data-act="hunt-start"]');
    await page.waitForFunction(()=>__game.state==='playing'&&__game.match.hunt.id==='thornback');
    assert.equal((await data()).works.packed,null);
    const hp=await page.evaluate(()=>{
      const m=__game.match;
      m.damage(m.player,60,null);
      return m.player.hp;
    });
    assert.equal(hp,76);
    assert.deepEqual(errors,[]);
    console.log('Workshop checks passed.');
  }catch(e){
    await snap('error');
    console.error(await page.evaluate(()=>document.body.innerText.slice(0,500)));
    throw e;
  }
}finally{await browser.close();await server.close()}
