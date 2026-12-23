// Exercise the War Table, trials, HUD and both verdicts in a fresh browser
// profile, accelerating waves and moving the player to each marked goal.
import {createServer, preview} from 'vite';
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const mobile=process.argv.includes('--touch');
const live=process.argv.includes('--live'),built=process.argv.includes('--built');
const dir='node_modules/.sovereign-check/'+(live?'live-':built?'built-':'')+(mobile?'touch':'desktop');
mkdirSync(dir,{recursive:true});
const address={port:5798+Number(mobile),host:'127.0.0.1'};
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
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,220))});
  page.setDefaultTimeout(95000);
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,dynRes:false})));
  const snap=async name=>{
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:92});
    console.log(name,await page.evaluate(()=>[__game.state,__game.match?.time,__game.match?.zombies?.phase]));
  };
  const click=selector=>mobile?page.locator(selector).first().tap():page.locator(selector).first().click();
  await page.goto(url+'play.html?webgl&nowarm&'+(mobile?'touch&zombies':'notouch&camp')+(live?'&check='+Date.now():''));
  await page.waitForFunction(()=>window.__game?.state==='menu');
  console.log('booted');
  if(!mobile){
    await page.keyboard.press('Enter');
    await page.waitForSelector('[data-camp="modal:zombies"]');
    await snap('table');
    await click('[data-camp="modal:zombies"]');
  }
  await page.waitForSelector('[data-act=night-play]');
  assert.equal(await page.locator('#modalBox .hnTrials li').count(),3);
  assert.equal(await page.locator('#modalBox [data-act=night-skin]').count(),0);
  assert.equal(await page.locator('#modalBox [data-act=night-legend]').count(),0);
  assert.match(await page.locator('#modalBox [data-skin=graveking]').innerText(),/Nightmare/);
  await snap('setup');
  await click('[data-act=night-level][data-v=nightmare]');
  await click('[data-act=night-play]');
  await page.waitForFunction(()=>__game.state==='playing'&&!!__game.match?.player.spawnCount);
  assert.equal(await page.evaluate(()=>__game.match.zombies.difficulty),'nightmare');
  await page.evaluate(()=>{const m=__game.match;while(m.time<9)m.update(.04)});
  await page.waitForFunction(()=>__game.match.time>9.1);
  await snap('wave');
  if (!mobile) {
    await page.keyboard.press('v');
    await page.mouse.down();
    await page.waitForFunction(()=>__game.match.player.slot.ammo<30);
    await page.mouse.up();
    await page.evaluate(()=>{const m=__game.match;while(m.time<11)m.update(.04)});
    await page.waitForFunction(()=>__game.match.time>11.1);
    await snap('close');
    await page.keyboard.press('v');
  }
  const clear=()=>page.evaluate(()=>{
    const m=__game.match, n=m.zombies;
    for(let i=0;i<1400 && n.phase!=='escape';i++){
      m.update(.05);
      if(n.phase==='boss')break;
      if(n.target && n.target.kind!=='thief')m.player.pos.copy(n.target.pos);
      for(const e of m.teams[1])if(e.state==='alive')m.damage(e,999,m.player);
      if(n.phase==='break')break;
    }
    return n.phase;
  });
  assert.equal(await clear(),'break');
  await page.waitForFunction(()=>document.querySelector('#hollowHud')?.textContent.includes('clear'));
  await snap('blessings');
  await page.evaluate(()=>{
    const m=__game.match;
    if(!m.zombies.gifts.length)throw Error('No blessing placed');
    m.player.pos.copy(m.zombies.gifts[0].pos);m.update(.05);
    if(!m.zombies.shield && !m.zombies.flare)throw Error('No blessing granted');
  });
  if(!mobile) {
    await page.evaluate(()=>{
      const m=__game.match;
      m.kill(m.player);m.update(.05);
    });
    await page.waitForSelector('#results.show [data-act=again]');
    assert.deepEqual(await page.evaluate(()=>[__game.hollow.powers,__game.hollow.unlocked]),[1,false]);
    await snap('defeat');
    await click('#results [data-act=again]');
    await page.waitForFunction(()=>__game.state==='playing'&&!__game.match.over);
    assert.equal(await page.evaluate(()=>__game.match.zombies.powers),1);
    assert.equal(await clear(),'break');
  }
  for(let i=2;i<=5;i++){
    await page.evaluate(()=>{__game.match.zombies.timer=0});
    if(i===3||i===4){
      await page.evaluate(()=>{
        const m=__game.match,n=m.zombies;
        for(let j=0;j<300&&!n.target;j++)m.update(.05);
        if(!n.target)throw Error('Missing trial');
        if(n.target.kind==='bell'){
          m.player.pos.copy(n.target.pos);
          for(let j=0;j<60;j++)m.update(.05);
        }
      });
      await page.waitForSelector('#hollowHud .hnCharge:visible');
      await snap(i===3?'thief':'bell');
    }
    assert.equal(await clear(),i===5?'boss':'break');
  }
  await page.waitForSelector('#hollowHud .hnBoss:visible');
  assert.deepEqual(await page.evaluate(()=>[__game.match.zombies.boss.actor.name,__game.hollow.owns('graveking')]),['Grave Sovereign',false]);
  for(const kind of ['cinder','crown','summon']){
    await page.evaluate(kind=>{
      const g=__game,m=g.match,b=m.zombies.boss,p=m.player;
      for(let i=0;i<180&&b.cast?.kind!==kind&&!m.over;i++)m.update(.05);
      if(b.cast?.kind!==kind)throw Error('Missing '+kind);
      if(kind==='crown' && !b.enraged)m.damage(b.actor,b.actor.hp-b.maxHp*.47,p);
      g.pc.yaw=p.yaw=Math.atan2(p.pos.x-b.actor.pos.x,p.pos.z-b.actor.pos.z);
    },kind);
    await page.waitForSelector('#hollowHud .hnBoss[data-cast='+kind+']');
    await snap(kind);
  }
  await page.evaluate(()=>{const m=__game.match;m.damage(m.zombies.boss.actor,400,m.player)});
  await page.waitForSelector('#hollowHud .hnBoss[data-cast=exposed]');
  await snap('exposed');
  await page.evaluate(()=>{const m=__game.match;m.damage(m.zombies.boss.actor,9000,m.player);m.update(.05)});
  assert.deepEqual(await page.evaluate(()=>[__game.match.zombies.phase,__game.match.zombies.bossDefeated,__game.hollow.unlocked]),['escape',true,false]);
  await page.evaluate(()=>{const g=__game,p=g.match.player,e=g.match.zombies.exit;
    p.pos.copy(e);p.pos.z+=4;g.pc.yaw=p.yaw=0;});
  await page.waitForFunction(()=>__game.match.zombies.progress>.02);
  await snap('gate');
  await page.evaluate(()=>{const m=__game.match;for(let i=0;i<100&&!m.over;i++)m.update(.05)});
  await page.waitForSelector('#results.show [data-act=menu]');
  assert.equal(await page.evaluate(()=>__game.match.winner),0);
  assert.deepEqual(await page.evaluate(()=>[__game.hollow.powers,__game.hollow.unlocked,__game.hollow.equipped]),[3,true,false]);
  await snap('victory');
  assert.deepEqual(await page.evaluate(()=>[__game.match.zombies.legendaryEarned,__game.hollow.owns('dawnwoken')]),[true,true]);
  await click('#results [data-act=night-legend]');
  assert.equal(await page.evaluate(()=>__game.hollow.skin),'graveking');
  await click('#results [data-act=again]');
  await page.waitForFunction(()=>__game.state==='playing'&&!__game.match.over);
  assert.deepEqual(await page.evaluate(()=>{
    const {match:m,views}=__game;
    return [views.actor(m.player).look.helmet,m.squad.slice(1).some(s=>views.actor(s).look?.helmet==='graveking'),m.zombies.powers];
  }),['graveking',false,3]);
  await snap('equipped');
  if(!mobile){
    await page.keyboard.press('v');
    await page.waitForFunction(()=>__game.match.time>1);
    await snap('bracers');
  }
  await page.evaluate(()=>__game.quit());
  await page.waitForFunction(()=>__game.state==='menu'&&!__game.match);
  await page.reload();
  await page.waitForFunction(()=>window.__game?.state==='menu');
  assert.equal(await page.evaluate(()=>__game.hollow.skin),'graveking');
  await page.evaluate(()=>{__game.ui.closeModal();__game.camp.open('tailor')});
  await page.waitForSelector('[data-camp="fit:undead-graveking"]');
  await page.waitForFunction(()=>!!__game.camp.fitting.stage);
  await snap('skin');
  await click('[data-camp="fit:undead"]');
  assert.equal(await page.evaluate(()=>__game.hollow.skin),'dawnwoken');
  await click('[data-camp="fit:undead-graveking"]');
  assert.equal(await page.evaluate(()=>__game.hollow.skin),'graveking');
  await click('[data-camp="fit:undead-graveking"]');
  assert.equal(await page.evaluate(()=>__game.hollow.equipped),false);
  assert.deepEqual(errors,[]);
} finally {await browser?.close();await server?.close()}
