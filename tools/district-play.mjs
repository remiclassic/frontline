// node tools/district-play.mjs [--ascendant]
// Functional checks on a desktop browser with touch emulation. Control
// events reach play.html via Chrome, with the normal live animation loop.
import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const phase2=process.argv.includes('--ascendant');
const folder=phase2?'docs/ascendant-review':'docs/district-review';
mkdirSync(folder,{recursive:true});

const server=await createServer({
  configFile:false,logLevel:'error',cacheDir:'node_modules/.district-play-cache',
  server:{host:'127.0.0.1',port:5871,hmr:false,watch:null}
});
const data={
  environment:'Desktop Chrome, emulated mobile landscape and touch. Functional checks only.',
  viewport:{width:844,height:390}, deviceScaleFactor:1,
  setup:'A fresh browser context opens play.html. Each battle auto-deploys from camp, then the test places the player at a road approach. All walking and crouching use browser touch events.',
  visits:[],errors:[]
};
let browser;
try {
  await server.listen();
  browser=await chromium.launch({channel:'chrome',headless:true});
  data.chrome=browser.version();
  const page=await browser.newPage({viewport:data.viewport,hasTouch:true,isMobile:true,deviceScaleFactor:1});
  page.on('pageerror',e=>{data.errors.push(e.message);console.error(e.stack)});
  page.on('console',m=>{if(m.type()==='error'){data.errors.push(m.text().slice(0,300));console.error(m.text().slice(0,300))}});
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,dynRes:false,hints:false,thirdPerson:true}));
  });
  const driver=await page.context().newCDPSession(page);
  const send=(type,...touchPoints)=>driver.send('Input.dispatchTouchEvent',{type,touchPoints});
  const walk=async (x,y,origin,camp=false)=>{
    const stick={x:Math.round(x),y:Math.round(y),id:1};
    await send('touchStart',stick);
    try {
      await send('touchMove',{...stick,y:stick.y-41});
      await page.waitForFunction(({origin,camp})=>{
        const g=window.__game;
        const p=camp?g.camp.walker:g.match.player.pos;
        return Math.hypot(p.x-origin[0],p.z-origin[1])>2.5;
      },{origin,camp},{timeout:12000});
    } finally {await send('touchEnd')}
    await page.waitForFunction(camp=>camp?window.__game.camp.my===0:window.__game.input.moveY===0,camp,{timeout:3000});
    const end=await page.evaluate(camp=>{
      const g=window.__game,p=camp?g.camp.walker:g.match.player.pos;
      return [p.x,p.z];
    },camp);
    return {from:origin,to:end,metres:+Math.hypot(end[0]-origin[0],end[1]-origin[1]).toFixed(2),released:true};
  };
  await page.goto(server.resolvedUrls.local[0]+'play.html?webgl&quality=low&touch',{waitUntil:'commit'});
  await page.waitForFunction(()=>window.__game?.bootMs>0&&!!window.__game.camp,null,{timeout:90000});
  const settings=await page.evaluate(()=>{
    const g=window.__game;
    g.camp.close();
    return {preset:g.settings.data.quality,backend:g.gr.backend,webgl2:g.gr.renderer.backend.gl instanceof WebGL2RenderingContext,
      gpu:g.gr.gpuName,touch:g.input.touchMode,resolution:[g.canvas.width,g.canvas.height]};
  });
  console.log('Camp',settings);
  assert(settings.touch&&settings.webgl2&&settings.preset==='low');
  data.settings=settings;
  const survey=()=>page.evaluate(()=>{
    const c=window.__game.camp;
    return {player:[c.walker.x,c.walker.z],locals:c.residents.positions.map(q=>[q.x,q.z]),
      visitors:c.visitors.players.map(q=>[q.x,q.z])};
  });
  const before=await survey();
  const pad=await page.locator('#wc-stick').boundingBox();
  assert(pad,'No camp stick');
  const movement=await walk(pad.x+pad.width*.5,pad.y+pad.height*.5,before.player,true);
  await page.waitForFunction(b=>{
    const c=window.__game.camp;
    const moved=(q,p)=>Math.hypot(q.x-p[0],q.z-p[1])>.15;
    return c.residents.positions.some((q,i)=>moved(q,b.locals[i]))&&c.visitors.players.some((q,i)=>moved(q,b.visitors[i]));
  },before,{timeout:15000});
  const after=await survey();
  const crowd=key=>({count:before[key].length,movedOver15cm:after[key].filter(([x,z],i)=>Math.hypot(x-before[key][i][0],z-before[key][i][1])>.15).length});
  data.camp={movement,residents:crowd('locals'),visitors:crowd('visitors')};
  console.log('Camp actions',data.camp);
  for(const [map,x,z,yaw] of [
    ...(phase2?[['capital',90,-15,0]]:[]),
    ['valley',-31,-15.2,-1.748],['kingsfall',-199,36,-Math.PI/2],
    ['iron',-39,-4,-1.748],['valley',-31,-15.2,-1.748]
  ]){
    console.log('Deploying',map);
    await page.evaluate(map=>{
      const g=window.__game;
      g.autoDeploy=true;
      g.startMatch(false,false,{...g.battle,map,mode:'conquest',teamSize:6,weather:'clear',seed:93,layer:''});
    },map);
    await page.waitForFunction(map=>{
      const g=window.__game;
      return g.mapId===map&&g.state==='playing'&&g.match?.player?.state==='alive'&&g.match.time>.11;
    },map,{timeout:45000}).catch(async e=>{
      console.error(await page.evaluate(()=>{
        const g=window.__game;
        return [g.state,g.mapId,g.match?.time,g.match?.player?.state,g.input.touchMode,document.body.innerText.slice(-600)];
      }));
      throw e;
    });
    await page.evaluate(({x,z,yaw})=>{
      const g=window.__game;
      g.match.player.pos.set(x,g.terrain.heightAt(x,z)+.12,z);
      g.pc.yaw=yaw;g.pc.pitch=0;
    },{x,z,yaw});
    await page.waitForFunction(()=>window.__game.pc.onGround,null,{timeout:4000});
    const movement=await walk(185,266,[x,z]);
    await page.waitForFunction(()=>window.__game.match.player.speed<.2&&!window.__game.pc.canSlide,null,{timeout:6000});
    const crouch=page.locator('#touch [data-tb="crouch"]');
    for(const state of [true,false]){
      await crouch.tap({timeout:5000});
      await page.waitForFunction(state=>window.__game.match.player.crouch===state,state,{timeout:4000}).catch(async e=>{
        console.error('Crouch check',state,await page.evaluate(()=>[__game.match.player.crouch,__game.match.player.state,__game.match.player.speed,__game.state]));
        throw e;
      });
    }
    const visit=await page.evaluate(()=>{
      const g=window.__game;
      return {map:g.mapId,soldiers:g.match.soldiers.length,active:g.match.player.state==='alive',
        touch:g.input.touchMode,rendered:g.gr.frameCalls>0&&g.gr.frameTris>0,
        contextLost:g.gr.renderer.backend.gl.isContextLost()};
    });
    assert(visit.active&&visit.touch&&visit.rendered&&!visit.contextLost);
    if(phase2)await page.screenshot({type:'jpeg',quality:94,path:folder+'/live-'+map+'.jpg'});
    await page.evaluate(()=>window.__game.quit());
    await page.waitForFunction(()=>!!window.__game.camp&&!window.__game.match&&window.__game.gr.frameCalls>0);
    const again=await survey();
    assert.equal(again.locals.length,before.locals.length);
    assert.equal(again.visitors.length,before.visitors.length);
    data.visits.push({...visit,movement,crouchAndStand:true,returnedToPopulatedCamp:true});
    console.log('Passed',map,movement.metres);
  }
  assert.deepEqual(data.errors,[]);
  writeFileSync(folder+'/play-checks.json',JSON.stringify(data,null,2)+'\n');
} finally {
  await browser?.close();
  await server.close();
}

