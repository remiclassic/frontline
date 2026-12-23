// Local only. Two isolated Chrome contexts, real UI modules, disposable SQL.
// Routes never reach a hosted service. No mic, account or device is accessed.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {transformWithOxc} from 'vite';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const {PGlite}=createRequire(resolve(process.env.PGLITE_DIR??'.','package.json'))('@electric-sql/pglite');
const db=new PGlite(),owner=randomUUID(),captain='1'.repeat(32),alias='a'.repeat(22);
const read=f=>readFileSync(f,'utf8');
const source=async f=>(await transformWithOxc(read(f),f)).code;
const files=new Map([
  ['/warcamp/OfficialLocker.ts',await source('src/warcamp/OfficialLocker.ts')],
  ['/warcamp/VoiceChat.ts',await source('src/warcamp/VoiceChat.ts')],
  ['/warcamp/OfficialSession',await source('src/warcamp/OfficialSession.ts')],
  ['/server/live/economy.mjs',read('server/live/economy.mjs')],
  ['/core/CaptainStorage',"export const selectedSlot='local';"],
  ['/core/Cloud',`export const linked=()=>({owner:'${owner}',source:'${captain}'});
    export const cloud={rpc:window.testRpc,auth:{getSession:async()=>({data:{session:{user:{id:'${owner}'}}}})}};`]
]);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
try{
  await db.exec(`create role anon;create role authenticated;
    create schema auth; create schema frontline_private;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select '${owner}'::uuid$$;
    insert into auth.users values('${owner}');
    create table public.captain_saves(owner uuid,captain text);
    insert into public.captain_saves values('${owner}','${captain}');
    create table public.coop_journal(owner uuid,captain text,route text,chapter int,won boolean,played_at timestamptz);
    insert into public.coop_journal values('${owner}','${captain}','ninth-bell',4,true,now());`);
  for(const path of ['20261217125519_official_economy','20261217130049_voice_preferences'])
    await db.exec(read('supabase/migrations/'+path+'.sql'));
  await db.exec('set role authenticated');
  const statements={
    official_load:['select public.official_load($1) as data',['p_captain']],
    official_change:['select public.official_change($1,$2,$3,$4,$5) as data',['p_captain','p_request','p_expected','p_action','p_value']],
    official_history:['select coalesce(jsonb_agg(t),\'[]\') as data from public.official_history($1,$2) t',['p_captain','p_before']],
    voice_preferences:['select public.voice_preferences($1,$2) as data',['p_owner','p_patch']]
  };
  let calls=0,fail=false;
  async function fresh(){
    const page=await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!=='https://fixture.invalid')return route.abort();
      if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<main></main><aside></aside>'});
      const body=files.get(url.pathname);
      return body?route.fulfill({contentType:'text/javascript',body}):route.abort();
    });
    await page.exposeFunction('testRpc',async(name,args)=>{
      calls++;
      if(fail)return {error:{code:'offline'}};
      const [sql,keys]=statements[name];
      try{
        const values=keys.map(k=>k==='p_patch'?JSON.stringify(args[k]):args[k]);
        return (await db.query(sql,values)).rows[0];
      }catch(e){return {error:{code:e.code,message:e.message}};}
    });
    await page.goto('https://fixture.invalid/');
    await page.evaluate(async({owner,alias})=>{
      const {VoiceChat}=await import('/warcamp/VoiceChat.ts');
      const {mountOfficialLocker}=await import('/warcamp/OfficialLocker.ts');
      mountOfficialLocker(document.querySelector('main'));
      window.mount=url=>{
        window.v?.stop();
        window.v=new VoiceChat(()=>{},url);
        if(!url)v.officialEndpoint('wss://qa.us-east-1.amazongamelift.com:7400/live');
        v.mount(document.querySelector('aside'),{room:'camp',players:[{id:'peer',captain:{name:'Lark'}}]},'self',owner);
      };
      window.identify=async()=>{
        const sent=[];
        v.ws={readyState:1,send:data=>sent.push(JSON.parse(data)),close(){}};
        v.ready=v.identifying=v.supportsAliases=true;
        await v.restore([['peer',alias]]);
        return sent;
      };
      mount();
    },{owner,alias});
    return page;
  }
  const a=await fresh(),b=await fresh();
  assert.equal(calls,0);
  const optIn=async page=>{
    await page.locator('aside summary').click();
    await page.locator('aside input[type=checkbox]').check();
    await page.getByText('Account mix and mutes synced.',{exact:false}).waitFor();
  };
  await optIn(a);
  // The player can mute a roster entry even before a voice socket opens.
  assert.deepEqual((await a.evaluate(async()=>{v.level('peer',0);return identify();})).map(p=>p.muted),[['peer']]);
  await a.locator('.people input').first().evaluate(el=>{el.value='29';el.dispatchEvent(new Event('change'));});
  await a.evaluate(()=>v.sync.pending);
  await optIn(b);
  const packets=await b.evaluate(()=>identify());
  assert.deepEqual(packets.map(p=>p.muted),[['peer']]);
  assert.equal(await b.locator('.people input').first().inputValue(),'29');
  await b.evaluate(async()=>{v.level('peer',.7);await v.sync.pending;});
  await a.evaluate(()=>mount());
  assert.deepEqual((await a.evaluate(()=>identify())).map(p=>p.muted),[[]]);
  // A community endpoint with the official URL as a prefix still cannot sync.
  const count=calls;
  await b.evaluate(async()=>{mount('wss://retired.invalid/voice-other');await identify();v.level('peer',0);});
  assert.equal(await b.locator('aside input[type=checkbox]').count(),0);
  assert.equal(await b.evaluate(a=>localStorage.getItem('frontline.voice.mute.'+a),alias),null);
  // Same alias chosen by other community endpoints must neither disclose a
  // previous mute nor trigger an account request, even on the exact relay URL.
  for(const endpoint of ['wss://community.invalid/voice','wss://retired.invalid/voice']){
    const muted=await b.evaluate(async url=>{mount(url);return (await identify())[0].muted;},endpoint);
    assert.deepEqual(muted,[]);
    assert.equal(await b.locator('aside input[type=checkbox]').count(),0);
  }
  const remembered=await b.evaluate(async()=>{mount('wss://retired.invalid/voice-other');return (await identify())[0].muted;});
  assert.deepEqual(remembered,['peer']);
  assert.equal(calls,count);
  fail=true;
  await a.evaluate(()=>mount());
  assert.deepEqual(await a.evaluate(()=>identify()),[]);
  assert.equal(await a.evaluate(()=>v.ready),false);
  fail=false;
  console.log('PASS two browsers, opt-in mix, mute before first packet, unmute, community isolation and fail closed');
  for(const page of [a,b]){
    await page.getByText('Official locker',{exact:true}).click();
    await page.getByText('125 XP · 6 scrap · Save 2').waitFor();
    await page.getByText('Cuirass · None worn · 1 owned').click();
  }
  await a.getByRole('button',{name:/^Equip /}).click();
  await a.getByText('125 XP · 6 scrap · Save 3').waitFor();
  await b.getByRole('button',{name:/^Equip /}).click();
  await b.getByText('Your locker changed on another device.',{exact:false}).waitFor();
  await b.getByRole('button',{name:'Refresh'}).click();
  await b.getByText(/Cuirass · Worn/).click();
  await b.getByRole('button',{name:/^Craft Cuirass/}).click();
  await b.getByText('125 XP · 0 scrap · Save 4').waitFor();
  await b.getByText('Transaction history').click();
  await b.getByText(/#4 · craft chest/).waitFor();
  console.log('PASS official locker, two devices, stale action rejected, craft and history restored');
}finally{
  await browser.close();
  await db.close();
}
