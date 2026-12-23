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
await page.goto('http://127.0.0.1:5298/ironwild.html?v=2&webgl');
await page.waitForFunction(()=>window.fieldStudy,null,{timeout:6000});
await page.selectOption('#view','Quarter');
async function snap(n,id){
 const [b,status]=await page.evaluate(n=>{fieldStudy.seek(n);return [document.querySelector('canvas').toDataURL('image/jpeg',.93).split(',')[1],document.querySelector('#stats').textContent]},n);
 fs.writeFileSync(dir+id+'.jpg',Buffer.from(b,'base64'));return status;
}

const result=await page.evaluate(()=>{
 fieldStudy.seek(1);
 const {V2Rig,rigs}=fieldStudy,rows=[];
 for(const program of ['walk','jog','run','left aim','crouch walk','left reload']){
 for(const source of ['Production','V2']){
 const r=new V2Rig({...rigs[0].o,program,source,shot:null}),v=r.root.position.clone(),last=[null,null],drift=[],gap=[];
 for(let i=0;i<246;i++){
  r.step(i,new Set());
  if(i<80)continue;
  for(let j=0;j<2;j++){
   const a=r.boot[j].getWorldPosition(v.clone());
   if(r.soles[j]<.028&&last[j])drift.push(1000*a.distanceTo(last[j]));
   last[j]=r.soles[j]<.028?a:null;
   const h=r.spine.localToWorld(r.hand[j].clone());
   gap.push(1000*h.distanceTo(r.paws[j].mesh.getWorldPosition(v)));
  }
 }
 rows.push({program,source,contacts:drift.length,lowSoleMeanMm:drift.reduce((a,b)=>a+b,0)/drift.length,maxWristErrorMm:Math.max(...gap)});
 r.dispose();
 }}
 return rows;
});
console.log(result.map(r=>[r.program,r.source,r.lowSoleMeanMm?.toFixed(2),r.maxWristErrorMm.toFixed(2)]));fs.writeFileSync('docs/ironwild/v2/contact.json',JSON.stringify(result,null,2));
if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
