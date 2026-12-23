// node tools/locker.mjs [--screenshots] · Playwright Core + Chrome, isolated storage.
import { strict as assert } from 'node:assert';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const server=await createServer({cacheDir:'node_modules/.vite-lockertest',
  server:{host:'127.0.0.1',port:5527,hmr:false,watch:null},logLevel:'error'});
await server.listen();
let browser;
const errors=[];

async function openPage(width,height,touch){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.stack));
  // Keep input, layout and storage tests independent of 3D renderer startup.
  await page.route('**/only-locker',route=>route.fulfill({status:200,contentType:'text/html',
    body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><div id="ui"></div>'}));
  await page.goto(server.resolvedUrls.local[0]+'only-locker');
  await page.evaluate(async()=>{
    await import('/src/ui/style.css');
    const {Locker}=await import('/src/ui/Locker.ts');
    new Locker().open();
  });
  return page;
}

async function audit(page,tag){
  const bad=await page.evaluate(()=>{
    const containers='#locker, .lk-main, .lk-body, [data-pane], [data-scroll], .lk-tabs button, .lk-toolbar, .lk-sections, .lk-tile, .lk-row, .lk-hero, header, footer';
    return Array.from(document.querySelectorAll(containers)).filter(el=>
      el.offsetWidth&&(el.scrollWidth-el.clientWidth>1||
      el.scrollHeight-el.clientHeight>1&&!['auto','scroll'].includes(getComputedStyle(el).overflowY))
    ).map(el=>[el.className,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]);
  });
  assert.deepEqual(bad,[],tag);
  if(process.argv.includes('--screenshots')){
    await page.waitForTimeout(240);
    await page.screenshot({path:'node_modules/.locker-'+tag+'.png'});
  }
}

async function controller(page){
  // Emulate input edges with the standard Gamepad API. The physical controller
  // and console/browser mappings still need their own device coverage.
  await page.evaluate(()=>{
    const pad={connected:true,buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0,0,0]};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
  });
  const press=async key=>page.evaluate(async key=>{
    const button=navigator.getGamepads()[0].buttons[key];
    for(const pressed of [true,false]){
      button.pressed=pressed;
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    }
  },key);
  await press(5);
  assert.equal(await page.locator('.lk-body').getAttribute('data-page'),'stash');
  await press(4);
  await press(15);
  assert.equal(await page.evaluate(()=>!!document.activeElement.closest('.lk-right')),true);
  await press(1);
}

async function exercise(width,height,touch){
  const page=await openPage(width,height,touch);
  const act=async(sel,txt)=>{
    const b=page.locator(sel).filter(txt?{hasText:txt}:{}).first();
    await(touch?b.tap():b.click());
    await page.locator('#locker[aria-busy=true]').waitFor({state:'hidden'});
  };
  const btn=t=>act('#locker button',t);
  const menu=t=>act('.lk-tabs button',t);
  const query=q=>page.locator('[data-search]').fill(q);
  const probe=k=>page.evaluate(key=>JSON.parse(localStorage.getItem('frontline.locker.v1'))?.[key],k);
  for(const key of ['Loadout','Stash','Skills','Workshop','Merchant','Garage','Records','Inventory']){
    await menu(key);
    await audit(page,width+'-'+key);
  }
  if(width>=560){
    await query('KR-7');
    await act('.lk-tile');
    await act('.lk-toolbar button','Equip');
    assert.ok((await probe('equipped')).primary);
    await act('.lk-sections button','Modify');
    await btn('Install');
    assert.ok(Object.keys(await probe('mods')).length);
    await audit(page,width+'-mod');
    if(touch){
      await btn('Expand');
      assert.equal(await page.locator('.lk-left').isVisible(),false);
      await act('.lk-expand');
    }
    await query('');
    await act('.lk-tile','Cuirass');
    await act('.lk-sections button','Manage');
    await btn('Move to stash');
    await menu('Stash');
    await act('.lk-toolbar button','Take from stash');
    await menu('Skills');
    await act('.lk-choice','Medic');
    await btn('Spend 1 point');
    assert.deepEqual(await probe('specs'),{medic:1});
    await menu('Loadout');
    await btn('Saved loadouts');
    await page.locator('[data-name]').fill('First Fit');
    await btn(/^Save$/);
    assert.ok((await probe('loadouts'))['First Fit']);
    await audit(page,width+'-saves');
    await menu('Workshop');
    await page.locator('[data-filter=filter]').selectOption('armor');
    await act('.lk-tile');
    await act('.lk-toolbar button','Craft');
    assert.equal(await probe('credits'),155);
    await act('#locker footer button','Inspect');
    await btn('Manage');
    await btn('Mark as junk');
    await btn('Dismantle all');
    await btn('Cancel');
    assert.equal((await probe('items')).length,5);
    await btn('Dismantle all');
    await btn('Confirm');
    assert.equal((await probe('items')).length,4);
    await menu('Merchant');
    await act('.lk-toolbar button','Buy');
    assert.ok((await probe('credits'))<155);
    await menu('Records');
    await page.locator('[data-filter=target]').selectOption('set-hunter');
    await page.locator('#locker[aria-busy=true]').waitFor({state:'hidden'});
    assert.equal(await probe('target'),'set-hunter');
    await btn('Trophies');
    await audit(page,width+'-trophies');
    await btn('Collections');
    await audit(page,width+'-collection');
    await menu('Workshop');
    await page.locator('[data-filter=filter]').selectOption('vehicle');
    await act('.lk-toolbar button','Craft');
    await act('#locker footer button','Inspect');
    await act('.lk-toolbar button','Equip');
    await menu('Garage');
    await btn('Fleet');
    await page.locator('[data-filter=platform]').selectOption('rover');
    await btn('Assign current parts');
    assert.ok((await probe('fleet')).rover.vehicleEngine);
    await audit(page,width+'-fleet');
    await btn('Use defaults');
    await btn('Confirm');
    assert.deepEqual(await probe('fleet'),{});
    await menu('Inventory');
    await btn('Manage');
    await btn('Favorite');
    await btn('Lock');
    await query('zxz');
    assert.equal(await page.locator('.lk-tile').count(),0);
    await btn('Reset');
    await page.keyboard.press('PageDown');
    assert.equal(await page.locator('.lk-body').getAttribute('data-page'),'build');
  }else{
    await act('.lk-tile');
    assert.equal(await page.locator('.lk-right').isVisible(),true);
    await act('.lk-back');
    assert.equal(await page.locator('.lk-left').isVisible(),true);

    // Loadout and Garage stack both panes inside a single scrolling body.
    await page.setViewportSize({width,height:600});
    const body=page.locator('.lk-body');
    const position=()=>body.evaluate(el=>el.scrollTop);
    await menu('Loadout');
    await btn('Saved loadouts');
    assert.ok(await body.evaluate(el=>el.querySelector('[data-name]').getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom),
      'Loadout name should come into view');
    await page.locator('[data-name]').fill('Touch fit');
    await body.evaluate(el=>el.scrollTop=el.scrollHeight);
    const saveTop=await position();
    await btn(/^Save$/);
    assert.ok((await probe('loadouts'))['Touch fit']);
    assert.equal(await position(),saveTop,'Saving should preserve the Loadout position');

    await act('.lk-close');
    await page.evaluate(async()=>{
      const {Locker}=await import('/src/ui/Locker.ts');
      new Locker().open('garage',undefined,false,{section:'systems',selected:'truck'});
    });
    const platform=page.locator('[data-filter=platform]');
    assert.equal(await platform.inputValue(),'truck');
    const garageTop=await position();
    assert.ok(garageTop>0,'Opening a platform should reveal its systems');
    await platform.selectOption('rover');
    assert.equal(await position(),garageTop,'Changing platforms should preserve the Garage position');
    await btn('Craft & fit');
    assert.equal((await probe('garage')).rigs.rover.drive,'springs');
    // Fitting removes the price line, so browser scroll anchoring can
    // adjust by one line. The fitted row should remain fully visible.
    assert.ok(await body.evaluate(el=>{
      const row=el.querySelector('.lk-row .lk-up').closest('.lk-row').getBoundingClientRect();
      const area=el.getBoundingClientRect();
      return row.top>=area.top&&row.bottom<=area.bottom;
    }),'Fitting a module should keep its row in view');
    await act('.lk-back');
    assert.equal(await position(),0,'Back should return to the equipment list');
  }
  if(touch)await page.keyboard.press('Escape');
  else await controller(page);
  assert.equal(await page.locator('#locker').count(),0);
  if(width<560){
    // Viewing a recovered item should leave the damaged primary untouched.
    await page.evaluate(async()=>{
      const {Locker}=await import('/src/ui/Locker.ts');
      localStorage.setItem('frontline.locker.v1','damaged');
      new Locker().open();
    });
    assert.match(await page.locator('#locker footer').innerText(),/backup/i);
    await act('.lk-tile','New');
    await act('.lk-close');
    await page.evaluate(()=>navigator.locks?.request('frontline.locker.v1',()=>{}));
    assert.equal(await page.evaluate(()=>localStorage.getItem('frontline.locker.v1')),'damaged');
  }
  await page.close();
  console.log('Field locker passed',width,height,touch?'touch':'desktop');
}

try{
  browser=await chromium.launch({channel:'chrome'});
  await exercise(1366,768,false);
  await exercise(844,390,true);
  await exercise(568,320,true);
  await exercise(390,820,true);
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();
  await server.close();
}

