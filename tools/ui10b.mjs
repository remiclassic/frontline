import {writeFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const tag=process.argv[2]||'after',base='http://localhost:'+(tag.startsWith('before')?5193:5173)+'/';
const touch=tag.endsWith('touch');
if(!/^[a-z0-9-]+$/.test(tag))throw Error('Bad tag');
const out='docs/ui10b/'+tag+'/';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
try{
const initial=touch?{width:844,height:390}:{width:1366,height:768};
const page=await browser.newPage({viewport:initial,hasTouch:touch,isMobile:touch});
page.on('pageerror',e=>console.log(e.message.slice(0,140)));
await page.addInitScript(()=>localStorage.setItem('frontline.battle.v1',JSON.stringify({minutes:3,seed:93})));

const act=a=>page.locator('[data-act="'+a+'"]:visible').first().click({timeout:10000});
const shot=async name=>{await page.waitForTimeout(350);await page.screenshot({path:out+name+'.jpg',quality:92})};
const compare=async name=>{
  await shot(name);
  for(const [width,height] of [[844,390],[667,320]]) {
    await page.setViewportSize({width,height});
    await shot(name+width);
  }
  await page.setViewportSize(initial);
};
await page.goto(base+'play.html?nowarm&webgl');
await page.waitForSelector('#menu.show');await compare('menu');
await act('ops');await act('realm');await act('realm-new');await shot('atlas');
for(const [width,height] of [[844,390],[667,320],[390,844]]){
 await page.setViewportSize({width,height});await shot('atlas'+width);
 console.log(width,await page.locator('.atlas button').evaluateAll(list=>{
 const rects=list.map(b=>b.getBoundingClientRect());
 return [list.length,rects.some((a,i)=>rects.some((b,j)=>i!==j&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)),list.some(b=>b.scrollWidth>b.clientWidth+1)];
 }));
}
await page.setViewportSize(initial);
await act('realm-go');await page.waitForSelector('#deploy.show');await compare('deployment');
await page.locator('#cmdBtn').click();await compare('command');
await page.reload();await act('battle');
await compare('custom');
if(await page.locator('.fleet img').count()){
 await page.locator('.fleet img').first().scrollIntoViewIfNeeded();await shot('fleet-menu');
}
}finally{await browser.close()}
