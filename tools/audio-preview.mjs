// Render a short, repeatable mix through the game's actual audio graph.
// Local QA only. Requires playwright-core, Chrome and an FFmpeg executable.
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const effects = process.argv.includes('--effects');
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
  const {pcm,levels,seconds} = await page.evaluate(async effects => {
    const {mulberry32} = await import('/src/core/math.ts');
    Math.random = mulberry32(220);
    const {AudioManager} = await import('/src/audio/Audio.ts');
    const {Settings} = await import('/src/core/Settings.ts');
    const {Vehicle} = await import('/src/sim/Vehicle.ts');
    const rate = 32000, seconds = effects ? 42 : 78;
    // Only this isolated page uses the offline clock. Each render quantum is
    // paused for scheduling, when the live mixer would be running.
    window.AudioContext = class extends OfflineAudioContext {
      constructor() { super(2,rate*seconds,rate); }
      get state() { return 'running'; }
    };
    const settings = new Settings();
    if (effects) settings.data.music = settings.data.ambient = 0;
    const audio = new AudioManager(settings);
    audio.init();
    if (!effects && !await audio.score.ready) throw Error('Instrument bank failed to load');
    if (!await audio.footsteps.ready) throw Error('Footstep bank failed to load');
    if (effects && !await audio.vehicles.ready) throw Error('Vehicle bank failed to load');
    const ride = new Vehicle(1,{type:'rover',x:0,z:0,yaw:0,team:0});
    const boots = Object.entries(audio.buf).filter(([key]) => key.startsWith('boot-'));
    if (boots.length !== 60) throw Error('Incomplete footstep bank');
    for (const [key, clip] of boots) {
      const samples = clip.getChannelData(0);
      const rms = Math.sqrt(samples.reduce((s,v)=>s+v*v,0)/samples.length);
      if (!(rms > .06 && rms < .10) || samples[0] !== 0 || samples.at(-1) !== 0)
        throw Error('Check level or cut points for '+key);
    }
    const ctx = audio.ctx, tick = .05;
    const surfaces = ['concrete','dirt','grass','wood','gravel','sand','snow','mud','water'];
    const scenes = effects ? [...surfaces.map((name,i)=>[i*2,name]),[18,'sprint'],[20,'landing'],
      [22,'nearby'],[24,'interface'],[26,'door'],[28,'glass'],[30,'gear'],[32,'engine'],
      [35,'radio'],[37,'battle'],[40,'result']] :
      [[0,'camp'],[14,'night'],[22,'deploy'],[30,'field'],[37,'tension'],
                    [43,'active'],[55,'crisis'],[64,'win'],[77,'quiet']];
    // Keep delayed effects on the same clock as the render.
    let pending = [], now = 0;
    window.setTimeout = (fn,ms) => pending.push({at:now+ms/1000,fn});
    function effectFrame(i, cue) {
      const time = i*tick-32;
      ride.throttle = time>.4 && time<2.2 ? 1 : 0;
      ride.braking = time>=2.2;
      ride.speed = Math.max(0,Math.min(21,(time-.4)*13,21-(time-2.2)*31.2));
      audio.update(tick,cue==='engine' ? {ride,surface:'stone'} : undefined,false);
      if (i<360 && i%5===2) audio.step(false,false,cue);
      if (cue==='sprint' && i%4===1) audio.step(true,false,'grass');
      if (i===405 || i===428) audio.land();
      if (cue==='nearby' && i%6===0) audio.stepAt((i-460)*.21,0,-2,'gravel');
      if (i===484) audio.uiHover();
      if (i===491) audio.uiClick();
      if (i===501) audio.capture(true);
      if (i===524) audio.door(1,1,-1);
      if (i===564) audio.glass(-2,0,-1);
      if (i===600) audio.reload(1.8);
      if (i===703) audio.radio(42);
      if (i===741 || i===746 || i===750) audio.shot(i%3,0,0,0,true);
      if (i===757) audio.whiz(-1,1,0);
      if (i===764) audio.explosion(14,0,15,true);
      if (i===802) audio.matchEnd(true);
    }
    function frame(index) {
      const t = index*tick, cue = scenes.findLast(([start])=>t>=start)[1];
      now=t;
      const due=pending.filter(e=>e.at<=t);
      pending=pending.filter(e=>e.at>t);
      for (const e of due) e.fn();
      if (effects) return effectFrame(index,cue);
      const walking = t<14, battle = t>=22 && t<64;
      audio.night = cue === 'night';
      audio.setListener(walking ? -Math.min(8,t) : battle ? 0 : -8,1.5,walking ? Math.max(2,14-t*1.6) : 2,0);
      audio.setWind(walking ? .18 : .31);
      audio.update(tick,undefined,battle,cue);
      if (index > 10 && index < 170 && !(index%10))
        audio.step(false,false,index<50 ? 'concrete' : index<100 ? 'dirt' : 'grass');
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
    return {pcm:btoa(raw),levels,seconds};
  },effects);
  console.table(levels);
  if (levels.some(({peak,rms})=>!Number.isFinite(peak) || peak>=1 || rms<.0001))
    throw Error('Clipped or empty mix');
  mkdirSync('docs/audio',{recursive:true});
  execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar','32000','-ac','2','-i','-',
    '-af','afade=t=out:st='+(seconds-1)+':d=1','-b:a','160k',effects?'docs/audio/Footsteps-and-Effects.mp3':'docs/audio/Warcamp-to-Battle.mp3'],{input:Buffer.from(pcm,'base64')});
} finally {
  await browser?.close();
  await server.close();
}
