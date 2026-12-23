import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['./tmp/iwdeps','./node_modules/.phase8-tools',process.cwd()]}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
const errors=[],dir='docs/ironwild/v10/';
fs.mkdirSync(dir,{recursive:true});
try{
const page=await browser.newPage();
page.on('pageerror',e=>{console.log(e.stack.slice(0,400));errors.push(e.message)});
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,170))});

await page.setViewportSize({width:1152,height:940});


await page.routeWebSocket('**/*',()=>{});

await page.goto('http://127.0.0.1:5298/ironwild.html?arsenal&cast=rabbit&weapon=maul&action=execution&view=side&manual&rate=1')
await page.waitForFunction(()=>document.querySelector('#readout')?.textContent.startsWith('Advance'))
await page.keyboard.down('w')
await page.waitForFunction(()=>!document.querySelector('#finish').disabled)
await page.keyboard.up('w')
await page.keyboard.press('j')
await page.waitForFunction(()=>document.querySelector('#readout').textContent.includes('Settled'))
await page.keyboard.press('r')
await page.waitForFunction(()=>document.querySelector('#readout').textContent.startsWith('Advance'))
await page.uncheck('#manual')
await page.click('#hit')
console.log(await page.locator('#readout').innerText())
const sheet=await page.evaluate(()=>{
 const c=document.createElement('canvas');c.width=1440;c.height=8*145;const ctx=c.getContext('2d');
 const w=document.querySelector('#weapon'),v=document.querySelector('#view'),timeline=document.querySelector('#timeline');
 const change=o=>o.dispatchEvent(new Event('change'));
 const stage=document.querySelector('#stage')
 for(const [j,opt] of Array.from(w.options).entries()){
  w.value=opt.value;change(w);
  document.querySelector('#hit').click();
  const hit=+timeline.value;
  for(const [i,[angle,delta]] of [['angle',-12],['side',-4],['side',0],['contact',0],['opposite',0],['side',10]].entries()){
   v.value=angle;change(v);
   timeline.value=hit+delta;timeline.dispatchEvent(new Event('input'));
   ctx.drawImage(stage,0,0,stage.width,stage.height,240*i,145*j,240,135);
   ctx.fillStyle='white';ctx.fillText(opt.value+' '+timeline.value,240*i+3,145*j+12);
  }
 }
 return c.toDataURL('image/jpeg',.95).split(',')[1]
})
fs.writeFileSync('docs/ironwild/v10/approach.jpg',Buffer.from(sheet,'base64'))
if(errors.length)throw Error(errors.join(' '))
}finally{await browser.close()}
