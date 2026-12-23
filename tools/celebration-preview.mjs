// node tools/celebration-preview.mjs — requires playwright-core, Chrome and FFmpeg.
// One performance per species, with a nearby listener for the final two.
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const server=await createServer({server:{host:'127.0.0.1',port:5270,watch:null,hmr:false},logLevel:'error'});
let browser;
try {
  await server.listen();
  browser=await chromium.launch({channel:'chrome'});
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error(e.message));
  await page.route('**/listen',r=>r.fulfill({contentType:'text/html',body:'<title>Celebrations</title>'}));
  await page.goto(server.resolvedUrls.local[0]+'listen');
  const {pcm,rate,seconds,levels,gain}=await page.evaluate(async()=>{
    const {mulberry32}=await import('/src/core/math.ts');
    Math.random=mulberry32(220);
    const {AudioManager}=await import('/src/audio/Audio.ts');
    const {Settings}=await import('/src/core/Settings.ts');
    const {signature}=await import('/src/core/Celebrations.ts');
    const {SOCIAL_EMOTES}=await import('/src/warcamp/Emotes.ts');
    const order=['fox-flourish','badger-drum','rabbit-heart','otter-ripple',
      'stag-call','owl-peek','squirrel-shuffle','beaver-stack'];
    // Five 128-sample render quanta per frame. Pause the offline clock at
    // each frame boundary so the game does the timing, panning and mixing.
    const rate=48000,fps=75,dt=1/fps;
    const events=[],scenes=[];
    let start=15;
    for(const [i,id] of order.entries()){
      const move=signature(id);
      if(!move)throw Error('Unknown celebration '+id);
      scenes.push({start,cue:move.label});
      events.push({id,start,duration:move.duration,level:1,voice:i+1});
      if(id==='squirrel-shuffle'||id==='beaver-stack'){
        const left=id==='squirrel-shuffle',response=SOCIAL_EMOTES.find(e=>e.id===(left?'clap':'cheer'));
        events.push({id:response.id,start:start+(left?60:81),duration:response.duration,
          origin:{x:left?-2.6:2.6,y:0,z:-1.5},level:.75,voice:101+i});
      }
      start+=Math.ceil(move.duration*fps)+12;
    }
    const seconds=Math.ceil(start/fps+.65);
    window.AudioContext=class extends OfflineAudioContext {
      constructor(){super(2,rate*seconds,rate);}
      get state(){return 'running';}
    };
    const settings=new Settings();
    settings.data.ambient=settings.data.music=0;
    const audio=new AudioManager(settings);
    audio.init();
    if(!await audio.celebrations.ready)throw Error('Celebration bank failed to load');
    audio.setListener(0,1.55,0,0);
    const ctx=audio.ctx,updates=[];
    for(let i=1;i<seconds*fps;i++){
      updates.push(ctx.suspend(i/fps).then(()=>{
        try {
          for(const event of events){
            const age=(i-event.start)/fps;
            if(age>0&&age<=event.duration)
              audio.celebration(event.id,age,dt,event.origin,event.level,event.voice);
          }
        } finally {ctx.resume();}
      }));
    }
    const [mix]=await Promise.all([ctx.startRendering(),...updates]);
    const channels=[mix.getChannelData(0),mix.getChannelData(1)];
    const levels=scenes.map(({start,cue},i)=>{
      const a=start*(rate/fps),b=scenes[i+1]?scenes[i+1].start*(rate/fps):mix.length;
      let peak=0;
      const [left,right]=channels.map(channel=>{
        let energy=0;
        for(let j=a;j<b;j++){
          const v=channel[j];
          peak=Math.max(peak,Math.abs(v));
          energy+=v*v;
        }
        return Math.sqrt(energy/(b-a));
      });
      if(!Number.isFinite(peak)||peak>=1||Math.max(left,right)<.0001)throw Error('Invalid mix for '+cue);
      return {cue,start:+(start/fps).toFixed(2),peak,left,right};
    });
    // Apply one gain across the entire audition to preserve contrasts and
    // the distance of the crowd. Leave two dB of headroom for MP3 encoding.
    const gain=10**(-2/20)/Math.max(...levels.map(row=>row.peak));
    const data=new Int16Array(mix.length*2);
    for(const [c,channel] of channels.entries())
      for(let j=0;j<mix.length;j++)data[2*j+c]=Math.round(channel[j]*gain*32767);
    const bytes=new Uint8Array(data.buffer);
    let raw='';
    for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return {pcm:btoa(raw),rate,seconds,levels,gain};
  });
  console.table(levels);
  console.log(seconds+' s, audition gain '+(20*Math.log10(gain)).toFixed(1)+' dB');
  mkdirSync('docs/audio',{recursive:true});
  execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar',String(rate),'-ac','2','-i','-',
    '-af','afade=t=out:st='+(seconds-.45)+':d=0.45','-b:a','192k','docs/audio/Celebrations.mp3'],
    {input:Buffer.from(pcm,'base64')});
} finally {
  await browser?.close();
  await server.close();
}
