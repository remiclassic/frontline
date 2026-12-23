import {it,expect} from 'vitest';
import {ArenaCombatRig} from '../src/render/ArenaCombat';
import {Lists} from '../src/sim/Lists';
import {weapons} from '../src/dev/IronwildArsenal';
import {writeFileSync} from 'node:fs';

it.skipIf(!process.env.IW_BENCH)('measures the production arena rig update without the renderer',()=>{
 const kinds=Object.keys(weapons);
 const pool=Array.from({length:50},(_,i)=>{
  const m=new Lists('sabre',135+i,'kite',true);
  ArenaCombatRig.prepare({match:m,shield:'kite',arsenalPick:kinds[2*i%8],arsenalOpponent:kinds[(2*i+1)%8]} as any);
  const fs=[m.player!,m.fighters[5]];
  return fs.map((f,j)=>({f,r:new ArenaCombatRig(f,j?'engineer':'medic')}));
 }).flat();
 let t=0;
 const result={};
 try{
  for(const n of [1,8,32,64,100]){
   const times=[];
   for(let i=-20;i<60;i++){
    t+=1/60;
    for(let j=0;j<n;j++){
     const f=pool[j].f;
     f.advance(1/60,{yaw:0,right:Math.sin(j+t),attack:(i+j)%51===0?'slash':undefined},[]);
    }
    const begin=performance.now();
    for(let j=0;j<n;j++)pool[j].r.tick(pool[j].f,1/60,t);
    if(i>=0)times.push(performance.now()-begin);
   }
   times.sort((a,b)=>a-b);
   result[n]={medianMs:times[30],p95Ms:times[56]};
   expect(Number.isFinite(times[59])).toBe(true);
  }
  writeFileSync('docs/ironwild/v13/production-cpu.json',JSON.stringify(result,null,2));
 }finally{for(const {r} of pool)r.dispose()}
},90000);

