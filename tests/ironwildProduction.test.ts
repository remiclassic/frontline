import {expect,it} from 'vitest';
import {Lists} from '../src/sim/Lists';
import {ArenaCombatRig} from '../src/render/ArenaCombat';
import {weapons} from '../src/dev/IronwildArsenal';
import {Vector3} from 'three/webgpu';

const kinds=Object.keys(weapons);
for(const [idx,kind] of kinds.entries())for(const reverse of [false,true]){
 it('plays '+kind+' on team '+Number(reverse)+' through the actual Lists clock',()=>{
  const match=new Lists('longsword',135,'none',true);
  const other=kinds[(idx+3)%8];
  ArenaCombatRig.prepare({match,arsenalPick:reverse?other:kind,arsenalOpponent:reverse?kind:other,shield:'kite'} as any);
  const [a,b]=reverse?[match.fighters[5],match.player!]:[match.player!,match.fighters[5]];
  const r=new ArenaCombatRig(a,reverse?'engineer':'medic'),v=new ArenaCombatRig(b,reverse?'medic':'engineer');
  const rigs=[r,v];let t=0;
  function sample(){
   t+=1/60;r.tick(a,1/60,t);v.tick(b,1/60,t);ArenaCombatRig.perform(rigs);
   for(const rig of rigs)expect(Number.isFinite(rig.weapon.position.y+rig.spine.quaternion.x+rig.hips.position.x)).toBe(true);
  }
  try{
   a.reset(0,.72,0);b.reset(0,-.72,Math.PI);
   for(let i=0;i<15;i++)sample();
   a.finishWith(b);
   const pair=a.execution!,events:any[]=[];
   let hit=0;
   while(a.execution){
    const frame=pair.frame;
    a.advanceExecution(1/60,events);
    const pos=[a.x,a.z,b.x,b.z];
    sample();
    expect([a.x,a.z,b.x,b.z]).toEqual(pos);
    if(frame<pair.impact&&pair.frame>=pair.impact){
     const p=(r as any).performance;
     expect(p.x.kind).toBe(kind);expect(p.frame).toBe(p.move.impact);
     expect(p.move.error).toBeLessThan(.015);
     const mark=(r as any).contactPoint as Vector3;
     expect(mark.distanceTo(v.root.position)).toBeLessThan(2);
     hit++;
    }
   }
   expect(hit).toBe(1);
   for(const k of ['hit','ko'])expect(events.filter(e=>e.kind===k)).toHaveLength(1);
  }finally{r.dispose();v.dispose()}
 },15000);
}
