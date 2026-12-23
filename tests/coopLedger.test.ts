import {it,expect} from 'vitest';
import {battlefield} from '../server/live/field';
import {archiveStep} from '../src/world/atlas/Vale';
import {syncJourney} from '../src/sim/LiveExpedition';

it('opens the Ledger Steps seal and counts a guest at the departure mark over a nearer host',()=>{
  const seats=Array.from({length:2},(_,i)=>({id:'p'+i,ws:true,last:0,dx:0,dz:0,action:false,aid:0}));
  const sim=battlefield(seats,true,{map:'ledger',mode:'survival',side:0,seed:123});
  try{
    const m=sim.match,[host,guest]=m.teams[0];
    const sealed=()=>m.col.all.some(c=>c.x===30&&c.z===0&&c.hx===.35&&c.hz===3);
    const visit=(x:number,z:number,tick:number)=>{
      guest.pos.set(x,m.terrain.heightAt(x,z),z);
      sim.step(tick);
      return sim.world().expedition?.archive;
    };
    expect(visit(-41,0,1)).toBe(1);
    expect(sealed()).toBe(true);
    expect(visit(-4,-13,2)).toBe(2);
    expect(sealed()).toBe(false);
    const state=sim.world().expedition;
    const client=Object.create(m);
    syncJourney(client,state);
    expect(archiveStep(client)).toBe(2);
    host.pos.set(41,2,0);
    expect(visit(41,-3,3)).toBe(2);
    expect(visit(41,4,4)).toBe(3);
    expect(visit(-95,0,5)).toBe(4);
    expect(sim.winner).toBe(0);
  }finally{sim.dispose();}
},30000);
