import {expect,it} from 'vitest';
import {Mesh,Vector3} from 'three/webgpu';
import {MeleeRig} from '../src/render/MeleeRig';
import {lowerGrip,sabreCurve,tipHeight} from '../src/render/MeleeArt';
import {Fighter,slashArc} from '../src/sim/Melee';

it('pushes off the inside boot, lands on the outside heel and rises higher on a retreat',()=>{
  for(const hz of [30,60,144]){
    const dt=1/hz;
    function bound(right:number,reduced=false){
      const f=new Fighter(0,0,'longsword'),r=new MeleeRig(f);
      const v=new Vector3(),plant=new Vector3();
      const outer=right>0?1:0;
      let lift=0,lean=0,drift=0,locks=0;
      for(let i=0;i<.67*hz;i++){
        f.advance(dt,i===5?{right,dodge:true}:{},[]);
        r.tick(f,dt,i*dt,false,reduced);
        r.root.updateMatrixWorld(true);
        if(f.phase!=='dodge')continue;
        const height=Math.min(...r.boot.map(b=>b.getWorldPosition(v).y));
        lift=Math.max(lift,height);
        lean=Math.max(lean,Math.acos(r.joints.spine.matrixWorld.elements[5]));
        expect(r.root.getObjectByName('Ground contact')!.getWorldPosition(v).y).toBeCloseTo(.011);
        if(!right)continue;
        if(f.progress<.1)expect(r.support[1-outer].planted).toBe(true);
        if(f.progress>.73&&f.progress<.955){
          expect(r.support[outer].planted).toBe(true);
          r.boot[outer].getWorldPosition(v);
          if(!locks++)plant.copy(v);
          drift=Math.max(drift,v.distanceTo(plant));
        }
      }
      r.dispose();
      expect(lean).toBeLessThan(.3);
      if(right)expect(locks).toBeGreaterThan(1);
      expect(drift).toBeLessThan(.002);
      return lift;
    }
    const left=bound(-1),right=bound(1),back=bound(0);
    expect(Math.min(left,right)).toBeGreaterThan(.23);
    expect(back).toBeGreaterThan(Math.max(left,right)+.05);
    expect(bound(0,true)).toBeLessThan(.69*back);
  }
});

it('finishes an airborne retreat even when a late contact interrupts it',()=>{
  const dt=1/60,f=new Fighter(0,0,'sabre','buckler'),r=new MeleeRig(f);
  const foe=new Fighter(5,1,'longsword');
  const point=new Vector3();
  let previous=0;
  for(let i=0;i<30;i++){
    f.advance(dt,{dodge:i===5},[]);
    if(i===15){
      foe.reset(0,f.z-1.3,Math.PI);
      foe.phase='release';
      foe.progress=.5;
      foe.contacts([f,foe],[]);
      expect(f.phase).toBe('stagger');
    }
    r.tick(f,dt,i*dt);
    const y=r.joints.hips.getWorldPosition(point).y;
    if(i===15)expect(y).toBeGreaterThan(previous-.055);
    previous=y;
  }
  expect(r.root.position.y).toBeCloseTo(0);
  r.dispose();
});

it('keeps a queued return aligned with the hit arc and both grips through its golden wake',()=>{
  const dt=1/60,palm=new Vector3(),point=new Vector3();
  for(const id of ['longsword','sabre','axe','maul'] as const){
    for(const side of [1,-1] as const){
      const f=new Fighter(0,0,id,'kite'),foe=new Fighter(5,1,'longsword');
      const r=new MeleeRig(f,'scout'),trail=r.root.getObjectByName('Strike trail') as Mesh;
      foe.reset(0,-1.22,Math.PI);
      let gap=0,error=0,shine=0,landed=false;
      for(let i=0;i<108;i++){
        f.advance(dt,i===12?{right:side,dodge:true}:i===22?{attack:'slash',side}:{},[]);
        if(i===14){
          foe.phase='release';
          foe.progress=.5;
          foe.contacts([f,foe],[]);
          expect(f.evadeWindow).toBeGreaterThan(0);
        }
        r.tick(f,dt,i*dt);
        r.root.updateMatrixWorld(true);
        for(let h=0;h<2;h++){
          r.joints.paws[h].mesh.getWorldPosition(palm);
          const grip=h||lowerGrip(id)?r.weapon:r.shield;
          point.set(0,h?0:-lowerGrip(id),0).applyMatrix4(grip.matrixWorld);
          gap=Math.max(gap,palm.distanceTo(point));
        }
        if(f.phase!=='release')continue;
        expect(f.evadeCounter).toBe(true);
        landed=true;
        point.set(id==='sabre'?sabreCurve:0,tipHeight[id],0)
          .applyQuaternion(r.weapon.quaternion).add(r.weapon.position);
        error=Math.max(error,Math.abs(Math.atan2(-point.x,-point.z)-slashArc(side,f.progress)));
        if(!trail.visible)continue;
        const color=trail.geometry.attributes.color;
        for(let j=0;j<7;j++){
          if(color.getX(j)>.95&&color.getY(j)>.54&&color.getZ(j)<.62)
            shine=Math.max(shine,color.getW(j));
        }
      }
      expect(landed).toBe(true);
      expect(gap).toBeLessThan(.003);
      expect(error).toBeLessThan(.05);
      expect(shine).toBeGreaterThan(.8);
      expect(trail.visible).toBe(false);
      r.dispose();
    }
  }
});
