import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const b=await chromium.launch({channel:'chrome'});
try{
 const page=await b.newPage();
 await page.goto('http://localhost:'+(process.env.FL_PORT||5173)+'/docs/phase10b/gallery.html');
 const result=await page.evaluate(async()=>{
   const errors=[],audio=document.querySelector('audio');
   if(audio.readyState===0)await new Promise((resolve,reject)=>{
     audio.onloadedmetadata=resolve;
     audio.onerror=()=>reject(Error('Cannot load score'));
     audio.load();
   });
   for(let i=0;i<entries.length;i++){
     show(i);
     for(const img of document.images){
       try{await img.decode()}catch{errors.push(img.src);continue}
       const canvas=document.createElement('canvas');
       canvas.width=32;canvas.height=24;
       const c=canvas.getContext('2d');
       c.drawImage(img,0,0,32,24);
       const pixels=c.getImageData(0,0,32,24).data.filter((_,i)=>i%4===1);
       if(Math.max(...pixels)-Math.min(...pixels)<14)errors.push(img.src);
     }
   }
   return {pairs:entries.length,audio:document.querySelector('audio').duration,errors};
 });
 console.log(result);
 if(result.errors.length||result.audio!==64)process.exitCode=1;
}finally{await b.close()}
