import {expect, it} from 'vitest';
import {Vector3} from 'three/webgpu';
import {MeleeRig} from '../src/render/MeleeRig';
import {MeleeResponse} from '../src/render/MeleeResponse';
import {Fighter} from '../src/sim/Melee';
import {Lists} from '../src/sim/Lists';

const dt=1/60;
it('takes a guarded tap across a substep and equips both kinds of shield in the stands',()=>{
  const m=new Lists('sabre',73,'kite');
  expect(m.player!.shield).toBe('kite');
  m.step(3);
  m.step(1/240,{guard:true,bash:true});
  m.step(1/240);
  expect(m.player!.bashing).toBe(true);
  expect(new Set(new Lists(null,42).fighters.map(f=>f.shield))).toEqual(new Set(['none','buckler','kite']));
});

it('stops the kite ahead of a close opponent and only checks the maul when it has descended',()=>{
  const f=new Fighter(0,0,'sabre','kite'),rig=new MeleeRig(f);
  const foe=new Fighter(5,1,'maul'),other=new MeleeRig(foe);
  const pair=[f,foe],point=new Vector3();
  foe.reset(0,-1.1,Math.PI);
  let landed=false;
  for(let n=0;n<70;n++){
    f.advance(dt,{guard:n<20,bash:n===16},[]);
    foe.advance(dt,{},[]);
    f.contacts(pair,[]);
    rig.tick(f,dt,n*dt);
    rig.root.updateMatrixWorld(true);
    if(foe.impact){
      landed=true;
      point.set(0,0,-.18).applyMatrix4(rig.shield.matrixWorld);
      expect(point.z-foe.z).toBeGreaterThan(.22);
    }
  }
  expect(landed).toBe(true);
  foe.reset(0,-1.8,Math.PI);
  f.reset(0,0,0);
  let blocked=false;
  for(let n=0;n<80&&!blocked;n++){
    f.advance(dt,{guard:true},[]);
    foe.advance(dt,{attack:n===3?'overhead':undefined},[]);
    foe.contacts(pair,[]);
    if(f.impact?.kind==='block'){
      blocked=true;
      // The previous displayed frame is what the blocked stroke recoils from.
      point.set(-.275,.96,0).applyMatrix4(other.weapon.matrixWorld);
      expect(point.y).toBeLessThan(1.68);
    }
    other.tick(foe,dt,n*dt);
    other.root.updateMatrixWorld(true);
  }
  expect(blocked).toBe(true);
  other.dispose();
  rig.dispose();
});

it('keeps both grips seated through a bash, matching the shield face to contact and hiding the blade trail',()=>{
  const point=new Vector3(),normal=new Vector3(),prior=new Vector3();
  for(const cls of ['leader','scout','support','medic'] as const){
    for(const type of ['buckler','kite'] as const){
      const f=new Fighter(0,0,'sabre',type),rig=new MeleeRig(f,cls);
      let contact=0,lowest=1,snap=0,gap=0,spin=0;
      const before=rig.weapon.quaternion.clone();
      for(let frame=0;frame<170;frame++){
        f.advance(dt,{guard:frame>=5&&frame<=26,bash:frame===26,attack:frame===46||frame===74?'slash':undefined},[]);
        rig.tick(f,dt,frame*dt);
        rig.root.updateMatrixWorld(true);
        if(frame){
          snap=Math.max(snap,rig.shield.position.distanceTo(prior));
          spin=Math.max(spin,rig.weapon.quaternion.angleTo(before));
        }
        prior.copy(rig.shield.position);
        before.copy(rig.weapon.quaternion);
        const verts=rig.shield.geometry.getAttribute('position');
        for(let k=0;k<verts.count;k+=5)lowest=Math.min(lowest,point.fromBufferAttribute(verts,k).applyMatrix4(rig.shield.matrixWorld).y);
        for(const i of [0,1]){
          rig.joints.paws[i].mesh.getWorldPosition(point);
          gap=Math.max(gap,point.distanceTo((i?rig.weapon:rig.shield).getWorldPosition(normal)));
        }
        if(f.bashing){
          expect(rig.root.getObjectByName('Strike trail')!.visible).toBe(false);
          if(f.phase==='release'&&Math.abs(f.progress-.5)<.065){
            normal.set(0,0,-1).applyQuaternion(rig.shield.quaternion);
            expect(normal.z).toBeLessThan(-.975);
            contact=-rig.shield.position.z;
          }
        }
      }
      expect(contact).toBeGreaterThan(.62);
      expect(gap).toBeLessThan(.003);
      expect(lowest).toBeGreaterThan(0);
      expect(snap).toBeLessThan(.2);
      expect(spin).toBeLessThan(.52);
      rig.tick(new Fighter(0,0,'axe'),dt,3);
      expect(rig.shield.visible).toBe(false);
      rig.dispose();
    }
  }
});

it('turns shoulders with the cut, softens a block and absorbs successive hits continuously at different frame rates',()=>{
  function sample(hz:number,side:-1|1,block=false,reduced=false){
    const f=new Fighter(1,0,'sabre','kite'),r=new MeleeResponse();
    f.impact={kind:block?'block':'hit',right:0,forward:1,age:0,strength:1,side,strike:'slash'};
    for(let i=0;i<hz/15;i++)r.step(f,1/hz,false,reduced);
    const twist=r.twist.value;
    f.impact={...f.impact,side:side===1?-1:1};
    r.step(f,0,false,reduced);
    expect(r.twist.value).toBeCloseTo(twist,7);
    for(let i=0;i<hz;i++)r.step(f,1/hz,false,reduced);
    expect(Math.abs(r.twist.value)).toBeLessThan(.001);
    return twist;
  }
  const cut=sample(60,1);
  expect(cut).toBeGreaterThan(.27);
  expect(sample(120,-1)).toBeCloseTo(-cut,5);
  expect(sample(30,1,true)).toBeLessThan(.6*cut);
  expect(sample(60,1,false,true)).toBeLessThan(.3*cut);
});
