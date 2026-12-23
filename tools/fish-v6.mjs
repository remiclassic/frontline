// Run from the project root with Chrome and the optional Playwright Core install.

import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const out=process.env.WARCAMP_CAPTURES||'output/fish6';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5574;
// Use the preserved procedural source in memory, leaving the workspace untouched.

const original=opts.includes('--original');
const previous={name:'facility-archive',enforce:'pre',load(id){
 if(opts[0]==='before'&&id.endsWith('/core/FishMarket.ts'))return readFileSync(out+'/original/FishMarket.ts','utf8');
}};
const server=production?await preview({build:{outDir:process.env.WARCAMP_BUILD||'dist'},preview:{host,port}}):await createServer({plugins:[previous],configFile:false,cacheDir:'node_modules/.iron-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host,port}});
if(!production)await server.listen();
const browser=await chromium.launch({channel:'chrome',args:['--disk-cache-size=2097152']});
try{
for(const label of [opts[0]]){
 for(const [pass,mobile] of opts.includes('--pair')?[[label,false],[label+'Mobile',true]]:[[label,opts.includes('--mobile')||label.endsWith('Mobile')]]){
 console.log('CAPTURE',pass);
const page=await browser.newPage({deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:844,height:390}:opts.includes('--hd')?{width:1920,height:1080}:{width:1440,height:960}});
page.setDefaultTimeout(30000);
const errors=[];
const log=message=>{errors.push(message);console.error(message);};
page.on('pageerror',error=>log(error.stack));
page.on('console',m=>{if(/Warcamp unavailable|failed to|uncaught/i.test(m.text())||m.type()==='error'||/validationerror|shader_error|context_lost/i.test(m.text()))log(m.text().slice(0,500));});
const button=id=>page.locator('[data-camp="'+id+'"]:visible').first();
const click=id=>button(id).click();

const snap=async name=>{
  await page.waitForTimeout(350);
  
  await page.screenshot({path:out+'/'+name+'.jpg',quality:84,timeout:120000});
  console.log(name);
};
try{
  await page.addInitScript(hd=>{
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:navigator.maxTouchPoints?'low':hd?'high':'medium',dynRes:false}));
  },opts.includes('--hd'));
  await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&gpu&nowarm'+(mobile?'':'&notouch')+''+(gl?'&webgl':''),{timeout:180000});
  await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:180000});
  console.log(await page.evaluate(()=>__game.gr.backend));

 await page.evaluate(()=>{const c=__game.camp;c.walker.skip();c.close();c.go('market');c.key('KeyE')});
 await click('market');
 const stall=page.locator('.fish-stall');
 await stall.waitFor();
 const capture=async name=>{
   await page.evaluate(()=>document.fonts.ready);
   await stall.evaluate(el=>el.scrollIntoView({block:'start'}));
   await page.waitForTimeout(350);
   console.log(name,await stall.boundingBox());
   await page.screenshot({path:out+'/'+pass+'-'+name+'.png'});
 };
 await capture('empty');
 await page.evaluate(async()=>{
   const c=__game.camp,h=c.hearth,{riverSpecies}=await import('/src/world/RiverSpecies.ts');
   h.change(d=>{d.crowns=45;return true});
   for(const [index,cm] of [[0,30],[1,45],[2,51],[3,64],[3,64],[4,88],[5,125]])h.catchFish('bank',{species:riverSpecies[index],cm});
   c.open('market',true)
 });
 await capture('stock');
 await click('sellfish:5:125');
 assert.equal(await page.evaluate(()=>__game.camp.hearth.data.crowns),77);
 await click('tackle:rod:1');await click('tackle:pack:1');
 const state=await page.evaluate(()=>__game.camp.hearth.data);
 assert.equal(state.crowns,68);assert.equal(state.tackle.rod,1);assert.equal(state.tackle.bait,1);
 await stall.locator('.gear-shop').evaluate(el=>el.scrollIntoView({block:'center'}));
 await snap(pass+'-gear');
 await page.setViewportSize({width:412,height:860});
 await capture('narrow');
 console.log('overflow',await stall.evaluate(el=>[el.scrollWidth,el.clientWidth]));
 if(errors.length)throw Error(errors.join(' '));
}finally{await page.close()}
}
}
}finally{await browser.close();await server.close()}
