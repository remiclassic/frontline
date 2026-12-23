import {expect,it} from 'vitest';
import {battlefield} from '../server/live/field';
import {bellMission,freshBell} from '../src/sim/BellRun';
import type {Operation} from '../src/sim/LiveInfantry';
import {newHunter,validHunter} from '../src/core/Hunts';
import {equipSignatures} from '../src/sim/Signatures';

it('ignores a valid offline hunter record online and keeps verified hunt signatures per seat',()=>{
  const offline=newHunter();
  Object.assign(offline.records.stonemaw,{attempts:1,wins:1,best:90,crafted:true});
  offline.equipped='stonemaw';
  expect(validHunter(offline)).toBe(true);
  const seats=[JSON.stringify(offline),'frostfang'].map((hunter,i)=>({
    id:'p'+i,ws:true,last:0,dx:0,dz:0,action:false,aid:0,hunter
  }));
  const op={...bellMission({...freshBell(),id:'05',stage:'battle'}),seed:543} as Operation;
  const sim=battlefield(seats,true,op);
  try{
    const m=sim.match,[a,b]=m.teams[0];
    expect(m.liveSkills?.get(a)?.gear).toEqual({});
    expect(m.liveSkills?.get(b)?.gear?.rifleman).toBe('frostfang');
    // Solo still accepts the exact same crafted set.
    equipSignatures(m,offline);
    expect(m.signatureGear.rifleman).toBe('stonemaw');
    expect(m.liveSkills?.get(a)?.gear).toEqual({});
  }finally{sim.dispose();}
},30000);
