// Run with "node tools/motion-review.mjs before path/to/source/copy" and then
// "node tools/motion-review.mjs after .". Keep src, review.html and
// public/portraits together and make the original dependencies available.
import {createServer} from 'vite';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const [pass,root='.',tag='motion']=process.argv.slice(2);
if(!/^[a-z0-9-]+$/i.test(tag))throw Error('Invalid capture directory');
if(!['before','after'].includes(pass)) throw Error('Expected before or after');
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const out=resolve('docs/animation/'+tag), temp=resolve('node_modules/.'+tag+'-review');
for(const dir of [out,temp])mkdirSync(dir,{recursive:true});
const vite=await createServer({root:resolve(root),configFile:false,publicDir:resolve('public'),
  server:{host:'127.0.0.1',port:5246,hmr:false,fs:{allow:[process.cwd(),resolve(root)]}}});
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-nostdin','-y',...args],{stdio:'inherit'});
let browser;
try{
  await vite.listen();
  browser=await chromium.launch({channel:'chrome',headless:true});
  const page=await browser.newPage({viewport:{width:720,height:450}});
  page.on('pageerror',e=>console.error(e.message));
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.battle.v1',JSON.stringify({seed:93}));
    let n=93;
    Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  });
  await page.goto(vite.resolvedUrls.local[0]+'review.html?scene=play&map=valley&third&step&size=6&quality=medium&nowarm&hud&frames=2&webgl');
  await page.waitForFunction(()=>document.querySelector('canvas + img')?.naturalWidth>0,null,{timeout:180000});
  const report=[];
  let frame=0;
  for(const shot of ['corner','actions','first']){
    const {images,...data}=await page.evaluate(shot=>{
      const g=window.review.game,m=g.match,p=m.player,pc=g.pc,inp=g.input,c=document.querySelector('canvas');
      const images=[],prev=[null,null],slip=[],states=[];
      let ungrounded=0,longest=0;
      p.pos.set(-115,m.terrain.heightAt(-115,-75),-75);
      pc.yaw=p.yaw=0;pc.pitch=-.04;pc.velX=pc.velY=pc.velZ=0;pc.onGround=true;
      pc.thirdPerson=shot!=='first';
      p.slot.ammo=p.slot.def.mag-3;p.reloadT=0;
      for(let i=-15;i<120;i++){
        inp.keys.clear();inp.buttons[2]=false;
        if(i>=0&&shot==='corner'){
          if(i<36||i>=48&&i<68){inp.keys.add('KeyW');inp.keys.add('ShiftLeft');}
          if(i>=14&&i<36)pc.yaw+=.052;
          if(i>=48&&i<68)inp.keys.add('KeyD');
          if(i>=72&&i<90)inp.keys.add('KeyA');
          if(i>=92&&i<112)pc.yaw-=.084;
        }else if(i>=0){
          if(i<20){inp.buttons[2]=true;inp.keys.add('KeyD');}
          if(i===21)inp.pressed.add('KeyR');
          if(i>=22&&i<64)inp.keys.add('KeyW');
          if(i>=64&&i<83)inp.keys.add('KeyS');
          if(i===91)inp.pressed.add('Space');
        }
        const a=shot==='corner'?1.65:-1.92;
        g.fixedCam=shot==='first'?null:{x:p.pos.x+Math.sin(a)*3.35,y:p.pos.y+1.3+(p.airborne?-.12:0),
          z:p.pos.z+Math.cos(a)*3.35,yaw:a,pitch:-.095,fov:42};
        g.gr.renderer._nodes?.nodeFrame?.update?.();
        g.frame(g.last+1000/30);
        if(i<0)continue;
        const view=g.views.soldiers.find(v=>v.s===p),rig=view.rig;
        if(shot!=='first'&&view.root.visible&&rig?.root.visible){
          if(!p.airborne&&p.gait.speed<=2.4&&!rig.support.some(q=>q.planted))ungrounded++;
          else ungrounded=0;
          longest=Math.max(longest,ungrounded);
          rig.support.forEach((q,j)=>{
            const pt=rig.boot[j].localToWorld(p.pos.clone().set(0,0,-.05));
            if(q.planted&&prev[j])slip.push(pt.distanceTo(prev[j])*1000);
            prev[j]=q.planted?pt:null;
          });
        }
        if(i%10===0)states.push([i,p.gait.mode,+p.gait.speed.toFixed(2),+pc.ads.toFixed(2),+p.reloadT.toFixed(2)]);
        images.push(c.toDataURL('image/jpeg',.94).split(',')[1]);
      }
      return {shot,states,images,pairs:slip.length,maxSlipMm:slip.length?+Math.max(...slip).toFixed(4):null,
        maxLowSpeedUnsupportedMs:shot==='first'?null:Math.round(1000*longest/30)};
    },shot);
    for(const img of images)writeFileSync(resolve(temp,pass+'-'+String(frame++).padStart(4,'0')+'.jpg'),Buffer.from(img,'base64'));
    report.push(data);console.log(shot,data.pairs,data.maxSlipMm,data.maxLowSpeedUnsupportedMs);
  }
  writeFileSync(resolve(out,pass+'.json'),JSON.stringify(report,null,2)+'\n');
  ff('-framerate','30','-i',resolve(temp,pass+'-%04d.jpg'),'-frames:v',String(frame),'-pix_fmt','yuv420p','-c:v','libx264','-crf','15',resolve(temp,pass+'.mp4'));
}finally{
  await browser?.close();await vite.close();
}
if(pass==='after'&&existsSync(resolve(temp,'before.mp4'))){
  const font=process.platform==='win32'?"fontfile='C\\:/Windows/Fonts/segoeuib.ttf'":'font=Sans';
  const title=(text,x,y,color,size,enable='1')=>'drawtext='+font+":text='"+text+"':x="+x+':y='+y+':fontcolor=0x'+color+':fontsize='+size+":enable='"+enable+"'";
  ff('-i',resolve(temp,'before.mp4'),'-i',resolve(temp,'after.mp4'),'-filter_complex',[
    'hstack=shortest=1,pad=1440:570:0:60:color=0x102326',
    title('BEFORE',26,17,'eac490',22),title('AFTER',746,17,'94e2bd',22),
    ...['Sprint, brake and pivot','Aim, reload in motion and jump','First-person view'].map((s,i)=>
      title(s,26,526,'faf1de',21,'between(n,'+i*120+','+(i*120+119)+')')),
    title('FRONTLINE     /     30 FPS',1178,527,'bcd0cc',18)
  ].join(','),'-an','-c:v','libx264','-crf','17','-movflags','+faststart',resolve(out,'comparison.mp4'));
}
