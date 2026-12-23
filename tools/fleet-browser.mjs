// Local-only browser test. Cloud accounts are replaced by fixtures. The
// allocator and the fleet TLS URL are both intercepted inside the test page.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
const {chromium}=createRequire(import.meta.url)('playwright-core');
Object.assign(process.env,{TEST_FLEET_CLIENT:'1',LOCAL_PEERS:'1',LOCAL_PEER_NO_STUN:'1'});
delete process.env.CF_REALTIME_STAGE;
let browser,code=1;
try{
  await import('./marathon-preview.mjs');
  await delay(1200);
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']});
  const touch=process.argv.includes('--touch');
  const p=await browser.newPage(touch?
    {viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1}:
    {viewport:{width:880,height:620},deviceScaleFactor:.5});
  p.setDefaultTimeout(60000);
  const origin='http://127.0.0.1:44701',api='https://fixture.execute-api.us-east-1.amazonaws.com/qa/allocate';
  const url='wss://test.us-east-1.amazongamelift.com:7400/live';
  const errors=[],requests=[],hellos=[];
  let retryRun=false,retries=0;
  p.on('pageerror',err=>errors.push(err.message));
  p.on('websocket',ws=>{
    if(ws.url()!=='ws://127.0.0.1:44700/live')errors.push('outside WebSocket');
    ws.on('framesent',({payload})=>{
      if(typeof payload==='string'&&payload.startsWith('{"t":"hello"'))hellos.push(JSON.parse(payload));
    });
  });
  await p.route('**/*',async route=>{
    const request=route.request();
    if(request.url().startsWith(origin+'/'))return route.continue();
    if(request.url()!==api)return route.abort();
    if(request.headers().authorization!=='Bearer fixture0')errors.push('wrong token');
    requests.push(request.postDataJSON());
    if(retryRun)retries++;
    const pending=retries<3,busy=retries===2;
    return route.fulfill({status:pending?(busy?503:202):200,
      headers:{'access-control-allow-origin':origin},json:pending?{status:busy?'BUSY':'STARTING',retryAfter:5}:
        {url,playerSessionId:'psess-12345678',build:'fixture',protocol:1}});
  });
  await p.addInitScript(url=>{
    const WS=window.WebSocket;
    window.WebSocket=class extends WS{
      constructor(target){
        if(target!==url)throw Error('Unexpected destination');
        super('ws://127.0.0.1:44700/live');window.testSocket=this;
      }
    };
  },url);
  await p.goto(origin+'/');
  await p.getByRole('button',{name:/Play\s*→/}).first().click();
  await p.getByRole('button',{name:/^(● )?Live\b/}).first().click();
  await p.locator('[data-go=connect]').click();
  const chip=p.locator('.lc-toggle');
  await chip.filter({hasText:/Server starting/}).waitFor();
  assert.equal(await p.locator('#live-party').isVisible(),false);
  if(touch){
    await p.setViewportSize({width:390,height:844});
    assert.ok(await chip.evaluate(el=>{
      const box=el.getBoundingClientRect();
      return box.left>=0&&box.right<=innerWidth&&box.bottom<=innerHeight;
    }));
    await chip.tap({timeout:5000});
    await p.locator('[data-go=close]').first().tap({timeout:5000});
    await p.setViewportSize({width:844,height:390});
  }
  await p.keyboard.down('w');await delay(450);await p.keyboard.up('w');
  await chip.click();
  await p.locator('[data-go=prep-training]').click();
  await p.locator('#wc-panel').getByText('Sword Arena',{exact:false}).first().waitFor({timeout:5000});
  await p.keyboard.press('Escape');
  await chip.click();
  await p.getByRole('button',{name:'Cancel connection'}).click();
  const cancelledAt=requests.length;
  await delay(5500);
  assert.equal(requests.length,cancelledAt);assert.equal(hellos.length,0);
  retryRun=true;
  await p.getByRole('button',{name:/^(● )?Live\b/}).first().click();
  await p.locator('[data-go=connect]').click();
  await chip.filter({hasText:/Retrying/}).waitFor();
  await chip.click();
  await p.locator('[data-go=prep-training]').click();
  await chip.filter({hasText:/Online/}).waitFor();
  assert.ok(await p.locator('#wc-panel').getByText('Sword Arena',{exact:false}).first().isVisible());
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#live-party').isVisible(),false);
  await chip.click();
  await p.locator('.lc-peer summary').waitFor();
  await p.evaluate(()=>testSocket.close(4003,'Test reconnect'));
  for(let i=0;i<100&&hellos.length<2;i++)await delay(100);
  await p.locator('.lc-peer summary').waitFor();
  assert.equal(hellos.length,2);
  assert.equal(retries,3);
  for(const h of hellos){
    assert.equal(h.source,'1'.repeat(32));assert.equal(h.playerSessionId,'psess-12345678');
    assert.equal(h.build,'fixture');assert.equal(h.token,'fixture0');
    assert.ok(h.community&&h.peer);
  }
  assert.ok(requests.every(m=>m.action==='join'&&m.captain==='1'.repeat(32)));
  assert.deepEqual(errors,[]);
  console.log('PASS Chrome cold start, cancellation, busy retry, linked Captain, same-seat reconnect and private hosting UI on loopback.');
  code=0;
}catch(e){console.error(e.message); }
finally{await browser?.close();process.exit(code);}
