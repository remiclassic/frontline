// node tools/field-emotes.mjs [--dist=dist | --url=https://remiclassic.github.io/frontline/] [--touch] [--webgl]
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const flag=name=>process.argv.find(a=>a.startsWith('--'+name+'='))?.split('=')[1];
const touch=process.argv.includes('--touch'),live=flag('url');
const server=live?null:await preview({build:{outDir:flag('dist')??'dist'},preview:{host:'127.0.0.1',port:5393}});
const url=new URL('play.html',live??server.resolvedUrls.local[0]);
url.search='camp&debug&nowarm&'+(touch?'touch':'notouch')+(process.argv.includes('--webgl')?'&webgl':'')+'&check='+Date.now();
const out='node_modules/.field-emotes/'+(live?'live-':'')+(touch?'touch-':'desktop-');
mkdirSync('node_modules/.field-emotes',{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1366,height:768},hasTouch:touch});
const errors=[];
page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
page.on('console',m=>{if(/validationerror|shader_error|context_lost/i.test(m.text()))errors.push(m.text().slice(0,250))});
const snap=key=>page.screenshot({path:out+key+'.jpg',quality:94});
const press=code=>page.keyboard.press(code);
const click=async selector=>{
  const button=page.locator(selector).first();
  if(touch)await button.tap();else await button.click();
};
const field=page.locator('#modal.show .field-feature');
async function open(){
  if(touch){await click('.t-morebtn');await click('.t-m-emotes');}
  else await press('F2');
  await field.waitFor({timeout:6000});
}
try{
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    localStorage.setItem('frontline.settings.v1',JSON.stringify({thirdPerson:false,quality:'low',autoQuality:false,dynRes:false}));
  });
  await page.goto(url.href);
  await page.waitForFunction(()=>window.__game?.bootMs>0&&!!__game.camp,null,{timeout:90000});
  await page.evaluate(()=>{
    const g=__game,c=g.career;
    g.choice.cls='medic';
    c.data.totals.matches=1;
    if(!c.buyCelebration('rabbit-heart')||!c.equipCelebration('rabbit','rabbit-heart'))throw Error('Bad setup');
    g.camp.refresh();
  });
  if(touch)await click('#wc-hud .wc-emotes');else await press('g');
  const camp=page.locator('#wc-panel .wc-wheel-signature');
  await camp.waitFor({timeout:7000});
  assert.match(await camp.textContent(),/Heart Hop/);
  await snap('camp');
  if(touch)await camp.tap();else await press('9');
  await page.waitForFunction(()=>__game.camp.walker.actor.emoteName==='rabbit-heart',null,{timeout:3000});
  await page.evaluate(()=>{
    const g=__game;
    g.startMatch(false,false,{...g.battle,mode:'conquest',map:'valley',teamSize:8,events:false});
    if(!g.touch)g.input.fakeLock=true;
    g.deploy();
    g.debug.skip(2);
  });
  await page.waitForFunction(()=>__game.state==='playing'&&__game.match.time>1);
  await page.waitForTimeout(450);
  await open();
  await snap('wheel');
  assert.match(await field.textContent(),/Heart Hop/);
  assert.ok(await field.isEnabled(),'Equipped move should be available while standing');
  if(touch)await field.tap();else await press('9');
  await page.waitForFunction(()=>{
    const g=__game,s=g.match.player;
    return g.state==='playing'&&s.celebration==='rabbit-heart'&&s.celebrationUntil-g.match.time<1&&
      s.showBody&&!g.vm.root.visible&&g.views.actor(s)?.rig?.flourish?.visible;
  },null,{timeout:12000});
  await snap('pose');
  assert.equal(await page.evaluate(()=>__game.settings.data.thirdPerson),false);
  await page.waitForFunction(()=>!__game.match.player.celebration&&!__game.match.player.showBody);
  if(!touch){
    await page.evaluate(()=>{
      const pad={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
      pad.buttons[8].pressed=pad.buttons[12].pressed=true;
    });
    await field.waitFor({timeout:5000});
    await page.evaluate(()=>{
      const {buttons}=navigator.getGamepads()[0];
      buttons[8].pressed=buttons[12].pressed=false;
      buttons[2].pressed=true;
    });
    await page.waitForFunction(()=>__game.match.player.celebration==='rabbit-heart',null,{timeout:5000});
    await page.evaluate(()=>delete navigator.getGamepads);
    await open();
    assert.match(await field.textContent(),/Stop/);
    await field.click();
    assert.equal(await page.evaluate(()=>__game.match.player.celebration),'');
  }
  await press('Backspace');
  await click('[data-pack=emotes]');
  await field.waitFor();
  await click('.field-feature');
  await page.waitForFunction(()=>__game.match.player.celebration==='rabbit-heart',null,{timeout:5000});
  await press('w');
  await page.waitForFunction(()=>!__game.match.player.celebration&&!__game.match.player.showBody,null,{timeout:3000});
  await open();
  await click('.field-signal[data-pack=wave]');
  assert.ok(await page.evaluate(()=>__game.match.player.gesture==='wave'&&__game.match.player.gestureUntil>__game.match.time));
  assert.deepEqual(errors,[]);
  console.log('Warcamp, match wheel, visible signature, perspective, Pack, interruption and wave passed',out);
}catch(e){
  await snap('failure').catch(()=>{});
  console.log(await page.evaluate(()=>{
    const g=window.__game,m=g?.match,p=m?.player;
    return {state:g?.state,page:g?.ui.modalKind,time:m?.time,cls:p?.cls,move:p?.celebration,
      body:p?.showBody,gait:p?.gait.mode,speed:p?.gait.speed,hp:p?.hp,gesture:p?.gestureUntil,inspect:p?.inspectAt};
  }).catch(()=>null));
  throw e;
}finally{
  await browser.close();
  server?.httpServer.close();
}
