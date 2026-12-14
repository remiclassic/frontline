// Capture the local game and its live DOM panels at a fixed simulation step.
// Requires Playwright Core, Chrome and FFmpeg. No saves are read from the user's browser.
import {chromium} from 'playwright-core';
import {createServer} from 'vite';
import {mkdirSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

const check=process.argv.includes('--preview');
const fps=24,skip=check?6:1;
const out='docs/warcamp/housing';
mkdirSync(out,{recursive:true});
const server=await createServer({
  cacheDir:'node_modules/.vite-golden-fox-movie',
  server:{host:'127.0.0.1',port:5488,strictPort:true,hmr:false,watch:null},
});
let browser,encoder;
try{
  await server.listen();
  browser=await chromium.launch({channel:'chrome',headless:true});
  const context=await browser.newContext({viewport:{width:1280,height:720}});
  const page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  page.on('pageerror',e=>console.error(e.message));
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    localStorage.setItem('frontline.settings.v1',JSON.stringify({
      quality:'medium',dynRes:false,thirdPerson:true,fov:68,chaseDistance:3.55,hints:false
    }));
  });
  await page.goto(server.resolvedUrls.local[0]+'play.html?debug&nowarm&notouch');
  await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:90000});
  console.log(await page.evaluate(fps=>{
    const g=__game,c=g.camp,w=c.walker,home=c.residence,view=home.view;
    const act=action=>c.act(action);
    const tick=g.frame.bind(g);
    // Chrome continues compositing DOM and WebGPU while we supply frame times.
    g.frame=()=>{};
    c.close();c.arriving=false;c.tracking='';c.hidden=true;
    c.alpine.set(17.65,'clear',true);
    const stage=(x,z,yaw,pitch,first=false)=>{
      w.teleport(x,z,yaw);w.pitch=pitch;w.poseFirst(first);
      c.mx=c.my=0;
      w.tick(0,0,0,0,0,false,false);
    };
    stage(-61.4,39.92,0,.213);
    const render=g.gr.render.bind(g.gr);
    let dining=0;
    g.gr.render=(...args)=>{
      if(dining){
        // A second camera watches supper from the adjoining aisle.
        const camera=g.gr.camera,tx=w.x+Math.sign(w.x+61)*1.2;
        camera.position.set(tx+Math.sin(dining)*2.33,6.11,23+Math.cos(dining)*2.33);
        camera.lookAt(tx,5.31,23);
      }
      return render(...args);
    };
    const clamp=u=>Math.min(1,Math.max(0,u));
    const ease=u=>clamp(u)**2*(3-2*clamp(u));
    // Targets along the same public path used by the walking test. Use
    // ordinary stick input so gait, stair height and collision stay active.
    const walk=(x,z,yaw,pitch)=>{
      const dx=(x-w.x)*2.36,dz=(z-w.z)*2.36;
      const gain=Math.min(1,.915/Math.max(.01,Math.hypot(dx,dz)));
      c.mx=(Math.cos(yaw)*dx-Math.sin(yaw)*dz)*gain;
      c.my=(-Math.sin(yaw)*dx-Math.cos(yaw)*dz)*gain;
      w.yaw=yaw;w.pitch=pitch;
    };
    const shot=(t,keys)=>{
      for(let i=1;i<keys.length;i++){
        const [a,x,z,yaw,pitch]=keys[i-1],[b,u,v,r,p]=keys[i];
        if(t<=b||i===keys.length-1){
          const q=clamp((t-a)/(b-a)),s=ease(q);
          walk(x+(u-x)*q,z+(v-z)*q,yaw+(r-yaw)*s,pitch+(p-pitch)*s);
          return;
        }
      }
    };
    const actions=new Map([
      [6,()=>{act('action');if(c.page!=='fox')throw Error('Missed restaurant');}],
      [7.5,()=>{act('fox:invite');act('fox:guest:0');act('fox:food');act('fox:buy:stew');
        if(c.hearth.data.crowns!==5)throw Error('Meal failed');c.hidden=true;}],
      [10,()=>stage(-72,27.13,0,.245,true)],
      [17,()=>{act('action');if(view.open!==201)throw Error('Missed door at '+[w.x,w.y,w.z]);}],
      [20,()=>{act('action');if(c.page!=='apartment')throw Error('Missed bedroom');}],
      [21,()=>act('home:edit:201')],
      [22.5,()=>act('decor:item:chair')],
      [23.5,()=>act('decor:place')],
      [24,()=>act('decor:rotate')],
      [24.5,()=>act('decor:dye:2')],
      [25,()=>{act('decor:confirm');if(home.store.home.rooms[201].items.at(-1).id!=='chair')throw Error('Placement failed');}],
      [25.5,()=>act('decor:finishes')],
      [26,()=>act('decor:wall:2')],
      [26.5,()=>act('decor:floor:1')],
    ]);
    window.stepTour=(frame,skip)=>{
      for(let k=0;k<skip;k++){
        const t=(frame+k)/fps;
        c.mx=c.my=0;
        actions.get(t)?.();
        if(t<6){
          if(t===4)w.poseFirst(true);
          shot(t,[[0,-61.4,39.92,0,.213],[1,-61.4,38.2,0,.168],[4,-62,29.5,0,-.06],
            [5.7,-62.09,24,-.091,-.085],[6,-62.09,24,-.091,-.085]]);
        }
        dining=t>=7.5&&t<10?.37+.37*ease((t-7.5)/2.5):0;
        if(t>=10&&t<20){
          shot(t,[[10,-72,27.13,0,.245],[11.6,-72,21,-.539,.068],[12.5,-70,21,-2.371,.087],
            [13.4,-70,22.2,-Math.PI,.212],[14.65,-70,26.8,-Math.PI,.02],
            [15.5,-68.7,26.8,-Math.PI/2,-.067],[16.75,-65.25,25.6,0,-.055],
            [17.45,-65.25,25.6,0,-.055],[19,-65.25,20.9,0,-.106],[20,-65.25,20.9,.369,-.17]]);
        }
        if(t>=21){view.angle=.29-.67*ease((t-21)/7);view.zoom=.92+.08*ease((t-21)/7);}
        if(k===skip-1)tick(g.last+1000/fps);
        else c.tick(1/fps);
      }
      return [w.x,w.y,w.z].map(n=>n.toFixed(2)).join(' ')+' '+c.page;
    };
    return g.gr.backend;
  },fps));
  encoder=spawn('ffmpeg',['-nostdin','-v','error','-y','-f','image2pipe','-framerate',String(fps/skip),'-vcodec','mjpeg','-i','pipe:0',
    '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,fade=t=out:st=27.55:d=0.45',
    '-c:v','libx264','-colorspace','bt709','-color_range','tv','-crf','24','-maxrate','2700k','-bufsize','4000k',
    '-preset','medium','-movflags','+faststart',out+'/golden-fox.mp4'],
    {stdio:['pipe','ignore','inherit'],windowsHide:true});
  const exit=once(encoder,'close');
  const start=Date.now();
  for(let frame=0;frame<28*fps;frame+=skip){
    const log=await page.evaluate(([frame,skip])=>stepTour(frame,skip),[frame,skip]);
    if(frame%fps===0)console.log(frame/fps,log,(Date.now()-start)/1000);
    const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:93,fromSurface:true,optimizeForSpeed:true});
    if(!encoder.stdin.write(Buffer.from(data,'base64')))await once(encoder.stdin,'drain');
  }
  encoder.stdin.end();
  const [status]=await exit;
  if(status!==0)throw Error('FFmpeg exited '+status);
}finally{
  if(encoder&&!encoder.stdin.writableEnded)encoder.stdin.end();
  await browser?.close();
  await server.close();
}
