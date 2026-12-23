// Exercise the built game in disposable Chrome profiles. Start with npm run build.
import {createRequire} from 'node:module';
import {preview} from 'vite';
import {strict as assert} from 'node:assert';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const browser=await chromium.launch({channel:'chrome',headless:true});
const server=await preview({preview:{host:'127.0.0.1',port:4392}});
const base=server.resolvedUrls.local[0];
async function trial(name,exercise){
  const ctx=await browser.newContext({hasTouch:true,viewport:{width:824,height:420}});
  try{
    const page=await ctx.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await exercise(page);
    assert.deepEqual(errors,[]);
    console.log(name,'passed');
  }finally{await ctx.close();}
}
try{
await trial('Dispatch',async page=>{
page.setDefaultTimeout(90000);
await page.goto(base+'play.html?nowarm&webgl&touch');
await page.waitForSelector('[data-act=play]:visible');
await page.evaluate(()=>{
 const g=window.__game;
 g.startMatch(false,false,{...g.battle,mode:'conquest',teamSize:6,map:'valley',events:false,vehicles:true,transport:'recovery'});
});
await page.locator('#cmdBtn').tap();await page.waitForSelector('#command.show');
console.log('initial',await page.evaluate(()=>{
 const g=window.__game,m=g.match,t=m.player.team,cmd=m.commanders[t];
 cmd.auto=false;
 for(const s of m.soldiers){if(s.vehicle)m.exitVehicle(s);s.state='dead';s.respawnT=999;}
 const [owner,p]=m.teams[t].filter(q=>q.ai);
 m.spawn(owner,'hq');m.spawn(p,'hq');
 const v=m.vehicles.find(o=>o.team===t&&o.spec.heal);
 owner.ai.thinkT=1e6;owner.pos.copy(v.pos);owner.pos.x+=1.8;
 p.pos.copy(v.pos);p.pos.x-=13;p.hp=0;p.state='down';p.downT=35;
 window.assignments=[];m.tasks.report=r=>window.assignments.push(r);
 window.dispatch={p,v,owner,pickup:null,travel:0};
 window.track=setInterval(()=>{
   const d=window.dispatch;
   if(p.vehicle===v){d.pickup??=v.pos.clone();d.travel=Math.max(d.travel,v.pos.distanceTo(d.pickup));}
 },50);
 return [p.id,v.spec.name,cmd.supportStatus('medical'),p.pos.toArray(),v.pos.toArray(),m.terrain.heightAt(p.pos.x,p.pos.z)];
}));
await page.waitForTimeout(500);console.log(await page.evaluate(()=>[window.__game.match.commanders[0].supportStatus('medical'),document.querySelector('#cmdRight').innerText.slice(0,210)]));
await page.locator('[data-cmd="medical"]:enabled').tap();await page.waitForTimeout(600);
await page.screenshot({path:'docs/phase10b/after/dispatch.png'});
await page.waitForFunction(()=>window.assignments.some(r=>r.duty==='transport'));
const outcome=await page.evaluate(()=>{
 clearInterval(window.track);
 const {p,v,owner,travel}=window.dispatch;
 return {state:p.state,discharged:!p.vehicle,travel,free:!window.__game.match.tasks.jobs.has(owner),position:v.pos.toArray()};
});
console.log('dispatch outcome',outcome);
assert.equal(outcome.state,'alive');
assert.equal(outcome.discharged,true);
assert.equal(outcome.free,true);
assert.ok(outcome.travel>10,'Expected actual travel with the patient aboard');
console.log(await page.evaluate(()=>window.assignments.filter(r=>r.duty==='transport')));
await page.locator('[data-cmd="leave"]').tap();
console.log('handback',await page.evaluate(()=>[window.__game.state,window.__game.match.commanding]));
assert.equal(await page.evaluate(()=>window.assignments.find(r=>r.duty==='transport').outcome),'complete');
assert.equal(await page.evaluate(()=>window.__game.match.commanding),false);
});
if(!process.env.ONLY_DISPATCH) await trial('Kingdom, rotation and map playback',async page=>{
page.setDefaultTimeout(20000);
await page.goto(base+'play.html?nowarm&webgl&touch');
const act=async a=>page.locator('[data-act="'+a+'"]:visible').first().tap();

await page.evaluate(()=>localStorage.setItem('frontline.realm.1.0','bad'));
await page.reload();await act('ops');await act('realm');await act('realm-archive');await act('realm-archive');
console.log('archive',await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('frontline.recovery.')&&JSON.parse(localStorage[k]).raw==='bad')));
await act('realm-new');

await act('realm-recruit');await act('realm-recruit');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('frontline.realm.1.0')).army),100);await page.screenshot({path:'docs/phase10b/after/realm.png'});
await page.reload();await act('battle');await act('lists');
await page.locator('#historyLength').selectOption('180');
await page.locator('.rotationBook [aria-label=Mode]').selectOption('skirmish');
await page.locator('[data-play=add]').tap();await page.locator('[data-play=start]').tap();
await page.locator('#deployBtn').tap();await page.waitForSelector('#hud.show');
console.log('match',await page.evaluate(()=>{
 const g=window.__game,m=g.match;
 for(let i=0;i<20000&&!m.over;i++){m.update(0.05);if(i%10===0)g.ui.highlights.record(m);}
 return [m.time,m.over,m.winner,g.ui.highlights.frames.length,g.ui.highlights.frames.filter(f=>f.event).length]
}));
await act('highlights');await page.locator('[aria-label="Replay speed"]').selectOption('4');
if(await page.locator('.replayEvents button').count())await page.locator('.replayEvents button').first().tap();else await page.locator('[aria-label=Seek]').fill('5');
await page.waitForTimeout(250);const value=await page.locator('[aria-label=Seek]').inputValue();await page.waitForTimeout(500);assert.equal(value,await page.locator('[aria-label=Seek]').inputValue());
await page.screenshot({path:'docs/phase10b/after/replay.png'});await act('close');await act('nextRound');await page.waitForSelector('#deployBtn');console.log('next',await page.evaluate(()=>window.__game.rotation.round));
assert.equal(await page.evaluate(()=>window.__game.rotation.round),1);
});
if(!process.env.ONLY_DISPATCH) await trial('Observation and handback',async page=>{
page.setDefaultTimeout(25000);await page.goto(base+'play.html?nowarm&touch');
const act=async a=>page.locator('[data-act="'+a+'"]:visible').first().tap();
await act('battle');await act('lists');await page.locator('[data-act=rotate][data-v="1"]').tap();await page.waitForSelector('#deployBtn');const before=await page.evaluate(()=>window.__game.gr.camera.far);
await page.locator('#cmdBtn').tap();await page.locator('[data-cmd=watch][data-v=balloon]').tap();await page.locator('[data-action=switch]').tap();await page.waitForTimeout(600);await page.screenshot({path:'docs/phase10b/after/watch.png'});await page.locator('[data-action=zoom]').tap();await page.locator('[data-action=note]').tap();await page.waitForTimeout(300);
console.log(await page.evaluate(()=>[document.querySelector('#watchView').innerText,window.__game.gr.camera.fov,window.__game.match.marks.length]));
await page.locator('[data-action=back]').tap();await page.locator('[data-cmd=leave]').tap();await page.waitForTimeout(500);await page.screenshot({path:'docs/phase10b/after/return.png'});console.log(await page.evaluate(()=>[window.__game.state,document.getElementById('command').className,document.body.innerText.slice(0,80)]));await page.locator('#deployBtn').tap({timeout:2400});await page.waitForSelector('#hud.show');console.log(await page.evaluate(()=>[window.__game.state,window.__game.match.commanding,window.__game.gr.camera.far]));
assert.equal(await page.evaluate(()=>window.__game.gr.camera.far),before);
assert.equal(await page.evaluate(()=>window.__game.state),'playing');
});
}finally{await browser.close();await server.close();}
