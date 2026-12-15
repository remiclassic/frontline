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
  const runner=await page.evaluate(()=>{
    const c=__game.camp,v=c.visitors.players[1];
    for(let i=0;i<100&&v.actor.emoteName!=='squirrel-spring';i++)c.tick(.05);
    if(v.actor.emoteName==='squirrel-spring')for(let i=0;i<28;i++)c.tick(.05);
    return v.actor.emoteName;
  });
  assert.equal(runner,'squirrel-spring');
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await snap('camp');
  assert.ok(await page.evaluate(()=>{
    const c=__game.camp,v=c.visitors.players[1];
    for(let i=0;i<170&&v.speed<=0;i++)c.tick(.05);
    return v.actor.emoteName==='idle'&&v.speed>0;
  }));
  console.log('PineByte completed Branch Bounce and returned to the route');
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
    g.debug.skip(2.25);
  });
  await page.waitForFunction(()=>{
    const g=__game,m=g.match;
    return m.squad.some(s=>s.ai&&s.captures>0&&s.celebration&&
      g.views.actor(s)?.rig?.flourish?.visible);
  },null,{timeout:30000});
  await snap('field');
  const performers=await page.evaluate(()=>__game.match.soldiers.filter(s=>s.celebration).map(s=>[s.name,s.cls,s.celebration]));
  assert.equal(performers.length,1);
  console.log('One contributor celebrated the capture',performers);
  await page.evaluate(()=>__game.debug.skip(5));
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
