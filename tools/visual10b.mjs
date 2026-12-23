import {writeFileSync,mkdirSync,readFileSync,existsSync} from 'node:fs';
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

const scenes={camp:'camp',village:'village',river:'bridge',mountains:'mountains',patrol:'play&hud',tactical:'play&hud&size=12',battle:'battle&size=20&view=-230,6,18,1.3,-0.2',oakheart:'play&map=oakheart&castle&siege&hud',frostwatch:'play&map=frostwatch&castle&siege&hud',sunstone:'play&map=sunstone&castle&siege&hud',webgl:'camp&webgl',damage:'play&map=oakheart&siege&rubble&webgl&hud'};
const chosen=process.argv.slice(3),rows=[];
for(const [name,scene] of Object.entries(scenes)){
 if(chosen.length&&!chosen.includes(name))continue;
 const started=Date.now();
 const ready=page.waitForEvent('console',m=>m.text().startsWith('ART_REVIEW'));
 await page.goto(base+'review.html?'+(name==='tactical'?'':'clean&')+'quality=high&nowarm&step&frames=14&scene='+scene);
 const row=JSON.parse((await ready).text().slice(11));
 rows.push({name,...row,loadAndStepMs:Date.now()-started});console.log(name,row.backend,row.calls,row.triangles);
 let frame;
 for(let attempt=0;attempt<10;attempt++){
   await page.waitForTimeout(300);
   frame=await page.screenshot({type:'jpeg',quality:92});
   if(frame.length>24000)break;
 }
 if(frame.length<=24000)throw Error('Blank capture '+name);
 writeFileSync(out+name+'.jpg',frame);
}
if(rows.length){
 const file=out+'review.json',prior=chosen.length&&existsSync(file)?JSON.parse(readFileSync(file,'utf8')):[];
 writeFileSync(file,JSON.stringify([...prior.filter(p=>!rows.some(r=>r.name===p.name)),...rows],null,2));
}
const tests=[];
if(!chosen.length||chosen.includes('test')||chosen.includes('gltest'))for(const suffix of chosen.includes('gltest')?['&webgl&touch']:['','&webgl&touch']){
 page.setDefaultTimeout(240000);
 await page.goto(base+'play.html?selftest&nowarm'+suffix);
 const title=await page.locator('#selftest h1').innerText(),description=await page.locator('#selftest p').first().innerText();
 console.log(title,description);
 tests.push({title,description});
 writeFileSync(out+'selftest.json',JSON.stringify(tests,null,2));
 if(!title.includes('39 OF 39 PASSED'))throw Error(title);
}
}finally{await browser.close()}
