import { expect, it } from 'vitest';
import { Lists } from '../src/sim/Lists';

function drill(){
  const m=new Lists('sabre',42,'kite',true,true);
  m.step(1.5);
  return m;
}

it('drops an exposed fighter in a volley, then resets the drill',()=>{
  const m=drill();
  const hits=m.step(2.3).filter(e=>e.kind==='hit');
  expect(hits.map(e=>e.damage)).toEqual([34,34,32]);
  expect(m.winner).toBe(1);
  m.step(1.8);
  expect(m.player!.hp).toBe(100);
  expect(m.fighters[5].rifle?.rounds).toBe(3);
});

it('a late guard blocks a shot without parrying a bullet, but facing away exposes the player',()=>{
  const m=drill();
  m.step(1.16);
  expect(m.step(.15,{guard:true}).map(e=>e.kind)).toEqual(['block']);
  expect(m.player!.riposte).toBe(0);
  m.step(.5,{yaw:Math.PI,guard:true});
  expect(m.player!.hp).toBe(66);
});

it('can close behind the kite shield and exploit the reload to win with the sabre',()=>{
  const m=drill(),p=m.player!,foe=m.fighters[5];
  for(let i=0;i<1200&&m.phase==='fight'&&!p.execution;i++){
    const d=p.z-foe.z;
    const guard=!!foe.rifle!.rounds&&d>1.6;
    m.step(1/120,{guard,forward:d>1.22?1:0,attack:d<1.65&&p.phase==='idle'?'slash':undefined});
  }
  expect(m.blocks).toBe(3);
  expect(p.execution?.attack).toBe('Sword_Execution1');
  const health=p.hp;
  m.step(3);
  expect(p.hp).toBe(health);
  expect(foe.hp).toBe(0);
  expect(m.winner).toBe(0);
});


it('breaks an exhausted guard and rewards a timed dodge',()=>{
  const tired=drill();
  tired.step(1.2);
  tired.player!.stamina=5;
  expect(tired.step(.1,{guard:true}).map(e=>e.kind)).toEqual(['break']);
  expect(tired.player!.hp).toBeLessThan(100);
  const mobile=drill();
  mobile.step(1.2);
  expect(mobile.step(.1,{dodge:true,right:1}).map(e=>e.kind)).toContain('evade');
  expect(mobile.player!.hp).toBe(100);
});

