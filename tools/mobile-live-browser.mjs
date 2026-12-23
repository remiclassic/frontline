// Run against the isolated marathon preview only, after its desktop run.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const origin='http://127.0.0.1:44701/';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const context=await browser.newContext({hasTouch:true,isMobile:true,deviceScaleFactor:1,viewport:{width:667,height:375},permissions:[],serviceWorkers:'block'});
const page=await context.newPage(),errors=[];
page.setDefaultTimeout(30000);
page.on('pageerror',err=>errors.push(err.message));
await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
await page.addInitScript(()=>{
 const Native=window.WebSocket;
 window.WebSocket=class extends Native{
  constructor(url,...rest){
   if(!['ws://127.0.0.1:44700/live','ws://127.0.0.1:44700/voice'].includes(String(url)))throw Error('Only isolated preview sockets allowed');
   super(url,...rest);
  }
 };
 window.micRequests=0;
 navigator.mediaDevices.getUserMedia=async()=>{window.micRequests++;throw Error('No microphones in layout tests');};
});
const shot=stage=>page.screenshot({path:'tmp/mobile-live-'+stage+'.png',timeout:10000});
const inspect=selectors=>page.evaluate(selectors=>{
 const rows=[];
 for(const selector of selectors)for(const el of document.querySelectorAll(selector)){
   const {left,top,width,height}=el.getBoundingClientRect();
   if(!width||!height)continue;
   const target=document.elementFromPoint(left+width/2,top+height/2);
   rows.push([selector,el.innerText?.slice(0,16)??'',...[left,top,width,height].map(Math.round),el.contains(target)?'ok':target?.className??'offscreen']);
 }
 return rows;
},selectors);
try{
 await page.goto(origin);
 if(process.argv.includes('--css'))await page.addStyleTag({content:readFileSync('src/warcamp/liveCamp.css','utf8')});
 await page.getByRole('button',{name:/Play\s*→/}).first().tap();
 await page.getByRole('button',{name:/^(● )?Live\b/}).first().tap();
 await page.locator('[data-go="connect"]').tap();
 await page.locator('[data-go="versus"]:visible,.lc-pad:visible').first().waitFor();
 await page.waitForTimeout(2200);
 if(process.argv.includes('--pair')){
  assert.ok(await page.locator('[data-go="versus"]').isVisible(),'restart preview before paired run');
  const other=await browser.newPage({viewport:{width:1000,height:640}});
  const second='http://127.0.0.1:44702/';
  await other.route('**/*',r=>r.request().url().startsWith(second)?r.continue():r.abort());
  other.on('pageerror',e=>errors.push(e.message));
  await other.goto(second);
  await other.getByRole('button',{name:/Play\s*→/}).first().click();
  await other.getByRole('button',{name:/^(● )?Live\b/}).first().click();
  await other.locator('[data-go="connect"]').click();
  await Promise.all([other.locator('[data-go="versus"]').click(),page.locator('[data-go="versus"]').tap()]);
  await Promise.all([page.locator('.fp-touch').waitFor({timeout:60000}),other.locator('.fp-enter').waitFor({timeout:60000})]);
  await page.bringToFront();
 }
 if(await page.locator('.lc-pad').isVisible()){
  console.log('resumed',await inspect(['.lc-pad','.lc-pulse','.lc-toggle','.fp-touch button','body>aside button']));
  await shot('resumed');
  if((process.argv.includes('--pair')||process.argv.includes('--css'))&&await page.locator('.fp-touch').isVisible()){
   for(const [width,height] of [[667,375],[568,320]]){
    await page.setViewportSize({width,height});
    for(const label of ['Build ›','Skills ›','Orders ›','Move ›']){
     const targets=await inspect(['.lc-pad','.lc-pulse','.lc-toggle','.fp-touch button']);
     const misses=targets.filter(row=>row.at(-1)!=='ok');
     console.log('deck',width,label,targets.length,'misses',misses);
     if(misses.length)errors.push('Unreachable '+JSON.stringify(misses));
     await page.locator('.fp-touch').getByText(label,{exact:true}).tap({timeout:5000});
    }
    const work=page.locator('#fieldwork.closed button');
    await work.tap({timeout:6000});
    await page.locator('#fieldwork.open button').filter({hasText:/Close/}).tap({timeout:6000});
    await work.waitFor({timeout:5000});
    const calls=page.getByRole('button',{name:/Calls · F7/});
    await calls.tap({timeout:5000});await calls.tap({timeout:5000});
    await shot('resumed-'+width);
   }
  }
  await page.locator('.lc-toggle').tap();
  await page.locator('[data-go=hub]').tap();
 }
 await page.locator('[data-go="versus"]').waitFor();
 console.log('joined');
 await page.locator('.lc-voice summary').tap();
 await page.locator('.lc-voice select[aria-label="Voice channel"]').selectOption('squad');
 await page.locator('.lc-voice button').filter({hasText:/^Listen$/}).tap();
 await page.waitForTimeout(900);
 for(const [width,height] of [[667,375],[568,320]]){
  await page.setViewportSize({width,height});
  await page.locator('.lc-voice .mix').evaluate(el=>el.scrollIntoView({block:'center'}));
  console.log(width,'voice',await inspect(['.lc-voice select','.lc-voice button','.lc-voice input']));
  await shot('voice-'+width);
  const fits=await page.locator('#live-party').evaluate(el=>el.scrollWidth<=el.clientWidth+1);
  assert.ok(fits,'Horizontal menu overflow');
  if(process.argv.includes('--css')){
   const selectors=await inspect(['.lc-voice select']);
   assert.ok(selectors.length===2&&selectors.every(r=>r[5]>=44),'Radio selects below 44 px');
  }
 }
 await page.locator('[data-go="vigil"]').tap();
 await page.locator('.lc-pad').waitFor();
 await page.waitForTimeout(1200);
 console.log('field',await inspect(['.lc-pad','.lc-pulse','.lc-toggle','[aria-label="Voice channel"]','[aria-label="Hold to talk"]','body>aside button']));
 await shot('field');
 await page.locator('.lc-pulse').tap({timeout:5000});
 await page.locator('.lc-pad').tap({timeout:5000});
 await page.locator('.lc-toggle').tap({timeout:5000});
 await page.locator('[data-go=leave]').tap({timeout:5000});
 assert.equal(await page.evaluate(()=>window.micRequests),0);
 assert.deepEqual(errors,[]);
 console.log('PASS touch landscape smoke');
}catch(e){
 console.error(e.message,errors.slice(0,4),(await page.locator('body').innerText().catch(()=>'' )).slice(0,500));
 await shot('failure').catch(()=>{});process.exitCode=1;
}finally{await browser.close();}


