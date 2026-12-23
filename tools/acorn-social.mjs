import {createServer} from 'vite';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const server=await createServer({configFile:false,cacheDir:'node_modules/.iron-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host:'127.0.0.1',port:5361}});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
try{
for(const mode of process.argv.slice(2)){
 assert(['gl','gpu','touch','check','legacy','walk'].includes(mode));
 const out='docs/warcamp/acorn/social/'+mode;
 mkdirSync(out,{recursive:true});
 const mobile=mode==='touch';
 const page=await browser.newPage({hasTouch:mobile,isMobile:mobile,viewport:mobile?{width:844,height:390}:{width:1152,height:648}});
 page.on('pageerror',e=>console.error(e.stack));
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,240))});
 // Exercise the shipped shader cache and warm-up for WebGL walkthroughs.
 const webgl=mode!=='gpu'&&mode!=='check';
 await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&gpu'+(mobile?'':'&notouch')+(webgl?'&webgl':'&nowarm')+(mode==='legacy'?'&legacyTavern':''));
 await page.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0,null,{timeout:150000});
 console.log(mode,await page.evaluate(()=>{const c=__game.camp;c.walker.skip();c.walker.poseFirst(true);c.walker.teleport(17.6,9,-Math.PI/2);c.alpine.set(14,'clear');return __game.gr.backend}));
 const snap=async name=>{await page.waitForTimeout(600);await page.screenshot({path:out+'/'+name+'.jpg',quality:87})};
 await snap('entrance');
 if(!mobile&&mode!=='legacy'&&mode!=='check'){
   await page.evaluate(()=>__game.camp.walker.teleport(15.45,9,-Math.PI/2));
   await page.bringToFront();
   await page.waitForTimeout(700);
   await page.keyboard.down('w');
   await page.waitForTimeout(1800);
   console.log(await page.evaluate(()=>{const g=__game,c=g.camp,w=c.walker;return [w.x,w.z,w.yaw,c.page,w.intro,g.input.down('KeyW'),document.hasFocus(),g.state,g.gr.backend]}));
   await snap('walking');
   await page.waitForFunction(()=>__game.camp.walker.x>22.55,null,{timeout:40000});
   await page.keyboard.up('w');
   await snap('hearth');
   await page.keyboard.down('s');
   await page.waitForFunction(()=>__game.camp.walker.x<16,null,{timeout:40000});
   await page.keyboard.up('s');
   assert(!await page.evaluate(()=>__game.camp.page));
   console.log('walk through and exit OK');
 }
 if(mode==='walk'){await page.close();continue}
 if(mode==='legacy'){await page.evaluate(()=>__game.camp.open('tavern'));await snap('home');await page.close();continue}
 if(mode==='check'){
   for(const [name,x,z,action,expected] of [['pip',22.84,6.19,'','talk'],['oak',23,7.7,'member:','companion'],['bout',18.7,8.35,'pub:fight','tavern'],['request',18.45,11.61,'pub:request','tavern']]){
     await page.evaluate(([x,z])=>__game.camp.walker.teleport(x,z,-Math.PI/2),[x,z]);
     await page.waitForTimeout(300);
     await page.keyboard.press('e');
     if(action)await page.locator('#wc-panel [data-camp^="'+action+'"]').first().click({timeout:10000});
     await snap(name);
     assert.equal(await page.evaluate(()=>__game.camp.page),expected);
     console.log(name,'OK');
     await page.evaluate(()=>__game.camp.close());
   }
   await page.close();
   continue;
 }
 for(const [name,x,z] of [['home',22.58,11.58],['bar',23,7.7],['dice',20.8,10.15],['poker',21.69,7.79],['blackjack',20.24,7.8],['piano',18.45,11.61],['brawl',18.7,8.35]]){
  await page.evaluate(([x,z])=>__game.camp.walker.teleport(x,z,-Math.PI/2),[x,z]);
  await page.waitForTimeout(230);
  if(mobile)await page.locator('#wc-use').tap({timeout:5000});
  else await page.keyboard.press('e');
  await snap(name);
  const state=await page.evaluate(()=>[__game.camp.page,__game.camp.offDuty.view]);
  console.log(name,state);
  assert.deepEqual(state,['tavern',name]);
  if(['poker','blackjack','dice'].includes(name)){
    const deal=page.locator('[data-camp="stakes:deal"]');
    if(mobile)await deal.tap();else await deal.click();
    await snap(name+'-active');
    assert(await page.evaluate(()=>!!(__game.camp.offDuty.games.round||__game.camp.offDuty.games.result)));
  }
  if(name==='piano'&&!mobile)await page.keyboard.press('1');
  if(name==='bar'){
    await page.locator('[data-camp="pub:gossip"]').click();
    await page.locator('[data-camp="pub:roast"]').click();
  }
  if(mobile)await page.evaluate(()=>__game.camp.close());
  else{
    await page.keyboard.press('Escape');
    if(await page.evaluate(()=>!!__game.camp.page))await page.keyboard.press('Escape');
    assert(!await page.evaluate(()=>__game.camp.page));
  }
  await page.waitForTimeout(180);
  assert(await page.evaluate(([x,z])=>{const w=__game.camp.walker;return w.visible&&Math.hypot(w.x-x,w.z-z)<.08},[x,z]));
 }
 await page.evaluate(()=>{const c=__game.camp;c.walker.teleport(18.1,9,-Math.PI/2);c.alpine.set(22,'clear')});
 await snap('night');
 const stats=await page.evaluate(async()=>{
  const frames=[];
  let prev=performance.now();
  for(let i=0;i<61;i++){await new Promise(requestAnimationFrame);const t=performance.now();if(i)frames.push(t-prev);prev=t}
  frames.sort((a,b)=>a-b);
  return {backend:__game.gr.backend,quality:__game.settings.data.quality,frames:frames.length,medianMs:frames[30],p95Ms:frames[56],fps:60000/frames.reduce((a,b)=>a+b)};
 });
 console.log(stats);writeFileSync(out+'/stats.json',JSON.stringify(stats,null,2));
 await page.close();
}
}finally{await browser.close();await server.close()}



