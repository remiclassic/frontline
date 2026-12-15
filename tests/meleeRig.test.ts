import {expect,it} from 'vitest';
import {Scene,Vector3} from 'three/webgpu';
import {ActorBatch, ActorLayer} from '../src/render/ActorBatch';
import {lowerGrip, meleeArt, sabreCurve, tipHeight} from '../src/render/MeleeArt';
import {MeleeRig} from '../src/render/MeleeRig';
import {Fighter, slashArc, type MeleeWeapon} from '../src/sim/Melee';
import {Lists} from '../src/sim/Lists';

const weapons:MeleeWeapon[]=['longsword','sabre','axe','maul'];
const dt=1/60;

it('keeps both gloves on the grip and the blade aligned to the hit arc across different body sizes',()=>{
  const point=new Vector3(),tip=new Vector3(),reach=new Vector3();
  for(const cls of ['leader','scout','rifleman','support'] as const){
    const rig=new MeleeRig(new Fighter(0,0,'longsword'),cls);
    let t=0;
    for(const weapon of weapons){
      const f=new Fighter(0,0,weapon);
      let error=0,low=10,gap=0,angle=0;
      for(const strike of ['slash','thrust','overhead'] as const){
        for(const side of [1,-1] as const){
          f.reset(0,0,0);
          for(let frame=0;frame<100;frame++){
            f.advance(dt,frame===6?{attack:strike,side}:{},[]);
            rig.tick(f,dt,t+=dt);
            rig.root.updateMatrixWorld(true);
            const g=lowerGrip(weapon);
            for(const hand of g?[0,1]:[1]){
              const palm=rig.joints.paws[hand].mesh.getWorldPosition(point);
              error=Math.max(error,palm.distanceTo(reach.set(0,hand?0:-g,0).applyMatrix4(rig.weapon.matrixWorld)));
            }
            tip.set(f.weapon==='sabre'?sabreCurve:0,tipHeight[weapon],0).applyMatrix4(rig.weapon.matrixWorld);
            tip.x-=f.x;
            tip.z-=f.z;
            low=Math.min(low,tip.y);
            if(strike==='overhead'&&frame%4===0){
              const verts=rig.weapon.geometry.getAttribute('position');
              for(let k=0;k<verts.count;k++)
                low=Math.min(low,point.fromBufferAttribute(verts,k).applyMatrix4(rig.weapon.matrixWorld).y);
            }
            if(f.phase!=='release')continue;
            if(strike==='slash'){
              const desired=slashArc(side,f.progress);
              angle=Math.max(angle,Math.abs(Math.atan2(-tip.x,-tip.z)-desired));
            }
            if(Math.abs(f.progress-.5)<.042)gap=Math.max(gap,f.reach+tip.z);
          }
        }
      }
      const label=cls+' '+weapon;
      expect(error,label).toBeLessThan(.003);
      expect(low,label).toBeGreaterThan(0);
      expect(angle,label).toBeLessThan(.05);
      expect(gap,label).toBeLessThan(.52);
    }
    rig.dispose();
  }
});

it('keeps a feinted charge continuous, raises a guard without skating and steps into a dodge',()=>{
  const f=new Fighter(0,0,'longsword'),rig=new MeleeRig(f);
  const feet=rig.boot.map(()=>new Vector3()),v=new Vector3();
  let jump=0,slip=0;
  for(let i=0;i<101;i++){
    const before=rig.weapon.quaternion.clone();
    f.advance(dt,{attack:i===5?'overhead':undefined,feint:i===23,guard:i>36&&i<70,
      dodge:i===70,right:i>=70?1:0},[]);
    rig.tick(f,dt,i*dt);
    rig.root.updateMatrixWorld(true);
    if(i>0&&i<70)jump=Math.max(jump,before.angleTo(rig.weapon.quaternion));
    if(i===23)expect(f.phase).toBe('feint');
    if(i===52)expect(f.phase).toBe('guard');
    if(i===75)expect(f.phase).toBe('dodge');
    if(i===3)rig.boot.forEach((m,j)=>m.getWorldPosition(feet[j]));
    if(i>3&&i<70)rig.boot.forEach((m,j)=>slip=Math.max(slip,m.getWorldPosition(v).distanceTo(feet[j])));
  }
  expect(jump).toBeLessThan(.43);
  expect(slip).toBeLessThan(.025);
  expect(rig.root.position.x).toBeGreaterThan(1.5);
  rig.dispose();
});

it('keeps the weapon and animated gloves in first person and restores body and trail when switching view',()=>{
  const f=new Fighter(0,0,'sabre'),rig=new MeleeRig(f);
  const trail=rig.root.getObjectByName('Strike trail')!;
  const shoulder=rig.joints.armU[1].geometry;
  rig.firstPerson(true);
  for(let i=0;i<26;i++){
    f.advance(dt,i?{}:{attack:'slash'},[]);
    rig.tick(f,dt,i*dt);
  }
  expect(trail.visible).toBe(true);
  expect(rig.joints.head.visible).toBe(false);
  expect(rig.joints.legU[0].visible).toBe(false);
  expect(rig.joints.armU[1].visible).toBe(true);
  expect(rig.joints.armU[1].geometry).not.toBe(shoulder);
  expect(rig.joints.paws[1].mesh.visible).toBe(true);
  expect(rig.weapon.visible).toBe(true);
  rig.firstPerson(false);
  rig.tick(f,dt,26*dt,false,true);
  expect(trail.visible).toBe(false);
  expect(rig.joints.head.visible).toBe(true);
  expect(rig.joints.armU[1].geometry).toBe(shoulder);
  expect(rig.joints.legU[0].visible).toBe(true);
  rig.dispose();
});

it('batches both teams and changes weapon or level of detail without leaking a fallen pose',()=>{
  const all=new Lists(null,2).fighters;
  const scene=new Scene(),layer=new ActorLayer();
  scene.add(layer);
  const cast=all.map(f=>new MeleeRig(f));
  layer.add(...cast.map(r=>r.root));
  const batch=new ActorBatch(scene,layer,10,'camp');
  batch.adopt(layer);
  for(let frame=0;frame<3;frame++){
    cast.forEach((r,i)=>r.tick(all[i],dt,dt*frame,!!(frame%2)));
    batch.sync();
    expect(batch.shown).toBeGreaterThan(145);
  }
  const f=all[0],r=cast[0];
  f.hp=0;f.phase='down';
  for(let i=0;i<60;i++){
    f.advance(dt,{},[]);
    r.tick(f,dt,(i+3)*dt);
  }
  expect(r.headWorldY()).toBeLessThan(.55);
  expect(r.weapon.position.y).toBeLessThan(.15);
  const fresh=new Fighter(0,0,'maul');
  r.preview(fresh,dt,64*dt);
  batch.sync();
  expect(r.weapon.geometry).toBe(meleeArt('maul',0));
  expect(r.headWorldY()).toBeGreaterThan(1.15);
  batch.dispose();
  cast.forEach(o=>o.dispose());
  expect(layer.children).toHaveLength(0);
});
