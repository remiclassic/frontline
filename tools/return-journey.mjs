// npm run dev is not required. Uses the same optional Chrome harness as tools/warcamp.mjs.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync} from 'node:fs';
import {createServer,preview} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const production=process.argv.includes('--production');
const gl=process.argv.includes('--webgl'),short=process.argv.includes('--short');
const server=production?await preview({preview:{port:5398,host:'127.0.0.1'}}):await createServer({server:{watch:null,hmr:false,port:5397,host:'127.0.0.1'},logLevel:'error'});
if(!production)await server.listen();
const browser=await chromium.launch({channel:'chrome'});
const page=await browser.newPage({viewport:{width:1366,height:768}});
const out='node_modules/.journey-check/'+(gl?'gl/':'gpu/');
const errors=[];
mkdirSync(out,{recursive:true});
page.setDefaultTimeout(35000);
page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
page.on('console',m=>{if(m.type()==='error'||/validationerror|shader_error|context_lost|post-processing failed/i.test(m.text())){errors.push(m.text().slice(0,500));console.log(errors.at(-1))}});
const click=s=>page.locator(s+':visible').first().click();
const camp=k=>click('[data-camp="'+k+'"]');
const key=k=>page.keyboard.press(k);
const g=fn=>page.evaluate(fn);
const state=state=>page.waitForFunction(s=>window.__game?.state===s,state,{timeout:90000});
// Isolate boarding, traversal, capture and the debrief from random losses in
// this unattended run. The actual clocks and victory rules stay enabled.
const quietRivals=()=>g(()=>{for(const s of __game.match.teams[1])if(s.ai){s.ai.passive=true;s.ai.homeX=190;s.ai.homeZ=0;}});
const snap=async n=>{
  await page.waitForTimeout(360);
  await page.screenshot({path:out+n+'.jpg',quality:88});
  console.log(n,await g(()=>[__game.state,__game.gr.backend,__game.match?.time?.toFixed(2),__game.pc?.prompt].join(' · ')));
};
try{
  await page.goto(server.resolvedUrls.local[0]+'play.html?debug&notouch&nowarm'+(gl?'&webgl':''));
  await state('menu');await key('Enter');
  if(!short){
    await key('j');await snap('company');
    await camp('member:0');await camp('recruit:0');await camp('story:0');await snap('clover');
    await camp('back');await camp('projects');await camp('build:workshop');await snap('workshop');
    await key('Escape');await key('Escape');
    await g(()=>__game.quickPlay());await state('playing');
    await page.waitForFunction(()=>__game.match.squad.some(s=>s.ai&&s.state==='alive'&&s.companion));
    await key('p');await state('command');await snap('post');
    const a=await g(()=>__game.match.time);
    await page.waitForTimeout(400);
    assert.equal(await g(()=>__game.match.time),a);
    await click('[data-cmd=speed][data-v="0.25"]');
    await page.waitForFunction(t=>__game.match.time>t,a);
    await click('[data-cmd=speed][data-v="0"]');
    const id=await g(()=>__game.match.player.id);
    await click('[data-cmd=assume]:enabled');await state('playing');await snap('switched');
    assert(await g(()=>__game.match.player.isPlayer&&!__game.match.player.ai));
    assert.notEqual(await g(()=>__game.match.player.id),id);
    await g(()=>{const m=__game.match;m.tickets[1-m.player.team]=0;});
    await state('results');await snap('results');
    await click('[data-act=cinema]');await snap('film');
    await click('.cinePlay');
    await page.locator('.cineMode').selectOption('orbit');
    await g(()=>{const slider=document.querySelector('#cinema input');slider.value=Number(slider.max)*.7;slider.dispatchEvent(new Event('input'));});
    await page.locator('.cineTarget').selectOption('v0');await snap('vehicle');
    await page.locator('.cineMode').selectOption('free');
    await page.keyboard.down('w');await page.waitForTimeout(200);await page.keyboard.up('w');
    const [file]=await Promise.all([page.waitForEvent('download'),click('.cinePhoto')]);
    assert.match(file.suggestedFilename(),/\.png$/);assert.equal(await file.failure(),null);
    await click('.cineHide');await key('h');await click('.cineExit');
    await click('[data-act=highlights]');await snap('map');await key('Escape');
    await click('#results [data-act=menu]');await state('menu');await key('Enter');
    await key('j');await snap('homecoming');
    await camp('member:0');await snap('loyalty');
    await camp('loyalty:0');await state('deploy');await snap('loyalty-deploy');
    await g(()=>__game.quit());await state('menu');await key('Enter');
  }
  await g(()=>__game.ui.openModal('ops'));await snap('campaigns');
  await click('[data-op=opsel][data-v=tidewatch]');await click('[data-op=opplay]');await state('deploy');
  await snap('pearl-deploy');
  assert(await page.locator('#factions [data-act=team][data-v="1"]').isDisabled());
  await quietRivals();
  await click('#deployBtn');await state('playing');await snap('carrier');
  await page.keyboard.down('w');await page.waitForFunction(()=>__game.pc.prompt.includes('Cormorant'));await page.keyboard.up('w');
  await key('e');await page.waitForFunction(()=>__game.match.player.vehicle?.freighter);await snap('ferry');
  await page.keyboard.down('w');await page.waitForFunction(()=>__game.match.player.pos.x>-54,null,{timeout:70000});await page.keyboard.up('w');
  assert(await g(()=>__game.match.player.vehicle.passengers>0));
  await page.keyboard.down('Space');await page.waitForFunction(()=>__game.match.scenario.journey.built);await page.keyboard.up('Space');
  await key('e');await snap('pier');
  assert(await g(()=>!__game.match.player.vehicle&&!__game.match.player.swimming));
  await page.keyboard.down('d');await page.waitForFunction(()=>__game.match.player.pos.z>219.52);await page.keyboard.up('d');
  await page.keyboard.down('w');await page.waitForFunction(()=>__game.match.player.pos.x>-37);await snap('gate');
  await page.waitForFunction(()=>__game.match.player.pos.x>-31);await snap('passage');
  await page.waitForFunction(()=>__game.match.player.pos.x>-12);await page.keyboard.up('w');
  assert(await g(()=>!__game.match.player.swimming&&__game.match.player.pos.y>0));
  await snap('fort');
  await state('results');assert.equal(await g(()=>__game.match.winner),0);
  await snap('voyage-results');await click('[data-op=opnext]');await state('deploy');await quietRivals();
  await click('#deployBtn');await state('playing');await snap('air-pad');
  await page.keyboard.down('w');await page.waitForFunction(()=>__game.pc.prompt.includes('Cloudberry'));await page.keyboard.up('w');
  await key('e');await page.waitForFunction(()=>__game.match.player.vehicle?.variant==='airship');
  await page.keyboard.down('Space');await page.waitForFunction(()=>__game.match.player.vehicle.alt>=4);await page.keyboard.up('Space');await snap('aloft');
  await key('e');await page.waitForFunction(()=>__game.pc.prompt.includes('observation deck'));
  await page.keyboard.down('w');await page.waitForTimeout(800);await page.keyboard.up('w');await snap('promenade');
  assert(await g(()=>!__game.match.player.vehicle&&__game.match.scenario.journey.ride.walker===__game.match.player));
  await key('e');await page.waitForFunction(()=>__game.match.player.vehicle?.variant==='airship');
  if(process.argv.includes('--voyage')){
    await page.keyboard.down('Space');await page.waitForFunction(()=>__game.match.player.vehicle.alt>21);await page.keyboard.up('Space');
    await page.keyboard.down('w');await page.waitForFunction(()=>__game.match.player.pos.x>-27,null,{timeout:70000});await page.keyboard.up('w');
    await snap('signal');
    assert(await g(()=>__game.match.scenario.goals[0].done&&__game.match.player.vehicle.passengers>0));
    await page.keyboard.down('Control');await page.waitForFunction(()=>__game.match.player.vehicle.alt<.2);await page.keyboard.up('Control');
    await key('e');await snap('garrison');
    await page.waitForFunction(()=>__game.state==='results',null,{timeout:180000});
    assert.equal(await g(()=>__game.match.winner),0);
    await snap('tidewatch-ending');
  }
  assert.deepEqual(errors,[]);console.log('PASS',out);
} catch(e){
  await snap('failure').catch(()=>{});
  console.error(await g(()=>[__game?.match?.player.pos,__game?.pc?.yaw,document.body.innerText.slice(-1250)]).catch(()=>''));throw e;
} finally {
  await browser.close();
  await server.close();
}
