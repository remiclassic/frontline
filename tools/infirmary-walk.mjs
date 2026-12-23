import {writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';

export async function walk(page,out,opts){
 await page.addStyleTag({content:'#wc-main-key{display:none!important}body *:not(canvas):not(:has(canvas)),body *::after,body *::before{visibility:hidden!important}'});
 await page.evaluate(async()=>{
   const {living}=await import('/src/render/LivingWorld.ts');
   const g=__game,c=g.camp,w=c.walker;
   c.arriving=false;if(c.page)c.close();
   w.teleport(-14,-14.9,0);w.poseFirst(true);
   c.alpine.set(15,'clear');
   const tick=w.tick.bind(w);
   const T=window.walkThree,ray=new T.Raycaster(),dir=new T.Vector3();
   const ward=g.gr.scene.getObjectByName('Infirmary');
   const guild=g.gr.scene.getObjectByName('Guild improvements');
   // Exercise the highest supported wind tuning in this disposable browser context.
   Object.assign(living.current,{wind:2,gust:2,banners:2});
   const update=living.update.bind(living);
   living.update=dt=>{living.weather=1;update(dt,1)};
   window.route={living,w,c,done:true};
   window.route.tick=tick;
   w.tick=(dt,...args)=>{
     const r=route;
     if(!r.target||!dt)return tick(dt,...args);
     const [x,z,yaw,pitch]=r.target;
     const dx=x-14-w.x,dz=z-25.9-w.z,d=Math.hypot(dx,dz);
     const turn=Math.atan2(Math.sin(w.yaw-yaw),Math.cos(w.yaw-yaw));
     const limit=v=>Math.min(3.4*dt,Math.max(-3.4*dt,v));
     const lx=limit(turn),ly=limit(w.pitch-pitch),u=w.yaw-lx;
     const speed=Math.min(.93,d*1.85)/Math.max(.001,d);
     tick(dt,(Math.cos(u)*dx-Math.sin(u)*dz)*speed,(-Math.sin(u)*dx-Math.cos(u)*dz)*speed,lx,ly,false,false);
     const eye=g.gr.camera.position;
     if(!w.first){
       ray.ray.origin.set(w.x,w.y+1.62,w.z);
       dir.subVectors(eye,ray.ray.origin);
       ray.far=dir.length()+.09;ray.ray.direction.copy(dir.normalize());
       const hit=ray.intersectObjects([ward,guild],true)[0];
       if(hit)r.hits.push([r.stage,...hit.point.toArray().map(t=>+t.toFixed(3)),+ray.far.toFixed(2)]);
     }
     r.frames++;r.wind=Math.max(r.wind,living.breeze.value+living.pulse.value);
     r.min=Math.min(r.min,eye.y-w.y);r.max=Math.max(r.max,eye.y-w.y);
     if(d<.07&&Math.abs(turn)<.04&&Math.abs(w.pitch-pitch)<.04)r.done=true;
   };
 });
 const snap=async id=>page.screenshot({path:out+'/'+id+'.jpg',quality:94});
 if(opts.includes('--outside'))return (await import('./infirmary-outside.mjs')).outside(page,out,opts,snap);
 const results=[];
 const path=[
 ['path',0,10,0,.19],['banner',-3.35,6.32,.17,.19],['post',-4.59,5.28,-.76,.09],['edge',-2.74,5.12,1.04,.06],['tie',-.52,5.37,.62,-.14],
 ['enter',-.54,3.39,0,-.1],['cot',.79,.97,-.48,-.53],['bedside',.91,-1.04,-1.39,-.68],
 ['desk',.05,-1.94,0,-.46],['store',-.86,-1.53,1.57,-.15],['overhead',0,.49,3.14,.74],
 ['leave',.54,3.19,Math.PI,-.19],['back',.48,5.65,Math.PI,-.15],['finish',0,10,0,.27]
 ];
 for(const levels of opts.includes('--probe')?['22']:['00','10','20','01','02','11','12','21','22']){
   for(const first of [true,false]){
    const id=levels+(first?'fp':'tp');
    await page.evaluate(([levels,first])=>{
      const {w,c}=route;
      c.works.refresh({buildings:{clinic:+levels[0],alchemist:+levels[1]},vehicle:''});
      w.poseFirst(first);
      Object.assign(route,{hits:[],frames:0,wind:0,min:Infinity,max:0});
    },[levels,first]);
    for(const [name,...target] of path){
      await page.evaluate(([name,t])=>{route.stage=name;route.target=t;route.done=false},[name,target]);
      try{await page.waitForFunction(()=>route.done,null,{timeout:name==='path'?90000:12000})}
      catch(e){await snap(id+'-blocked');throw Error(id+' '+name+' '+JSON.stringify(await page.evaluate(()=>[route.w.x,route.w.z,route.w.yaw,route.c.page,route.frames])))}
      if(name==='path'||levels==='22'||levels==='00'||['enter','overhead','leave'].includes(name))await snap(id+'-'+name);
      if(name==='banner'||name==='tie'){
        if(levels==='22'&&first){
          for(let j=0;j<8;j++){
            await page.waitForTimeout(100);await snap(name+'-gust'+j);
          }
        }
        await page.evaluate(()=>{route.living.next=route.living.clock.value+.25});
      }
    }
    const row=await page.evaluate(()=>{
      route.target=null;
      const {frames,wind,min,max,living,w,hits}=route;
      return {hits,frames,wind,min,max,clock:living.clock.value,animated:living.animate.value,first:w.first};
    });
    results.push({id,...row});console.log(id,row);
    writeFileSync(out+'/walk.json',JSON.stringify(results,null,2));
    assert.ok(row.frames>0&&row.animated&&row.wind>3&&row.first===first);
   }
 }
 assert.deepEqual(results.filter(r=>r.hits.length).map(r=>[r.id,r.hits[0]]),[]);
}
