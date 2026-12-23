// End-to-end regression for the isolated marathon preview. No real accounts.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio','--autoplay-policy=no-user-gesture-required']});
const clients=[],errors=[];
const mixed=process.argv.includes('--mixed');
const large=process.argv.includes('--large')?(await import('../server/live/largePilots.mjs')).pilots({mixed}):null;
if(mixed)assert.ok(large,'--mixed requires --large');
const modes=large?['duel','duel']:process.argv.includes('--four')?['versus','versus','wild','wild']:['versus','versus'];
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
try{
 for(const [i,mode] of modes.entries()){
  const page=await browser.newPage({viewport:{width:1120,height:700}});
  page.setDefaultTimeout(45000);
  const client={page,i,mode,ticks:[],input:0,held:0,voices:new Set(),audio:0,compact:0};
  if(mixed)await page.addInitScript(()=>{
    window.decoded=0;
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.sampleRate===8000&&this.buffer.length===320)window.decoded++;
      return start.apply(this,args);
    };
  });
  clients.push(client);
  page.on('pageerror',err=>errors.push([i,err.message]));
  await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:4470'+(i+1)+'/')?route.continue():route.abort());
  page.on('websocket',ws=>{
   assert.equal(new URL(ws.url()).host,'127.0.0.1:44700');
   if(ws.url().endsWith('/voice')){
    ws.on('framereceived',({payload})=>{
      if(typeof payload==='string'||payload.length<=320||client.phase!=='play')return;
      const [id,room,,,channel]=JSON.parse(payload.subarray(320).toString('utf8'));
      if(channel!=='shout'||client.room!==room)errors.push([i,'Unexpected voice source']);
      client.voices.add(id);client.audio++;
    });
    return;
   }
   ws.on('framesent',({payload})=>{if(typeof payload==='string'){const m=JSON.parse(payload);if(m.t==='input'){client.input++;if(m.controls?.[0]&1)client.held++}}});
   ws.on('framereceived',({payload})=>{
    const m=JSON.parse(typeof payload==='string'?payload:gunzipSync(payload));
    if(m.t==='welcome')client.id=m.id;
    if(m.t==='roster')client.room=m.room;
    if(m.t==='error')errors.push([i,m.message]);
    if(m.t==='state'){
      if(large&&m.phase==='play'){
        if(m.players){client.size=m.players.length;client.teams=new Map(m.players.map(r=>[r[0],r[4]]));}
        if(m.shifts)client.compact++;
      }
      client.phase=m.phase;
      if(m.phase==='end')client.result=[m.tick,m.winner,...m.score];
      if(m.phase==='play'&&m.mode===mode)client.ticks.push(m.tick);
    }
   });
  });
 }
 await Promise.all(clients.map(async({page,i})=>{
  await page.goto('http://127.0.0.1:4470'+(i+1)+'/');
  await page.getByRole('button',{name:/Play\s*→/}).first().click();
  console.log('play',i);
  await page.getByRole('button',{name:/^(● )?Live\b/}).first().click();
  await page.locator('[data-go="connect"]').click();
  for(let n=0;n<200&&!clients[i].phase;n++)await wait(100);
  assert.ok(clients[i].phase,'no game frame');
  if(clients[i].phase==='camp'){
    if(!await page.locator('#live-party').isVisible())await page.locator('.lc-toggle').evaluate(button=>button.click());
    await page.locator('[data-go="versus"]').waitFor();
  }
  else assert.equal(clients[i].phase,'play','unexpected resume state');
  if(mixed){
    const panel=page.locator('.lc-voice');
    await panel.locator('summary').click();
    await panel.getByLabel('Voice privacy').selectOption('team');
    await panel.getByLabel('Voice channel').selectOption('shout');
    await panel.getByRole('button',{name:'Listen',exact:true}).click();
    await panel.locator('output').filter({hasText:/Listening/}).waitFor({timeout:18000});
    await panel.locator('summary').click();
  }
  console.log('camp',i);
 }));
 if(large){
  const map=process.argv.includes('--dust')?'dust':'valley';
  for(const c of clients)await c.page.locator('#lc-arena').selectOption(map);
  await clients[0].page.locator('[data-go="large"]').click();
  await large.fill(map);
  await clients[1].page.locator('[data-go="large"]').click();
 }else await Promise.all(clients.filter(c=>c.phase==='camp').map(({page,mode})=>page.locator('[data-go="'+mode+'"]').click()));
 for(let n=0;n<90&&clients.some(c=>c.ticks.length<30);n++)await wait(1000);
 for(const c of clients){
  console.log(c.i,c.mode,c.ticks.length,c.ticks.at(-1),c.input);
  assert.ok(c.ticks.length>=30);
  await c.page.bringToFront();
  await c.page.locator('.fp-enter').click();
  await c.page.locator('.fp-enter').waitFor({state:'hidden',timeout:12000});
  await c.page.keyboard.down('w');await wait(1800);await c.page.keyboard.up('w');
  await c.page.keyboard.press('Escape');
 }
 await wait(2000);
 if(large&&process.argv.includes('--finish')){
  const result=await large.finish();await wait(2000);
  for(const c of clients)assert.deepEqual(c.result,result);
  console.log('agreed end tick, winner, scores',result);
 }
 assert.deepEqual(errors,[]);
 for(const c of clients){console.log('held controls',c.i,c.held);assert.ok(c.ticks.at(-1)>c.ticks[0]);assert.ok(c.held>0,'missing first-person controls on '+c.i)}
 if(large){
   large.check();
   for(const c of clients){
    assert.equal(c.size,100);assert.ok(c.compact>=15,'missing compact movement');
    if(!mixed)continue;
    const decoded=await c.page.evaluate(()=>window.decoded);
    console.log('Chrome',c.i,'compact updates',c.compact,'voice',c.audio,'unique speakers',c.voices.size,'decoded',decoded);
    assert.ok(c.audio>=5&&decoded>=5&&c.teams.has(c.id));
    for(const id of c.voices)assert.equal(c.teams.get(id),c.teams.get(c.id),'opposing voice');
   }
 }
 console.log('PASS',clients.length,'Chrome contexts');
} catch(e){
 console.error(e.message,errors.slice(0,4));
 for(const {page,i} of clients)console.error(i,(await page.locator('body').innerText({timeout:5000}).catch(()=>'' )).slice(0,550));
 process.exitCode=1;
}finally{large?.close();await browser.close()}
