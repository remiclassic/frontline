import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['./node_modules/.phase8-tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage();
page.on('pageerror',e=>console.log(e.message.slice(0,300)));
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});
await page.goto(new URL('/ironwild.html?webgl',process.argv[2]??'http://127.0.0.1:5298').href);
await page.waitForFunction(()=>window.study,null,{timeout:15000});
async function frame(n,v,yaw,name){
 const [b,s]=await page.evaluate(([n,v,y])=>{study.seek(n,v,y,y!==1.23);return [document.querySelector('canvas').toDataURL('image/jpeg',.94).split(',')[1],document.querySelector('output').textContent]},[n,v,yaw]);
 fs.writeFileSync('tmp/ironwild/'+name+'.jpg',Buffer.from(b,'base64'));return s;
}
const dir='docs/ironwild/';
for(const path of [dir,'tmp/ironwild'])fs.mkdirSync(path,{recursive:true});
const results=await page.evaluate(()=>{
 const {Fighter,MeleeRig}=study,rows=[];
 for(const count of [1,8,32,64,100]){
  const actors=Array.from({length:count},()=>{const f=new Fighter(0,0,'sabre','kite');return [f,new MeleeRig(f,'medic')]});
  for(let n=0;n<100;n++){
   for(const [f] of actors)f.advance(1/60,{attack:n===20?'slash':undefined},[]);
   for(const [f,r] of actors){r.tick(f,1/60,n/60);r.root.updateMatrixWorld(true)}
  }
  for(const [f,r] of actors)r.dispose();
  for(const ironwild of [false,true]){
   const batch=Array.from({length:count},()=>{const f=new Fighter(0,0,'sabre','kite'),r=new MeleeRig(f,'medic');r.pose.ironwild=ironwild;return [f,r]});
   const samples=[];
   for(let n=0;n<160;n++){
    for(const [f] of batch)f.advance(1/60,{attack:n%60===20?'slash':undefined},[]);
    const start=performance.now();
    for(const [f,r] of batch){r.tick(f,1/60,n/60);r.root.updateMatrixWorld(true)}
    if(n>=20)samples.push(performance.now()-start);
   }
   samples.sort((a,b)=>a-b);
   rows.push({count,ironwild,mean:samples.reduce((a,b)=>a+b)/samples.length,p95:samples[133]});
   for(const [f,r] of batch)r.dispose();
  }
 }
 return {rows,library:study.motionClips};
});
fs.writeFileSync(dir+'study.json',JSON.stringify(results,null,2));
const log={};
for(const v of ['Original','Ironwild','Orbit']){
 log[v]=[];
 for(let i=0;i<105;i++){
  const s=await frame(i*2+1,v==='Orbit'?'Ironwild':v,v==='Orbit'?i*Math.PI*2/105:1.23,v+i);
  log[v].push(s);
 }
 console.log(v,log[v].filter((_,i)=>i%20===0));
 fs.writeFileSync(dir+'frames.json',JSON.stringify(log,null,2));
}

}finally{await browser.close()}

