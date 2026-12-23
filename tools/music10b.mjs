import {writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const browser=await chromium.launch({channel:'chrome'});
try{
 const p=await browser.newPage();
 await p.route('**/listen',route=>route.fulfill({contentType:'text/html',body:'<title>Score render</title>'}));
 await p.goto('http://localhost:5173/listen');
 const {samples,measurements}=await p.evaluate(async()=>{
   const {WoodlandScore}=await import('/src/audio/WoodlandScore.ts');
   const cues=['menu','atlas','deploy','field','active','win','loss','quiet'];
   const rate=24000,len=8*rate;
   const ctx=new OfflineAudioContext(1,len*cues.length,rate);
   const score=new WoodlandScore(ctx,ctx.destination);
   if (!await score.ready) throw Error('Could not decode the orchestra');
   score.update(cues[0]);
   for(let i=1;i<160*cues.length;i++)ctx.suspend(i/20).then(()=>{
     score.update(cues[Math.floor(i/160)]);
     ctx.resume();
   });
   const buffer=await ctx.startRendering(), data=buffer.getChannelData(0);
   const measurements=cues.map((cue,i)=>{
     const part=data.subarray((i+.25)*len,(i+1)*len);
     return {cue,rms:Math.sqrt(part.reduce((a,x)=>a+x*x,0)/part.length),peak:part.reduce((a,x)=>Math.max(a,Math.abs(x)),0)};
   });
   const shorts=Int16Array.from(data,v=>Math.round(v*32767)),bytes=new Uint8Array(shorts.buffer);
   let s='';
   for(let i=0;i<bytes.length;i+=4096)s+=String.fromCharCode(...bytes.subarray(i,i+4096));
   return {samples:btoa(s),measurements};
 });
 console.table(measurements);
 if(measurements.some(r=>!Number.isFinite(r.peak)||r.peak>=1||(r.cue==='quiet'?r.rms>.0001:r.rms<.001)))throw Error('signal check');
 const data=Buffer.from(samples,'base64'),h=Buffer.alloc(44);
 h.write('RIFF');h.writeUInt32LE(data.length+36,4);h.write('WAVEfmt ',8);
 h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(24000,24);h.writeUInt32LE(48000,28);
 h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(data.length,40);
 writeFileSync('docs/phase10b/score.wav',Buffer.concat([h,data]));
 writeFileSync('docs/phase10b/score.json',JSON.stringify(measurements,null,2));
}finally{await browser.close()}
