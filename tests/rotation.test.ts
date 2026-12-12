import { expect,it } from 'vitest';
import { DEFAULT_BATTLE } from '../src/config';
import { lists,rotate } from '../src/core/Rotation';
import { MAPS } from '../src/world/maps';
it('rotates legal regional presets without mutating custom settings',()=>{
  for(let list=0;list<lists.length;list++){
    const b={...DEFAULT_BATTLE,mode:'siege' as const};
    let previous='';
    for(let round=0;round<12;round++){
      const m=rotate(b,{list,start:42,round,ramp:true,signature:true});
      expect(MAPS[m.map]).toBeTruthy();
      expect(m.map).not.toBe(previous);
      if(m.mode==='siege')expect(MAPS[m.map].props.some(p=>p.k==='gatehouse')).toBe(true);
      if(list===1)expect(m.vehicles).toBe(false);
      expect(m.factions![0]).not.toBe(m.factions![1]);
      expect(m.difficulty).toBe(round<2?'casual':round<4?'normal':'veteran');
      previous=m.map;
    }
    expect(b.map).toBe(DEFAULT_BATTLE.map);
  }
});
