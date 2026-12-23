import {writeFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const tag=process.argv[2]||'after',base='http://localhost:'+(tag==='before'?5193:5173)+'/';
const out='docs/phase10/'+tag+'/';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1366,height:768}});
page.on('pageerror',e=>console.log(e.message.slice(0,140)));
await page.addInitScript(()=>localStorage.setItem('frontline.battle.v1',JSON.stringify({minutes:3,seed:93})));

await page.goto(base+'review.html?scene=play&map=valley&clean&quality=high&webgl&nowarm');
await page.waitForFunction(()=>window.review?.game?.match);
const setup=await page.evaluate(()=>{
 const g=window.review.game;
 const b=g.match.dyn.sections.find(b=>b.gable&&b.gable.w>=10&&b.gable.h>1.6);
 if(!b)throw Error('No pitched roof bay found');
 const c=Math.cos(b.yaw),s=Math.sin(b.yaw);
 g.fixedCam={x:b.x+s*11+c*3,y:b.gable.y+5,z:b.z+c*11-s*3,yaw:b.yaw+.26,pitch:-.46};
 return [b.id,b.x,b.z];
});
for(const stage of [0,2,3]){
 const state=await page.evaluate(([id,stage])=>{
   const g=window.review.game,m=g.match,b=m.dyn.sections[id];
   if(stage)m.damageSection(b,stage-b.stage);
   return [b.stage,!!b.col,!!b.gable.col];
 },[setup[0],stage]);
 if(state[0]!==stage||state[1]!==state[2]||state[1]!== (stage!==3))throw Error('Incorrect roof transition');
 console.log(state);
 await page.waitForTimeout(550);
 await page.screenshot({path:out+'roof'+stage+'.jpg',quality:92});
}
}finally{await browser.close()}
