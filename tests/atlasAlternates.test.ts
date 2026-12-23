import { expect,it } from 'vitest';
import {ATLAS_MAP_IDS,MAPS} from '../src/world/maps';
import {fieldModes,fieldBattle} from '../src/core/Battlefields';
import {cleanup,match,run,sane,seed,world} from './harness';

// Exercise the actual options exposed by the field selector, including replay
// on a cached world. Atlas proposals with no game mode remain outside this list.
for(const id of [...ATLAS_MAP_IDS,'amber']){
  const options=fieldModes(MAPS[id]);
  for(const mode of options.slice(1)){
    it(id+' / '+mode+' starts and simulates on the authored layout',()=>{
      seed(44);
      const w=world(id),b=fieldBattle(id,mode,true);
      expect(b.mode).toBe(mode);
      const m=match(w,b);
      try{
        if(m.player.state!=='alive')m.spawn(m.player,'hq');
        run(m,.5);
        expect(m.battle.mode).toBe(mode);
        expect(sane(m)).toBe('');
        expect(m.time).toBeGreaterThan(.4);
      }finally{cleanup(w,m);}
    },60000);
  }
}
