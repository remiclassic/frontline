import {writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';

export async function outside(page,out,opts,snap){
 await page.evaluate(()=>{
  const {tick,w}=route,T=window.walkThree,g=__game;
  const objects=['Infirmary','Guild improvements'].map(n=>g.gr.scene.getObjectByName(n));
  const ray=new T.Raycaster(),eye=g.gr.camera.position;
  w.tick=()=>{};
  route.run=([name,x,z,dx,dz,limit],first)=>{
   const walk=limit==null;
   if(!walk||name==='start')w.teleport(x-14,z-25.9,Math.atan2(-dx,-dz));
   w.poseFirst(first);
   let hits=0,point,steps=0;
   const step=(a,b,yaw,pitch)=>{
    const c=Math.cos(yaw),s=Math.sin(yaw);
    tick(1/45,c*a-s*b,-s*a-c*b,w.yaw-yaw,w.pitch-pitch,false,false);
    steps++;
    if(first)return;
    ray.ray.origin.set(w.x,w.y+1.62,w.z);
    ray.ray.direction.subVectors(eye,ray.ray.origin);
    ray.far=ray.ray.direction.length()+.09;
    ray.ray.direction.normalize();
    const h=ray.intersectObjects(objects,true)[0];
    if(h){hits++;point??=h.point.toArray().map(v=>+v.toFixed(2))}
   };
   if(walk){
    for(let i=0;i<225;i++){
     const a=x-14-w.x,b=z-25.9-w.z,d=Math.hypot(a,b);
     if(d<.105)break;
     step(a/d,b/d,Math.atan2(-dx,-dz),-.12);
    }
    step(0,0,Math.atan2(-dx,-dz),-.12);
   }else{
    const yaw=Math.atan2(-dx,-dz);
    for(let i=0;i<50;i++)step(dx,dz,yaw,-.42);
    for(let i=0;i<72;i++)step(dx,dz,yaw+i*Math.PI/36,.76*Math.sin(i*Math.PI/12));
    step(dx,dz,yaw,-.44);
   }
   const X=w.x+14,Z=w.z+25.9;
   const gap=walk?Math.hypot(X-x,Z-z):limit-X*dx-Z*dz;
   // Probe the actual mesh as well as the contact box at the stop.
   let body=0;
   if(!walk){
    ray.ray.direction.set(dx,0,dz);
    ray.far=.339;
    for(const h of [.16,.44,.83,1.15,1.5,1.73]){
     ray.ray.origin.set(w.x,w.y+h,w.z);
     if(ray.intersectObjects(objects,true).length)body++;
    }
   }
   return {name,steps,hits,body,point,x:+X.toFixed(3),z:+Z.toFixed(3),gap:+gap.toFixed(3),ok:!body&&(walk?gap<.23:Math.abs(gap-.34)<.005)};
  };
 });
 const tests=[
  ['start',-5.1,6,1,-1],['left',-5.1,0,1,0],['west',-3.91,-5.28,1,1],
  ['rear',0,-5.28,0,1],['east',3.83,-5.28,-1,1],['right',3.83,0,-1,0],['front',3.83,6,-1,-1],['return',0,6,0,-1],
  ['banner',-3.74,6,0,-1,-4.75],['post',-5.7,4.47,1,0,-4.41],['reverse',-3.95,2.7,0,1,4.19],
  ['back',0,-5.3,0,1,-3.63],
  ...[-1,1].flatMap(s=>[
   ['wall'+s,s*3.8,0,-s,0,-2.5],
   ['crate'+s,s*2.16,6,0,-1,s<0?-4.433:-4.48],
   ['curtain'+s,s*1.24,5.6,0,-1,-4.061],
   ['inside'+s,0,3.54,s,0,1.04],
   ['rope'+s,s*3.11,-5.4,0,1,-4.025]
  ])
 ];
 const rows=[];
 for(const tier of opts.includes('--probe')?['22']:['00','01','02','10','11','12','20','21','22']){
  await page.evaluate(t=>{
   route.c.works.refresh({buildings:{clinic:+t[0],alchemist:+t[1]},vehicle:''});
   route.living.next=route.living.clock.value+.1;
  },tier);
  for(const first of [true,false]){
   const id=tier+(first?'fp':'tp');
   const checks=[];
   for(const test of tests){
    const result=await page.evaluate(args=>route.run(...args),[test,first]);
    checks.push(result);
    if(tier==='22'||(!first&&test[0]==='rear')){
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
     await snap(id+'-'+test[0]);
    }
   }
   rows.push({id,checks});
   console.log(id,checks.filter(r=>!r.ok||r.hits));
   writeFileSync(out+'/outside.json',JSON.stringify(rows,null,2));
  }
 }
 assert.ok(rows.every(r=>r.checks.every(c=>c.ok&&!c.hits)));
}
