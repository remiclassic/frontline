import {expect,it} from 'vitest';
import {Scene,Vector3} from 'three/webgpu';
import {ActorBatch, ActorLayer} from '../src/render/ActorBatch';
import {lowerGrip, meleeArt, sabreCurve, tipHeight} from '../src/render/MeleeArt';
import {Soldier} from '../src/sim/Soldier';
import {FieldMeleeRig,MeleeRig} from '../src/render/MeleeRig';
import {Fighter, slashArc, type MeleeWeapon} from '../src/sim/Melee';
import {Lists} from '../src/sim/Lists';

const weapons:MeleeWeapon[]=['longsword','sabre','axe','maul'];
const dt=1/60;

it('keeps a full stride between simulation ticks, including slow motion and high refresh rates',()=>{
  for(const hz of [30,60,144,240]){
    const match=new Lists('sabre',17),f=match.player!,r=new MeleeRig(f);
    match.step(3);
    let t=0,min=Infinity,max=0,lean=0;
    const lift=[0,0];
    while(t<.95){
      const step=(t>.5&&t<.55?.26:1)/hz;
      const z=r.root.position.z;
      match.step(step,{forward:1});
      r.tick(f,step,t+=step,false,false,match.poses[0]);
      r.root.updateMatrixWorld(true);
      if(t<.39)continue;
      const speed=(z-r.root.position.z)/step;
      min=Math.min(min,speed);
      max=Math.max(max,speed);
      lean=Math.max(lean,Math.acos(r.joints.spine.matrixWorld.elements[5]));
      for(let i=0;i<2;i++)lift[i]=Math.max(lift[i],r.boot[i].matrixWorld.elements[13]);
    }
    expect(min).toBeGreaterThan(4.78);
    expect(max).toBeLessThan(4.82);
    expect(lean).toBeLessThan(.18);
    expect(Math.min(...lift)).toBeGreaterThan(.15);
    r.dispose();
  }
});

it('lifts the free boot through turns and keeps the torso over the stance during a moving strike',()=>{
  for(const cls of ['scout','rifleman','support','leader'] as const){
    const f=new Fighter(0,0,'longsword'),r=new MeleeRig(f,cls);
    const feet=[new Vector3(),new Vector3()],v=new Vector3();
    let slide=0,travel=0,lean=0,guard=0,spacing=Infinity;
    for(let frame=0;frame<235;frame++){
      f.advance(dt,{guard:frame<100,right:frame<80?1:frame<120?-.7:0,
        yaw:frame<60?0:Math.min(1.4,(frame-60)*.034),
        attack:frame===123?'thrust':undefined,forward:frame>120?.72:0},[]);
      r.tick(f,dt,frame*dt,frame<80);
      r.root.updateMatrixWorld(true);
      const tilt=Math.acos(r.joints.spine.matrixWorld.elements[5]);
      lean=Math.max(lean,tilt);
      if(f.phase==='guard')guard=Math.max(guard,tilt);
      for(let i=0;i<2;i++){
        const p=feet[i];
        v.setFromMatrixPosition(r.boot[i].matrixWorld);
        const distance=Math.hypot(p.x-v.x,p.z-v.z);
        if(frame&&p.y<.014&&v.y<.014)slide+=distance;
        travel+=distance;
        p.copy(v);
      }
      if(frame>25&&frame<60)spacing=Math.min(spacing,feet[0].distanceTo(feet[1]));
    }
    expect(guard,cls).toBeLessThan(.21);
    expect(lean,cls).toBeLessThan(.46);
    expect(slide/travel,cls).toBeLessThan(.01);
    expect(spacing,cls).toBeGreaterThan(.15);
    r.dispose();
  }
});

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

it('keeps the Protector shield hand in front of the eye throughout first-person combos',()=>{
  const hand=new Vector3(),grip=new Vector3();
  for(const cls of ['rifleman','leader','scout','medic','engineer','support','crewman'] as const){
    const f=new Fighter(0,0,'sabre','kite'),rig=new MeleeRig(f,cls);
    f.protector='player';
    rig.firstPerson(true);
    for(let n=0;n<180;n++){
      f.advance(dt,n<24?{guard:true}:{attack:(['slash','thrust','overhead'] as const)[f.combo%3]},[]);
      f.x=f.z=0;
      rig.tick(f,dt,n*dt);
      rig.root.updateMatrixWorld(true);
      rig.joints.paws[0].mesh.getWorldPosition(hand);
      rig.shield.getWorldPosition(grip);
      expect(hand.distanceTo(grip)).toBeLessThan(.015);
      expect(hand.z).toBeLessThan(-.32);
      expect(Math.abs(hand.x)).toBeLessThan(-hand.z*1.22);
      expect(Math.abs(hand.y-rig.eyeHeight)).toBeLessThan(-hand.z*.7);
    }
    rig.dispose();
  }
});

it('keeps field grips together and cuts on the damage bearing while strafing',()=>{
  const point=new Vector3(),palm=new Vector3();
  for(const weapon of weapons){
    const s=new Soldier(0,'test',0,'rifleman');
    const f=new Fighter(0,0,weapon,weapon==='sabre'?'kite':'none');
    f.protector='player';
    const rig=new FieldMeleeRig(f,s.cls,{soldier:s,look:null});
    for(const first of [false,true]){
      rig.firstPerson(first);
      for(const strike of ['slash','thrust','overhead'] as const){
        f.reset(0,0,0);
        for(let frame=0;frame<100;frame++){
          s.pos.x+=.035;
          s.gait.step(s,dt,.035,0,0);
          f.advance(dt,frame===12?{attack:strike}:{},[]);
          f.x=s.pos.x;f.z=0;
          rig.tick(f,dt,frame*dt);
          rig.root.updateMatrixWorld(true);
          const gap=lowerGrip(weapon);
          for(const hand of gap?[0,1]:[1]){
            rig.joints.paws[hand].mesh.getWorldPosition(palm);
            point.set(0,hand?0:-gap,0).applyMatrix4(rig.weapon.matrixWorld);
            expect(palm.distanceTo(point),weapon+' '+strike).toBeLessThan(.005);
          }
          if(f.phase==='release'&&Math.abs(f.progress-.5)<.16&&strike!=='overhead'){
            point.set(weapon==='sabre'?sabreCurve:0,tipHeight[weapon],0).applyMatrix4(rig.weapon.matrixWorld);
            const arc=strike==='slash'?slashArc(f.side,f.progress):0;
            expect(Math.abs(Math.atan2(f.x-point.x,-point.z)-arc),weapon+' '+strike).toBeLessThan(.09);
          }
        }
      }
    }
    rig.dispose();
  }
});
