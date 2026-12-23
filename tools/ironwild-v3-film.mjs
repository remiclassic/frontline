import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['./node_modules/.phase8-tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
const errors=[],dir='tmp/ironwild/v3/';
fs.mkdirSync(dir,{recursive:true});
try{
const page=await browser.newPage();
page.on('pageerror',e=>{console.log(e.stack.slice(0,400));errors.push(e.message)});
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,170))});
await page.goto('http://127.0.0.1:5298/ironwild.html?v=3&webgl&compare');
await page.waitForFunction(()=>window.fieldStudy,null,{timeout:6000});
await page.selectOption('#view','Quarter');
async function snap(n,id){
 const [b,status]=await page.evaluate(n=>{fieldStudy.seek(n);return [document.querySelector('canvas').toDataURL('image/jpeg',.93).split(',')[1],document.querySelector('#stats').textContent]},n);
 fs.writeFileSync(dir+id+'.jpg',Buffer.from(b,'base64'));return status;
}


for(const name of ['Sword','Movement','Reload']){
 await page.selectOption('#program',name+' study');
 await page.selectOption('#view',name==='Reload'?'Support side':'Quarter');
 const end=+await page.locator('#seek').getAttribute('max');
 for(let f=1;f<=end;f+=2)await snap(f,name+(f-1)/2);
 console.log(name,end);
}
if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
