// Render a short, repeatable mix through the game's actual audio graph.
// Local QA only. Requires playwright-core, Chrome and an FFmpeg executable.
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const server = await createServer({server:{host:'127.0.0.1',port:5268,watch:null,hmr:false},logLevel:'error'});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({channel:'chrome'});
  const page = await browser.newPage();
  page.on('pageerror',e => console.error(e.message));
  page.on('console',m => { if (m.type()==='warning' || m.type()==='error') console.error(m.text().slice(0,250)); });
  await page.route('**/listen',r => r.fulfill({contentType:'text/html',body:'<title>Audio preview</title>'}));
  await page.goto(server.resolvedUrls.local[0]+'listen');
  const {pcm,levels} = await page.evaluate(async () => {
    const {mulberry32} = await import('/src/core/math.ts');
    Math.random = mulberry32(220);
    const {AudioManager} = await import('/src/audio/Audio.ts');
    const {Settings} = await import('/src/core/Settings.ts');
    const rate = 32000, seconds = 78;
    // Only this isolated page uses the offline clock. Each render quantum is
    // paused for scheduling, when the live mixer would be running.
    window.AudioContext = class extends OfflineAudioContext {
      constructor() { super(2,rate*seconds,rate); }
      get state() { return 'running'; }
    };
    const audio = new AudioManager(new Settings());
    audio.init();
    if (!await audio.score.ready) throw Error('Instrument bank failed to load');
    const ctx = audio.ctx, tick = .05;
    const scenes = [[0,'camp'],[14,'night'],[22,'deploy'],[30,'field'],[37,'tension'],
                    [43,'active'],[55,'crisis'],[64,'win'],[77,'quiet']];
    function frame(index) {
      const t = index*tick, cue = scenes.findLast(([start])=>t>=start)[1];
      const walking = t<14, battle = t>=22 && t<64;
      audio.night = cue === 'night';
      audio.setListener(walking ? -Math.min(8,t) : battle ? 0 : -8,1.5,walking ? Math.max(2,14-t*1.6) : 2,0);
      audio.setWind(walking ? .18 : .31);
      audio.update(tick,false,0,battle,cue);
      if (index > 10 && index < 170 && !(index%10))
        audio.step(false,false,index<50 ? 'concrete' : index<100 ? 'gravel' : 'grass');
      if (t === 22) audio.uiClick();
      if (t === 30) audio.deploy();
      if (t>31 && t<36 && index%9===0) audio.step(false,false,'grass');
      if (t>38 && t<42 && index%6===0) audio.step(true,false,'gravel');
      if (t === 37 || t === 48 || t === 55) audio.explosion(t===55 ? 32 : -72,0,-46,true);
      if ([864,868,871,915,918,1000,1003,1131,1134,1137,1198,1201].includes(index))
        audio.shot(index%3, index%2 ? -38 : 26,1,-24,false);
      if (t === 59) audio.whiz(2,1,1);
      if (t === 64) audio.matchEnd(true);
    }
    frame(0);
    const updates = [];
    for (let i = 1; i < seconds/tick; i++) updates.push(ctx.suspend(i*tick).then(()=>{
      try { frame(i); } finally { ctx.resume(); }
    }));
    const [mix] = await Promise.all([ctx.startRendering(),...updates]);
    const data = new Int16Array(mix.length*2);
    const levels = scenes.map(([start,cue],i)=>{
      const stop = scenes[i+1]?.[0] ?? seconds;
      let energy = 0, peak = 0;
      for (let c = 0; c < 2; c++) {
        const channel = mix.getChannelData(c);
        for (let j=start*rate; j<stop*rate; j++) {
          const v = channel[j];
          peak = Math.max(peak,Math.abs(v));
          energy += v*v;
          data[j*2+c] = Math.round(32767*v);
        }
      }
      return {start,cue,peak,rms:Math.sqrt(energy/((stop-start)*rate*2))};
    });
    const bytes = new Uint8Array(data.buffer);
    let raw = '';
    for (let i=0; i<bytes.length; i+=8192) raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return {pcm:btoa(raw),levels};
  });
  console.table(levels);
  if (levels.some(({peak,rms})=>!Number.isFinite(peak) || peak>=1 || rms<.0001))
    throw Error('Clipped or empty mix');
  mkdirSync('docs/audio',{recursive:true});
  execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar','32000','-ac','2','-i','-',
    '-af','afade=t=out:st=76:d=2','-b:a','160k','docs/audio/Warcamp-to-Battle.mp3'],{input:Buffer.from(pcm,'base64')});
} finally {
  await browser?.close();
  await server.close();
}
