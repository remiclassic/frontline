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

const act=a=>page.locator('[data-act="'+a+'"]:visible').first().click({timeout:10000});
const shot=async name=>{await page.waitForTimeout(350);await page.screenshot({path:out+name+'.jpg',quality:92})};
await page.goto(base+'play.html?nowarm&webgl');
await page.waitForSelector('#menu.show');await shot('menu');
await act('ops');await act('realm');await act('realm-new');await shot('atlas');
for(const [width,height] of [[844,390],[667,320],[390,844]]){
 await page.setViewportSize({width,height});await shot('atlas'+width);
 console.log(width,await page.locator('.atlas button').evaluateAll(list=>{
 const rects=list.map(b=>b.getBoundingClientRect());
 return [list.length,rects.some((a,i)=>rects.some((b,j)=>i!==j&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)),list.some(b=>b.scrollWidth>b.clientWidth+1)];
 }));
}
await page.setViewportSize({width:1366,height:768});
await act('realm-go');await page.waitForSelector('#deploy.show');await shot('deployment');
await page.locator('#cmdBtn').click();await shot('command');
await page.reload();await act('battle');
if(tag!=='before'){
 await page.locator('.fleet img').first().scrollIntoViewIfNeeded();await shot('fleet-menu');
}
}finally{await browser.close()}
