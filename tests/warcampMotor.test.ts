import {describe,it,expect} from 'vitest';
import {Vehicle} from '../src/sim/Vehicle';
import {drive} from '../src/warcamp/MotorPool';

const make=()=>new Vehicle(1,{x:55,z:10,yaw:0,type:'rover',team:0});
describe('Closed driving course',()=>{
  it('accelerates, turns, brakes and resets without spending supplies',()=>{
    const v=make();
    for (let i=0;i<60;i++)drive(v,1/60,0,1,false);
    expect(v.pos.z).toBeLessThan(5);
    drive(v,.05,1,1,false);
    expect(v.yaw).toBeLessThan(0);
    for(let i=0;i<60;i++)drive(v,1/60,0,0,true);
    expect(v.speed).toBe(0);
    expect(v.fuel).toBe(100);
    v.reset();
    expect(v.pos.z).toBe(10);
  });
  it('stays inside the course while driving in any direction',()=>{
    for(let i=0;i<16;i++){
      const v=make();
      v.yaw=Math.PI*i/8;
      for(let n=0;n<300;n++)drive(v,.05,0,1,false);
      expect(v.pos.x).toBeGreaterThan(47);
      expect(v.pos.x).toBeLessThan(82);
      expect(v.pos.z).toBeGreaterThan(-34);
      expect(v.pos.z).toBeLessThan(31);
    }
  });
});
