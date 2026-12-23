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

const scenes={camp:'camp',village:'village',river:'bridge',mountains:'mountains',patrol:'play&hud',battle:'battle&size=20&view=-230,6,18,1.3,-0.2',oakheart:'play&map=oakheart&castle&siege&hud',frostwatch:'play&map=frostwatch&castle&siege&hud',sunstone:'play&map=sunstone&castle&siege&hud',webgl:'camp&webgl',damage:'play&map=oakheart&siege&rubble&webgl&hud'};
const chosen=process.argv.slice(3),rows=[];
for(const [name,scene] of Object.entries(scenes)){
 if(chosen.length&&!chosen.includes(name))continue;
 const started=Date.now();
 const ready=page.waitForEvent('console',m=>m.text().startsWith('ART_REVIEW'));
 await page.goto(base+'review.html?clean&quality=high&nowarm&step&frames=14&scene='+scene);
 const row=JSON.parse((await ready).text().slice(11));
 rows.push({name,...row,loadAndStepMs:Date.now()-started});console.log(name,row.backend,row.calls,row.triangles);
 await page.waitForTimeout(120);await page.screenshot({path:out+name+'.jpg',quality:92});
}
if(rows.length)writeFileSync(out+'review.json',JSON.stringify(rows,null,2));
if(!chosen.length||chosen.includes('test'))for(const suffix of ['','&webgl&touch']){
 await page.goto(base+'play.html?selftest&nowarm'+suffix);
 console.log(await page.locator('#selftest h1').innerText({timeout:90000}),await page.locator('#selftest p').first().innerText());
}
}finally{await browser.close()}
