// Exercise the real armour collection on a new profile, then a returning player.
// One isolated development server and browser context. Never writes a user's save.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const target='node_modules/.stitches/';
mkdirSync(target,{recursive:true});
const server=await createServer({cacheDir:target+'vite',server:{host:'127.0.0.1',port:5428,strictPort:true,watch:null,hmr:false},logLevel:'error'});
let browser,page;
try {
  await server.listen();
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
  page=await browser.newPage({viewport:{width:1440,height:900}});
  page.setDefaultTimeout(60000);
  page.setDefaultNavigationTimeout(120000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  const db=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('frontline.hunter.v1')??'{}'));
  const state=async()=>(await db()).stitches;
  const shot=async name=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await page.screenshot({path:target+name+'.jpg',quality:93});
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('#wc-panel,.st-cards,.st-room,.st-pieces')]
      .filter(p=>p.scrollWidth>p.clientWidth+2).map(p=>p.className||p.id));
    assert.deepEqual(overflow,[],'Content overflow in '+name+' · '+overflow);
    console.log('Checked',name);
  };
  const open=async (id='')=>{
    await page.goto(server.resolvedUrls.local[0]+'play.html?armour='+id+'&webgl&nowarm');
    await page.waitForFunction(()=>window.__game?.bootMs>0&&document.querySelector('.st-room'),null,{timeout:120000});
  };
  const camp=id=>page.locator('#warcamp [data-camp="'+id+'"]:visible').first().click();
  const press=id=>camp('fit:thread-'+id);
  const hero=()=>page.locator('.st-person span').innerText();
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',dynRes:false})));
  await open();
  assert.equal(await state(),undefined);
  await shot('start');
  await press('filter-Owned');
  assert.match(await page.locator('.st-room').innerText(),/No matches/i);
  await press('reset');
  await press('select-03');
  await press('piece-0');
  assert.equal(await state(),undefined);
  await press('pin');
  assert.equal((await state()).pin,'03');
  await page.evaluate(async()=>{
    const {newHunter}=await import('/src/core/Hunts.ts');
    const h=newHunter();
    h.stitches=JSON.parse(localStorage.getItem('frontline.hunter.v1')).stitches;
    Object.assign(h.inventory,{Cloth:3,Flax:2,Wildflowers:1,'Iron ingot':4,Copper:2});
    h.records.frostfang={attempts:1,wins:1,best:150,broken:1,crafted:false};
    localStorage.setItem('frontline.hunter.v1',JSON.stringify(h));
    localStorage.setItem('frontline.career.v1',JSON.stringify({totals:{matches:6,wins:2,revives:25,captures:29}}));
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
  });
  await open();
  assert.ok((await state()).owned.includes('10'));
  assert.ok((await state()).evidence.includes('S09'));
  await page.evaluate(async()=>{
    const {courierKey,courierSteps}=await import('/src/core/Hearth.ts');
    const {notifyStitchFeat}=await import('/src/core/StitchFeats.ts');
    localStorage.setItem(courierKey,String(courierSteps.length));
    notifyStitchFeat(localStorage);
  });
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('frontline.hunter.v1')).stitches.owned.includes('03'));
  assert.equal((await state()).pin,undefined);
  await open('01');
  await press('craft');await press('cancel');
  assert.equal((await db()).inventory.Cloth,3);
  await press('craft');await press('confirm');
  assert.equal((await db()).inventory.Cloth,0);
  assert.equal(Object.keys((await state()).fits).length,0);
  await press('equip');
  const cls=Object.keys((await state()).fits)[0];
  assert.deepEqual((await state()).fits[cls],['01','01','01','01']);
  await press('select-03');await press('piece-0');await press('piece-2');
  const mix=['03','01','03','01'];
  assert.deepEqual((await state()).fits[cls],mix);
  await shot('orchard-messenger');
  await press('copy');await press('confirm');
  assert.equal(Object.keys((await state()).fits).length,8);
  const roster=new Set();
  for(let i=0;i<8;i++){
    roster.add(await hero());
    await press('forward');
  }
  assert.equal(roster.size,8);
  await press('remove-2');
  assert.equal((await state()).fits[cls][2],null);
  await press('clear');
  assert.equal(Object.keys((await state()).fits).length,7);
  await press('filter-Laurels');await press('buy');await press('cancel');
  assert.ok(!(await state()).owned.includes('05'));
  await press('buy');await press('confirm');
  assert.ok((await state()).owned.includes('05'));
  await press('equip');
  await shot('marigold');
  await press('filter-Solo');await press('next');await press('select-S09');
  await camp('rumour:S09');await camp('threadclue');
  assert.ok((await state()).clues.includes('S09'));
  assert.ok(!(await state()).owned.includes('S09'));
  await camp('threadclue');await camp('stitches:S09');await press('equip');
  assert.deepEqual((await state()).fits[cls],['S09','05','05','05']);
  await press('filter-Mastery');await press('pin');
  const saved=await db();
  await open();
  assert.deepEqual(await db(),saved);
  await press('compare');
  await shot('restored');
  await press('forward');
  await shot('copy');
  // Use a short controlled round to exercise the actual deployment, victory
  // ceremony, career settlement, reward link and return to the fitting room.
  await page.evaluate(()=>{
    const g=window.__game;
    g.camp.close();
    g.choice.cls='medic';
    g.startMatch(false,false,{...g.battle,mode:'conquest',map:'valley',teamSize:8,events:false});
  });
  await page.locator('#deploy.show').waitFor({timeout:120000});
  const field=await page.evaluate(()=>{
    const g=window.__game;
    g.deploy();
    g.debug.skip(2);
    return Object.fromEntries(Object.keys(JSON.parse(localStorage.getItem('frontline.hunter.v1')).stitches.fits).map(cls=>{
      const o=g.views.lookFor(cls);
      return [cls,[o.helmet,o.shoulders,o.uniform,o.cape]];
    }));
  });
  for(const [id,fit] of Object.entries(saved.stitches.fits))
    assert.deepEqual(field[id],fit.map(x=>'stitch-'+x));
  await page.waitForFunction(()=>window.__game.state==='playing');
  await page.evaluate(()=>{
    const g=window.__game,m=g.match;
    Object.assign(m.player,{captures:1,score:1050});
    m.tickets[1-m.player.team]=0;
    m.update(.05);
    g.endT=.01;
  });
  await page.locator('#vip-stage .vip-continue').waitFor();
  await shot('podium');
  await page.locator('#vip-stage .vip-continue').click();
  const reward=page.locator('#results [data-act="stitch-open"]');
  assert.match(await reward.innerText(),/Parliament of Oaks/i);
  assert.ok((await state()).owned.includes('32'));
  await reward.click();
  await page.locator('.st-room').waitFor();
  assert.match(await page.locator('.st-heading b').innerText(),/Parliament of Oaks/i);
  await shot('earned');
  assert.deepEqual(errors,[]);
  console.log('Passed 8 heroes, preview, craft, milestone, mix, copy, purchase, rumour and reload.');
}catch(e){
  await page?.screenshot({path:target+'failure.jpg',quality:88}).catch(()=>{});
  throw e;
}finally{
  await browser?.close();await server.close();
}
