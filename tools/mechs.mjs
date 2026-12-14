// Exercise the shipped game loop in an isolated Chrome profile. Score is
// injected only to reach the mixed-battle call threshold quickly.
import {chromium} from 'playwright-core';
import {createServer,preview} from 'vite';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const dir='node_modules/.mech-play';
mkdirSync(dir,{recursive:true});
const touch=process.argv.includes('--touch');
const host={host:'127.0.0.1',port:5726+Number(touch)};
const server=process.env.FIELD_BUILD ?
  await preview({configFile:false,build:{outDir:process.env.FIELD_BUILD},preview:host}) :
  await createServer({cacheDir:dir+'/vite',server:{...host,hmr:false,watch:null},logLevel:'error'});
if(server.listen)await server.listen();
let browser;
try{
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1366,height:768},hasTouch:touch,isMobile:touch});
  const errors=[];
  page.on('pageerror',e=>{ errors.push(e.message); console.error(e.stack); });
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,250));});
  page.setDefaultTimeout(90000);
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,dynRes:false,hints:false})));
  const snap=async name=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await page.screenshot({path:dir+'/'+(touch?'touch-':'')+name+'.jpg',quality:94});
    console.log(name,await page.evaluate(()=>[__game.state,__game.mapId,__game.match?.time,__game.match?.player.vehicle?.spec.name]));
  };
  const url=server.resolvedUrls.local[0]+'play.html?foundry&debug&nowarm&'+(touch?'touch':'notouch')+(process.argv.includes('--native')?'':'&webgl');
  const click=s=>page.locator('#modalBox '+s).first()[touch?'tap':'click']();
  await page.goto(url);
  await page.waitForSelector('.mfStage');
  await snap('fitting');
  for(const id of ['siege','pine','sun','owl'])await click('[data-option='+id+']');
  await snap('preview');
  await page.reload();
  await page.waitForSelector('.mfStage');
  assert.deepEqual(await page.evaluate(()=>__game.mech),{frame:'siege',paint:'pine',crest:'sun',charm:'owl'});
  await click('[data-act=mech-battles]');
  await click('[data-rule=mechcontrol]');
  await click('[data-arena=starfrost]');
  await click('[data-arena-start]');
  await page.waitForFunction(()=>__game.state==='playing' && __game.match.time>.3);
  await snap('arena');
  assert.equal(await page.evaluate(()=>__game.match.player.vehicle.mech.charm),'owl');
  assert.ok(await page.evaluate(()=>{
    const v=__game.match.player.vehicle;
    return v.ammo===v.spec.ammo && Math.abs(__game.pc.pitch)<.1;
  }),'The Start button must leave the cockpit level and fully loaded');
  const bindings={KeyC:'crouch',KeyE:'use',KeyF:'seat',Enter:'ctx-@'};
  const input=async key=>touch?page.locator('#touch [data-tb="'+bindings[key]+'"]').tap():
    page.keyboard.press(key);
  await input('KeyC');
  await page.waitForFunction(()=>!__game.pc.cockpit);
  await snap('chase');
  await input('KeyF');
  await page.waitForFunction(()=>__game.match.player.vehicle.abilityReady>0);
  await page.evaluate(()=>{
    const m=__game.match;
    m.damageVehicle(m.player.vehicle,10000,null);
  });
  await page.waitForFunction(()=>__game.match.player.spawnCount>=2);
  assert.equal(await page.evaluate(()=>__game.match.player.vehicle.mech.frame),'siege');
  await page.evaluate(()=>{__game.quit();});
  await page.waitForFunction(()=>__game.state==='menu');
  await page.evaluate(()=>{
    const g=__game;
    g.ui.closeModal();
    g.startMatch(false,false,{...g.battle,map:'valley',mode:'conquest',vehicles:true,teamSize:8,layer:'standard'});
  });
  await page.waitForFunction(()=>__game.state==='deploy');
  await page.evaluate(()=>__game.deploy());
  await page.waitForFunction(()=>__game.state==='playing');
  await page.evaluate(()=>{__game.match.player.score=250;});
  await page.waitForSelector('#mechCall.ready');
  await snap('call');
  await input('Enter');
  await page.waitForFunction(()=>__game.match.mechs.arriving);
  assert.equal(await page.evaluate(()=>!!__game.match.player.vehicle),false);
  await snap('beacon');
  await page.waitForFunction(()=>__game.match.mechs.arriving?.phase==='braking');
  await snap('braking');
  await page.waitForFunction(()=>__game.match.mechs.arriving?.phase==='landed');
  await snap('impact');
  await page.waitForFunction(()=>__game.match.player.vehicle?.mech);
  await snap('mixed');
  assert.match(await page.locator('#toast').innerText(),/SIEGE MECH DEPLOYED/);
  await input('KeyF');
  await page.waitForFunction(()=>__game.match.player.vehicle.abilityReady>0);
  await input('KeyE');
  await page.waitForFunction(()=>!__game.match.player.vehicle);
  assert.equal(await page.evaluate(()=>__game.match.mechs.call()),false);
  assert.deepEqual(errors,[]);
}finally{await browser?.close();await server.close();}
