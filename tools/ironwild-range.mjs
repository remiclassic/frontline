import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['./node_modules/.phase8-tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
const errors=[],dir='tmp/ironwild/range/';
fs.mkdirSync(dir,{recursive:true});
try{
const page=await browser.newPage();
page.on('pageerror',e=>errors.push(e.message));
await page.goto(new URL('/ironwild.html?webgl&weapon=rifle',process.argv[2]??'http://127.0.0.1:5298').href);
await page.waitForFunction(()=>window.study,null,{timeout:10000});
for(const id of ['rifle','pistol','bow','smr','carbine','dmr','lmg','pdw']){
 await page.getByLabel('Weapon',{exact:true}).selectOption(id);
 const film=['rifle','pistol','bow'].includes(id);
 for(let i=0;i<(film?135:1);i++){
 const n=film?i*2+2:70;
 const [b,status,vertices]=await page.evaluate(([n,i])=>{
  study.seek(n,'Ironwild',1.16+.32*Math.sin(i/39));
  return [document.querySelector('canvas').toDataURL('image/jpeg',.96).split(',')[1],document.querySelector('output').textContent,study.rig.gun.geometry.attributes.position.count];
 },[n,i]);
 if(n===70)console.log(id,status,vertices);
 fs.writeFileSync(dir+id+i+'.jpg',Buffer.from(b,'base64'));
 }
}
if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
