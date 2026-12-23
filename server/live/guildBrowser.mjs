// Run against tools/marathon-preview.mjs with LOCAL_GUILDS=1 and CAMP_LIMIT=2.
// Three independent Chromium contexts, local fixture credentials only.
import {createRequire} from 'node:module';
import {gunzipSync} from 'node:zlib';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']});
const clients=[],errors=[];
const guild=p=>p.page.locator('.lc-guild');
const camps=p=>p.page.locator('.lc-camps');
const button=(box,name)=>box.getByRole('button',{name,exact:true});
async function open(panel){
  if(!await panel.evaluate(e=>e.open))await panel.locator(':scope > summary').click();
}
async function section(p,title){
  const d=guild(p).locator('details').filter({has:p.page.locator('summary').getByText(title,{exact:true})});
  const parent=await d.count()?d:guild(p).getByText(title,{exact:true}).locator('..');
  await open(parent);return parent;
}
async function act(box,name){
  await wait(450);await button(box,name).click();
}
async function until(predicate,message){
  for(let i=0;i<200&&!predicate()&&!errors.length;i++)await wait(100);
  assert.deepEqual(errors,[]);assert.ok(predicate(),message);
}
try{
  for(let i=0;i<3;i++){
    const page=await browser.newPage({viewport:{width:880,height:620},deviceScaleFactor:.7});
    page.setDefaultTimeout(60000);
    const root='http://127.0.0.1:'+(44701+i)+'/';
    const client={page};clients.push(client);
    await page.route('**/*',route=>route.request().url().startsWith(root)?route.continue():route.abort());
    await page.addInitScript(()=>{
      const Base=window.WebSocket;
      window.WebSocket=class extends Base{
        constructor(url,...args){if(String(url)!=='ws://127.0.0.1:44700/live')throw Error('Expected isolated game');super(url,...args)}
      };
    });
    page.on('pageerror',e=>errors.push(e.message));
    page.on('dialog',d=>d.accept());
    page.on('websocket',ws=>ws.on('framereceived',({payload})=>{
      const m=JSON.parse(typeof payload==='string'?payload:gunzipSync(payload));
      if(m.t==='error')errors.push(m.message);
      if(m.t==='roster')client.room=m.room;
      if(m.t==='guild'){client.guild=m.guild;client.listings=m.listings}
      if(m.t==='camps')client.camps=m.rooms;
    }));
    await page.goto(root);
    await page.getByRole('button',{name:/Play\s*→/}).first().click();
    console.log('Loading Captain',i);
    await page.getByRole('button',{name:/^(● )?Live\b/}).first().click();
    await page.locator('[data-go="connect"]').click();
    await guild(client).waitFor();await camps(client).waitFor();
    await open(guild(client));
    console.log('Warcamp connected',i);
  }
  const [lake,fir,pine]=clients;
  assert.equal(lake.room,fir.room);assert.notEqual(lake.room,pine.room);
  console.log('PASS two public camps with three Chrome clients');
  const create=await section(lake,'Found a guild');
  await create.getByLabel('Guild name').fill('Lantern Guard');
  await create.getByLabel('Tag').fill('LGT');
  await create.getByLabel('Recruiting publicly').check();
  await act(create,'Create guild');
  await until(()=>pine.listings?.some(g=>g.tag==='LGT'),'recruitment not visible across camps');
  await act(await section(lake,'Recruitment'),'Invite Fir');
  await act(guild(fir),'Accept invitation');
  await act(guild(pine),'Apply to Lantern Guard');
  await act(guild(lake),'Approve Pine');
  await until(()=>clients.every(p=>p.guild?.count===3),'inconsistent membership');
  assert.ok(pine.camps.some(r=>r.guild===2&&r.available===0));
  console.log('PASS invite, cross-camp application, approval and guildmate counts');
  const notice=await section(lake,'Announcement');
  await notice.getByLabel('Guild announcement').fill('Watch the eastern gate');
  await act(notice,'Publish announcement');
  await guild(pine).locator('.guild-notice').getByText('Watch the eastern gate',{exact:true}).waitFor();
  assert.equal(await guild(pine).getByText('Clear announcement',{exact:true}).count(),0);
  await act(notice,'Clear announcement');
  await guild(pine).locator('.guild-notice').waitFor({state:'detached'});
  console.log('PASS announcement publication, member visibility and removal');
  const chat=await section(fir,'Guild chat');
  await chat.getByLabel('Message').fill('Rally at the gate');
  await act(chat,'Send to guild');
  await until(()=>pine.guild.chat.some(c=>c.text==='Rally at the gate'),'chat not shared');
  const members=await section(lake,'Members');
  await act(members,'Transfer leadership to Fir');
  await until(()=>fir.guild.rank==='leader'&&lake.guild.rank==='officer','leadership transfer');
  await act(guild(fir),'Form guild party');
  await until(()=>pine.guild.party?.joinable,'guild party unavailable');
  await open(camps(pine));
  await act(camps(pine),'Visit camp '+lake.room);
  await until(()=>pine.room===lake.room,'camp change failed');
  await act(guild(lake),'Join guild party');await act(guild(pine),'Join guild party');
  await until(()=>clients.every(p=>p.room===fir.room&&p.guild?.party?.count===3),'party formation failed');
  console.log('PASS chat, leadership, public camp transfer and private guild party');
}catch(e){
  console.error(e.message,errors.slice(0,3));
  for(const p of clients)console.error((await p.page.locator('body').innerText({timeout:1500}).catch(()=>'' )).slice(0,600));
  process.exitCode=1;
}finally{await browser.close()}
