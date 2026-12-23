import {it,expect} from 'vitest';
import {ArenaCombatRig} from '../src/render/ArenaCombat';
import {Lists} from '../src/sim/Lists';
import {Vector3} from 'three/webgpu';
it('uses the selected arena gear on reused actors and keeps upright through dodge',()=>{
 const a=new Lists('sabre',44,'kite',true);
 const r=new ArenaCombatRig(a.player!,'medic');
 try{
 for(const weapon of ['sabre','longsword','maul','axe','sabre'] as const){
  const m=new Lists(weapon,44,weapon==='sabre'?'kite':'none',true);
  const f=m.player!;
  for(let i=0;i<180;i++){
   m.step(1/60,{right:1,dodge:i===100,attack:i===135?'slash':undefined});
   r.tick(f,1/60,i/60,false,false,m.poses[0]);
   if(i===60&&weapon==='sabre')expect(new Vector3(0,1,0).applyQuaternion(r.weapon.quaternion).z).toBeLessThan(-.35);
   if(f.phase==='dodge')expect(new Vector3(0,1,0).applyQuaternion(r.spine.getWorldQuaternion(r.root.quaternion.clone())).y).toBeGreaterThan(.5);
   expect(Number.isFinite(r.weapon.position.z)).toBe(true);
  }
 }
 }finally{r.dispose()}
});
for(const weapon of ['sabre','longsword','axe','maul'] as const){
 it('fits both arena roles through every '+weapon+' finish',()=>{
 const m=new Lists(weapon,135,weapon==='sabre'?'kite':'none',true);
 const a=m.player!,b=m.fighters[5];
 const r=new ArenaCombatRig(a,'medic'),v=new ArenaCombatRig(b,'engineer');
 try{
 for(const move of ['slash','thrust','overhead'] as const){
  a.strike=move;a.finishWith(b);
  const e=a.execution!;
  for(let i=0;i<e.end;i++){
   e.frame=i;
   r.tick(a,1/60,i/60);
   v.tick(b,1/60,i/60);
   for(const actor of [r,v])expect(Number.isFinite(actor.weapon.position.x+actor.hips.position.y+actor.armL[0].quaternion.w)).toBe(true);
  }
 }
 }finally{r.dispose();v.dispose()}
 });
}
import {Soldier} from '../src/sim/Soldier';
import {CharacterRig} from '../src/render/creatures/CharacterRig';
import {WEAPONS} from '../src/config';
it('keeps the field rifle, grips and spine finite while aiming, firing and reloading',()=>{
 const s=new Soldier(0,'',0,'medic');s.state='alive';s.cur=0;
 s.slots[0]={def:WEAPONS.rifle,ammo:20,reserve:60,mode:0};
 const r=new CharacterRig(s,null);
 try{
  for(let i=0;i<140;i++){
   s.reloadT=i>=55?(140-i)/85*s.slot.def.reload:0;
   r.update(s,{dt:1/60,t:1+i/60,move:0,lie:0,crouch:0,prone:0,reviving:false,ground:()=>0,aim:i<55?1:0,kick:i===40?.9:0});
   r.root.updateMatrixWorld(true);
   for(const h of r.joints.hands)expect(h.toArray().every(Number.isFinite)).toBe(true);for(const part of [r.joints.item,r.joints.spine,...r.joints.armL])expect(part.matrixWorld.elements.every(Number.isFinite)).toBe(true);
  }
 }finally{r.disposeCape()}
});

