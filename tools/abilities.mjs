// Exercise the real deployed loadout and HUD with isolated browser storage.
// Run node tools/abilities.mjs [--touch]. FIELD_BUILD points at a built site.
import { chromium } from 'playwright-core';
import { createServer, preview } from 'vite';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const touch=process.argv.includes('--touch'), dir='node_modules/.ability-play/'+(touch?'touch':'desktop');
mkdirSync(dir,{recursive:true});
const host={host:'127.0.0.1',port:5834+Number(touch)};
const server=process.env.FIELD_BUILD ?
  await preview({configFile:false,build:{outDir:process.env.FIELD_BUILD},preview:host}):
  await createServer({cacheDir:dir+'/vite',server:{...host,hmr:false,watch:null},logLevel:'error'});
if(server.listen)await server.listen();
let browser;
try {
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1366,height:768},hasTouch:touch,isMobile:touch});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  page.setDefaultTimeout(60000);
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({
    quality:'low',autoQuality:false,dynRes:false,hints:false,binds:{Slash:'KeyU',KeyU:'Slash'}
  })));
  async function snap(name) {
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:94});
    console.log(name,await page.locator('#abilityBar').innerText());
  }
  const click=selector=>page.locator(selector).first()[touch?'tap':'click']();
  const slot=action=>'#abilityBar [data-ability="'+action+'"]:visible';
  const press=(action,physical=action)=>touch?click(slot(action)):page.keyboard.press(physical);
  await page.goto(server.resolvedUrls.local[0]+'play.html?map=valley&webgl&debug&nowarm&'+(touch?'touch':'notouch'));
  await page.waitForSelector('#menu.show');
  await page.evaluate(()=>{
    const g=__game;
    g.choice.cls='rifleman';
    g.startMatch(false,false,{...g.battle,map:'valley',mode:'conquest',vehicles:true,teamSize:8,layer:'standard'});
  });
  await page.waitForSelector('#deploy.show');
  await click('#kitOpen');
  await click('[data-act=abilities]');
  await click('.ap-pins button:last-child');
  await click('.ap-options [data-v=mending]');
  assert.equal(await page.locator('.ap-options .ap-preview').count(),6);
  await snap('picker');
  await click('#modalBox [data-act=close]');
  await click('#deployBtn');
  await page.waitForSelector(slot('Slash'));
  await page.waitForFunction(()=>__game.match.time>.25);
  // In debug mode pointer lock is simulated, so moving to Deploy can turn the camera.
  await page.evaluate(()=>{__game.pc.pitch=0;});
  await snap('foot');
  assert.deepEqual(await page.locator('#abilityBar .ability:visible').evaluateAll(els=>els.map(e=>e.dataset.icon)),
    ['bramble','mending','rifleman']);
  if (!touch) assert.equal(await page.locator(slot('Slash')+' kbd').innerText(),'U');
  // No target. The slot must still be ready after trying it.
  await press('Equal');
  await page.waitForFunction(()=>__game.match.time>.6);
  assert.equal(await page.evaluate(()=>!!__game.match.powers.mending),false);
  await page.evaluate(()=>{__game.match.player.hp=60;});
  await press('Equal');
  await page.waitForFunction(()=>__game.match.powers.mending && __game.match.player.hp>60);
  await snap('healing');
  await press('Minus');
  await page.waitForFunction(()=>__game.match.powers.bramble?.shield===24);
  await page.waitForSelector('#castFlare[data-id=bramble]:visible');
  await snap('ward');
  await press('Slash','KeyU');
  await page.waitForFunction(()=>__game.match.signature?.id==='rifleman');
  await page.waitForSelector('#castFlare[data-id=rifleman]:visible');
  await snap('active');
  if (touch) {
    for (const [width,height,name] of [[667,375,'small'],[568,320,'compact'],[1024,768,'tablet']]) {
      await page.setViewportSize({width,height});
      await snap(name);
      const issues=await page.evaluate(()=>{
        const cells=[...document.querySelectorAll('#abilityBar .ability')];
        const pads=[...document.querySelectorAll('#touch > .t-btn')].map(b=>b.getBoundingClientRect());
        return cells.filter(c=>{
          const r=c.getBoundingClientRect();
          return r.width<44 || r.height<44 || pads.some(b=>b.width && b.left<r.right && b.right>r.left && b.top<r.bottom && b.bottom>r.top);
        }).map(c=>c.dataset.icon);
      });
      assert.deepEqual(issues,[],name+' power hit areas');
    }
    await page.setViewportSize({width:844,height:390});
  }
  await page.evaluate(()=>{__game.match.time+=9});
  await page.waitForFunction(()=>document.querySelectorAll('#abilityBar .spent.timed').length===3);
  await page.waitForSelector('#abilityBar .signature.spent.timed');
  await snap('cooldown');
  await page.evaluate(()=>{
    const m=__game.match,p=m.player;
    if (!m.mechs.deploy(p,{x:p.pos.x,z:p.pos.z,yaw:0})) throw Error('Could not board');
  });
  await page.waitForSelector('#abilityBar',{state:'hidden'});
  if (touch) await click('#touch .t-seat');
  else await page.keyboard.press('KeyF');
  await page.waitForFunction(()=>__game.match.player.vehicle.abilityReady>0);
  await snap('mech');
  if (touch) await click('#touch .t-use');
  else await page.keyboard.press('KeyE');
  await page.waitForSelector(slot('Slash'));
  assert.equal(await page.locator('#abilityBar .signature.spent').count(),1);
  await snap('return');
  if (!touch) {
    await page.keyboard.press('Backquote');
    await page.waitForSelector('#command.show .dispatch');
    const paused=await page.evaluate(()=>__game.match.time);
    await snap('dispatch');
    assert.equal(await page.evaluate(()=>__game.match.time),paused);
    await click('#postLeave');
    await page.waitForSelector(slot('Slash'));
  }
  if (process.argv.includes('--effects')) {
    // Keep the test in one isolated match, selecting a new pair and
    // clearing the previous cast between scenes. Use real input for each.
    for (const id of ['spring','veil','echo','roots','bramble']) {
      await page.evaluate(id=>{
        const g=__game, m=g.match, p=m.player;
        m.time+=40;
        localStorage.setItem('frontline.abilities.v2.'+p.cls,JSON.stringify([id,'mending']));
        g.pc.abilities.invalidate();
        g.pc.setPerspective(id!=='bramble');
        g.pc.pitch=-.1;
        if (id==='spring') {
          for (let distance=16;distance<=42;distance+=2) {
            const x=p.pos.x-Math.sin(p.yaw)*distance,z=p.pos.z-Math.cos(p.yaw)*distance;
            if (m.vehicles.every(v=>Math.hypot(x-v.pos.x,z-v.pos.z)>9)) {
              p.pos.set(x,m.groundAt(x,z,p.pos.y),z);
              break;
            }
          }
        }
        if (id==='echo'||id==='roots') {
          const rivals=m.teams[1-p.team], enemy=rivals.find(s=>!s.vehicle)??rivals[0];
          if (enemy.vehicle) m.exitVehicle(enemy,true);
          if(enemy.state!=='alive') m.spawn(enemy,'hq');
          if (enemy.ai) {enemy.ai.target=null;enemy.ai.thinkT=10;}
          enemy.pos.copy(p.pos);
          enemy.pos.x-=Math.sin(p.yaw)*7;
          enemy.pos.z-=Math.cos(p.yaw)*7;
          enemy.pos.y=m.groundAt(enemy.pos.x,enemy.pos.z,p.pos.y);
        }
      },id);
      await page.waitForSelector('#abilityBar [data-icon="'+id+'"][aria-disabled=false]');
      await press('Minus');
      await page.waitForSelector('#castFlare[data-id="'+id+'"]:visible',{timeout:5000});
      await snap(id);
      await page.waitForFunction(id=>{
        const m=__game.match;
        return m.time-m.powers[id].start>1.6;
      },id);
      await snap(id+'-sustain');
      if (id==='bramble') assert.equal(await page.locator('#castFlare').isVisible(),true);
    }
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  await server.close();
}
