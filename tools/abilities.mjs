// Exercise the real deployed loadout and HUD with isolated browser storage.
// Run node tools/abilities.mjs [--touch] [--gadgets]. FIELD_BUILD is a build directory,
// FIELD_SITE is the published site root, including the trailing slash.
import { chromium } from 'playwright-core';
import { createServer, preview } from 'vite';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const touch=process.argv.includes('--touch'), dir='node_modules/.ability-play/'+(touch?'touch':'desktop');
mkdirSync(dir,{recursive:true});
const host={host:'127.0.0.1',port:5834+Number(touch)};
const server=process.env.FIELD_SITE ? null : process.env.FIELD_BUILD ?
  await preview({configFile:false,build:{outDir:process.env.FIELD_BUILD},preview:host}):
  await createServer({cacheDir:dir+'/vite',server:{...host,hmr:false,watch:null},logLevel:'error'});
if(server?.listen)await server.listen();
let browser;
try {
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1366,height:768},hasTouch:touch,isMobile:touch,
    deviceScaleFactor:touch && process.argv.includes('--retina') ? 2 : 1});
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
  const base=process.env.FIELD_SITE || server.resolvedUrls.local[0];
  await page.goto(base+'play.html?map=valley&webgl&debug&nowarm&'+(touch?'touch':'notouch'));
  const pad=async id=>page.locator('#touch .t-'+id).boundingBox();
  const checkPads=async name=>{
    const issues=await page.evaluate(()=>{
      const issues=[];
      const controls=[...document.querySelectorAll('#touch > .t-btn,#touch .t-ctx .ctx,#abilityBar .ability,#touch .t-stick')];
      const visible=controls.filter(el=>el.offsetWidth && getComputedStyle(el).visibility==='visible');
      const id=el=>el.dataset.tb || el.dataset.icon || el.className;
      for(const [i,el] of visible.entries()){
        const a=el.getBoundingClientRect();
        if(a.top<0 || a.left<0 || a.right>innerWidth+.1 || a.bottom>innerHeight+.1)issues.push(id(el)+' off screen');
        if(a.left<innerWidth*.64 && a.right>innerWidth*.33 && a.bottom>innerHeight*.48)issues.push(id(el)+' over player');
        for(const other of visible.slice(i+1)){
          const b=other.getBoundingClientRect();
          if(a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top)issues.push(id(el)+' overlaps '+id(other));
        }
      }
      return issues;
    });
    assert.deepEqual(issues,[],name+' controls');
  };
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
  assert.equal(await page.locator('.ap-options .ap-preview').count(),14);
  assert.equal(await page.locator('.ap-options button[disabled]').count(),8);
  await snap('picker');
  await click('#modalBox [data-act=close]');
  if (!touch) {
    assert.equal(await page.evaluate(()=>__game.settings.data.touchAutoAbilities),true);
  }
  await click('#deployBtn');
  await page.waitForSelector(slot('Slash'));
  await page.waitForFunction(()=>__game.match.time>.25);
  // In debug mode pointer lock is simulated, so moving to Deploy can turn the camera.
  await page.evaluate(()=>{__game.pc.pitch=0;});
  await snap('foot');
  assert.deepEqual(await page.locator('#abilityBar .ability:visible').evaluateAll(els=>els.map(e=>e.dataset.icon)),
    ['bramble','mending','rifleman']);
  if (!touch) {
    assert.equal(await page.locator(slot('Slash')+' kbd').innerText(),'U');
    await page.waitForSelector('#abilityBar.automatic .ability-mode[data-key=F8]');
    await page.keyboard.down('F8');
    await page.waitForSelector('#abilityBar:not(.automatic)');
    await page.keyboard.down('F8');
    await page.keyboard.up('F8');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('frontline.settings.v1')).touchAutoAbilities),false);
    for(const [width,height] of [[1024,600],[1366,768]]) {
      await page.setViewportSize({width,height});
      await snap('desktop-'+width);
      const bar=await page.locator('#abilityBar').boundingBox();
      assert.ok(bar.x>=0 && bar.y>=0 && bar.y+bar.height<height*.48);
      for(const selector of ['#minimap','.tick-row','#compass']){
        const r=await page.locator(selector).boundingBox();
        assert.ok(bar.x>=r.x+r.width || bar.x+bar.width<=r.x || bar.y>=r.y+r.height,selector);
      }
    }
  }
  let fire;
  if (touch) {
    await page.waitForSelector('#abilityBar.automatic');
    await checkPads('standing');
    fire=await pad('fire');
    assert.equal(await pad('lean-left'),null);
    assert.equal(await pad('prone'),null);
    await click('.t-crouch');
    await page.waitForSelector('.t-crouch[aria-pressed=true]');
    await checkPads('crouched');
    assert.ok(await pad('lean-right') && await pad('prone'));
    await click('.t-crouch');
    await page.waitForSelector('.t-prone',{state:'hidden'});
    await page.evaluate(()=>__game.settings.set('touchPinStances',true));
    await page.waitForSelector('.t-lean-left');
    assert.ok(await pad('prone'));
    await page.evaluate(()=>__game.settings.set('touchPinStances',false));
    await page.waitForSelector('.t-lean-left',{state:'hidden'});
    await click('.t-morebtn');
    await click('.t-m-auto');
    await page.waitForSelector('.t-m-auto[aria-pressed=false]');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('frontline.settings.v1')).touchAutoAbilities),false);
    await snap('more');
    await click('.t-morebtn');
    await page.waitForSelector('#abilityBar:not(.automatic)');
  }
  // No target. The slot must still be ready after trying it.
  await press('Equal');
  const tapped=await page.evaluate(()=>__game.match.time);
  await page.waitForFunction(t=>__game.match.time>t+.25,tapped);
  assert.equal(await page.evaluate(()=>!!__game.match.powers.mending),false);
  // Separate the patient from the HQ recovery aura and squad medics.
  await page.evaluate(()=>{
    const m=__game.match,p=m.player;
    p.pos.set(-115,m.terrain.heightAt(-115,-75),-75);
    p.hp=55;
    p.lastHurtT=m.time-4;
  });
  const injured=await page.evaluate(()=>__game.match.time);
  await page.waitForFunction(t=>__game.match.time>t+.5,injured);
  assert.equal(await page.evaluate(()=>!!__game.match.powers.mending),false);
  if (touch) {
    await click('.t-morebtn');
    await click('.t-m-auto');
    await click('.t-morebtn');
  } else await page.keyboard.press('F8');
  await page.waitForSelector('#abilityBar.automatic');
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
      await checkPads(name);
      const issues=await page.evaluate(()=>{
        const cells=[...document.querySelectorAll('#abilityBar .ability')];
        const pads=[...document.querySelectorAll('#touch > .t-btn')].map(b=>b.getBoundingClientRect());
        const hp=document.querySelector('#vitals').getBoundingClientRect();
        const score=document.querySelector('.tick-row').getBoundingClientRect();
        if(hp.right>score.left)return ['health overlaps tickets'];
        if(pads.some(r=>r.width && r.left<innerWidth*.64 && r.right>innerWidth*.33 && r.bottom>innerHeight*.48))
          return ['thumb control in the character area'];
        return cells.filter(c=>{
          const r=c.getBoundingClientRect();
          return r.bottom>innerHeight*.32 || r.width<44 || r.height<44 || pads.some(b=>b.width && b.left<r.right && b.right>r.left && b.top<r.bottom && b.bottom>r.top);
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
  if (touch) {
    const fixed=['aim','fire','jump','crouch','dodge','reload'];
    const before=await Promise.all(fixed.map(pad));
    await click('.t-aim');
    await page.waitForFunction(()=>__game.pc.ads>.96);
    await page.waitForSelector('.t-zoom[aria-label="Zoom to 3×"]');
    assert.deepEqual(await Promise.all(fixed.map(pad)),before,'Aiming should never displace thumb controls');
    const aim=await pad('aim'),zoom=await pad('zoom');
    assert.ok(zoom.y+zoom.height<aim.y && Math.abs(zoom.x-aim.x)<1);
    await checkPads('aim');
    await snap('aim');
    await page.setViewportSize({width:568,height:320});
    await snap('aim-small');
    await checkPads('aim-small');
    // Simulate a phone with cutouts and a home indicator using the HUD's
    // inset variables. Check the dedicated action row while Lean is up.
    await page.setViewportSize({width:812,height:375});
    const cutout=await page.addStyleTag({content:'body.touch {--l:44px;--r:44px;--b:21px}'});
    await checkPads('aim with safe areas');
    await cutout.evaluate(style=>style.remove());
    await page.setViewportSize({width:844,height:390});
    await click('.t-zoom');
    await page.waitForFunction(()=>__game.pc.scoped && __game.gr.camera.fov<27);
    assert.equal(await page.locator('#scopeR').innerText(),'3×');
    await snap('scope');
    await click('.t-zoom');
    await page.waitForFunction(()=>!__game.pc.scoped && __game.pc.aimOn);
    await click('.t-aim');
    await page.waitForSelector('.t-zoom',{state:'hidden'});
    const driver=await page.context().newCDPSession(page);
    const send=(type,...touchPoints)=>driver.send('Input.dispatchTouchEvent',{type,touchPoints});
    const at={x:510,y:206,id:1};
    const ammo=await page.evaluate(()=>__game.match.player.slot.ammo);
    await send('touchStart',at);
    await send('touchMove',{...at,x:562});
    await send('touchEnd');
    await send('touchStart',at);
    await send('touchEnd');
    assert.equal(await page.evaluate(()=>__game.match.player.slot.ammo),ammo);
    await send('touchStart',at);
    await send('touchMove',{...at,x:450});
    await page.waitForFunction(n=>__game.match.player.slot.ammo<n,ammo,{timeout:5000});
    await send('touchCancel');
    assert.equal(await page.evaluate(()=>__game.input.buttons[0]),false);
  }
  await page.evaluate(()=>{
    const m=__game.match,p=m.player;
    if (!m.mechs.deploy(p,{x:p.pos.x,z:p.pos.z,yaw:0})) throw Error('Could not board');
  });
  await page.waitForSelector('#abilityBar',{state:'hidden'});
  if (touch) await click('#touch .t-seat');
  else await page.keyboard.press('KeyF');
  await page.waitForFunction(()=>__game.match.player.vehicle.abilityReady>0);
  await snap('mech');
  if(touch){
    await checkPads('mech');
    assert.deepEqual(await pad('fire'),fire);
    assert.ok((await pad('use')).x<100,'Exit is on the opposite side from Fire');
    await click('.t-morebtn');
    assert.ok((await pad('more')).x>=844*.64-1,'The drawer stays beside the cockpit');
    await click('.t-morebtn');
  }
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
    if(touch)await page.evaluate(()=>__game.settings.set('touchAutoAbilities',false));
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
  if(touch) {
    // Look down an open lane with a stationary character for both frames.
    await page.evaluate(()=>{
      const g=__game,m=g.match,p=m.player;
      const rivals=m.teams[1-p.team];
      const actor=rivals.find(s=>!s.vehicle)??rivals[0];
      if(actor.vehicle)m.exitVehicle(actor,true);
      if(actor.state!=='alive')m.spawn(actor,'hq');
      if(actor.ai){actor.ai.target=null;actor.ai.thinkT=30;}
      p.cls='marksman';p.equip();
      p.pos.set(-108,m.terrain.heightAt(-108,-75),-75);
      actor.pos.set(-108,m.terrain.heightAt(-108,-108),-108);
      g.pc.yaw=0;
      g.pc.pitch=Math.atan2(actor.pos.y+1-p.pos.y-p.eye,33);
      g.pc.setPerspective(true);
    });
    await page.waitForFunction(()=>__game.pc.switchT<=0 && __game.match.player.showBody);
    await click('.t-aim');
    await page.waitForSelector('.t-zoom[aria-label="Zoom to 6×"]');
    await page.waitForFunction(()=>__game.pc.scoped && __game.gr.camera.fov<25);
    await snap('marksman');
    await click('.t-zoom');
    await page.waitForFunction(()=>__game.gr.camera.fov<13.2);
    assert.equal(await page.locator('#scopeR').innerText(),'6×');
    const covering=await page.evaluate(()=>[...document.querySelectorAll('#integrity,#prompt,#abilityBar,#touch > .t-btn')].filter(el=>{
      const r=el.getBoundingClientRect();
      return r.width && r.left<innerWidth*.6 && r.right>innerWidth*.4 && r.top<innerHeight*.66 && r.bottom>innerHeight*.34;
    }).map(el=>el.id||el.dataset.tb));
    assert.deepEqual(covering,[],'Keep the centre of the scope clear');
    await snap('distance');
    await click('.t-aim');
    await page.waitForSelector('#scope',{state:'hidden'});
  }
  if(process.argv.includes('--gadgets')){
    // In the disposable development profile, acquire two real modules and
    // select their base versions from the class picker on the next mission.
    assert(!process.env.FIELD_SITE&&!process.env.FIELD_BUILD,'Gadget grants require the development build.');
    await page.goto(base+'play.html?map=valley&webgl&debug&nowarm&lootLab&'+(touch?'touch':'notouch'));
    await page.waitForFunction(()=>window.lootLab&&__game.bootMs>0);
    await page.evaluate(()=>{
      for(const baseId of ['sentry','bulwark']){
        const result=window.lootLab.spawn({kind:'skill',baseId,rarity:3});
        if(!result.ok)throw Error(result.message);
      }
      document.querySelector('#loot-lab').remove();
      const g=__game;
      g.settings.set('touchAutoAbilities',false);
      g.choice.cls='rifleman';
      g.startMatch(false,false,{...g.battle,map:'valley',mode:'conquest',teamSize:8,layer:'standard'});
    });
    await page.waitForSelector('#deploy.show');
    await click('#kitOpen');
    await click('[data-act=abilities]');
    assert.equal(await page.locator('.ap-options button[disabled]').count(),6);
    await click('.ap-pins button:first-child');
    await click('.ap-options [data-v=sentry]');
    await click('.ap-pins button:last-child');
    await click('.ap-options [data-v=bulwark]');
    await snap('gadget-picker');
    await click('#modalBox [data-act=close]');
    await click('#deployBtn');
    await page.waitForSelector('#abilityBar [data-icon=sentry][aria-disabled=false]');
    await press('Minus');
    await page.waitForFunction(()=>__game.match.powers.sentry?.until>__game.match.time);
    await press('Equal');
    await page.waitForFunction(()=>__game.match.powers.bulwark?.shield===60);
    await snap('gadgets');
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  await server?.close();
}
