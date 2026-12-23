// npm run build first. Each run uses a fresh temporary Chrome context.
import {createRequire} from 'node:module';
import {preview} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const browser=await chromium.launch({channel:'chrome',headless:true});
const server=await preview({preview:{host:'127.0.0.1',port:4392}});
try{
const base=server.resolvedUrls.local[0];
const page=await browser.newPage({hasTouch:true,viewport:{width:824,height:420}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.setDefaultTimeout(20000);
await page.goto(base+'play.html?nowarm&touch');
await page.waitForSelector('[data-act=play]:visible');
const rows=[],cdp=await page.context().newCDPSession(page);
await cdp.send('HeapProfiler.enable');
for(let i=0;i<48;i++){
 await page.evaluate(i=>{
  const g=window.__game;
  const cfg={...g.battle,map:i%2?'valley':'oakheart',mode:i%2?'conquest':'siege',vehicles:true,transport:'recovery',teamSize:20,destruction:true,hazards:true};
  g.startMatch(false,false,cfg);
 },i);
 await page.waitForSelector('#deployBtn');await page.locator('#deployBtn').tap();
 await page.evaluate(()=>{const g=window.__game;
  const m=g.match;for(const b of m.dyn.sections.slice(0,10))m.damageSection(b,3);
 },i);
 await page.waitForSelector('#hud.show');
 await page.waitForTimeout(750);
 if(i%4===0){
   await page.locator('.t-pause').tap();await page.locator('[data-act=photo]:visible').first().tap();
   const dl=page.waitForEvent('download');await page.locator('#photoSave').tap();await (await dl).delete();
   await page.locator('#photoBack').tap();await page.locator('[data-act=resume]:visible').tap();await page.waitForSelector('#hud.show');
 }
 const row=await page.evaluate(()=>{
  const g=window.__game,m=g.match,render=g.gr.renderer;
  const read=()=>{const mats=new Set();g.gr.scene.traverse(o=>{if(o.material)mats.add(o.material)});return {geometry:render.info.memory.geometries,materials:mats.size,colliders:g.col.all.length,heapMiB:+(performance.memory.usedJSHeapSize/1048576).toFixed(2)};};
  const before=read(),map=g.mapId,backend=g.gr.backend,jobs=m.tasks.jobs.size,nav=m.nav.pending;
  g.quit();
  if(g.ui.m||g.match||g.ui.highlights.frames.length||g.views||g.pc)throw Error('live match reference');
  return {map,backend,jobs,nav,before,after:read()};
 });
 await cdp.send('HeapProfiler.collectGarbage');
 row.after.retainedMiB=+((await cdp.send('Runtime.getHeapUsage')).usedSize/1048576).toFixed(2);
 rows.push(row);
 require('fs').writeFileSync('docs/phase10b/after/soak.json',JSON.stringify(rows,null,2)+'\n');
}
console.log(rows.length,rows[0],rows.at(-2));
if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();await server.close();}
