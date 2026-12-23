// Local test accounts only. Reuse the existing loopback fixture and isolate its output.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const out='tmp/pc-network';
mkdirSync(out,{recursive:true});
Object.assign(process.env,{WARCAMP_ONLY:'1',TEST_SOCIAL_CAMP:'1',LOCAL_PEERS:'1',LOCAL_PEER_NO_STUN:'1'});
const preview=readFileSync('tools/marathon-preview.mjs','utf8')
  .replace('await build({plugins:[plugin]',"await build({configFile:false,plugins:[plugin]").replace('build:{outDir:root','build:{rollupOptions:{input:resolve(\'play.html\')},outDir:root')
  .replace('tmp/marathon-preview','tmp/pc-network/build').replace('emptyOutDir:true','emptyOutDir:false')
  .replace('export const cloud={auth:',"export const campSync='Connected';export const cloud={auth:");
writeFileSync(out+'/fixture.mjs',preview);
await import('../'+out+'/fixture.mjs');
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']});
const errors=[],pages=[];
const shot=async(p,name)=>{console.log(name);await p.screenshot({path:out+'/'+name+'.png',timeout:90000})};
let ok=false;
try{
 for(let i=0;i<2;i++){
   const p=await b.newPage({viewport:{width:i?1366:1920,height:i?768:1080},serviceWorkers:'block'});
   pages.push(p);p.setDefaultTimeout(95000);
   const origin='http://127.0.0.1:'+(44701+i);
   await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
   await p.addInitScript(()=>{
     localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',renderScale:.55,dynRes:false}));
     const WS=window.WebSocket;
     window.WebSocket=class extends WS{constructor(url,...args){if(!String(url).startsWith('ws://127.0.0.1:44700/'))throw Error('Nonlocal socket');super(url,...args)}};
   });
   await p.goto(origin+'/');
   await p.locator('#captain-select').waitFor();await shot(p,'captains-'+i);
   if(!i){
     await p.getByRole('button',{name:'Account',exact:true}).click();
     await p.locator('#cloud-panel[open]').waitFor({timeout:8000});
     await p.waitForTimeout(450);await shot(p,'account');
     await p.locator('#cloud-panel header button').click();
   }
   await p.getByRole('button',{name:/Play\s*→/}).first().click();
   await p.locator('.lc-toggle').filter({hasText:/Online/}).waitFor();
   await p.evaluate(()=>{__game.camp.walker.skip()});
   await p.waitForFunction(()=>__game.camp.browsing);await p.evaluate(()=>__game.camp.close());await shot(p,'online-'+i);
 }
 const [a,c]=pages;
 await a.locator('#fa-chat > button').first().click();
 await a.locator('#fa-letters [data-compose]').fill('Ready at the gate');
 await shot(a,'compose');
 await a.setViewportSize({width:1280,height:720});
 await a.waitForTimeout(500);
 await shot(a,'keyboard');
 for(const sel of ['[data-compose]','form button','[data-close]']){
   const r=await a.locator('#fa-letters '+sel).boundingBox();
   assert.ok(r&&r.y>=0&&r.y+r.height<=720&&r.height>=20,sel+JSON.stringify(r));
 }
 await a.setViewportSize({width:1920,height:1080});
 await a.locator('#fa-letters [data-compose]').fill('Ready at the gate '+ 'W'.repeat(108));
 await a.locator('#fa-letters form button').click();console.log('sent');
 await c.locator('#fa-chat > button').first().click();console.log('opened');
 await c.locator('#fa-letters [data-lines]').getByText(/Ready at the gate/).first().waitFor();
 await shot(c,'received');
 await c.locator('#fa-letters [data-close]').click();
 for(const p of pages){await p.locator('.lc-toggle').click();await p.locator('#live-party[open]').waitFor()}
 await shot(a,'live');
 for(const [sel,name] of [['.lc-voice details','voice'],['.lc-social','moderation'],['.lc-guild','guild'],['.lc-community','community'],['.lc-peer','hosting']]){
 const root=a.locator('#live-party '+sel).first();
 if(!await root.count()||!await root.isVisible()){console.log('unavailable',sel);continue}
 await root.evaluate(e=>{e.open=true;e.scrollIntoView({block:'center'})});await a.waitForTimeout(350);
 console.log(name,(await root.innerText()).slice(0,230));await shot(a,name);
 if(name==='voice'){await root.locator('[aria-label="Voice channel"]').selectOption('squad');await shot(a,'radio')}
 if(name==='hosting'){
 const pass=root.locator('[aria-label="Room password"]');
 if(await pass.isVisible()){await pass.fill('abc');await root.locator('[data-peer=host]').click();await shot(a,'invalid');await pass.fill('camp-local')}
 await root.locator('[data-peer=host]').click();await a.waitForTimeout(1800);await shot(a,'hosted');
 console.log('hosted',(await root.innerText()).slice(-330));
 if(await root.locator('[data-peer=leave]').isVisible())await root.locator('[data-peer=leave]').click();
 }
 await root.evaluate(e=>e.open=false)
 }
 await a.context().setOffline(true);await a.evaluate(()=>__game.camp.live.socket?.close());await a.waitForTimeout(1800);await shot(a,'disconnect');
 assert.deepEqual(errors,[]);ok=true;
}catch(e){console.error(e.message)}finally{await b.close();process.exit(ok?0:1)}
