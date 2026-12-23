// Returning Nightmare winner. Stage positions in an isolated profile, then
// exercise the real desktop and touch bindings on a dev, built or live game.
import {createServer,preview} from 'vite';
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const mobile=process.argv.includes('--touch'),live=process.argv.includes('--live'),built=process.argv.includes('--built');
const dir='node_modules/.holdout-check/'+(live?'live-':built?'built-':'')+(mobile?'touch':'desktop');
mkdirSync(dir,{recursive:true});
const address={port:5845+Number(mobile),host:'127.0.0.1'};
const server=live?null:built?await preview({preview:address}):
  await createServer({cacheDir:dir+'/vite',server:{...address,hmr:false,watch:null},logLevel:'error'});
if(!built)await server?.listen();
const url=live?'https://remiclassic.github.io/frontline/':server.resolvedUrls.local[0];
let browser;
try{
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile});
  const errors=[];
  page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)});
  page.setDefaultTimeout(90000);
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,dynRes:false}));
    localStorage.setItem('frontline.hollow.v1',JSON.stringify({powers:3,escapes:['nightmare'],equipped:false}));
  });
  const snap=async name=>{
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:93});
    console.log(name,await page.evaluate(()=>[__game.state,__game.match?.time,__game.pc?.prompt]));
  };
  const click=selector=>mobile?page.locator(selector).first().tap():page.locator(selector).first().click();
  const use=()=>mobile?click('[data-tb=ctx-E]'):page.keyboard.press('KeyE');
  const cast=key=>mobile?click('[data-ability='+key+']'):page.keyboard.press(key);
  await page.goto(url+'play.html?webgl&nowarm&zombies&'+(mobile?'touch':'notouch')+(live?'&check='+Date.now():''));
  const toggle=page.locator('[data-act=night-crown]');
  await toggle.waitFor();
  for(const enabled of [true,false,true]){
    if(await toggle.getAttribute('aria-pressed')!==String(enabled))await click('[data-act=night-crown]');
    assert.equal(await toggle.getAttribute('aria-pressed'),String(enabled));
  }
  await snap('brief');
  await click('[data-act=night-play]');
  await page.waitForFunction(()=>__game.state==='playing'&&!!__game.match?.player.spawnCount);
  page.setDefaultTimeout(14000);
  await page.evaluate(()=>{
    const g=__game,m=g.match,p=m.player,n=m.zombies;
    n.timer=90;
    p.pos.copy(n.field.tanks[0].pos);p.pos.z+=1.65;
    g.pc.yaw=p.yaw=0;g.pc.pitch=p.pitch=-.14;
  });
  await page.waitForFunction(()=>__game.pc.prompt.includes('Carry propane'));
  await page.waitForSelector('#abilityBar .crown-stock');
  await snap('propane');
  await use();
  await page.waitForFunction(()=>__game.pc.prompt.includes('Place propane'));
  assert.equal(await page.evaluate(()=>!!__game.match.zombies.field.carried),true);
  await snap('carried');
  await use();
  await page.waitForFunction(()=>!__game.match.zombies.field.carried);
  assert.equal(await page.evaluate(()=>{
    const m=__game.match,t=m.zombies.field.tanks[0],{x,y,z}=t.pos;
    m.fireGun(m.player,x,y+.7,z+1.6,0,0,-1);
    return t.state;
  }),'lit');
  await page.waitForFunction(()=>__game.match.zombies.field.detonated===1);
  const remaining=await page.evaluate(()=>{
    const g=__game,m=g.match,p=m.player,n=m.zombies;
    const q=n.forts.sites.find(s=>!s.rear&&s.room.rear?.stage===3&&Math.hypot(s.x+86,s.z+8)<30);
    p.pos.set(q.x+q.sin*1.55,q.y+.06,q.z+q.cos*1.55);
    g.pc.yaw=p.yaw=q.yaw;g.pc.pitch=p.pitch=-.075;
    return n.forts.planks;
  });
  await page.waitForFunction(()=>__game.pc.prompt.includes('Board up'));
  for(let i=1;i<=3;i++){
    await use();
    await page.waitForFunction(left=>{
      const f=__game.match.zombies.forts;
      return f.planks===left&&__game.match.time>=f.readyAt;
    },remaining-i);
  }
  await snap('barricade');
  assert.match(await page.evaluate(()=>__game.pc.prompt),/3\/3/);
  await page.evaluate(()=>{
    const g=__game,m=g.match,p=m.player,n=m.zombies;
    p.pos.copy(n.start);p.yaw=g.pc.yaw=0;p.pitch=g.pc.pitch=-.08;
    n.timer=0;
    for(let i=0;i<55;i++)m.update(.04);
    n.crown.tick(42);
    for(const [i,kind,x,z] of [[0,'colossus',0,8],[1,'skitter',-2,5.2],[2,'blight',2.7,6.6]]){
      const s=m.teams[1][i],q=p.pos.clone();
      q.x+=x;q.z-=z;
      if(s.state!=='alive')n.raise(s,kind,q);
      s.zombie=kind;s.pos.copy(q);s.pos.y=m.terrain.heightAt(q.x,q.z);s.yaw=Math.atan2(x,-z);
      s.hp=900;s.zombieRise=0;n.rise.get(s).stun=m.time+12;
    }
  });
  await snap('horde');
  await cast('Minus');
  await page.waitForFunction(()=>!!__game.match.zombies.crown.uses.cinderfall);
  await cast('Equal');
  await page.waitForFunction(()=>!!__game.match.zombies.crown.uses.hollowCrown);
  await snap('powers');
  const [embers,ward]=await page.evaluate(()=>{
    const c=__game.match.zombies.crown;
    return [c.embers,c.state('hollowCrown').shield];
  });
  assert(embers<3&&ward>0);
  assert.deepEqual(errors,[]);
  console.log('Passed propane, three boards, both Crown powers and shared meter.');
}finally{
  await browser?.close();
  await server?.close();
}
