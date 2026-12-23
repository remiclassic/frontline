import {expect,test} from 'vitest';
import {fieldwork,syncFieldwork} from '../src/sim/LiveFieldwork';
import {world,match,cleanup} from './harness';

test('a replica resolves the other Captain’s skill and clears it after expiry',()=>{
  const w=world('valley'),m=match(w,{teamSize:4});
  try{
    const [local,remote]=m.teams[0];
    const pos=remote.pos.clone().set(12,3,15);
    m.liveSkills=new Map([[remote,{powers:{mending:{
      owner:remote,spawn:remote.spawnCount,pos,start:m.time,until:m.time+2,readyAt:m.time+30,
      shield:0,service:local,targets:[{entity:local,spawn:local.spawnCount}]
    }}}]]);
    const snapshot=()=>JSON.parse(JSON.stringify(fieldwork(m)));
    const wire=snapshot();
    m.liveSkills.clear();
    syncFieldwork(m,wire);
    const cast=m.liveSkills.get(remote)?.powers.mending;
    expect(cast?.owner).toBe(remote);
    expect(cast?.pos.equals(pos)).toBe(true);
    expect(cast?.service).toBe(local);
    expect(cast?.targets?.[0].entity).toBe(local);
    expect(m.liveSkills.get(local)).toBeUndefined();
    m.time+=3;
    syncFieldwork(m,snapshot());
    expect(m.liveSkills.get(remote)?.powers.mending).toBeUndefined();
  }finally{cleanup(w,m);}
});

