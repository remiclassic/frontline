// Run against the production build in a fresh browser context.
// --live checks the public site. --touch emulates a phone. --garden starts empty.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const live=process.argv.includes('--live'),touch=process.argv.includes('--touch');
const out='node_modules/.skin-tests/'+(live?'live':'build')+(touch?'-touch':'')+'/';
mkdirSync(out,{recursive:true});
let server,browser,page;
try {
  if(!live)server=await preview({configFile:false,base:'/frontline/',preview:{host:'127.0.0.1',port:touch?5521:5520,strictPort:true},logLevel:'error'});
  const base=live?'https://remiclassic.github.io/frontline/':server.resolvedUrls.local[0];
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
  page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1440,height:940},isMobile:touch,hasTouch:touch});
  page.setDefaultTimeout(45000);
  page.setDefaultNavigationTimeout(100000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  const hunter=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('frontline.hunter.v1')));
  const click=async id=>{
    const node=page.locator('#warcamp [data-camp="fit:'+id+'"]:visible').first();
    if(touch)await node.tap();else await node.click();
  };
  const studio=id=>click('lac-'+id);
  const shot=async name=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await page.screenshot({path:out+name+'.jpg',quality:92});
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('#wc-panel,.lac-studio,.lac-grid,.lac-detail,.lac-picker,.lac-channels')]
      .filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className||el.id));
    assert.deepEqual(overflow,[]);
    console.log(name);
  };
  if(process.argv.includes('--garden')){
    await page.goto(base+'play.html?skins=clover');
    await page.locator('.lac-studio').waitFor({timeout:100000});
    assert.match(await page.locator('.lac-top').innerText(),/4\s*\/\s*32/);
    assert.equal((await hunter())?.inventory?.Flax??0,0);
    await page.locator('.lac-studio [data-camp="works:gather"]').click();
    await page.locator('[data-act="work-visit"][data-v="herb1"]').click();
    await page.locator('#wc-use').filter({hasText:'Pick herbs'}).waitFor();
    await page.keyboard.press('e');
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('frontline.hunter.v1')??'{}').works?.counts.herb===1);
    const stock=(await hunter()).inventory;
    assert.ok(stock['Medicinal herbs']>=2&&stock.Flax>=1);
    await page.keyboard.press('i');
    await page.locator('#wc-panel [data-camp="skins"]').click();
    assert.equal(await page.locator('#wc-model-name').innerText(),'Clover Luck');
    await shot('garden');
    await studio('craft');await studio('confirm');await studio('equip');
    const after=await hunter();
    assert.equal(after.inventory.Flax,stock.Flax-1);
    assert.equal(after.inventory['Medicinal herbs'],stock['Medicinal herbs']-2);
    assert.ok(Object.values(after.lacquer.equipped).includes('clover'));
    assert.deepEqual(errors,[]);
    console.log('PASS · first visit, empty inventory, garden gathering, recipe return, crafting and equip');
  }else{
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',dynRes:false,reducedMotion:true}));
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    if(localStorage.getItem('frontline.hunter.v1'))return;
    const h={version:1,xp:0,equipped:null,inventory:Object.fromEntries(['Thornhide','Tusks','Ironwood','Winter hide','Fangs','Frost crystals','Living stone','Iron crystals'].map(k=>[k,0])),
      records:Object.fromEntries(['thornback','frostfang','stonemaw'].map(id=>[id,{attempts:0,wins:0,best:0,broken:0,crafted:false}])),
      stitches:{owned:['01','02'],clues:[],evidence:[],fits:{leader:['01','02','01','01'],rifleman:['02','02','02','02']}}};
    Object.assign(h.inventory,{Berries:2,Wildflowers:2,'Medicinal herbs':2,Flax:1});
    localStorage.setItem('frontline.hunter.v1',JSON.stringify(h));
    localStorage.setItem('frontline.career.v1',JSON.stringify({totals:{matches:6,revives:25,events:10}}));
  });
  const go=async(query)=>{
    await page.goto(base+'play.html?'+query+'&nowarm&webgl'+(touch?'&touch':'&notouch'));
    await page.locator('.lac-studio').waitFor({timeout:100000});
  };
  const item=()=>page.locator('[data-lac-item]').inputValue();
  await go('skins=clover');
  const first=await item(),initial=await hunter();
  assert.ok(initial.lacquer.owned.includes('phoenix'));
  assert.ok(initial.stitches.dyes.includes('poppy'));
  const options=await page.locator('[data-lac-item] option').count();
  assert.ok(options>=90);
  console.log('Items',options);
  assert.equal(await page.locator('.lac-grid canvas').count(),6);
  await shot('craft');
  await studio('craft');await studio('dismiss');
  assert.deepEqual(await hunter(),initial);
  await studio('craft');await studio('confirm');
  const made=await hunter();
  assert.equal(made.inventory.Flax,0);
  assert.equal(made.inventory['Medicinal herbs'],0);
  assert.ok(made.lacquer.owned.includes('clover'));
  assert.deepEqual(made.lacquer.equipped,{});
  await studio('dye');
  assert.equal(await page.locator('[data-camp^="fit:lac-pick-"]').count(),32);
  await studio('pick-rose');await studio('mix');await studio('confirm');
  assert.ok((await hunter()).stitches.dyes.includes('rose'));
  await studio('channel-1');await studio('pick-cobalt');
  await studio('channel-2');await studio('pick-linen');
  await studio('compare');await studio('compare');
  await shot('palette');
  await studio('apply');
  const painted=await hunter();
  assert.equal(painted.lacquer.equipped[first],'clover');
  assert.deepEqual(painted.lacquer.tints[first].clover,['rose','cobalt','linen']);
  await click('surface-next');
  const second=await item();
  assert.notEqual(first,second);
  await studio('equip');
  assert.equal((await hunter()).lacquer.tints[second],undefined);
  await studio('filter-Earn');await studio('next');await studio('select-phoenix');await studio('equip');
  const earned=await hunter();
  assert.equal(earned.lacquer.equipped[second],'phoenix');
  await shot('earned');
  await studio('select-fable');await studio('dye');await studio('pick-onyx');
  assert.equal(await page.locator('[data-camp="fit:lac-apply"]').count(),0);
  await studio('cancel');
  assert.deepEqual(await hunter(),earned);
  await page.locator('[data-lac-item]').selectOption(first);
  await studio('current');
  assert.equal(await page.locator('#wc-model-name').innerText(),'Clover Luck');
  await go('skins&item='+encodeURIComponent(first));
  assert.deepEqual(await hunter(),earned);
  assert.equal(await page.locator('#wc-model-name').innerText(),'Clover Luck');
  await shot('saved');
  await studio('reset');await studio('confirm');
  const cleared=await hunter();
  assert.equal(cleared.lacquer.equipped[first],undefined);
  assert.equal(cleared.lacquer.equipped[second],'phoenix');
  assert.deepEqual(cleared.lacquer.tints,earned.lacquer.tints);
  await click('rack');await click('skins');
  await page.locator('.lac-studio').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS · earning, crafting, preview, shared dye crafting, three channels, item memory, reload, cancel, restore and Armory navigation');
  }
} catch(e) {
  await page?.screenshot({path:out+'failure.jpg',quality:88}).catch(()=>{});
  throw e;
} finally {
  await browser?.close();
  server?.httpServer.close();
}
