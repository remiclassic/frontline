// Two isolated game contexts, linked fixture Captains. No STUN, signaling
// service, real credentials or allocator. Exchanges exactly the UI codes.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
process.env.TEST_FLEET_CLIENT='1';delete process.env.CF_REALTIME_STAGE;
let browser,code=1;
const errors=[],pages=[];
try{
  await import('./marathon-preview.mjs');
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']});
  await Promise.all([0,1].map(async i=>{
    const origin='http://127.0.0.1:'+(44701+i);
    const p=pages[i]=await browser.newPage({viewport:{width:880,height:620},deviceScaleFactor:.5});
    p.setDefaultTimeout(50000);
    p.on('pageerror',e=>errors.push(String(e.message)));
    p.on('websocket',()=>errors.push('Unexpected WebSocket'));
    await p.route('**/*',r=>{
      if(r.request().url().startsWith(origin+'/'))return r.continue();
      errors.push('Unexpected external request');return r.abort();
    });
    await p.addInitScript(()=>{
      if(location.pathname==='/'){
        const i=Number(location.port)-44701;
        const owned=['mask','pauldron','sabre','tags','cape','raven'];
        localStorage.setItem('frontline.slot.'+String(i+1).repeat(32)+'.frontline.warcamp.discoveries.v1',JSON.stringify({
          quartermaster:{stage:'hidden',cosmetic:false,companion:false},
          moon:{stage:'found',cosmetic:i===1},arsenal:{open:true,owned,equipped:i?[]:owned}
        }));
      }
      window.audit={frames:0,inputs:0,pcs:0};
      const PC=window.RTCPeerConnection;
      window.RTCPeerConnection=class extends PC{
        constructor(cfg){if(cfg.iceServers.length)throw Error('Unexpected STUN');super(cfg);audit.pcs++;}
      };
      const send=RTCDataChannel.prototype.send;
      RTCDataChannel.prototype.send=function(d){
        if(/fixture|token|owner|password|ticket/i.test(d))throw Error('Unexpected field');
        const j=JSON.parse(d);
        if(j.t==='state')audit.frames++;else if(Array.isArray(j))audit.inputs++;
        return send.call(this,d);
      };
    });
    await p.goto(origin+'/');
    await p.getByRole('button',{name:/Play\s*→/}).first().click();
    await p.getByRole('button',{name:/^(● )?Live\b/}).first().click();
    await p.locator('.lc-direct summary').click();
  }));
  const [a,b]=pages;
  const click=(p,k)=>p.locator('[data-direct="'+k+'"]').click();
  const input=p=>p.locator('.lc-direct textarea').first(),output=p=>p.locator('.lc-direct textarea').last();
  const consent=p=>p.locator('.lc-direct input').first().check();
  const read=async p=>{
    await output(p).waitFor({timeout:18000});
    const text=await output(p).inputValue();
    assert.ok(text.startsWith('FA1.'));
    const plain=Buffer.from(text.slice(4),'base64').toString('utf8');
    assert.ok(JSON.parse(plain).player.captain.finds.includes(p===a?'raven':'moth'));
    assert.doesNotMatch(plain,/fixture|token|owner|source|captainId|profileId|password|ticket/i);
    return text;
  };
  await click(a,'offer');assert.equal(await a.evaluate(()=>audit.pcs),0);
  await consent(a);await click(a,'offer');
  const offer=await read(a);
  await input(b).fill(offer);
  await click(b,'answer');assert.equal(await b.evaluate(()=>audit.pcs),0);
  await consent(b);await click(b,'answer');
  await input(a).fill(await read(b));await click(a,'apply');
  await a.waitForFunction(()=>audit.frames>=30,null,{timeout:20000});
  await b.waitForFunction(()=>audit.inputs>=4,null,{timeout:20000});
  for(const p of pages)assert.match(await p.locator('.lc-names').textContent(),/Lake.*Fir/);
  console.log('Direct game traffic',await a.evaluate(()=>audit),await b.evaluate(()=>audit));
  await a.keyboard.press('Escape');
  await a.locator('[data-go=leave]').click();
  await b.locator('.lc-connect').waitFor({timeout:15000});
  assert.deepEqual(errors,[]);
  console.log('PASS direct gameplay, two linked Captains, two consent checks, no cloud allocator, no external ICE, disconnect cleanup.');
  code=0;
}catch(e){console.error(e.message,errors.slice(0,3));
  for(const p of pages)if(p)console.log(await p.evaluate(()=>[window.audit,document.querySelector('.lc-direct output')?.textContent,document.querySelector('.lc-network')?.textContent]).catch(()=>{}));
}finally{await browser?.close();process.exit(code);}
