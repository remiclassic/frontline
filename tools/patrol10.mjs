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

await page.goto(base+'review.html?scene=battle&map=valley&view=-230,6,18,1.3,-.2&clean&quality=high&nowarm&size=20&webgl');
await page.waitForFunction(()=>window.review?.game?.match);
await page.waitForTimeout(2700);
for(let i=0;i<3;i++){
 console.log(await page.evaluate(i=>{
 const g=window.review.game,m=g.match;
 const living=m.soldiers.filter(s=>s.state==='alive'&&!s.vehicle&&s.spawnCount);
 const score=v=>living.reduce((t,s)=>t+Math.max(0,25-Math.hypot(v.pos.x-s.pos.x,v.pos.z-s.pos.z)),0);
 const v=m.vehicles.filter(v=>v.alive&&v.spec.move==='ground').sort((a,b)=>score(b)-score(a))[0];
 if(!v||!living.length)throw Error('No active group');
 const a=[.6,2.1,-1.1][i],distance=[11,10,15][i];
 const x=v.pos.x+Math.sin(a)*distance,z=v.pos.z+Math.cos(a)*distance;
 g.fixedCam={x,y:g.terrain.heightAt(x,z)+[3.1,2.4,5][i],z,yaw:a,pitch:[-.14,-.1,-.24][i]};
 return [v.spec.name,living.length,g.fixedCam,m.time];
 },i));
 await page.waitForTimeout(220);await page.screenshot({path:out+'convoy'+i+'.jpg',quality:94});
}
}finally{await browser.close()}
