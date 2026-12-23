// Run against the development server. Fixed input and simulation steps are for pose comparisons only.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { sequence } from './sequence.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const [pass='after',base='http://127.0.0.1:5173/']=process.argv.slice(2);
if(!/^[a-z0-9-]+$/i.test(pass))throw Error('Invalid capture label');
const dir='docs/animation/'+pass+'/';
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
const report=process.env.ANIM_SHOT&&existsSync(dir+'contacts.json')
  ?JSON.parse(readFileSync(dir+'contacts.json','utf8')):{};
try {
  const page=await browser.newPage({viewport:{width:640,height:360}});
  page.setDefaultNavigationTimeout(120000);
  page.on('pageerror',e=>console.error(e.message));
  await page.addInitScript(()=>localStorage.setItem('frontline.battle.v1', JSON.stringify({seed:93})));
  for (const map of ['valley','oakheart','frostwatch','sunstone']){
    if(process.env.ANIM_SHOT==='stairs' && map==='valley')continue;
    if(process.env.ANIM_SHOT && process.env.ANIM_SHOT!=='stairs' && map!=='valley')continue;
    await page.goto(base+'review.html?scene=play&map='+map+'&third&step&size=6&quality=medium&nowarm&hud&frames=2&webgl'+(map==='valley'?'&friends':'&siege'));
    await page.waitForFunction(()=>document.querySelector('canvas + img')?.naturalWidth>0,null,{timeout:180000});
    for(const shot of map==='valley'?['squad','pace','turn','grade','first','movement']:['stairs']){
      if(process.env.ANIM_SHOT && process.env.ANIM_SHOT!==shot)continue;
      const {frames,rows,telemetry}=await page.evaluate(shot=>{
        const g=window.review.game,m=g.match,p=m.player,pc=g.pc,inp=g.input,c=document.querySelector('canvas');
        const frames=[],rows=[],telemetry=[];
        const update=g.views.update;
        let viewMs=0;
        g.views.update=function(...args){
          const t=performance.now(),v=update.apply(this,args);
          viewMs=performance.now()-t;
          return v;
        };
        let prev=[null,null],r=m.dyn.indoor.rooms.find(r=>r.gallery),h=(x,z)=>m.terrain.heightAt(x,z);
        const place=(x,z,yaw,y=h(x,z))=>{
          p.pos.set(x,y,z);pc.yaw=p.yaw=yaw;pc.pitch=-.07;pc.velX=pc.velY=pc.velZ=0;pc.onGround=true;
        };
        const sample=(name,n,keys=[],amount=0,angle=1.28,turn=0)=>{
          inp.keys.clear();for(const key of keys)inp.keys.add(key);
          const start=p.pos.clone(),drift=[],gap=[];let count=0,moving=0;
          for(let i=0;i<n;i++){
            inp.moveY=amount;pc.yaw+=turn;
            const a=typeof angle==='number'?angle:pc.yaw;
            const stairs=shot==='stairs', dist=stairs?1.46:shot==='squad'?5.5:3.45;
            g.fixedCam=shot==='first'?null:{x:p.pos.x+Math.sin(a)*dist,y:p.pos.y+(stairs?1.4:shot==='squad'?2.8:1.27),
              z:p.pos.z+Math.cos(a)*dist,yaw:a,pitch:stairs?-.26:shot==='squad'?-.29:-.095,fov:stairs?81:shot==='squad'?59:41};
            g.gr.renderer._nodes?.nodeFrame?.update?.();
            g.frame(g.last+1000/30);
            const view=g.views.soldiers.find(v=>v.s===p),rig=view.rig;
            // Record actual rig data only during developer capture. Raw targets
            // and rendered sole displacement are deliberately independent.
            const gait=p.gait;
            if(gait && (i===0 || i===Math.floor(n/2) || i===n-1 || gait.contact>=0)){
              const visible=view.root.visible&&rig?.root.visible;
              telemetry.push({name,i,mode:gait.mode,requested:[gait.requestedX,gait.requestedZ],
                velocity:[gait.vx,gait.vy,gait.vz],rate:gait.rate,phase:p.walkPhase%(2*Math.PI),stride:gait.stride,
                position:p.pos.toArray(),collision:{radius:.4,height:p.bodyHeight,floor:m.groundAt(p.pos.x,p.pos.z,p.pos.y),
                  grounded:pc.onGround,planned:[pc.stepX,pc.stepZ],actual:[gait.vx/30,gait.vz/30]},
                weights:[view.moveK,view.crouchK,view.proneK,view.lie,visible?rig.sprintK:null],
                pelvisY:visible?rig.hips.position.y:null,contacts:visible?rig.support.map(q=>({
                  planted:q.planted,world:q.world.toArray(),normal:q.normal.toArray()})):null,
                wristTargets:visible?rig.hand.map(h=>h.toArray()):null,viewsMs:viewMs});
            }
            if(p.speed>.05)moving++;
            if(view.root.visible&&rig?.root.visible){
              count++;
              for(let j=0;j<2;j++){
                const stance=rig.support?rig.support[j].planted:-Math.sin(p.walkPhase+j*Math.PI)>0;
                const point=p.pos.clone().set(0,rig.boot?0:-rig.figure.shin-.032+.05*.23,-.05);
                (rig.boot??rig.legL)[j].localToWorld(point);
                if(stance&&prev[j])drift.push(point.distanceTo(prev[j])*1000);
                if(stance)gap.push(Math.abs(point.y-m.groundAt(point.x,point.z,p.pos.y))*1000);
                prev[j]=stance?point:null;
              }
            }else prev=[null,null];
            if(i%2===0)frames.push(c.toDataURL('image/webp',.86));
          }
          const stats=a=>{
            if(!a.length)return null;
            a.sort((a,b)=>a-b);
            const round=v=>+v.toFixed(3);
            return {n:a.length,mean:round(a.reduce((a,b)=>a+b)/a.length),p95:round(a[Math.ceil(a.length*.95)-1]),max:round(a.at(-1))};
          };
          rows.push({name,n,count,moving,dx:+(p.pos.x-start.x).toFixed(3),dz:+(p.pos.z-start.z).toFixed(3),dy:+(p.pos.y-start.y).toFixed(3),slipMm:stats(drift),gapMm:stats(gap)});
        };
        pc.thirdPerson=shot!=='first';
        if(shot==='squad')sample('squad',48,['KeyW'],0,null);
        if(shot==='pace'||shot==='first'){
          place(-115,-75,0);
          sample('stand',12);sample('walk',42,[],.36);sample('run',30,['KeyW']);
          sample('sprint',32,['KeyW','ShiftLeft']);sample('brake',18);
        }
        if(shot==='turn'){
          place(-115,-75,0);
          sample('reset',12);sample('strafe left',24,['KeyA'],0,2.84);
          sample('strafe right',32,['KeyD'],0,2.84);sample('stop',14,[],0,2.84);
          sample('pivot',32,[],0,2.84,.064);sample('settle',16,[],0,2.84);
        }
        if(shot==='movement'){
          place(-115,-75,0);
          sample('reset',16);sample('diagonal',22,['KeyW','KeyD']);sample('brake',12);
          sample('reverse',20,['KeyS']);sample('brake',12);
          sample('crouch',30,['ControlLeft','KeyW']);
          inp.pressed.add('KeyH');sample('crawl',38,['KeyW']);
          inp.pressed.add('KeyH');sample('rise',18);
          inp.pressed.add('Space');sample('jump and land',32,['KeyW']);sample('settle',20);
        }
        if(shot==='grade'){
          let best=0;
          for(let x=-146;x<-90;x+=2)for(let z=-94;z<-30;z+=2){
            const d=h(x,z-6)-h(x,z);
            if(d<=best||h(x,z)<.3)continue;
            let clear=true;
            for(let i=-1;i<=7;i+=.5)if(m.nav.isBlocked(x,z-i)||m.nav.isBlocked(x+2,z-i)||h(x,z-i)>h(x,z-i-.5)+.02)clear=false;
            if(clear){best=d;place(x,z,0);}
          }
          sample('reset',12);sample('uphill',66,[],.52);sample('downhill',66,[],-.52);
        }
        if(shot==='stairs'){
          const u=-2.35,v=1.83,c=Math.cos(r.yaw),s=Math.sin(r.yaw);
          place(r.x+c*u+s*v,r.z-s*u+c*v,r.yaw,r.y);
          const rear=r.yaw-.18;
          sample('reset',12,[],0,rear);
          sample('ascend',64,[],.44,rear);
          sample('descend',66,[],-.44,rear);
        }
        g.views.update=update;
        return {frames,rows,telemetry};
      },shot);
      const key=shot==='stairs'?map:shot;
      report[key]=rows;
      if(telemetry.length)writeFileSync(dir+key+'.json',JSON.stringify(telemetry,(_k,v)=>typeof v==='number'?+v.toFixed(5):v)+'\n');
      sequence(dir+key+'.webp',frames,640,360,67);
      for(const [i,image] of frames.entries())if(i%6===0)writeFileSync('node_modules/'+pass+'-'+key+i+'.webp',Buffer.from(image.split(',')[1],'base64'));
      writeFileSync(dir+'contacts.json',JSON.stringify(report,null,2)+'\n');
      console.log(key,rows.map(r=>[r.name,r.count,r.dy,r.slipMm?.mean]));
    }
  }
} finally { await browser.close(); }
