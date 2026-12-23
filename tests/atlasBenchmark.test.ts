import {fieldBattle} from '../src/core/Battlefields';
import {test,expect} from 'vitest';
import {world,match,run,sane,cleanup,seed} from './harness';
for(const id of (process.env.ATLAS_FIELDS || 'frostwatch,dust').split(',')){
 test('atlas benchmark '+id,()=>{
 seed(44);
 const begin=performance.now(), w=world(id), built=performance.now();
 const mode=w.def.modes[0] as import('../src/config').GameMode;
 const m=match(w,{...fieldBattle(id,mode),teamSize:Number(process.env.ATLAS_SIDE??12)});
 const start=performance.now();
 run(m,5);
 console.log(id,{buildMs:Math.round(built-begin),colliders:w.col.all.length,actors:m.soldiers.length,simulation5sMs:Math.round(performance.now()-start),heapMiB:Math.round(process.memoryUsage().heapUsed/1048576)});
 expect(sane(m)).toBe('');
 expect(Number.isInteger(w.nav.N)).toBe(true);
 cleanup(w,m);
 },60000);
}
