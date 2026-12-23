import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { CLASS_IDS } from '../src/config';
import { damp, smoothstep } from '../src/core/math';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { Soldier } from '../src/sim/Soldier';

const frame = (dt:number) => ({dt,t:1,lie:0,move:0,crouch:0,prone:0,reviving:false,kick:0,ground:()=>0});

it.each(['idle','run','knock'])('keeps joints continuous and soles above ground when falling from %s and recovering',kind=>{
  const dt=1/60;
  for(const id of [2,3])for(const cls of CLASS_IDS) {
    const s=new Soldier(id,'Faller',0,cls);
    s.state='alive';
    const rig=new CharacterRig(s,null), f=frame(dt);
    const j=rig.joints, shoes=[...rig.boot,...rig.toes];
    const body=[j.hips,j.head,...j.armL,...j.legL,...shoes];
    const v=new Vector3(),last=body.map(()=>new Vector3());
    const max=[0,0,0];
    let lowest=0;
    for(let i=-20;i<110;i++) {
      const down=i>=0&&i<52;
      if(i===0)s.impact(f.t,-1,-.4,60,true);
      s.gait.begin(s);
      if(kind==='knock')s.knockdownT=down?(52-i)*dt:0;
      else s.state=down?'down':'alive';
      s.reviveProg=s.state==='down'?i/52:0;
      if(!down&&kind==='run')s.pos.z-=6.5*dt;
      s.gait.finish(s,dt);
      f.t+=dt;
      // The knockdown timer starts recovery before input unlocks.
      f.lie=s.knockdownT>0 ? Math.min(damp(f.lie,1,14,dt),smoothstep(0,.32,s.knockdownT)) :
        damp(f.lie,down?1:0,down?7:5,dt);
      f.move=damp(f.move,kind==='run'&&!down?1:0,13,dt);
      rig.update(s,f);
      rig.root.updateMatrixWorld(true);
      body.forEach((b,n)=>{
        b.getWorldPosition(v);
        const k=n<2?0:n<4?1:2;
        if(i>=0)max[k]=Math.max(max[k],v.distanceTo(last[n]));
        last[n].copy(v);
      });
      if(i>=0)for(const shoe of shoes) {
        const attr=shoe.geometry.attributes.position;
        for(let n=0;n<attr.count;n++)
          lowest=Math.min(lowest,v.fromBufferAttribute(attr,n).applyMatrix4(shoe.matrixWorld).y);
      }
      if(i===46&&kind!=='knock') {
        expect(rig.interaction.reaction.lie).toBe(1);
        expect(rig.interaction.reaction.care).toBeGreaterThan(.7);
      }
    }
    const label=cls+' '+id;
    expect.soft(max[0],label+' head or hip').toBeLessThan(.155);
    expect.soft(max[1],label+' elbow').toBeLessThan(.17);
    expect.soft(max[2],label+' knee or shoe').toBeLessThan(.18);
    expect.soft(lowest,label+' shoe').toBeGreaterThan(-.003);
    expect.soft(rig.interaction.reaction.lie,label+' back on feet').toBe(0);
    rig.disposeCape();
  }
});

it('leans away from impact, carries the current pose across interruptions and resets on respawn',()=>{
  function sample(rate:number,source:number){
    const s=new Soldier(3,'Recovering',0,'support');
    s.state='alive';
    const rig=new CharacterRig(s,null),f=frame(1/rate);
    const reaction=rig.interaction.reaction;
    const step=(down:boolean)=>{
      s.state=down?'down':'alive';
      f.t+=f.dt;
      f.lie=damp(f.lie,down?1:0,down?7:5,f.dt);
      rig.update(s,f);
    };
    step(false);
    s.impact(f.t,source,0,54);
    for(let i=0;i<rate/6;i++)step(true);
    const tilt=reaction.bank;
    const lie=reaction.lie;
    expect(lie).toBeGreaterThan(.25);
    expect(lie).toBeLessThan(.6);
    step(false);
    expect(reaction.lie).toBeLessThan(lie);
    expect(reaction.lie).toBeGreaterThan(lie-.013);
    const halfway=reaction.lie;
    step(true);
    expect(reaction.lie).toBeGreaterThan(halfway);
    expect(reaction.lie).toBeLessThan(halfway+.02);
    s.spawnCount++;
    f.lie=0;
    step(false);
    expect(reaction.lie).toBe(0);
    expect(reaction.bank).toBe(0);
    expect(s.pos.length()).toBe(0);
    rig.disposeCape();
    return {tilt,lie};
  }
  const left=sample(30,-1),right=sample(120,1);
  expect(left.tilt).toBeGreaterThan(.5);
  expect(right.tilt).toBeCloseTo(-left.tilt,5);
  expect(right.lie).toBeCloseTo(left.lie,5);
});
