import {writeFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const tag=process.argv[2]||'after',base='http://localhost:'+(tag==='before'?5193:Number(process.env.FL_PORT||5173))+'/';
const out='docs/phase10b/'+tag+'/';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1366,height:768}});
page.on('pageerror',e=>console.log(e.message.slice(0,140)));
await page.addInitScript(()=>localStorage.setItem('frontline.battle.v1',JSON.stringify({minutes:3,seed:93})));

const tap=async a=>page.locator('[data-act="'+a+'"]:visible').first().click({timeout:18000});
const errors=[],rows=[];
page.on('pageerror',e=>errors.push(e.message));
await page.goto(base+'play.html?nowarm&webgl&touch');
await tap('ops');await tap('realm');await tap('realm-new');
for(let k=0;k<4;k++){
 await tap('realm-go');await page.locator('#deployBtn').click();
 await page.waitForSelector('#hud.show');
 const result=await page.evaluate(()=>{
   const g=window.__game,m=g.match;
   for(let i=0;i<48000&&!m.over;i++){
     m.update(.05);
     if(i%10===0)g.ui.highlights.record(m);
   }
   if(!m.over)throw Error('Round or persistence failed');
   return {map:g.mapId,duration:m.time,frames:g.ui.highlights.frames.length,winner:m.winner};
 });
 await tap('highlights');if(!await page.evaluate(()=>window.__game.realmSaved))throw Error('unsaved');await page.locator('[aria-label="Replay speed"]').selectOption('4');
 await page.waitForTimeout(400);await tap('close');await tap('realm-return');
 await page.waitForSelector('.atlas');
 const state=await page.evaluate(()=>{
   const g=window.__game;
   if(g.match||g.views||g.ui.highlights.frames.length)throw Error('Round not cleared');
   const r=JSON.parse(localStorage['frontline.realm.1.0']);
   return {turn:r.turn,held:r.held,geometry:g.gr.renderer.info.memory.geometries};
 });
 if(state.turn!==k+2)throw Error('stale turn');
 rows.push({...result,...state});console.log(rows.at(-1));
 writeFileSync(out+'turns.json',JSON.stringify(rows,null,2));
 if(!await page.locator('[data-act=realm-go]').count())break;
 await page.reload();await tap('ops');await tap('realm');
}
if(errors.length)throw Error(errors.join(' '));
}finally{await browser.close()}
