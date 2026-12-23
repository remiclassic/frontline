import { expect, it } from 'vitest';
import { BlackwakeRun, type WakeSave } from '../src/sim/Blackwake';
import { range } from '../src/sim/DungeonFloor';

const idle={x:0,z:0,attack:false,dodge:false,skill:false,use:false};
const base={difficulty:'normal' as const,assist:false,medic:false};
const checkpoint=(room:WakeSave['room']):WakeSave=>({room,clues:1,secret:false,shortcut:true});

for(const difficulty of ['normal','veteran'] as const)for(const route of [undefined,'alongside','beacon'] as const){
  it('contests repeated strafing on the landing · '+(route??'mole')+' '+difficulty,()=>{
    const r=new BlackwakeRun({...base,difficulty,route});
    const start=r.foes.map(f=>({x:f.x,z:f.z}));
    let pressed=false,moved=0;
    for(let i=0;i<30*15&&!r.dead;i++){
      const x=r.hero.x>5?-1:r.hero.x<-5?1:Math.sign(Math.sin(i/30*1.6));
      r.step(1/30,{...idle,x});
      if(r.shield<r.shieldMax)pressed=true;
      moved=Math.max(moved,start.filter((s,index)=>range(s,r.foes[index])>1).length);
    }
    expect(pressed).toBe(true);
    expect(moved).toBeGreaterThanOrEqual(2);
  });
}

it('allows both stopping the alarm and surviving the response without a second wave',()=>{
  const clear=new BlackwakeRun(base),late=new BlackwakeRun(base);
  for(const f of clear.foes)if(f.kind==='watch'&&f.z>0)clear.fieldStrike(f,500,true,false,false);
  expect(clear.signalTime).toBeUndefined();
  expect(new BlackwakeRun(base,checkpoint(0)).signalTime).toBeUndefined();
  expect(new BlackwakeRun({...base,difficulty:'story'}).signalTime).toBeUndefined();
  for(const r of [clear,late]){
    r.hero.invulnerable=40;
    for(let i=0;i<30*24;i++)r.step(1/30,idle);
    expect(r.foes.filter(f=>f.kind==='warden')).toHaveLength(r===late?1:0);
    expect(r.foes.filter(f=>f.kind==='caller')).toHaveLength(r===late?1:0);
    expect(r.signalTime).toBeUndefined();
  }
});

function loneWatch(){
  const r=new BlackwakeRun(base,checkpoint(0));
  const guard=r.guards[0];
  // Isolate one sentry with an open lane. Moving it away from the gate
  // must not change which member of the original patrol owns that gate.
  Object.assign(guard,{x:0,z:11});
  r.foes=[guard];
  r.ally.hp=0;
  return r;
}

it('keeps a gate shut until the original guards fall, even after they cross the bridge',()=>{
  const r=loneWatch();
  r.step(.1,idle);
  expect(r.objective).toBe('Clear the gate patrol');
  expect(r.fixtures.find(f=>f.kind==='gate')!.active).toBe(false);
  r.fieldStrike(r.foes[0],1000,true,false,false);
  r.step(.1,idle);
  expect(r.objective).toBe('Enter Blackwake');
  expect(r.fixtures.find(f=>f.kind==='gate')!.active).toBe(true);
});

it('locks the line on a committed volley, and smoke blocks a shot already winding up',()=>{
  for(const smoke of [false,true]){
    const r=loneWatch();
    for(let i=0;i<90&&!r.zones.length;i++)r.step(1/30,idle);
    const shot=r.zones[0],yaw=shot.yaw;
    expect(shot.source?.kind).toBe('watch');
    r.obscured=()=>smoke;
    r.hero.x+=.25;
    for(let i=0;i<40&&shot.age<shot.delay;i++)r.step(1/30,idle);
    expect(shot.age).toBeGreaterThanOrEqual(shot.delay);
    expect(shot.yaw).toBe(yaw);
    expect(r.shield===r.shieldMax).toBe(smoke);
  }
});

it('protects the next singer even when a blast hits all three in one update',()=>{
  const r=new BlackwakeRun(base,checkpoint(2));
  r.hero.z=6;
  r.step(.1,{...idle,use:true});
  for(const f of r.foes)r.fieldStrike(f,1000,false,false,true);
  expect(r.foes.filter(f=>f.hp)).toHaveLength(2);
  expect(r.anchor?.kind).toBe('chime');
  expect(r.target).toBe(r.anchor);
  Object.assign(r.hero,{x:r.anchor!.x,z:r.anchor!.z});
  r.step(.1,idle);
  expect(r.anchor).toBeUndefined();
  expect(r.foes.filter(f=>f.hp).every(f=>!f.invulnerable)).toBe(true);
});

it('requires a sustained hold after a burst crosses a flood threshold and resets that hold on retry',()=>{
  const r=new BlackwakeRun({...base,difficulty:'veteran'},checkpoint(3));
  const boss=r.foes[0];
  r.fieldStrike(boss,5000,true,false,false);
  r.step(.1,idle);
  expect(boss.hp).toBeCloseTo(boss.max*2/3,1);
  expect(r.anchor?.kind).toBe('chain');
  const a=r.anchor!;
  Object.assign(r.hero,{x:a.x,z:a.z});
  r.step(.25,idle);
  const before=a.progress;
  expect(before).toBeGreaterThan(0);
  r.hero.x=0;
  r.step(.15,idle);
  expect(a.progress).toBeLessThan(before);
  const hp=boss.hp;
  r.fieldStrike(boss,5000,true,false,false);
  expect(boss.hp).toBe(hp);
  r.restart();
  expect(r.anchor).toBeUndefined();
  expect(r.boss?.hp).toBe(r.boss?.max);
});
