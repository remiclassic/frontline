// Staged visual and input smoke. The separate reach.sim.ts runs entire battles.
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const touch=process.argv.includes('--touch');
const dir='node_modules/.reach-check/'+(touch?'touch':'desktop');
mkdirSync(dir,{recursive:true});
const server=await createServer({cacheDir:'node_modules/.reach-check/cache',
  server:{host:'127.0.0.1',port:5674,hmr:false,watch:null},logLevel:'error'});
await server.listen();
let browser;
try {
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,240));});
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',
    JSON.stringify({quality:'low',autoQuality:false,hints:false,dynRes:false})));
  await page.goto(server.resolvedUrls.local[0]+'play.html?nowarm&'+(process.argv.includes('--gpu')?'':'webgl&')+(touch?'touch':'notouch'));
  const play=page.locator('[data-camp="march-play"]');
  if(touch)await play.tap();else await play.click();
  await page.waitForFunction(()=>window.__game?.state==='playing' && window.__game?.match?.time>.1);
  const snap=async name=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:92});
    console.log(name,await page.evaluate(()=>{
      const g=window.__game,c=g.match.colossus.assault.chains;
      return [g.gr.backend,g.state,c.stage,c.phase,document.querySelector('#reachAlert')?.innerText,g.gr.frameCalls,g.gr.frameTris];
    }));
  };
  await snap('opening');
  await page.evaluate(()=>{
    const g=window.__game,m=g.match,c=m.colossus,u=c.units[0],p=m.player;
    // Staging keeps unrelated squads away while UI and animation run normally.
    for(const s of m.soldiers)if(s.ai){s.ai.passive=true;s.respawnT=Infinity;}
    const stage=(index,x,y,z)=>{
      for(const o of m.objectives)if(o.idx<index){o.owner=0;o.control=-1;}
      u.target=index;u.active=true;u.kneel=0;u.order=u.operation=u.trip=undefined;
      u.pos.set(x,y,z);u.deck.set(x,y+42,z);u.yaw=-Math.PI/2;
      u.palms[0].set(x+25,y+15,z-21);u.palms[1].set(x+25,y+15,z+21);
      c.platforms.attach(p,u,'deck');
      const rider=c.platforms.riders.get(p);
      rider.x=3;rider.z=-12;c.platforms.update(.01);
      g.pc.yaw=-Math.PI/2;g.pc.pitch=-.45;
    };
    const step=seconds=>{
      for(let i=0;i<Math.round(seconds*60);i++){
        m.time+=1/60;c.update(1/60);m.mode.tick(m,1/60);
      }
    };
    window.staged={stage,step};
    stage(1,-470,32,-38);
    step(5);
  });
  await snap('trenches');
  await page.evaluate(()=>{
    const g=window.__game,m=g.match,c=m.colossus,u=c.units[0],a=c.assault;
    a.chains.release(0,'hit');a.capture(m.objectives[1]);
    window.staged.stage(2,-254,32,-12);
    m.dyn.reach.open('bridge');u.completed.add('bridge');
    window.staged.step(8);
  });
  await snap('choice');
  await page.evaluate(()=>{
    const g=window.__game;
    window.staged.step(14);
    g.fixedCam={x:-179,y:78,z:78,yaw:.72,pitch:-.29,fov:56};
  });
  await snap('slipping');
  await page.evaluate(()=>{
    const g=window.__game,c=g.match.colossus,r=c.platforms.riders.get(g.match.player);
    g.fixedCam=null;r.x=5;r.z=-6;c.platforms.update(.01);
    g.input.windowed=true;
  });
  await page.waitForFunction(()=>window.__game.pc.prompt.includes('Snap right'));
  if(touch)await page.locator('[data-tb="ctx-E"]:visible,[data-tb="use"]:visible').first().tap();
  else await page.keyboard.press('e');
  await page.waitForFunction(()=>window.__game.match.colossus.assault.chains.phase==='resolved');
  assert.equal(await page.evaluate(()=>window.__game.match.colossus.assault.chains.shieldLost),true);
  await page.evaluate(()=>{
    const g=window.__game,m=g.match,c=m.colossus,a=c.assault;
    window.staged.step(28);
    a.capture(m.objectives[2]);
    window.staged.stage(6,582,59,-15);
    const goal=m.objectives[6];goal.owner=0;goal.control=-1;a.capture(goal);
    window.staged.step(15);
    g.pc.yaw=-.8;g.pc.pitch=.12;
  });
  await snap('wrist');
  await page.evaluate(()=>{
    const g=window.__game,c=g.match.colossus;
    if(!c.assault.chains.release(1,'hit'))throw Error('Final lock not active');
    window.staged.step(16);
  });
  await snap('water');
  await page.waitForFunction(()=>window.__game.match.over);
  assert.equal(await page.evaluate(()=>window.__game.match.winner),0);
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  await server.close();
}
