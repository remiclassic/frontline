// Run against the production build in a fresh browser context.
// --live checks the public site with the same isolated fixture. --touch emulates a phone.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const live=process.argv.includes('--live'),touch=process.argv.includes('--touch');
const out='node_modules/.dye-tests/'+(live?'live':'build')+(touch?'-touch':'')+'/';
mkdirSync(out,{recursive:true});
let server,browser,page;
try {
  if(!live)server=await preview({configFile:false,base:'/frontline/',preview:{host:'127.0.0.1',port:touch?5496:5495,strictPort:true},logLevel:'error'});
  const base=live?'https://remiclassic.github.io/frontline/':server.resolvedUrls.local[0];
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
  page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1440,height:940},isMobile:touch,hasTouch:touch});
  page.setDefaultTimeout(45000);
  page.setDefaultNavigationTimeout(100000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  const hunter=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('frontline.hunter.v1')));
  const click=async id=>{
    const node=page.locator('#warcamp [data-camp="fit:thread-'+id+'"]:visible').first();
    if(touch)await node.tap();else await node.click();
  };
  const dye=id=>click('dye-'+id);
  const shot=async name=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await page.screenshot({path:out+name+'.jpg',quality:92});
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('#wc-panel,.dy-room,.dy-swatches,.dy-pieces,.dy-detail')]
      .filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className||el.id));
    assert.deepEqual(overflow,[]);
    console.log(name);
  };
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',dynRes:false,reducedMotion:true}));
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    if(localStorage.getItem('frontline.hunter.v1'))return;
    const h={version:1,xp:0,equipped:null,inventory:Object.fromEntries(['Thornhide','Tusks','Ironwood','Winter hide','Fangs','Frost crystals','Living stone','Iron crystals'].map(k=>[k,0])),
      records:Object.fromEntries(['thornback','frostfang','stonemaw'].map(id=>[id,{attempts:0,wins:0,best:0,broken:0,crafted:false}])),
      stitches:{owned:['01','02'],clues:[],evidence:[],fits:{leader:['01','02','01','01'],rifleman:['02','02','02','02']}}};
    Object.assign(h.inventory,{Berries:2,Wildflowers:2});
    localStorage.setItem('frontline.hunter.v1',JSON.stringify(h));
    localStorage.setItem('frontline.career.v1',JSON.stringify({totals:{matches:6,revives:25}}));
  });
  await page.goto(base+'play.html?dyes=rose&nowarm&webgl'+(touch?'&touch':'&notouch'));
  await page.locator('.dy-room').waitFor({timeout:120000});
  assert.equal(await page.locator('.dy-swatches button').count(),32);
  const selectedColour=await page.locator('.dy-swatches [aria-pressed=true]').evaluate(el=>getComputedStyle(el).backgroundColor);
  assert.equal(selectedColour,'rgb(242, 127, 158)');
  const initial=await hunter();
  assert.deepEqual(initial.stitches.dyes,['poppy']);
  await shot('rose');
  await dye('craft');await dye('cancel');
  assert.deepEqual(await hunter(),initial);
  await dye('pick-rose');await dye('craft');await dye('confirm');
  const made=await hunter();
  assert.equal(made.inventory.Berries,0);
  assert.equal(made.inventory.Wildflowers,1);
  assert.ok(made.stitches.dyes.includes('rose'));
  assert.equal(made.stitches.tints,undefined);
  await dye('apply');
  await dye('channel-1');await dye('pick-linen');await dye('apply');
  await dye('channel-2');await dye('pick-poppy');await dye('apply');
  await dye('piece-1');await dye('channel-0');await dye('pick-cobalt');await dye('apply');
  await dye('piece-2');await dye('pick-crimson');await dye('apply');
  await dye('piece-3');await dye('pick-slate');await dye('apply');
  const changed=await hunter();
  assert.deepEqual(changed.stitches.tints,{leader:{
    '01.0':['rose','linen','poppy'],'02.1':['cobalt',null,null],
    '01.2':['crimson',null,null],'01.3':['slate',null,null],
  }});
  await dye('filter-Earn');await dye('pick-onyx');await dye('compare');await dye('compare');
  await shot('locked');
  assert.equal(await page.locator('[data-camp="fit:thread-dye-apply"]').count(),0);
  await dye('cancel');await dye('filter-All');
  assert.deepEqual(await hunter(),changed);
  await page.locator('#wc-panel').evaluate(el=>{el.scrollTop=0;});
  await shot('mixed');
  await click('forward');await click('back');
  await dye('leave');
  assert.equal(await page.locator('[data-camp="fit:thread-compare"]').innerText(),'Preview');
  await click('copy');await click('confirm');
  const copied=await hunter();
  assert.equal(Object.keys(copied.stitches.tints).length,8);
  for(const tints of Object.values(copied.stitches.tints))assert.deepEqual(tints,changed.stitches.tints.leader);
  await page.goto(base+'play.html?armour&nowarm&webgl'+(touch?'&touch':'&notouch'));
  await page.locator('.st-room').waitFor({timeout:120000});
  assert.deepEqual(await hunter(),copied);
  await click('dye-enter');await dye('piece-0');await dye('reset');await dye('confirm');
  const reset=await hunter();
  assert.equal(reset.stitches.tints.leader['01.0'],undefined);
  assert.deepEqual(reset.stitches.tints.rifleman,copied.stitches.tints.rifleman);
  assert.deepEqual(reset.stitches.tints.leader['02.1'],['cobalt',null,null]);
  assert.deepEqual(errors,[]);
  console.log('PASS · 32 swatches, earning, crafting, three channels, four mixed groups, preview, cancellation, squad copy, reload and individual reset');
} catch(e) {
  await page?.screenshot({path:out+'failure.jpg',quality:88}).catch(()=>{});
  throw e;
} finally {
  await browser?.close();
  server?.httpServer.close();
}
