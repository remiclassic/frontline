// Loopback fixtures only. Optionally forward port 44700 over a protected test tunnel.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {setTimeout as pause} from 'node:timers/promises';
const {chromium}=createRequire(import.meta.url)('playwright-core');
Object.assign(process.env,{WARCAMP_ONLY:'1',TEST_SOCIAL_CAMP:'1',TEST_FLEET_CLIENT:'1',LOCAL_PEERS:'1',LOCAL_PEER_NO_STUN:'1'});
const errors=[],requests=[],pages=[];
let browser,code=1;
try{
  await import('./marathon-preview.mjs');
  await pause(800);
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']});
  await Promise.all([0,1].map(async i=>{
    const page=pages[i]=await browser.newPage({viewport:{width:950,height:640},deviceScaleFactor:.6});
    const origin='http://127.0.0.1:'+(44701+i);
    page.setDefaultTimeout(25000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('websocket',s=>{
      assert.ok(['ws://127.0.0.1:44700/live','ws://127.0.0.1:44705/live'].includes(s.url()));
      const start=performance.now();
      s.on('framereceived',({payload})=>{if(typeof payload==='string'&&payload.startsWith('{"t":"welcome"'))console.log(i,'welcome ms',Math.round(performance.now()-start))});
    });
    await page.route('**/*',async route=>{
      const r=route.request();
      if(r.url().startsWith(origin+'/'))return route.continue();
      if(!r.url().startsWith('https://fixture.execute-api.us-east-1.amazonaws.com/'))return route.abort();
      const action=r.postDataJSON().action;requests.push(action);
      return route.fulfill({headers:{'access-control-allow-origin':origin},json:action==='availability'?{available:false,players:0,limit:8}:
        {url:'wss://test.us-east-1.amazongamelift.com:7400/live',playerSessionId:'psess-12345678',build:'fixture',protocol:1}});
    });
    await page.addInitScript(()=>{
      const WS=window.WebSocket;
      window.WebSocket=class extends WS{constructor(url){super(url==='wss://test.us-east-1.amazongamelift.com:7400/live'?'ws://127.0.0.1:44705/live':url)}};
    });
    await page.goto(origin+'/');
    await page.getByRole('button',{name:/Play\s*→/}).first().click();
    await page.locator('.lc-toggle').filter({hasText:/Online/}).waitFor();
    await page.locator('.lc-toggle').click();
    await page.locator('.lc-directory').waitFor();
    assert.ok(await page.locator('.lc-deploy').isHidden());
  }));
  assert.deepEqual(requests,[]);
  const [a,b]=pages;
  for(const page of pages)await page.locator('.lc-talk summary').click();
  await a.locator('.lc-talk input').fill('Ready at the gate');
  await a.locator('.lc-talk input').press('Enter');
  await b.locator('.lc-talk li').filter({hasText:'Ready at the gate'}).waitFor();
  await a.locator('.lc-directory').getByText('Quick Play',{exact:true}).click();
  await a.locator('.lc-directory p').filter({hasText:/No open official/}).waitFor();
  assert.deepEqual(requests,['availability']);
  await pause(600);
  await a.locator('[data-go=create]').click();
  await a.locator('#live-party [role=status]').filter({hasText:/Party [0-9A-F]{10}/}).waitFor();
  const id=(await a.locator('#live-party [role=status]').first().innerText()).match(/[0-9A-F]{10}/)[0];
  await b.getByLabel('Party code',{exact:true}).fill(id);
  await b.locator('[data-go=join]').click();
  await b.locator('#live-party [role=status]').filter({hasText:id}).waitFor();
  assert.deepEqual(requests,['availability']);
  console.log('PASS independent social camp, chat, server browser, party. No GameLift allocation.');
  {
    await a.locator('.lc-directory').getByText('Join official server',{exact:true}).click();
    await b.locator('[data-go=rally]').waitFor();
    assert.equal(requests.filter(x=>x==='join').length,1);
    await b.locator('[data-go=rally]').click();
    for(const p of pages)await p.locator('.lc-toggle').filter({hasText:/[A-F0-9]{10} · 2/}).waitFor();
    assert.equal(requests.filter(x=>x==='join').length,2);
    for(const p of pages){
      await p.locator('.lc-toggle').click();
      await p.locator('[data-go=return-social]').click();
      await p.locator('.lc-toggle').filter({hasText:/Online/}).waitFor();
    }
    assert.equal(requests.filter(x=>x==='join').length,2);
    console.log('PASS opt-in party transfer to isolated official fixture and return');
  }
  assert.deepEqual(errors,[]);code=0;
}catch(e){
  console.error(e.stack.slice(0,550),errors.slice(0,5),requests);
  for(const p of pages)console.log((await p.locator('body').innerText().catch(()=>'' )).slice(-350));
}finally{await browser?.close();process.exit(code)}
