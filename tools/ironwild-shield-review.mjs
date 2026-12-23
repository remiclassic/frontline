import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['./node_modules/.phase8-tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
const errors=[],dir='tmp/ironwild/v4/';
fs.mkdirSync(dir,{recursive:true});
try{
const page=await browser.newPage();
page.on('pageerror',e=>{console.log(e.stack.slice(0,400));errors.push(e.message)});
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,170))});
await page.goto('http://127.0.0.1:5298/ironwild.html?v=4&webgl');
await page.waitForFunction(()=>window.shieldStudy,null,{timeout:6000});
await page.selectOption('#view','Quarter');
async function snap(n,id){
 const [b,status]=await page.evaluate(n=>{shieldStudy.go(n);return [document.querySelector('canvas').toDataURL('image/jpeg',.93).split(',')[1],document.querySelector('#stats').textContent]},n);
 fs.writeFileSync(dir+id+'.jpg',Buffer.from(b,'base64'));return status;
}



for(const [name,start,end,view] of [['Combo',1,192,'Quarter'],['Finish',88,161,'Side']]){
 await page.selectOption('#view',view);
 if(name==='Finish')await page.check('#dummy');
 for(let n=start;n<=end;n++)await snap(n,name+(n-start));
 console.log(name,await page.evaluate(()=>shieldStudy.actors.map(a=>a.hits)));
}
if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
