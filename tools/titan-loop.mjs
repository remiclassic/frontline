import { chromium } from 'playwright-core';
import {preview} from 'vite';
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const folder='node_modules/.final-loop';
mkdirSync(folder,{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:5680}});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try {
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.setDefaultTimeout(120000);
 page.on('pageerror',e=>console.log(e.message));
 await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',autoQuality:false,dynRes:false})));
 await page.goto(server.resolvedUrls.local[0]+'play.html?colossus&webgl&nowarm&notouch');
 await page.locator('[data-act=iron-play]').click();
 await page.waitForFunction(()=>window.__game.state==='deploy');
 await page.evaluate(async()=>{
   const g=window.__game;
   await g.gr.renderer.setAnimationLoop(null);
   const u=g.match.colossus.units[0],rig=g.ironView.rigs[0],c=g.gr.camera;
   g.gr.renderer.setPixelRatio(1);
   g.gr.renderer.setSize(1280,720,false);
   u.state='Advancing';
   const {x,y,z}=u.pos, arms=u.palms.map(p=>p.clone());
   window.pose=i=>{
     const t=i*Math.PI/96, lift=(1-Math.cos(t))*.5;
     c.position.set(x+91+4*Math.sin(t),y+10+10*lift,z+12+12*Math.sin(t));
     c.fov=41-3*lift;c.updateProjectionMatrix();
     c.lookAt(x+10,y+19+lift,z+19);
     u.deck.y=y+34+1.2*Math.sin(t*2);
     u.look.set(x+68,y+17+14*Math.sin(t),z+7+26*Math.sin(t-.6));
     for(let j=0;j<2;j++){
       const p=u.palms[j].copy(arms[j]);
       p.y+=2+lift*(j?6:9);p.x+=5+lift*8;p.z+=Math.sin(t*2)*2;
     }
     rig.time=t*2/.98-1/24;
     rig.update(1/24);
     if(i<0)return;
     g.gr.update(0,0,false);
     g.gr.render();
     return document.getElementById('game').toDataURL('image/jpeg',.96).split(',')[1];
   };
   for(let i=-72;i<0;i++)window.pose(i);
 });
 for(let i=-3;i<192;i++){
   const jpeg=await page.evaluate(i=>window.pose(i),Math.max(0,i));
   if(i<0)continue;
   writeFileSync(folder+'/'+i+'.jpg',Buffer.from(jpeg,'base64'));
   if(i%32===0)console.log(i);
 }
 execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','24','-i',folder+'/%d.jpg','-frames:v','192','-an','-c:v','libx264','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart',folder+'/titan.mp4']);
}finally{await browser.close();await server.close()}
