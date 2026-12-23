import {expect,it} from 'vitest';
import {Lists} from '../src/sim/Lists';
import {MeleeRig} from '../src/render/MeleeRig';
import {ProtectorBody} from '../src/render/ProtectorBody';

it('plays both Protector roles in a real grandstand fight before crediting a single knockout',()=>{
  const match=new Lists(null,98);
  match.step(3);
  const moves=new Set<string>(),track=new ProtectorBody();
  for(let i=0;i<3600;i++){
    match.step(1/60);
    for(const f of match.fighters){
      track.sample(f,f.progress,i/60,false);
      if(track.clip&&track.weight===1)moves.add(track.clip);
    }
    const pair=match.fighters.find(f=>f.execution)?.execution;
    if(!pair)continue;
    expect(moves.size).toBeGreaterThan(1);
    const {source,target}=pair,score=source.kos;
    const rigs=[new MeleeRig(source),new MeleeRig(target)];
    let paired=0,ko=0;
    for(let j=0;j<300&&source.execution;j++){
      expect(target.hp).toBe(1);
      expect(source.kos).toBe(score);
      expect(target.execution).toBe(pair);
      rigs[0].tick(source,1/60,j/60,true);
      rigs[1].tick(target,1/60,j/60,true);
      expect(rigs.map(r=>r.protector.clip)).toEqual([pair.attack,pair.reaction]);
      for(const rig of rigs){
        rig.root.updateMatrixWorld(true);
        expect(rig.weapon.matrixWorld.elements.every(Number.isFinite)).toBe(true);
      }
      if(rigs.every(r=>r.protector.weight===1))paired++;
      ko+=match.step(1/60).filter(e=>e.kind==='ko'&&e.target===target.id).length;
    }
    expect(paired).toBeGreaterThan(60);
    expect(ko).toBe(1);
    expect(source.kos).toBe(score+1);
    expect(target.hp).toBe(0);
    expect(target.phase).toBe('down');
    target.reset(0,0,0);
    expect(target.execution).toBeUndefined();
    rigs.forEach(r=>r.dispose());
    return;
  }
  throw Error('No execution in the first minute');
});

it('cycles all three matched takes for each weapon family and keeps both roots inside the ring',()=>{
  const match=new Lists(null,37);
  const target=match.fighters[5];
  const variants=new Set<string>();
  for(const arm of ['sabre','axe','maul'] as const){
    const attacker=match.fighters.find(f=>f.team===0&&f.weapon===arm)!;
    for(let i=0;i<3;i++){
      attacker.reset(0,-6.5,0);
      target.reset(0,-7.8,Math.PI);
      target.hp=1;
      for(let j=0;j<120&&!attacker.execution;j++){
        attacker.advance(1/120,j?{}:{attack:'slash'},[]);
        attacker.contacts([attacker,target],[]);
      }
      const e=attacker.execution!;
      expect(e).toBeDefined();
      variants.add(e.attack);
      const a=new ProtectorBody(),b=new ProtectorBody();
      for(let j=0;j<500&&attacker.execution;j++){
        attacker.advanceExecution(1/120,[]);
        if(!attacker.execution)break;
        a.sample(attacker,0,0,false);
        b.sample(target,0,0,false);
        if(!Number.isFinite(a.pose.chest.w+b.pose.chest.w))throw Error(e.attack);
        if(Math.abs(attacker.z)>8||Math.abs(target.z)>8)throw Error('Crossed rail');
      }
      expect(target.hp).toBe(0);
      expect(target.execution?.reaction).toBe(e.attack.replace('Execution','Executed'));
    }
  }
  expect(variants.size).toBe(9);
});

it('lets the player pick a matched finisher with the lethal strike and regains control after the pair separates',()=>{
  for(const [weapon,family] of [['longsword','Sword'],['sabre','Sword'],['axe','Axe'],['maul','Mace']] as const){
    for(const [strike,take] of [['slash',1],['thrust',2],['overhead',3]] as const){
      const m=new Lists(weapon,52,'kite',true),p=m.player!,enemy=m.fighters[5];
      m.step(1.5);
      p.reset(0,.64,0);
      enemy.reset(0,-.64,Math.PI);
      enemy.hp=9;
      m.step(1/120,{attack:strike});
      for(let i=0;i<115&&!p.execution;i++)m.step(1/120);
      const pair=p.execution!;
      expect(pair?.source).toBe(p);
      expect(pair.attack).toBe(family+'_Execution'+take);
      expect(pair.reaction).toBe(family+'_Executed'+take);
      expect(enemy.hp).toBe(1);
      expect(m.winner).toBeNull();
      const ko=m.step(pair.end/30+.05,{attack:'overhead',yaw:Math.PI,dodge:true}).filter(e=>e.kind==='ko');
      expect(ko).toHaveLength(1);
      expect(m.winner).toBe(0);
      expect(p.execution).toBeUndefined();
      m.step(3.25);
      m.step(.03,{attack:'thrust'});
      expect(p.phase).toBe('windup');
      expect(p.strike).toBe('thrust');
    }
  }
});

it('protects a player finisher from a third fighter and resumes the active round',()=>{
  const m=new Lists('sabre',22,'kite'),p=m.player!,enemy=m.fighters[5],extra=m.fighters[6];
  m.step(3);
  p.reset(0,.6,0);
  enemy.reset(0,-.6,Math.PI);
  enemy.hp=1;
  // Resolve the opening without the AI choosing a random guard.
  for(let i=0;i<90&&!p.execution;i++){
    p.advance(1/120,i?{}:{attack:'slash'},[]);
    p.contacts(m.fighters,[]);
  }
  expect(p.execution?.source).toBe(p);
  extra.reset(0,1.7,0);
  for(let i=0;i<110;i++){
    extra.advance(1/120,i?{}:{attack:'slash'},[]);
    extra.contacts([p,enemy,extra],[]);
  }
  expect(p.hp).toBe(100);
  expect(enemy.hp).toBe(1);
  m.step(2.75);
  expect(p.kos).toBe(1);
  expect(m.phase).toBe('fight');
  m.step(.02,{dodge:true});
  expect(p.phase).toBe('dodge');
});

it('plays the victim track when the trainer finishes the player and clears it before the next duel',()=>{
  const m=new Lists('axe',1,'none',true),p=m.player!,body=new ProtectorBody();
  m.step(1.5);
  p.hp=1;
  for(let i=0;i<600&&!p.execution;i++)m.step(1/120);
  const e=p.execution!;
  expect(e.target).toBe(p);
  m.step(.6,{dodge:true,guard:true});
  body.sample(p,p.progress,0,false);
  expect(body.clip).toBe(e.reaction);
  expect(body.weight).toBe(1);
  m.step(e.end/30);
  expect(m.winner).toBe(1);
  m.step(1.8);
  expect(p.hp).toBe(100);
  expect(p.execution).toBeUndefined();
});

it('samples the same full-body player combo when windup frames are skipped',()=>{
  const m=new Lists('sabre',55,'kite'),p=m.player!;
  const normal=new ProtectorBody(),sparse=new ProtectorBody();
  const clips=new Set<string>();
  for(let i=0;i<540;i++){
    p.advance(1/120,p.phase==='idle'?{attack:'slash'}:{},[]);
    normal.sample(p,p.progress,i/120,false);
    if(p.phase!=='release')continue;
    sparse.sample(p,p.progress,i/120,false);
    expect(sparse.clip).toBe(normal.clip);
    expect(sparse.weight).toBe(1);
    clips.add(sparse.clip!);
  }
  expect(clips.size).toBe(4);
});
