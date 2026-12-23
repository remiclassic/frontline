// Film the production Warcamp characters with two controlled lights and a
// fixed lens. Use --preview to inspect a few poses without encoding a reel.
import {createServer} from 'vite';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const preview=process.argv.includes('--preview');
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const work='node_modules/.warcamp-reel',out='docs/animation/dec14';
mkdirSync(work,{recursive:true});
const server=await createServer({
  configFile:false,cacheDir:'node_modules/.vite-war-reel',
  server:{host:'127.0.0.1',port:5293,watch:null,hmr:false},
  optimizeDeps:{entries:['motion.html']},
  plugins:[{
    name:'reel',
    configureServer(dev){
      dev.middlewares.use('/studio.html',(_req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end('<!doctype html><script type="module" src="/stage.ts"></script>');
      });
    },
    resolveId(id){if(id==='/stage.ts')return id;},
    load(id){
      if(id==='/stage.ts')return `
        import * as T from 'three/webgpu';
        import {CampRig} from '/src/warcamp/CampActor';
        import {SOCIAL_EMOTES} from '/src/warcamp/Emotes';
        import {rowan} from '/src/warcamp/Rowan';
        import {Soldier} from '/src/sim/Soldier';
        import {characterLabel} from '/src/render/creatures/Species';
        window.stage={T,CampRig,SOCIAL_EMOTES,rowan,Soldier,characterLabel};
      `;
    }
  }]
});
let browser;
try{
  await server.listen();
  browser=await chromium.launch({channel:'chrome'});
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error(e.message));
  await page.goto(server.resolvedUrls.local[0]+'studio.html');
  await page.waitForFunction(()=>!!window.stage);
  await page.evaluate(async()=>{
    const {T,CampRig,SOCIAL_EMOTES,rowan,Soldier,characterLabel}=window.stage;
    const renderer=new T.WebGPURenderer({forceWebGL:true,antialias:true,alpha:true});
    await renderer.init();
    const width=1280,height=720;
    renderer.setSize(width,height);
    renderer.toneMapping=T.ACESFilmicToneMapping;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,width/height,.1,15);
    const key=new T.DirectionalLight(0xffeac9,3.2),rim=new T.DirectionalLight(0xffca84,3.6);
    key.position.set(2,3.8,-3.45);rim.position.set(-1,2.3,3.82);
    scene.add(key,rim,new T.HemisphereLight(0xe7f4ff,0xe1bd9c,1.85));
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const c=canvas.getContext('2d');
    const background=c.createRadialGradient(640,334,43,640,330,739);
    background.addColorStop(0,'#344346');background.addColorStop(1,'#0d1520');
    const ground=()=>0;
    const labels=new Map(SOCIAL_EMOTES.map(e=>[e.id,e]));
    let cast=[],index;
    window.sceneShot=(pair,n)=>{
      for(const actor of cast){actor.rig.root.removeFromParent();actor.rig.dispose();}
      index=n;
      // Leave headroom for the stag's antlers and the raised fingers.
      const distance=pair.some(([id])=>id==='stag')?5.92:pair.some(([id])=>id==='rowan')?5.12:4.89;
      camera.position.set(0,1.46,-distance);
      camera.lookAt(0,.202*distance,0);
      cast=pair.map(([id,action],i)=>{
        const name=id==='rowan'?'Rowan':characterLabel(id).name;
        const s=new Soldier(i+1,name,0,id==='rowan'?'support':characterLabel(id).cls);
        s.state='alive';s.lastHurtT=s.lastShotT=-99;
        const rig=new CampRig(s,null,false,true,id==='rowan'?rowan:undefined);
        rig.quiet=true;
        s.yaw=action==='point'?1.02:action==='taunt'||action==='approval'?-.8:i?-.14:.14;
        s.pos.x=(i?-.236:.236)*distance;
        rig.root.position.copy(s.pos);rig.root.rotation.y=s.yaw;
        scene.add(rig.root);
        const info=labels.get(action);
        return {rig,s,name,action,duration:Math.min(3.53,info.duration),label:info.label};
      });
      for(let i=-45;i<0;i++)window.advance(i/60);
    };
    window.advance=t=>{
      const dt=1/60;
      for(const {rig,s,action,duration} of cast){
        const playing=t>=0&&t<duration;
        const pose={dt,t:8+t,move:0,lie:0,crouch:0,prone:0,kick:0,reviving:false,ground};
        s.gait.begin(s);s.gait.finish(s,dt);
        rig.update(s,pose);
        rig.relax(s,pose.t,dt,0,playing?action:'idle',false,false,ground,Math.max(0,t));
      }
    };
    window.capture=()=>{
      // Three uploads each skeleton once per animation frame. Multiple
      // offline draws in one task need their own frame ids.
      renderer._nodes.nodeFrame.update();
      renderer.render(scene,camera);
      for(const {rig} of cast)for(const {mesh} of rig.joints.paws){
        const palette=mesh.skeleton.boneMatrices,world=mesh.matrixWorld.elements;
        for(let i=12;i<=14;i++)if(Math.abs(palette[i]-world[i])>.0001)throw Error('Stale wrist palette');
      }
      c.fillStyle=background;c.fillRect(0,0,width,height);
      c.fillStyle='#927147';c.fillRect(48,71,1184,1);c.fillRect(48,646,1184,1);
      c.textAlign='left';c.font='bold 28px Georgia';c.fillStyle='#ffdc9b';
      c.fillText('FRONTLINE',48,49);
      c.textAlign='right';c.font='600 18px Segoe UI';c.fillStyle='#e7d9bb';
      c.fillText('Warcamp     /     0'+(index+1),1232,47);
      cast.forEach(({name,label},i)=>{
        const x=i?938:342;
        c.save();
        c.translate(x,609);c.scale(1,.19);
        const shadow=c.createRadialGradient(0,0,0,0,0,164);
        shadow.addColorStop(0,'#030914ec');shadow.addColorStop(1,'#03091400');
        c.fillStyle=shadow;c.fillRect(-164,-164,328,328);
        c.restore();
        c.textAlign='center';c.fillStyle='#f8e9cf';c.font='bold 25px Georgia';
        c.fillText(name+'   ·   '+label,x,690);
      });
      c.drawImage(renderer.domElement,0,0);
      return canvas.toDataURL('image/jpeg',.95).split(',')[1];
    };
  });
  const shots=[
    [['fox','wave'],['rabbit','salute']],
    [['badger','shrug'],['otter','laugh']],
    [['stag','point'],['owl','facepalm']],
    [['squirrel','cheer'],['beaver','approval']],
    [['fox','celebrate'],['rabbit','taunt']],
    [['badger','dance'],['owl','stretch']],
    [['stag','clap'],['squirrel','bow']],
    [['otter','signal'],['rowan','salute']],
  ];
  let frame=0;
  for(const [i,pair] of shots.entries()){
    await page.evaluate(([pair,i])=>window.sceneShot(pair,i),[pair,i]);
    const frames=i===5?124:96;
    for(let n=0;n<frames;n+=16){
      const chunk=await page.evaluate(({n,frames,preview})=>{
        const result=[];
        for(let f=n;f<Math.min(n+16,frames);f++){
          window.advance(f/30);window.advance((f+.5)/30);
          if(!preview||[13,31,47].includes(f))result.push(window.capture());
        }
        return result;
      },{n,frames,preview});
      for(const jpeg of chunk)writeFileSync(work+'/'+String(frame++).padStart(4,'0')+'.jpg',Buffer.from(jpeg,'base64'));
    }
    console.log(pair,frame);
  }
  if(!preview){
    mkdirSync(out,{recursive:true});
    execFileSync('ffmpeg',['-v','error','-nostdin','-y','-framerate','30','-i',work+'/%04d.jpg',
      '-frames:v',String(frame),'-pix_fmt','yuv420p','-c:v','libx264','-crf','17','-movflags','+faststart',out+'/performances.mp4']);
  }
}finally{await browser?.close();await server.close();}
