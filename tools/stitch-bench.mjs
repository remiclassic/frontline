// node tools/stitch-bench.mjs [--touch] [--webgl]
// Exercise a real starter route in a disposable Chrome context. No inventory grants.
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const touch=process.argv.includes('--touch'),gl=process.argv.includes('--webgl');
const out='node_modules/.stitch-bench/'+(touch?'touch':'desktop')+'/';
mkdirSync(out,{recursive:true});
const server=await createServer({cacheDir:out+'vite',server:{host:'127.0.0.1',port:5419,strictPort:true,watch:null,hmr:false},logLevel:'error'});
let browser,page;
try {
  await server.listen();
  browser=await chromium.launch({channel:'chrome',headless:true});
  page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1366,height:768},isMobile:touch,hasTouch:touch});
  page.setDefaultTimeout(60000);
  page.setDefaultNavigationTimeout(120000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  const hunter=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('frontline.hunter.v1')??'{}'));
  const ready=()=>page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:120000});
  const click=async selector=>{
    const target=page.locator(selector+':visible').first();
    if(touch)await target.tap();else await target.click();
  };
  const camp=action=>click('#warcamp [data-camp="'+action+'"]');
  const work=(action,id)=>click('[data-act="work-'+action+'"][data-v="'+id+'"]');
  const shot=async name=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await page.screenshot({path:out+name+'.jpg',quality:90});
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('#wc-panel,.cb-filter,.cb-row,.cb-stock,.cb-list,.st-room')]
      .filter(p=>p.scrollWidth>p.clientWidth+2).map(p=>p.className||p.id));
    assert.deepEqual(overflow,[],'Horizontal overflow in '+name+' · '+overflow);
    console.log('Checked',name);
  };
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',dynRes:false,reducedMotion:false}));
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
  });
  await page.goto(server.resolvedUrls.local[0]+'play.html?camp&nowarm'+(touch?'&touch':'&notouch')+(gl?'&webgl':''));
  await ready();
  await page.evaluate(()=>{__game.camp.close();__game.camp.walker.skip();__game.camp.arriving=false;});
  assert.equal((await hunter()).inventory?.Copper??0,0);
  await click('#wc-craft');
  await work('tab','gather');
  await work('visit','ore1');
  await page.locator('#wc-use').filter({hasText:'Mine ore'}).waitFor();
  if(touch)await click('#wc-use');else await page.keyboard.press('e');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('frontline.hunter.v1')??'{}').works?.counts.ore===1);
  const mined=await hunter();
  assert.deepEqual(['Iron ore','Coal','Copper'].map(k=>mined.inventory[k]),[2,2,2]);
  await click('#wc-craft');
  await work('bench','smith');
  await camp('artisan:filter:Skins');
  await shot('tin-kestrel');
  await camp('artisan:find:Iron ingot');
  const forge=async()=>{
    await camp('artisan:start');
    await camp('artisan:steady');
    for(let i=0;i<4;i++)await click('.cb-rest .gold');
  };
  await forge();
  const smelted=await hunter();
  assert.equal(smelted.inventory['Iron ingot'],4);
  assert.equal(smelted.works.xp.Blacksmith,20);
  await camp('artisan:cancel');
  await camp('artisan:filter:Skins');
  await camp('artisan:preview');
  await camp('artisan:member:rifleman');
  await shot('before-craft');
  assert.deepEqual(await hunter(),smelted);
  await camp('artisan:start');
  await camp('artisan:steady');
  for(let i=0;i<3;i++)await click('.cb-rest .gold');
  assert.deepEqual(await hunter(),smelted);
  await camp('artisan:cancel');
  assert.deepEqual(await hunter(),smelted);
  await forge();
  const made=await hunter();
  assert.equal(made.works.xp.Blacksmith,35);
  assert.deepEqual([made.inventory.Copper,made.inventory['Iron ingot']],[0,0]);
  assert.deepEqual(made.stitches.owned,['02']);
  assert.deepEqual(made.stitches.fits,{});
  assert.equal(made.works.armor,null);
  await shot('project-complete');
  await camp('stitches:02:rifleman');
  assert.match(await page.locator('.st-person').innerText(),/Bramble/i);
  await camp('fit:thread-equip');
  await shot('equipped');
  const equipped=await hunter();
  assert.deepEqual(equipped.stitches.fits,{rifleman:['02','02','02','02']});
  assert.deepEqual(equipped.works,made.works);
  await page.reload();
  await ready();
  const reloaded=await hunter();
  assert.deepEqual(reloaded.stitches,equipped.stitches);
  assert.deepEqual(reloaded.inventory,equipped.inventory);
  // The instant ledger grants both introductory singles in the same transaction
  // as the free lesson. It also recognises the full skin earned at the bench.
  await page.evaluate(()=>{__game.camp.close();__game.camp.walker.skip();__game.camp.arriving=false;});
  await click('#wc-craft');
  await work('kind','stitch');
  await work('select','stitch-02');
  assert.equal(await page.locator('[data-act="work-make"][data-v="stitch-02"]').count(),0);
  assert.match(await page.locator('.wsDetail').innerText(),/armour collection/i);
  await work('kind','gear');
  for(const [recipe,solo] of [['sunbands','S02'],['rowancape','S01']]){
    await work('select',recipe);
    await work('make',recipe);
    const saved=await hunter();
    assert.ok(saved.works.owned.includes(recipe));
    assert.ok(saved.stitches.owned.includes(solo));
    assert.deepEqual(saved.stitches.fits,equipped.stitches.fits);
    assert.deepEqual(saved.inventory,equipped.inventory);
  }
  await work('stitches','S01');
  await page.locator('.st-detail').filter({hasText:'Mint Sprig'}).waitFor();
  await shot('free-lesson');
  assert.deepEqual(errors,[]);
  console.log('Tin Kestrel passed from a single gathering visit to a saved fitting.');
} catch(e){
  if(page&&!page.isClosed()){
    await page.screenshot({path:out+'error.jpg',quality:90}).catch(()=>{});
    console.error(await page.locator('body').innerText().catch(()=>''));
  }
  throw e;
} finally {
  await browser?.close();
  await server.close();
}
