import {expect,it} from 'vitest';
import {Winch,nextContact,riverOrder} from '../src/warcamp/Winch';

it('requires two accurate pulls for each contact and leaves the medal until last',()=>{
  const w=new Winch();
  for(const [i,id] of riverOrder.entries()){
    expect(nextContact(riverOrder.slice(0,i),0)).toBe(id);
    w.cast(id,false);
    w.pull();
    expect(w.phase).toBe('cast');
    w.tick(1.09);
    for(const phase of ['lock','haul']){
      expect(w.phase).toBe(phase);
      w.tick((2.5-i*.16)*w.center);
      expect(w.aligned).toBe(true);
      w.pull();
    }
    expect(w.phase).toBe('lifting');
    expect(w.score).toBe(100);
    w.tick(1.2);
    expect(w.ready).toBe(true);
  }
  expect(nextContact(riverOrder,4)).toBe('casing');
});
it('loses missed contacts, respects recovery and supports a stationary assisted lock',()=>{
  const w=new Winch();
  w.cast('anchor',false);
  w.tick(1.1);
  w.pull();
  expect(w.phase).toBe('lost');
  expect(w.ready).toBe(false);
  w.tick(1.2);
  w.cast('anchor',false);
  w.tick(1.1);
  w.tick(12);
  expect(w.phase).toBe('lost');
  w.reset();
  w.cast('kettle',true);
  w.tick(1.1);
  w.tick(40);
  w.pull();
  w.tick(40);
  w.pull();
  expect(w.phase).toBe('lifting');
  w.reset();
  expect(w.phase).toBe('ready');
});
