import {it,expect} from 'vitest';
import {Vector3} from 'three/webgpu';
import {LiveDuel} from '../src/dev/IronwildLiveDuel';
import {weapons} from '../src/dev/IronwildArsenal';

const up=new Vector3(0,1,0);
for(const kind of Object.keys(weapons)){
 it(kind+' keeps the live directional evade upright',()=>{
  const d=new LiveDuel('kite','rival',135,kind,kind);
  try{
   let steps=0;
   for(let i=0;i<124;i++){
    d.step(1/60,{right:i>=100?1:0,dodge:i===100});
    const r=d.hero;
    if(i===98&&kind==='shield'){
     const axis=up.clone().applyQuaternion(r.weapon.quaternion);
     expect(axis.z).toBeLessThan(-.35);
     expect(axis.y).toBeGreaterThan(.25);
    }
    if(d.player.phase!=='dodge')continue;
    steps++;
    expect(up.clone().applyQuaternion(r.spine.getWorldQuaternion(r.root.quaternion.clone())).y).toBeGreaterThan(.55);
   }
   expect(steps).toBeGreaterThan(10);
  }finally{d.dispose()}
 });
}
for(const kind of ['longsword','axe','maul']){
 it('keeps the otter support elbow outside the torso with '+kind,()=>{
  const d=new LiveDuel('kite','rival',135,'shield',kind);
  try{
   let swings=0;
   for(let i=0;i<400&&!d.finish;i++){
    d.step(1/60,{guard:i>=100});
    if(d.finish)break;
    if(d.enemy.phase==='release')swings++;
    const r=d.rival;
    const elbow=r.spine.worldToLocal(r.armL[0].getWorldPosition(new Vector3()));
    expect(Math.hypot(elbow.x,elbow.z)).toBeGreaterThan(.2);
   }
   expect(swings).toBeGreaterThan(0);
  }finally{d.dispose()}
 });
}
