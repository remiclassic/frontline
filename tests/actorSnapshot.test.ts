import {expect,it} from 'vitest';
import {actorFocus,ACTOR_WORDS,RemoteActors} from '../src/core/ActorSnapshot';
import {BattleFilm} from '../src/core/BattleFilm';
import {TAU} from '../src/core/math';
import {AIBrain} from '../src/sim/AI';
import {Soldier} from '../src/sim/Soldier';
import {Vehicle} from '../src/sim/Vehicle';
import {cleanup,match,world} from './harness';

function setup(){
  const p=new Soldier(12,'Hawthorn',0,'rifleman'),q=new Soldier(92,'Rivet',1,'medic');
  const roster=[p,q],fleet=[new Vehicle(25,{x:0,z:0,yaw:0,team:0,type:'truck'})];
  for(const s of roster){s.state='alive';s.spawnCount=1;s.gait.active=true;}
  const capture=(t:number)=>RemoteActors.capture(t,roster,fleet);
  return {p,q,fleet,capture,remote:new RemoteActors(roster,fleet)};
}

it('samples reordered snapshots without a backwards step at the phase or yaw seam',()=>{
  const {p,capture,remote}=setup();
  p.walkPhase=TAU-.15;p.yaw=Math.PI-.08;p.gait.mode='run';p.gait.vx=4;
  const first=capture(1);
  p.pos.x=.5;p.walkPhase=.15;p.yaw=-Math.PI+.08;p.gait.vx=6;
  const second=capture(1.1);
  expect(remote.sample(1)).toBe(false);
  expect(remote.push(second)).toBe(true);
  expect(remote.push(first)).toBe(true);
  expect(remote.push(second)).toBe(false);
  second.people.fill(0); // sender or transport may reuse its storage
  for(const hz of [20,60,120]){
    for(let i=0;i<=hz/10;i++){
      remote.sample(1+i/hz);
      const s=remote.people[0],f=i*10/hz;
      expect(s.pos.x).toBeCloseTo(.5*f,5);
      expect(Math.sin(s.walkPhase)).toBeCloseTo(Math.sin(-.15+.3*f),5);
      expect(Math.sin(s.yaw)).toBeCloseTo(Math.sin(Math.PI-.08+.16*f),5);
      expect(s.gait.vx).toBeCloseTo(4+2*f,5);
      expect(s.gait.landingTime).toBe(Infinity);
    }
  }
  expect(p.gait.vx).toBe(6);
});

it('times hits, throws, reloads and gestures while holding discrete slot and movement state',()=>{
  const {p,capture,remote}=setup();
  p.gesture='signal';p.gestureUntil=3.2;p.reloadT=.7;p.gait.mode='walk';p.treatT=.25;
  remote.push(capture(2));
  p.impact(2.08,-3,0,12);p.throwAt=2.12;p.gesture='cheer';p.cur=1;p.reloadT=0;
  p.gait.mode='dodge';p.gait.dodge=1;p.gait.dodgePhase=.1;p.treatT=.65;
  remote.push(capture(2.2));
  const s=remote.people[0];
  remote.sample(2.05);
  expect(s.impactAt).toBe(-99);
  remote.sample(2.1);
  expect(s.impactAt).toBeCloseTo(2.08);expect(s.impactX).toBeGreaterThan(0);
  expect(s.throwAt).toBe(-99);expect(s.reloadT).toBeCloseTo(.6);expect(s.treatT).toBeCloseTo(.45);
  expect([s.cur,s.gesture,s.gait.mode,s.gait.dodge]).toEqual([0,'signal','walk',0]);
  remote.sample(2.15);expect(s.throwAt).toBeCloseTo(2.12);
  remote.sample(2.2);
  expect([s.cur,s.gesture,s.gait.mode,s.gait.dodge]).toEqual([1,'cheer','dodge',1]);
  remote.sample(2.05);expect(s.impactAt).toBe(-99);
  expect(p.cur).toBe(1);
});

it('isolates patient, control and terrain anchors and never interpolates across a respawn or seat change',()=>{
  const {p,q,capture,remote,fleet}=setup();
  p.dragging=q;p.carrying=true;q.state='down';q.draggedBy=p;q.reviver=p;q.reviveProg=.45;
  p.vaultPoint={x:2,y:3,z:4};p.ladder={x:1,z:2,yaw:.25,y0:3,y1:5};
  remote.push(capture(1));
  p.vaultPoint.x=100;p.ladder.y1=55;p.carrying=false;p.dragging=null;q.draggedBy=q.reviver=null;
  p.vehicle=fleet[0];p.seat=0;p.pos.x=1;
  remote.push(capture(1.2));
  p.spawnCount++;p.pos.x=2;
  remote.push(capture(1.4));
  fleet[0].speed=13;
  expect(remote.fleet[0].speed).toBe(0);
  const [a,b]=remote.people;
  remote.sample(1.1);
  expect(a.pos.x).toBe(0);expect(a.dragging===b&&b.draggedBy===a&&b.reviver===a).toBe(true);
  expect(a.vaultPoint?.x).toBe(2);expect(a.ladder?.y1).toBe(5);
  expect(b.reviveProg).toBeCloseTo(.45);
  remote.sample(1.3);
  expect(a.pos.x).toBe(1);expect(remote.fleet[0].seats[0]===a).toBe(true);
  expect(fleet[0].seats[0]).toBeNull();
  remote.sample(1.45);expect(a.pos.x).toBe(2);
  remote.sample(1);expect(remote.fleet[0].seats[0]).toBeNull();
});

it('rejects stale, malformed or mismatched packets and holds at the retained window',()=>{
  const {p,capture,remote}=setup();
  const bad=capture(0);
  expect(bad.people.length).toBe(2*ACTOR_WORDS);
  bad.people[2]=NaN;expect(remote.push(bad)).toBe(false);
  p.id++;expect(remote.push(capture(0))).toBe(false);p.id--;
  for(let i=1;i<=14;i++){p.pos.x=i;expect(remote.push(capture(i))).toBe(true);}
  expect(remote.push(capture(1))).toBe(false);
  remote.sample(0);expect(remote.people[0].pos.x).toBe(3);
  remote.sample(99);expect(remote.people[0].pos.x).toBe(14);
});

it('records the AI posture and visible target for replay without retaining a live brain or controller',()=>{
  const w=world('valley'),m=match(w,{teamSize:3});
  try{
    const p=m.soldiers.find(s=>!s.isPlayer)!;
    const brain=p.ai??=new AIBrain();
    p.state='alive';p.sprinting=false;p.reloadT=p.knockdownT=0;
    brain.target=m.player;brain.seen=true;p.gait.requestedX=2;
    const film=new BattleFilm(m);
    p.gait.requestedX=-1;brain.seen=false;brain.target=null;m.time+=.2;film.record();
    const frame=film.sample(film.start),actor=frame.people[m.soldiers.indexOf(p)];
    expect(actor.ai).toBeNull();expect(actor.aimWeight).toBe(1);
    expect(actorFocus(actor)?.target===frame.people[m.soldiers.indexOf(m.player)]).toBe(true);
    expect(actor.gait.requestedX).toBe(2);
    film.sample(film.end);expect(actor.aimWeight).toBe(0);expect(actorFocus(actor)?.target).toBeNull();
    expect(brain.target).toBeNull();
  }finally{cleanup(w,m);}
});
