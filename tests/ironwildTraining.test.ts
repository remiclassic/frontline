import {expect,it} from 'vitest';
import {ArsenalStudy,weapons} from '../src/dev/IronwildArsenal';
import {FinishDrill} from '../src/dev/IronwildFinishDrill';
import {FormationDrill} from '../src/dev/IronwildFormationDrill';
import {Duel} from '../src/dev/IronwildDuel';

for(const name of Object.keys(weapons)){
 it(name+' walks into range, commits once, settles on the same mark',()=>{
  const a=new ArsenalStudy('rabbit',name,'execution'),drill=new FinishDrill(a);
  try{
   drill.step(0,true);
   expect(drill.frame).toBe(-1);
   for(let i=0;i<90&&!drill.ready;i++)drill.step(1,false);
   expect(drill.ready).toBe(true);
   for(let i=0;i<200;i++)drill.step(-1,true);
   expect(drill.strikes).toBe(1);
   expect(a.done).toBe(true);
   expect(a.execution.error).toBeLessThan(.01);
   expect(Math.abs(a.f.z)).toBeLessThan(.002);
  }finally{a.dispose()}
 });
}
it('keeps training pairs within their lanes through repeated exchanges',()=>{
 const d=new Duel('kite','trainer',138);
 try{
  d.lod={tick:0,elapsed:0,visible:false,interval:4};
  for(let i=0;i<92;i++)d.step(1/60);
  const rep=new FormationDrill(d,3);
  let peak=0;
  const attacks=new Set();
  for(let i=0;i<3600;i++){
   rep.step();
   for(const f of [d.player,d.enemy]){
    if(f.phase==='release')attacks.add(f.id);
    peak=Math.max(peak,Math.abs(f.x),Math.abs(f.z));
   }
  }
  expect(attacks.size).toBe(2);
  expect(peak).toBeLessThan(2.2);
  expect(d.match.round).toBe(1);
 }finally{d.dispose()}
});
