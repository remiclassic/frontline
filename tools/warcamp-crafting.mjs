// node tools/warcamp-crafting.mjs [--webgl] [--touch] [--shots]
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync} from 'node:fs';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2),touch=opts.includes('--touch');
const out='node_modules/.cache/craft-'+(touch?'touch':'desktop')+'/';
const server=await createServer({server:{watch:null,hmr:false,port:5285,host:'127.0.0.1'},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
const errors=[];
try{
  const landscape={width:844,height:390},portrait={width:375,height:812};
  const page=await browser.newPage({viewport:touch?landscape:{width:1366,height:768},isMobile:touch,hasTouch:touch});
  page.setDefaultTimeout(20000);
  page.setDefaultNavigationTimeout(90000);
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  const camp=action=>page.locator(`#warcamp button[data-camp="${action}"]`).filter({visible:true}).first();
  const press=async action=>{const el=camp(action);if(touch)await el.tap();else await el.click()};
  const hunter=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('frontline.hunter.v1')));
  const shot=async name=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    if(opts.includes('--shots')){
      mkdirSync(out,{recursive:true});
      await page.screenshot({path:out+name+'.jpg',quality:91});
    }
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('#wc-panel,.cb-row,.cb-stock,.cb-list')].some(p=>p.scrollWidth>p.clientWidth+2));
    assert(!overflow,'Horizontal overflow in '+name);
    console.log('Checked',name);
  };
  await page.addInitScript(touch=>{
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',dynRes:false,reducedMotion:touch}));
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
  },touch);
  const ready=()=>page.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0,null,{timeout:90000});
  await page.goto(server.resolvedUrls.local[0]+'play.html?camp&gpu'+(opts.includes('--webgl')?'&webgl':'')+(touch?'&touch':'&notouch'));
  await ready();
  await page.evaluate(()=>{__game.camp.close();__game.camp.walker.skip();__game.camp.arriving=false});
  await press('works:craft');
  if(touch)await page.setViewportSize(portrait);
  await shot('ledger');
  await page.locator('[data-act="work-bench"][data-v="smith"]').click();
  await shot('forge');
  await press('artisan:preview');
  await shot('try-on');
  await press('artisan:member:rifleman');
  assert.equal(await page.locator('.cb-lens b').innerText(),'Bramble');
  await press('artisan:member:leader');
  await press('artisan:preview');
  await press('artisan:start');
  await shot('hammer');
  await press('artisan:cancel');
  assert(!(await hunter())?.works?.owned.includes('sunbands'));
  await press('artisan:start');
  for(let i=0;i<4;i++){
    if(touch)await page.locator('.cb-rest .gold').tap();
    else await page.keyboard.press('Space');
  }
  await shot('forged');
  let w=(await hunter()).works;
  assert.deepEqual(w.owned,['sunbands']);
  assert.deepEqual(w.gear,{});
  if(touch)assert.equal(w.xp.Blacksmith,10);
  await press('artisan:dress');
  await press('artisan:equip:sunbands');
  await press('bench:tailor');
  await shot('sewing');
  await press('artisan:start');
  for(let i=1;i<=6;i++){
    if(touch)await page.locator('.cb-hoop [aria-current]').tap();
    else await page.keyboard.press(String(i));
    if(i===3){
      await page.waitForFunction(()=>__game.camp.tables.age>.175);
      await shot('pattern');
    }
  }
  await press('artisan:dress');
  await press('artisan:equip:rowancape');
  await shot('cape');
  await press('artisan:member:engineer');
  await press('artisan:equip:sunbands');
  await shot('outfits');
  w=(await hunter()).works;
  assert.equal(w.xp.Tailor,10);
  assert.deepEqual(w.outfits.leader.gear,{shoulders:'sunbands',back:'rowancape'});
  assert.deepEqual(w.outfits.engineer.gear,{shoulders:'sunbands'});
  await press('artisan:copy');
  await press('artisan:keep');
  assert.deepEqual((await hunter()).works.outfits,w.outfits);
  if(touch)await page.setViewportSize(landscape);
  await press('back');
  await page.waitForFunction(()=>!__game.camp.browsing);
  await shot('street');
  assert.match(await page.locator('#wc-use').innerText(),/Tailor/);
  if(touch)await press('interact');else await page.keyboard.press('e');
  await page.locator('.cb-tabs').waitFor();
  await press('artisan:filter:Supplies');
  await press('artisan:pick:cloth');
  await shot('materials');
  await press('artisan:find:Cotton');
  await page.locator('.ws').filter({visible:true}).waitFor();
  await page.locator('.wsClose').filter({visible:true}).click();
  await press('bench:wardrobe');
  await press('artisan:copy');
  await press('artisan:confirm');
  assert.equal(Object.keys((await hunter()).works.outfits).length,8);
  await press('artisan:member:medic');
  await press('artisan:clear');
  await press('artisan:confirm');
  assert.deepEqual((await hunter()).works.outfits.medic.gear,{});
  await page.reload();
  await ready();
  await page.evaluate(()=>__game.camp.visitBench('wardrobe','engineer'));
  await shot('reloaded');
  assert.equal(await camp('artisan:equip:rowancape').getAttribute('aria-pressed'),'true');
  // Exercise a late-game inventory in this isolated Playwright profile.
  await page.evaluate(async()=>{
    const {recipes}=await import('/src/core/Recipes.ts');
    const {loadHunter,saveHunter}=await import('/src/core/Hunts.ts');
    const previous=loadHunter(),next=structuredClone(previous);
    next.works.owned=recipes.filter(r=>r.kind==='gear'||r.kind==='armor').map(r=>r.id);
    next.inventory.Cotton=6;
    if(!saveHunter(next,previous))throw Error('Could not load the example wardrobe');
    __game.camp.visitBench('wardrobe','engineer');
  });
  await press('artisan:slot:head');
  await press('artisan:equip:clovercap');
  await press('artisan:slot:chest');
  await press('artisan:equip:mosscoat');
  await press('artisan:slot:worn');
  assert.equal(await page.locator('.cb-list .cb-card').count(),4);
  await shot('mixed');
  await press('bench:tailor');
  await press('artisan:filter:Supplies');
  await press('artisan:pick:cloth');
  await press('artisan:start');
  for(let i=0;i<6;i++)await page.locator('.cb-hoop [aria-current]').click();
  assert.equal((await hunter()).inventory.Cotton,4);
  assert.equal((await hunter()).inventory.Cloth,3);
  assert.deepEqual(errors,[]);
  console.log('Crafting, wardrobe and save checks passed.');
}catch(e){
  mkdirSync(out,{recursive:true});
  await browser.contexts()[0].pages()[0].screenshot({path:out+'error.jpg'});
  throw e;
}finally{await browser.close();await server.close()}
