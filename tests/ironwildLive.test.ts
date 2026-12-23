import {it,expect} from 'vitest';
import {LiveDuel} from '../src/dev/IronwildLiveDuel';
import {weapons} from '../src/dev/IronwildArsenal';
for(const weapon of Object.keys(weapons))for(const winner of ['rabbit','otter']){
 it(winner+' wins with '+weapon,()=>{
  const d=new LiveDuel('kite','rival',135,weapon,weapon,winner);
  let ko=0,hits=0,peak=0,frames=0;
  try{
   for(let n=0;n<500;n++){
    const events=d.step(1/60,{attack:true});
    ko+=events.filter(e=>e.kind==='ko').length;
    if(d.finish){
     const {study,frame}=d.finish;
     frames++;
     if(d.cues.some(c=>c.kind==='finish')){
      hits++;
      expect(frame).toBe(study.execution.impact);
      expect(study.execution.error).toBeLessThan(.01);
     }
     expect(study.id).toBe(winner);
     expect(study.execution.other.character).not.toBe(winner);
     expect(study.kind).toBe(weapon);
     peak=Math.max(peak,frame);
    }
    if(d.match.round>1)break;
   }
   expect(ko).toBe(1);
   expect(hits).toBe(1);
   expect(frames).toBeGreaterThan(130);
   expect(peak).toBeGreaterThan(130);
   expect(d.match.round).toBe(2);
   expect(d.wins).toBe(winner==='rabbit'?1:0);
   expect(d.losses).toBe(winner==='otter'?1:0);
   expect(d.hero.root.visible&&d.rival.root.visible).toBe(true);
  }finally{d.dispose()}
 });
}
it('an unassisted adaptive rival can win from full health, then resets the pair',()=>{
 const d=new LiveDuel('kite','rival',34,'shield','maul');
 try{
  let damage=0,ko=0;
  for(let i=0;i<2400&&d.match.round===1;i++){
   for(const e of d.step(1/60,{})){
    if(e.target===0)damage+=e.damage;
    if(e.kind==='ko')ko++;
   }
   if(d.finish)expect(d.finish.study.kind).toBe('maul');
  }
  expect(damage).toBe(100);expect(ko).toBe(1);
  expect(d.losses).toBe(1);expect(d.match.round).toBe(2);
  expect(d.stage.children).toHaveLength(0);
  expect(d.player.hp).toBe(100);
 }finally{d.dispose()}
},20000);
it('player movement and strikes earn one finish against a full-health adaptive rival',()=>{
 const d=new LiveDuel('kite','rival',9,'spear','daggers');
 try{
  let damage=0,ko=0,hits=0,entry=0;
  for(let i=0;i<2400&&d.match.round===1;i++){
   const attack=d.distance<2.6;
   const events=d.step(1/60,{forward:d.distance>2.15?1:d.distance<1.6?-.38:0,
    right:Math.sin(i*.02)*.24,attack,held:attack,strike:'thrust'});
   for(const e of events){
    if(e.target===5){damage+=e.damage;if(e.kind==='hit')hits++}
    if(e.kind==='ko')ko++;
   }
   if(d.finish){
    if(!d.finish.frame)entry++;
    expect(d.finish.study.kind).toBe('spear');
    expect(d.finish.study.execution.defenderKind).toBe('daggers');
    if(d.finish.frame===d.finish.study.execution.impact)expect(d.finish.study.execution.error).toBeLessThan(.01);
   }
  }
  expect(entry).toBe(1);expect(ko).toBe(1);expect(hits).toBeGreaterThan(2);
  expect(d.wins).toBe(1);expect(damage).toBe(100);
  expect(d.stage.children).toHaveLength(0);
 }finally{d.dispose()}
},20000);
