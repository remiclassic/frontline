// Record a real rabbit patrol and the default forward input at headquarters.
// Usage: node tools/warcamp-walk.mjs before path/to/starting-source
//        node tools/warcamp-walk.mjs after .
import {createServer} from 'vite';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const [pass,root='.']=process.argv.slice(2);
if(!['before','after'].includes(pass))throw Error('Expected before or after');
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const temp=resolve('node_modules/.walk-review'),out=resolve('docs/animation/warcamp');
mkdirSync(temp,{recursive:true});
const server=await createServer({root:resolve(root),configFile:false,publicDir:resolve('public'),logLevel:'error',
  cacheDir:resolve(temp,'cache-'+pass),optimizeDeps:{entries:['play.html']},
  server:{host:'127.0.0.1',port:5311,watch:null,hmr:false,fs:{allow:[process.cwd(),resolve(root)]}}});
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-y',...args],{stdio:'inherit'});
// Compare only steady travel, excluding acceleration and the final stop.
function summarize(capture){
  return JSON.parse(readFileSync(resolve(temp,capture+'.json'),'utf8')).map((frames,i)=>{
    const steady=frames.slice(50,200);
    let hip=0,foot=0,slip=0,pairs=0;
    for(let n=1;n<steady.length;n++){
      const a=steady[n],b=steady[n-1];
      hip=Math.max(hip,Math.abs(a[2]-b[2]));
      for(let j=0;j<2;j++){
        const x=10+3*j;
        foot=Math.max(foot,Math.abs(a[x+1]-b[x+1]));
        if(a[4+j]&&b[4+j]){
          pairs++;
          slip=Math.max(slip,Math.hypot(a[x]-b[x],a[x+1]-b[x+1],a[x+2]-b[x+2]));
        }
      }
    }
    const mm=n=>+(n*1000).toFixed(3);
    return {actor:i?'Clover':'Fern',speedMps:+steady[0][0].toFixed(3),maxVerticalHipStepMm:mm(hip),
      maxVerticalBootStepMm:mm(foot),maxPlantedDriftMm:mm(slip),pairs};
  });
}
let browser;
try{
  await server.listen();
  browser=await chromium.launch({channel:'chrome',headless:true});
  const page=await browser.newPage({viewport:{width:640,height:540}});
  page.on('pageerror',e=>console.error(e.message));
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',thirdPerson:true,dynRes:false}));
    let seed=771;
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  });
  await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&webgl&nowarm');
  await page.waitForFunction(()=>!!window.__game?.bootMs,null,{timeout:75000});
  const rows=[];
  for(const patrol of [true,false]){
    const result=await page.evaluate(async patrol=>{
      const {gr,camp}=window.__game,w=camp.walker,cam=gr.camera;
      await gr.renderer.setAnimationLoop(null);
      w.skip();w.poseFirst(false);
      const fern=camp.residents.crowd.find(q=>q.stops[0][0]===-3.31);
      if(patrol){
        fern.x=-3.31;fern.z=15;fern.k=1;fern.speed=0;fern.yaw=0;fern.actor.emote('idle');
        cam.position.set(-1,2,15);
      }else{
        w.appearance('medic');w.teleport(0,22,0);w.tick(0,0,0,0,0,false,false);
      }
      const actor=patrol?fern.actor:w.actor,rig=actor.rig,s=actor.soldier;
      if(rig.character!=='rabbit')throw Error('Expected a rabbit');
      const frames=[],stats=[],dt=1/60;
      for(let i=0;i<240;i++){
        if(!patrol)w.tick(dt,0,i<203?1:0,0,0,false,false);
        camp.residents.tick(dt,w);
        camp.crowdBatch?.sync();
        const p=s.pos;
        if(patrol){
          cam.position.set(p.x+2.75,p.y+1.13,p.z-1.22);
          cam.lookAt(p.x,p.y+.91,p.z-.06);
        }else{
          cam.position.set(p.x+1.72,p.y+1.47,p.z+2.44);
          cam.lookAt(p.x,p.y+.91,p.z-.12);
        }
        cam.fov=39;cam.updateProjectionMatrix();
        rig.root.updateWorldMatrix(true,true);
        stats.push([s.gait.speed,s.walkPhase,rig.hips.position.y,rig.hips.position.x,
          ...rig.support.map(q=>Number(q.planted)),...rig.hand.map(h=>h.z),...rig.ears.map(e=>e.rotation.x),
          ...rig.boot.flatMap(b=>b.localToWorld(p.clone().set(0,0,-.05)).toArray())]);
        if(i%2)continue;
        gr.renderer._nodes?.nodeFrame?.update?.();
        gr.render();
        frames.push(gr.renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1]);
      }
      return {frames,stats};
    },patrol);
    let n=patrol?0:120;
    for(const frame of result.frames)writeFileSync(resolve(temp,pass+'-'+String(n++).padStart(3,'0')+'.jpg'),Buffer.from(frame,'base64'));
    rows.push(result.stats);
    console.log(patrol?'Patrol':'Forward',result.stats[120].slice(0,6));
  }
  writeFileSync(resolve(temp,pass+'.json'),JSON.stringify(rows));
}finally{await browser?.close();await server.close();}
if(pass==='after'&&existsSync(resolve(temp,'before-000.jpg'))){
  mkdirSync(out,{recursive:true});
  const stats={simulationHz:60,firstTick:50,lastTick:199,before:summarize('before'),after:summarize('after')};
  writeFileSync(resolve(out,'rabbit-walk.json'),JSON.stringify(stats,null,2)+'\n');
  const font=process.platform==='win32'?"fontfile='C\\:/Windows/Fonts/segoeuib.ttf'":"font=Sans";
  const label=(str,x,y,color,enable='1')=>'drawtext='+font+":text='"+str+"':x="+x+":y="+y+":fontcolor=0x"+color+":fontsize=19:enable='"+enable+"'";
  ff('-framerate','30','-i',resolve(temp,'before-%03d.jpg'),'-framerate','30','-i',resolve(temp,'after-%03d.jpg'),
    '-filter_complex',['hstack,pad=1280:636:0:48:color=0x112425',label('BEFORE',22,12,'f2d39e'),label('AFTER',662,12,'98efc9'),
      label('Fern     /     Resident patrol',22,600,'faf2df','lt(n,120)'),label('Clover     /     Forward and stop',22,600,'faf2df','gte(n,120)'),
      label('WARCAMP',1150,600,'bfd6ce')].join(','),'-frames:v','240','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart',resolve(out,'rabbit-walk.mp4'));
}
