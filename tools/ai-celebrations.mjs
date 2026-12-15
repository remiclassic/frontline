// node tools/ai-celebrations.mjs [--dist=dist | --url=https://remiclassic.github.io/frontline/] [--webgl]
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const arg=key=>process.argv.find(a=>a.startsWith('--'+key+'='))?.split('=')[1];
const live=arg('url');
const server=live?null:await preview({build:{outDir:arg('dist')??'dist'},preview:{host:'127.0.0.1',port:5437}});
const url=new URL('play.html',live??server.resolvedUrls.local[0]);
url.search='camp&debug&nowarm&notouch&check='+Date.now()+(process.argv.includes('--webgl')?'&webgl':'');
const dir='node_modules/.ai-celebrations/';
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1366,height:768}});
const errors=[];
page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
page.on('console',msg=>{if(/validationerror|shader_error|context_lost/i.test(msg.text()))errors.push(msg.text().slice(0,220));});
const snap=name=>page.screenshot({path:dir+(live?'live-':'local-')+name+'.jpg',quality:94});
try{
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    localStorage.setItem('frontline.settings.v1',JSON.stringify({thirdPerson:false,quality:'low',autoQuality:false,dynRes:false}));
  });
  await page.goto(url.href);
  await page.waitForFunction(()=>window.__game?.bootMs>0&&!!__game.camp,null,{timeout:90000});
  // The gate runner must finish a real jump, perform once and resume walking.
  const gate=await page.evaluate(()=>{
    const c=__game.camp,v=c.visitors.players[1];
    // A spectator with a good view of the finish line.
    Object.assign(c.visitors.players[4],{x:1.5,z:13.5,wait:10,gesture:undefined,speed:0});
    for(let i=0;i<100&&v.actor.emoteName!=='squirrel-spring';i++)c.tick(.05);
    if(v.actor.emoteName==='squirrel-spring')for(let i=0;i<39;i++)c.tick(.05);
    const reply=c.campCelebrations.response;
    return [v.actor.emoteName,reply?.actor.root.name,reply?.actor.emoteName];
  });
  console.log('Gate runner and audience',gate);
  assert.equal(gate[0],'squirrel-spring');
  assert.ok(gate[1]&&gate[2]!=='idle');
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await snap('camp');
  assert.ok(await page.evaluate(()=>{
    const c=__game.camp,v=c.visitors.players[1];
    for(let i=0;i<170&&v.speed<=0;i++)c.tick(.05);
    return v.actor.emoteName==='idle'&&v.speed>0;
  }));
  console.log('PineByte completed Branch Bounce and returned to the route');
  await page.evaluate(()=>{
    const c=__game.camp,v=c.visitors.players[0];
    for(let i=0;i<260;i++)c.tick(.05);
    Object.assign(v,{x:1.36,z:22.4,wait:7,gesture:undefined,finish:undefined,speed:0,flight:0});
    v.actor.emote('idle');
    c.tick(.05);
  });
  await page.keyboard.press('g');
  await page.locator('.wc-wheel-signature').waitFor({timeout:12000});
  await page.keyboard.press('9');
  const camp=await page.evaluate(()=>{
    const c=__game.camp;
    for(let i=0;i<37;i++)c.tick(.05);
    const reply=c.campCelebrations.response;
    return [c.walker.actor.emoteName,reply?.actor.root.name,reply?.actor.emoteName];
  });
  console.log('Player and Warcamp audience',camp);
  assert.ok(camp[0].includes('-')&&camp[1]&&camp[2]!=='idle');
  await snap('camp-player');
  await page.evaluate(()=>{
    const g=__game;
    g.startMatch(false,false,{...g.battle,mode:'conquest',map:'valley',teamSize:8,events:false,vehicles:false});
    g.input.fakeLock=true;
    g.deploy();
    g.debug.skip(10);
    const m=g.match,o=m.objectives.find(o=>o.def.id==='B');
    // Place the squad inside a neutral objective. The match awards the flag.
    for(const s of m.squad){
      const [x,z]=m.nav.nearestFree(o.def.x-10+(s.isPlayer?0:3),o.def.z+(s.isPlayer?0:2*(s.id-2)));
      s.pos.set(x,m.terrain.heightAt(x,z),z);
      s.yaw=-Math.PI/2;
    }
    g.pc.yaw=-Math.PI/2;
    g.pc.pitch=-.09;
    o.owner=-1;o.control=0;
    for(let i=0;i<320&&!m.squad.some(s=>s.celebration);i++)m.update(.05);
    g.debug.skip(1.75);
  });
  await page.waitForFunction(()=>{
    const g=__game,m=g.match;
    return m.squad.some(s=>s.ai&&s.captures>0&&s.celebration&&
      g.views.actor(s)?.rig?.flourish?.visible);
  },null,{timeout:30000});
  await snap('field');
  const actors=()=>page.evaluate(()=>__game.match.soldiers.filter(s=>s.celebration).map(s=>[s.name,s.celebration,
    __game.views.actor(s)?.rig?.root.visible,__game.match.celebrations.audience.watching(s)?.name]));
  const capture=await actors();
  console.log('Capture and response',capture);
  assert.equal(capture.length,2);
  assert.equal(capture.filter(q=>q[1].includes('-')).length,1);
  assert.ok(capture.every(q=>q[2]));
  assert.equal(capture.filter(q=>q[3]).length,1);
  await page.evaluate(()=>__game.debug.skip(13));
  await page.keyboard.press('F2');
  await page.locator('.field-feature').waitFor({timeout:12000});
  await page.keyboard.press('9');
  await page.waitForFunction(()=>__game.match.player.celebration);
  await page.evaluate(()=>__game.debug.skip(1.55));
  await page.waitForFunction(()=>__game.match.player.showBody);
  const wheel=await actors();
  console.log('Player and field audience',wheel);
  assert.equal(wheel.length,2);
  assert.equal(wheel.filter(q=>q[3]).length,1);
  await snap('field-player');
  await page.evaluate(()=>__game.debug.skip(6));
  assert.ok(await page.evaluate(()=>__game.match.soldiers.every(s=>!s.celebration)));
  assert.deepEqual(errors,[]);
}catch(e){
  await snap('failure').catch(()=>{});
  console.log(await page.evaluate(()=>{
    const g=window.__game,m=g?.match,c=g?.camp,v=c?.visitors?.players[1];
    return {state:g?.state,page:c?.page,clock:c?.campCelebrations?.clock,runner:v&&[v.x,v.z,v.speed,v.flight,v.actor.emoteName],
      time:m?.time,squad:m?.squad.map(s=>[s.name,s.captures,s.celebration,s.gait.mode,s.ai?.state])};
  }).catch(()=>null));
  throw e;
}finally{
  await browser.close();
  server?.httpServer.close();
}
