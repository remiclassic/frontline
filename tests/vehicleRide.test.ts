import {expect,it,afterEach} from 'vitest';
import {Vector3,Euler} from 'three/webgpu';
import {Vehicle} from '../src/sim/Vehicle';
import {seatTransform} from '../src/render/SeatLayout';
import {match,world,seed} from './harness';
import type {Match} from '../src/sim/Match';
import {traceCrew} from '../src/sim/CrewTrace';

let active:Match|undefined;
afterEach(()=>{active?.disposeBattleObjects();active=undefined;});

it('compresses a single tyre at a bump, then settles without residual bounce',()=>{
  const v=new Vehicle(0,{x:0,z:0,yaw:0,type:'rover',team:0});
  const s=v.suspension;
  const level=()=>0;
  s.step(v,1/60,level,-1);
  s.step(v,1/60,(x,z)=>x<0&&z<0?.16:0,-1);
  expect(s.travel[0]).toBeGreaterThan(.14);
  expect(Math.abs(s.travel[1])).toBeLessThan(.01);
  expect(v.pitch).toBeGreaterThan(0);
  expect(v.roll).toBeLessThan(0);
  for(let i=0;i<120;i++)s.step(v,1/60,level,-1);
  expect(Math.abs(v.pos.y)+Math.abs(v.roll)+Math.abs(v.pitch)).toBeLessThan(.00001);
});

it.each([30,60,120])('responds to load transfer and terrain at %i Hz',hz=>{
  const v=new Vehicle(0,{x:0,z:0,yaw:0,type:'truck',team:0});
  for(let i=0;i<hz;i++){
    v.speed=i*12/hz;
    v.suspension.step(v,1/hz,()=>0,-1);
  }
  expect(v.pitch).toBeCloseTo(.03,3);
  for(let i=0;i<hz;i++)v.suspension.step(v,1/hz,(x,z)=>.06*x-.12*z,-1);
  expect(v.pitch).toBeCloseTo(Math.atan(.12),3);
  expect(v.roll).toBeCloseTo(Math.atan(.06),3);
});

function setup(){
  seed(461);
  const m=active=match(world('valley'),{teamSize:6,events:false});
  const v=m.vehicles.find(q=>q.type==='rover'&&!q.mech&&q.variant==='standard'&&q.team!==m.player.team)!;
  const enemy=m.teams[v.team][0];
  m.spawn(m.player,'hq');m.spawn(enemy,'hq');
  v.pos.set(0,100,0);v.yaw=v.pitch=v.roll=0;
  enemy.pos.copy(v.pos);
  expect(m.enterVehicle(enemy,v)).toBe(true);
  return {m,v,enemy};
}
it('kills the exposed driver, frees the seat and leaves the hull intact',()=>{
  const {m,v,enemy}=setup();
  const hp=v.hp;
  const shot=(y:number)=>m.trace(m.player.team,-8,100+y,-.04,1,0,0,20,null,m.player);
  expect(shot(.91).vehicle).toBe(v);
  expect(shot(1.56).head).toBe(false);
  expect(shot(1.56).soldier).toBe(enemy);
  const hit=shot(1.92);
  expect(hit.soldier).toBe(enemy);expect(hit.head).toBe(true);
  m['impact'](m.player,hit,500,hit.head);
  expect(enemy.state).toBe('dead');
  expect(v.driver).toBeNull();expect(v.hp).toBe(hp);
});

it('respects walls, same-team filtering and self-vehicle exclusion',()=>{
  const {m,v,enemy}=setup();
  const trace=()=>m.trace(m.player.team,-8,101.92,-.04,1,0,0,20,null,m.player);
  expect(m.trace(enemy.team,-8,101.92,-.04,1,0,0,20,null,enemy).soldier).toBeNull();
  expect(m.trace(m.player.team,-8,101.92,-.04,1,0,0,20,v,m.player).soldier).toBeNull();
  m.col.addBox(-4,0,.15,2,0,98,105);
  expect(trace().type).toBe('world');
});

it('tracks a passenger through pitch, bank and yaw and rejects shots through the floor',()=>{
  const {v,enemy}=setup();
  v.seats[0]=null;v.seats[3]=enemy;enemy.seat=3;
  v.pitch=.16;v.roll=-.07;v.yaw=.68;
  const basis=new Euler(v.pitch,v.yaw,v.roll,'YXZ');
  const p=new Vector3();
  seatTransform(v,3,p);
  p.y+=1.19;p.applyEuler(basis).add(v.pos);
  const fire=(d:Vector3)=>{
    d.applyEuler(basis);
    const o=p.clone().addScaledVector(d,-7);
    return traceCrew(v,[enemy],undefined,o.x,o.y,o.z,d.x,d.y,d.z,12);
  };
  expect(fire(new Vector3(-1,0,0))?.soldier).toBe(enemy);
  expect(fire(new Vector3(0,1,0))).toBeNull();
});
