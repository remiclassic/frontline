import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['./node_modules/.phase8-tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
const errors=[],dir='tmp/ironwild/v2/';
fs.mkdirSync(dir,{recursive:true});
try{
const page=await browser.newPage();
page.on('pageerror',e=>{console.log(e.stack.slice(0,400));errors.push(e.message)});
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,170))});
await page.route('**/@vite/client',r=>r.continue());
await page.goto(new URL('/ironwild.html?v=2&webgl',process.argv[2]??'http://127.0.0.1:5298').href);
await page.waitForFunction(()=>window.fieldStudy,null,{timeout:6000});
await page.selectOption('#view','Quarter');
async function snap(n,id){
 const [b,status]=await page.evaluate(n=>{fieldStudy.seek(n);return [document.querySelector('canvas').toDataURL('image/jpeg',.93).split(',')[1],document.querySelector('#stats').textContent]},n);
 fs.writeFileSync(dir+id+'.jpg',Buffer.from(b,'base64'));return status;
}

if(process.argv.includes('--bench')){
const rows=await page.evaluate(()=>{
 const {V2Rig,rigs}=fieldStudy;fieldStudy.seek(1);
 const rows=[],keys=new Set();
 for(const count of [1,8,32,64,100]){
  for(const source of ['Production','V2']){
   const batch=Array.from({length:count},()=>new V2Rig({...rigs[0].o,source,shot:null}));
   const times=[];
   for(let n=0;n<140;n++){
    const start=performance.now();
    for(const actor of batch)actor.step(n+40,keys);
    if(n>=20)times.push(performance.now()-start);
   }
   times.sort((a,b)=>a-b);
   rows.push({count,source,mean:times.reduce((a,b)=>a+b)/times.length,p95:times[113]});
   for(const actor of batch)actor.dispose();
  }
 }
 return rows;
});
console.log(rows);fs.writeFileSync('docs/ironwild/v2/bench.json',JSON.stringify(rows,null,2));
}else{
for(const i of [0,1,2,3,4,5]){
 if(i===5)await page.check('#compare');
 await page.selectOption('#program',{index:i===5?1:i});
 await page.selectOption('#view',['Quarter','Quarter','Side','Quarter','Quarter','Quarter'][i]);
 const end=Number(await page.locator('#seek').getAttribute('max'));
 for(let n=1;n<=end;n+=2)await snap(n,'ABCDEF'[i]+(n-1)/2);
 console.log(i,end);
}
}
if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
