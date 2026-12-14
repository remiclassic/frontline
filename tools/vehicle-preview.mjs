// Run with Node, playwright-core, Chrome and FFmpeg. The MP3 uses the game's
// default effects level and master chain, with no post-render normalization.
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const server = await createServer({server:{host:'127.0.0.1',port:5269,watch:null,hmr:false},logLevel:'error'});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({channel:'chrome'});
  const page = await browser.newPage();
  page.on('pageerror', e => console.error(e.message));
  await page.route('**/listen', r => r.fulfill({contentType:'text/html',body:'<title>Vehicle audio</title>'}));
  await page.goto(server.resolvedUrls.local[0]+'listen');
  const {pcm,rate,levels} = await page.evaluate(async () => {
    const {clamp,damp,mulberry32} = await import('/src/core/math.ts');
    Math.random = mulberry32(220);
    const {AudioManager} = await import('/src/audio/Audio.ts');
    const {Settings} = await import('/src/core/Settings.ts');
    const {Vehicle} = await import('/src/sim/Vehicle.ts');
    const rate = 48000, seconds = 42, fps = 25, dt = 1/fps;
    // Each frame spans exactly 15 Web Audio render quanta. The mixer sees
    // the same clock as a running game while we schedule the next frame.
    window.AudioContext = class extends OfflineAudioContext {
      constructor() { super(2,rate*seconds,rate); }
      get state() { return 'running'; }
    };
    const settings = new Settings();
    settings.data.music = settings.data.ambient = 0;
    const audio = new AudioManager(settings);
    audio.init();
    if (!await audio.vehicles.ready) throw Error('Vehicle bank failed to load');
    const ctx = audio.ctx;
    audio.setListener(0,1.6,0,0);

    function vehicle(id,type,variant='standard') {
      const v = new Vehicle(id,{team:0,x:0,z:0,yaw:0,type},variant);
      v.seats[0] = {isPlayer:true,state:'alive'};
      return v;
    }
    const rover = vehicle(1,'rover'), tank = vehicle(2,'tank'), bike = vehicle(3,'rover','sidecar');
    const heli = vehicle(4,'heli'), ferry = vehicle(5,'rover','amphibian'), train = vehicle(6,'rover','train');
    train.railLength = 100;
    // Cut to the bike and ferry already moving, with the starters disengaged.
    bike.speed = 3;
    ferry.speed = 2;
    const passing = vehicle(7,'rover');
    passing.driver.isPlayer = false;
    passing.yaw = -Math.PI/2;
    passing.speed = passing.spec.maxSpeed;
    passing.throttle = 1;

    // Use the same acceleration limits, grip inputs and coasting decay as
    // a drive on level ground, without starting a battle or rendering a map.
    function drive(v,throttle,braking,steer=0) {
      const accel = v.spec.accel*dt, max = v.spec.maxSpeed*(v.afloat ? .45 : 1);
      v.throttle = throttle;
      v.braking = braking;
      v.steer = damp(v.steer,steer,6,dt);
      if (v.railLength) {
        v.speed += clamp(throttle*max-v.speed,-accel,accel);
        v.railDistance += v.speed*dt;
      } else if (braking) v.speed -= clamp(v.speed,-accel*2.4,accel*2.4);
      else if (throttle) v.speed += accel*throttle*(throttle<0 ? .7 : 1);
      else v.speed = damp(v.speed,0,.9,dt);
      v.speed = clamp(v.speed,-max*.4,max);
      v.wheelSpin += v.speed*dt/(v.railLength ? .61 : .5);
    }
    function scene(t) {
      if (t<10) {
        const braking = t>=5 && t<6 || t>=9;
        const throttle = t>=1.2 && t<5 ? 1 : t>=6.4 && t<7.6 ? -1 : 0;
        drive(rover,throttle,braking,t>=4.6 && t<5.6 ? .93 : 0);
        rover.parked = t>=9.48;
        return {ride:rover,cockpit:t>=3.2 && t<4.6,surface:t<6 ? 'stone' : 'dirt'};
      }
      if (t<15) {
        drive(tank,t>=10.4 && t<13.8 ? 1 : 0,t>=13.8,t>12.6 ? -.75 : 0);
        return {ride:tank,surface:'grass'};
      }
      if (t<19) {
        drive(bike,t>=15.32 && t<17.84 ? 1 : 0,t>=18.32,t>17.2 ? .66 : 0);
        return {ride:bike,surface:'dirt'};
      }
      if (t<24) {
        heli.lift = t>=19.8 && t<21.8 ? 1 : 0;
        heli.alt += heli.lift*9*dt;
        heli.rotor += 30*dt;
        drive(heli,t>=20.8 && t<23.6 ? 1 : 0,false,t>22 ? -.5 : 0);
        return {ride:heli};
      }
      if (t<29) {
        ferry.afloat = t>=26;
        drive(ferry,t<25.4 || ferry.afloat ? 1 : 0,false,t>=27.2 ? .68 : 0);
        return {ride:ferry,surface:ferry.afloat ? 'water' : 'sand'};
      }
      if (t<34) {
        drive(train,t<31.6 ? 1 : 0,t>=31.6);
        return {ride:train};
      }
      if (t<40) {
        passing.pos.set((t-37)*passing.speed,0,-4);
        return {nearby:[passing],surfaceAt:()=> 'stone'};
      }
      // The last two seconds let the real gain ramps and reverb decay.
    }
    function frame(t) {
      const current = scene(t);
      if (t===8.52) audio.horn(rover);
      if (t===9.6) audio.vehicleDoor(rover,false);
      audio.setIndoor(current?.cockpit ? .55 : 0);
      audio.update(dt,current,false);
    }
    frame(0);
    const updates = [];
    for (let i=1; i<seconds*fps; i++) updates.push(ctx.suspend(i/fps).then(() => {
      try { frame(i/fps); } finally { ctx.resume(); }
    }));
    const [mix] = await Promise.all([ctx.startRendering(),...updates]);
    const channels = [mix.getChannelData(0),mix.getChannelData(1)];
    const data = new Int16Array(mix.length*2);
    for (const [c,channel] of channels.entries()) {
      for (let i=0; i<channel.length; i++) {
        const x = channel[i];
        if (!Number.isFinite(x) || Math.abs(x)>=1) throw Error('Invalid or clipped audio at '+i/rate+'s');
        data[i*2+c] = Math.round(x*32767);
      }
    }
    function measure(cue,start,end) {
      const a = Math.round(start*rate), b = Math.round(end*rate);
      let peak = 0;
      const [left,right] = channels.map(channel => {
        let energy = 0;
        for (let i=a; i<b; i++) {
          peak = Math.max(peak,Math.abs(channel[i]));
          energy += channel[i]**2;
        }
        return Math.sqrt(energy/(b-a));
      });
      return {cue,start,end,peak,rms:Math.hypot(left,right)/Math.SQRT2,left,right};
    }
    const approach = measure('approach',36.2,36.85), recede = measure('recede',37.2,37.85);
    const tail = measure('silence',41.75,42);
    const levels = [
      measure('idle',.4,1.2),measure('acceleration',1.2,3.2),measure('cockpit',3.2,4.6),
      measure('turn and brake',4.6,6),measure('reverse and coast',6.4,9),
      measure('tracks',10,15),measure('motorcycle',15,19),measure('helicopter',19,24),
      measure('shore',24,26),measure('water',26,29),measure('train',29,34),approach,recede,
    ];
    if (levels.some(s => s.rms<.0005 || s.rms>.3)) throw Error('Unexpected levels '+JSON.stringify(levels));
    if (approach.left<1.2*approach.right || recede.right<1.2*recede.left)
      throw Error('Expected a left-to-right pass '+JSON.stringify([approach,recede]));
    if (tail.rms>.0001 || tail.peak>.001) throw Error('Vehicle sound did not fade '+JSON.stringify(tail));
    const bytes = new Uint8Array(data.buffer);
    let raw = '';
    for (let i=0; i<bytes.length; i+=8192) raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return {pcm:btoa(raw),rate,levels:[...levels,tail]};
  });
  console.table(levels);
  mkdirSync('docs/audio',{recursive:true});
  execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar',String(rate),'-ac','2','-i','-',
    '-b:a','192k','docs/audio/Vehicles.mp3'],{input:Buffer.from(pcm,'base64')});
} finally {
  await browser?.close();
  await server.close();
}
