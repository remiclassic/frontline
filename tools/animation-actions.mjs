// Paired, fixed-step in-game interaction replays. Run without arguments for
// the working copy. Pass a label and frozen development URL for the baseline.
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createServer} from 'vite';
import {sequence} from './sequence.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const [label='after',url]=process.argv.slice(2);
if(!/^[a-z0-9-]+$/i.test(label))throw Error('Invalid label');
const dir='docs/animation/actions/';
mkdirSync(dir,{recursive:true});
const server=url?null:await createServer({cacheDir:'node_modules/.vite-motion',server:{host:'127.0.0.1',port:5296,hmr:false,watch:null}});
await server?.listen();
const base=url||server.resolvedUrls.local[0];
const width=416,height=234,report={},views={};
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage({viewport:{width,height}});
  page.setDefaultTimeout(180000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('frontline.battle.v1',JSON.stringify({seed:93})));
  for(const third of [false,true]){
    for(const group of ['swim','ride=sidecar']){
      await page.goto(base+'review.html?scene=play&map=valley&webgl&step&quality=medium&nowarm&size=6&frames=2&'+group);
      await page.waitForFunction(()=>document.querySelector('canvas + img')?.naturalWidth>0);
      for(const shot of group==='swim'?['swim','switch','vault','carry','aid','ladder']:['sidecar']){
        const out=await page.evaluate(({shot,third})=>{
          const g=window.review.game,m=g.match,p=m.player,pc=g.pc,input=g.input,cam=g.gr.camera;
          const c=g.gr.canvas,h=(x,z)=>m.terrain.heightAt(x,z),frames=[],flags={},events=[];
          const turn=(yaw=0,pitch=-.1)=>{p.yaw=pc.yaw=yaw;pc.pitch=pitch;};
          const pos=(x,z,y=h(x,z))=>p.pos.set(x,y,z);
          const stand=()=>{
            pos(-115,-75);turn();pc.velX=pc.velY=pc.velZ=0;
            pc.onGround=true;pc.switchT=0;pc.ladder=null;
            p.swimming=p.climbing=p.vaulting=p.airborne=false;
          };
          if(shot!=='swim'&&shot!=='sidecar')stand();
          pc.thirdPerson=third;
          input.keys.clear();
          const view=m.teams[p.team].find(s=>s!==p);
          let yaw=1.28,dist=3.6,up=1.42,pitch=-.16,fov=41,focus=p.pos;
          const press=key=>input.pressed.add(key);
          const count=key=>flags[key]=(flags[key]??0)+1;
          for(const ev of ['switch','vault','drag','dragEnd','enterVehicle','exitVehicle','revive']){
            m.ev.on(ev,e=>{if(!e?.s||e.s===p)events.push(ev);});
          }
          const sample=(n,keys=[],capture=true)=>{
            input.keys.clear();
            for(const key of keys)input.keys.add(key);
            for(let i=0;i<n;i++){
              g.fixedCam=third?{
                x:focus.x+Math.sin(yaw)*dist,y:focus.y+up,z:focus.z+Math.cos(yaw)*dist,
                yaw,pitch,fov
              }:null;
              g.gr.renderer._nodes?.nodeFrame?.update?.();
              g.frame(g.last+40);
              if(!capture||i%2)continue;
              if(p.vaulting)count('vault');
              if(p.climbing)count('climb');
              if(p.swimming)count('swim');
              if(p.dragging)count(p.carrying?'carry':'drag');
              if(p.vehicle)count('seat');
              if(pc.using)count('treatment');
              if(pc.switchT>0)count('switch');
              if(shot==='aid'&&view.state==='alive')count('recovery');
              if(third&&shot==='aid'&&n===40&&i===20){
                // Verify that the patient is resting on the ground while being treated.
                const patient=g.views.soldiers.find(q=>q.s===view),pt=view.pos.clone();
                patient.root.updateMatrixWorld(true);
                let min=Infinity;
                patient.rig.root.traverseVisible(o=>{
                  const pos=o.geometry?.attributes?.position;
                  if(!pos)return;
                  for(let j=0;j<pos.count;j++){
                    pt.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld);
                    min=Math.min(min,pt.y-h(pt.x,pt.z));
                  }
                });
                flags.patientClearanceMm=Math.round(min*1000);
                flags.patientRootMm=Math.round((patient.root.position.y-h(patient.root.position.x,patient.root.position.z))*1000);
              }
              if(g.vm.root.visible)count('first');
              if(g.views.soldiers.find(q=>q.s===p)?.root.visible)count('body');
              frames.push(c.toDataURL('image/webp',.88));
            }
          };
          if(shot==='swim'){
            turn(0,-.13);up=2.06;dist=3.05;pitch=-.28;yaw=1.76;
            sample(10,[],false);sample(28,['KeyW']);sample(12,['KeyA']);sample(8);
          }else if(shot==='switch'){
            yaw=2.54;dist=2.54;up=1.48;pitch=-.1;
            sample(10,[],false);sample(6);
            press('Digit2');sample(16);press('Digit1');sample(18);
          }else if(shot==='vault'){
            m.placeSandbag(p,p.pos.x,p.pos.z-1.32,0);
            yaw=1.24;dist=4.6;up=1.8;pitch=-.18;
            sample(8,[],false);sample(6);
            press('Space');sample(22,['KeyW']);sample(12);
            m.removeSandbag(m.sandbags.find(b=>b.owner===p));
          }else if(shot==='carry'||shot==='aid'){
            if(shot==='aid'){p.cls='medic';p.equip();turn(0,-.51);}
            if(view.vehicle)m.exitVehicle(view);
            if(!view.spawnCount)m.spawn(view,'hq');
            view.pos.copy(p.pos);view.pos.z-=1.26;view.pos.y=h(view.pos.x,view.pos.z);
            view.state='down';view.downT=45;view.hp=0;view.reviveProg=0;
            view.reviver=null;view.ai.thinkT=999;
            yaw=shot==='carry'?2.39:1.03;dist=4.6;up=2.01;pitch=shot==='carry'?-.19:-.26;
            sample(14,[],false);sample(4);
            if(shot==='carry'){
              if(!m.startDrag(p,view))throw Error('Could not pick up patient');
              sample(14,['KeyW']);press('KeyE');sample(24,['KeyW']);sample(8);
              m.dropCasualty(p);
            }else{
              sample(40,['KeyF']);sample(16);
            }
          }else if(shot==='ladder'){
            const ladder=m.dyn.ladders.find(q=>q.y1-q.y0>4)??m.dyn.ladders[0];
            if(!ladder)throw Error('Missing ladder');
            const a=ladder.yaw;
            pos(ladder.x+.36*Math.sin(a),ladder.z+.36*Math.cos(a),ladder.y0);
            turn(a,.34);yaw=a+.62;dist=3.5;up=1.56;pitch=-.16;
            sample(6,[],false);sample(24,['KeyW']);sample(6);sample(16,['KeyS']);
          }else{
            const v=p.vehicle;
            if(v?.variant!=='sidecar')throw Error('Review sidecar unavailable');
            v.pos.set(-115,h(-115,-75),-75);v.yaw=0;v.speed=0;
            focus=v.pos;turn();m.exitVehicle(p);
            dist=5.15;up=2.1;pitch=-.2;yaw=-2.17;
            pc.cockpit=!third;
            sample(10,[],false);sample(6);
            if(!m.enterVehicle(p,v))throw Error('Cannot enter sidecar');
            sample(10);sample(18,['KeyW','KeyA']);sample(12,['Space']);
            m.exitVehicle(p);sample(12);
          }
          return {frames,flags,events};
        },{shot,third});
        if(errors.length)throw Error(errors.join('\n'));
        const required={swim:['swim'],switch:['switch'],vault:['vault'],carry:['carry','drag'],
          aid:['recovery','treatment'],ladder:['climb'],sidecar:['seat']}[shot];
        for(const state of [...required,third?'body':'first']){
          if(!out.flags[state])throw Error(shot+' failed to exercise '+state);
        }
        report[shot]??={};
        report[shot][third?'exterior':'first']={samples:out.frames.length,flags:out.flags,events:out.events};
        console.log(label,shot,third?'exterior':'first',out.flags);
        if(!third){views[shot]=out.frames;continue;}
        const frames=await page.evaluate(async ({width,height,a,b})=>{
          const c=document.createElement('canvas');
          c.width=2*width;c.height=height;
          const ctx=c.getContext('2d'),frames=[];
          for(let j=0;j<a.length;j++){
            for(const [i,url] of [a[j],b[j]].entries()){
              const image=new Image();image.src=url;await image.decode();
              ctx.drawImage(image,width*i,0,width,height);
            }
            frames.push(c.toDataURL('image/webp',.82));
          }
          return frames;
        },{width,height,a:views[shot],b:out.frames});
        sequence(dir+label+'-'+shot+'.webp',frames,width*2,height,80);
        for(const i of [2,Math.floor(frames.length*.43),Math.floor(frames.length*.68),frames.length-1]){
          writeFileSync('node_modules/action-'+label+'-'+shot+i+'.webp',Buffer.from(frames[i].split(',')[1],'base64'));
        }
        writeFileSync(dir+label+'.json',JSON.stringify(report,null,2)+'\n');
      }
    }
  }
}finally{await browser.close();await server?.close();}
