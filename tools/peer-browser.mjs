import {createRequire} from 'node:module';
import {setTimeout as delay} from 'node:timers/promises';
const {chromium}=createRequire(import.meta.url)('playwright-core');
process.env.LOCAL_PEERS='1';process.env.LOCAL_PEER_NO_STUN='1';
const wake=process.env.PEER_ACTIVITY==='blackwake';
const story=process.env.PEER_ACTIVITY==='story';
const shared=wake||story;
const social=shared||!process.argv.includes('--packaged');
if(social)Object.assign(process.env,{TEST_SOCIAL_CAMP:'1',WARCAMP_ONLY:'1'});
const fallback=process.argv.includes('--fallback');
const relay=fallback||process.argv.includes('--relay');
if(relay){
 if(process.env.CF_REALTIME_STAGE!=='1')throw Error('Staging credentials required.');
 Object.assign(process.env,{TEST_PEER_RELAY:'1',CF_STAGE_GRANTS:'3',CF_USAGE_FILE:'tmp/peer-turn-usage.json'});
}else delete process.env.CF_REALTIME_STAGE;
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('CF_')));
let browser,code=1,pages=[];
try{
 if(process.argv.includes('--packaged')){
   if(relay)throw Error('The isolated package has no external relay');
   await import('../tmp/playable-alpha/launch.mjs');
   process.on('exit',()=>process.emit('SIGTERM'));
 }else await import('../tools/marathon-preview.mjs');
 await delay(1500);
 browser=await chromium.launch({channel:'chrome',headless:true,env,args:['--enable-unsafe-swiftshader','--mute-audio']});
 await Promise.all((shared?[0,1]:[0,1,2]).map(async i=>{
  const origin='http://127.0.0.1:'+(44701+i);
  const p=pages[i]=await browser.newPage({viewport:{width:880,height:620},deviceScaleFactor:process.argv.includes('--small')?.42:.7});
  p.setDefaultTimeout(60000);
  p.on('pageerror',e=>console.error(i,e.message));
  p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))console.log(i,m.text().slice(0,120));});
  p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
    if(typeof payload==='string'&&payload.includes('"peer"')){const m=JSON.parse(payload);if(m.event==='error')console.log(i,m.message)}
  }));
  await p.addInitScript(blockDirect=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.copied=s;}}});
    window.sockets=[];
    if(location.hostname==='127.0.0.1'){
      const Native=window.WebSocket;
      window.WebSocket=class extends Native{
        constructor(...args){
          super(...args);
          if(!this.url.startsWith('ws://127.0.0.1:44700/'))return;
          this.addEventListener('message',e=>{
            if(typeof e.data!=='string'||!e.data.includes('roster'))return;
            const m=JSON.parse(e.data);
            if(m.t==='peer'&&m.study&&m.playing&&m.host===m.me){
              window.stagePracticeWin=()=>this.send(JSON.stringify({t:'peer',action:'advance',room:m.room,epoch:m.epoch,win:true,deployed:true}));
            }
          });
        }
      };
    }
    const PC=window.RTCPeerConnection;
    window.RTCPeerConnection=class extends PC {constructor(config){
      if(blockDirect&&config.iceTransportPolicy==='all'){
        if(config.iceServers.length)throw Error('Direct mode unexpectedly received ICE servers');
        config={...config,iceTransportPolicy:'relay'};
        window.blocked=(window.blocked||0)+1;
      }
      super(config);sockets.push(this);
      this.addEventListener('datachannel',e=>{
        window.gameChannel=e.channel;
        window.channelCount=(window.channelCount||0)+1;
        e.channel.addEventListener('message',e=>{
        const j=JSON.parse(e.data);
        if(j.t==='state')window.latest=j;
        });
      });
    }};
    window.audit={count:0,last:0,controls:0,bad:0};
    const send=RTCDataChannel.prototype.send;
    RTCDataChannel.prototype.send=function(d){
      const j=JSON.parse(d);
      if(/fixture|token|owner|source|ticket/i.test(d))audit.bad++;
      if(j.t==='state'){
        if(!audit.count&&window.latest){
          audit.jump=j.tick-latest.tick;
          // Compare the same simulation boundary. AI can fire or capture a
          // point during the two ticks after authority moves.
          audit.scoreRestored=j.before.score.join()===latest.score.join();
          audit.inventoryRestored=j.before.inventory===latest.inventory;
          audit.continuous=j.prior===latest.check;
        }
        audit.count++;audit.last=j.tick;
      }else if(Array.isArray(j))audit.controls++;
      return send.call(this,d);
    }
  },fallback);
  await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await p.goto(origin+'/');
  await p.getByRole('button',{name:/Play\s*→/}).first().click();
  if(social){await p.locator('.lc-toggle').filter({hasText:/Online/}).waitFor();await p.locator('.lc-toggle').evaluate(b=>b.click());}else{
  await p.getByRole('button',{name:/^(● )?Live\b/}).first().click();
  await p.locator('[data-go=connect]').click();}
  await p.locator('.lc-peer summary').click();
 }));
 const [h,b,c]=pages;
 const inspect=async p=>p.evaluate(async()=>{
   const types=[];
   for(const pc of sockets)if(pc.connectionState==='connected'){
     const stats=await pc.getStats();
     const pair=stats.get([...stats.values()].find(s=>s.type==='transport').selectedCandidatePairId);
     for(const id of [pair.localCandidateId,pair.remoteCandidateId])types.push(stats.get(id).candidateType);
   }
   return types;
 });
 const check=async (p,n)=>{
   const types=await inspect(p);
   console.log('ICE candidate pairs',types);
   if(fallback&&!await p.evaluate(()=>window.blocked))throw Error('Direct route never attempted');
   if(types.length!==n*2||!types.every(t=>(t==='relay')===relay))throw Error('Unexpected route');
 };
 setTimeout(()=>process.exit(2),120000).unref();
 if(relay&&!fallback)for(const p of pages)await p.locator('[data-peer=relay]').check();
 if(process.env.PEER_ACTIVITY)await h.getByLabel('Practice activity').selectOption(process.env.PEER_ACTIVITY);
 if(process.env.PEER_MAP)await h.getByLabel('Practice map').selectOption(process.env.PEER_MAP);
 await h.locator('[data-peer=host]').click();
 await h.locator('.lc-peer strong').waitFor();
 const invite=await h.locator('.lc-peer strong').textContent();
 await h.locator('[data-peer=link]').click();
 if(!await h.evaluate(s=>window.copied===location.origin+location.pathname+'#practice='+s,invite))throw Error('invite link');
 for(const p of shared?[b]:[b,c]){
   await p.getByLabel('Practice code').fill(invite);
   await p.locator('[data-peer=join]').click();
   await p.locator('.lc-peer p').filter({hasText:relay?'Relay':'Direct'}).waitFor({timeout:25000});
 }
 if(story){
   await b.getByRole('button',{name:'Talk to Clover'}).click();
   await h.getByRole('button',{name:'Continue to battle briefing'}).click();
   await b.getByText('Waiting for the leader to deploy.').waitFor();
   await h.getByRole('button',{name:'Deploy party'}).click();
 }else await h.locator('[data-peer=start]').click();
 await h.waitForFunction(()=>audit.last>=60,null,{timeout:35000});
 if(story){
   await check(h,1);
   for(const p of pages){
     await p.locator('.fp-enter').click();
     await p.keyboard.down('w');await delay(1300);await p.keyboard.up('w');
   }
   await b.waitForFunction(()=>audit.controls>=10);
   console.log('PASS story conversation, deployment, movement',await h.evaluate(()=>audit),await b.evaluate(()=>audit));
   await h.waitForFunction(()=>audit.last>200&&!!window.stagePracticeWin);
   await h.evaluate(()=>window.stagePracticeWin());
   for(const p of pages)await p.locator('.peer-story').getByText('The unclaimed carving',{exact:true}).first().waitFor({timeout:12000});
   const labels=['Round apple','Square apple','Round wheel','Forked wheel'];
   for(const [i,label] of labels.entries()){
     const p=pages[i%2];
     await p.locator('.peer-story').getByRole('button',{name:label,exact:true}).click();
     await pages[1-i%2].locator('.peer-story').getByRole('button',{name:new RegExp((i+1)+'.*'+label)}).waitFor({timeout:6000});
   }
   await b.locator('.peer-story').getByText('Check answer',{exact:true}).click();
   await h.locator('.peer-story').getByText(/Next chapter/).click();
   await b.locator('.peer-story').getByText(/Chapter 2 of 16/).waitFor();
   console.log('PASS staged practice result, shared puzzle and chapter handoff');
 }else if(wake){
   await check(h,1);
   for(const [i,p] of pages.entries()){
     await p.locator('output').filter({hasText:i?'Blackwake · Companion':'Blackwake · Captain'}).waitFor({timeout:8000});
     await p.keyboard.down('Space');await p.keyboard.down('w');
   }
   await h.waitForFunction(()=>audit.last>=180);
   await b.waitForFunction(()=>audit.controls>=20);
   for(const p of pages){
     console.log(await p.evaluate(()=>[audit,[...document.querySelectorAll('output')].at(-1).textContent]));
     await p.keyboard.up('Space');await p.keyboard.up('w');
     if(await p.evaluate(()=>audit.bad))throw Error('audit');
   }
   await h.getByRole('button',{name:'Return to Warcamp',exact:true}).last().click();
   await h.locator('.lc-directory').waitFor();
   await b.waitForFunction(()=>document.body.innerText.includes('Blackwake · Captain')||!!document.querySelector('.lc-directory')?.offsetWidth);
   console.log('PASS shared Blackwake and departure');
 }else{
 await Promise.all([b,c].map(p=>p.waitForFunction(()=>audit.controls>=2,null,{timeout:35000})));
 if(process.argv.includes('--channel-loss')){
   const before=await c.evaluate(()=>{
     const sample={tick:latest.tick,count:channelCount,inputs:audit.controls};
     gameChannel.close();return sample;
   });
   await c.waitForFunction(q=>channelCount>q.count&&latest.tick>q.tick+12&&audit.controls>q.inputs,before,{timeout:25000});
   console.log('independent channel recovered',before.tick,await c.evaluate(()=>latest.tick));
 }
 const status=()=>Promise.all(pages.map(p=>p.evaluate(()=>[audit,document.querySelector('.lc-network').textContent])));
 console.log('playing',await status());
 const last=await h.evaluate(()=>audit.last);
 await check(h,2);await h.close();
 await b.waitForFunction(t=>audit.last>t+60,last,{timeout:35000});
 await check(b,1);console.log('resumed',await b.evaluate(()=>audit),await c.evaluate(()=>audit));
 if(await b.evaluate(()=>audit.bad||!audit.controls||audit.jump!==2||!audit.continuous||!audit.scoreRestored||!audit.inventoryRestored)||
    await c.evaluate(()=>audit.bad||!audit.controls))throw Error('audit');
 }
 code=0;
}catch(e){
 console.error(e.message);
 for(const p of pages)if(p&&!p.isClosed())console.log(await p.evaluate(()=>[audit,document.querySelector('.lc-network')?.textContent,document.querySelector('.lc-peer p')?.textContent,document.querySelector('.lc-peer output')?.textContent]).catch(()=>{}));
}finally{await browser?.close();process.exit(code)}
