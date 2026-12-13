import { expect, test } from 'vitest';
import { fieldBattle } from '../src/core/Battlefields';
import { GeoAcc } from '../src/world/Geo';
import { roomPoint } from '../src/world/Indoor';
import { trenchDist } from '../src/world/Layout';
import { ravenChapel } from '../src/world/RavenChapel';
import { validateMap } from '../src/world/Validate';
import { world, match, run, seed, sane, cleanup } from './harness';

const id = 'ravenspike';

test('Ravenspike keeps craters and buildings clear of the four trench loops', () => {
  const w = world(id);
  expect(validateMap(w.def,w.terrain,w.nav).warnings).toEqual([]);
  const lines = w.def.trenches;
  expect(lines.filter(p => p[0][0]===p.at(-1)![0] && p[0][1]===p.at(-1)![1])).toHaveLength(4);
  for (const p of w.def.props) expect(trenchDist(p.x,p.z),p.k+' '+p.x+','+p.z).toBeGreaterThan(3);
  for (const p of w.def.paint!) {
    expect(trenchDist(p.x,p.z)).toBeGreaterThan(5);
    const y = w.terrain.heightAt(p.x,p.z);
    const lip = [0,1,2,3].map(i=>w.terrain.heightAt(p.x+p.r*Math.cos(i*Math.PI/2),p.z+p.r*Math.sin(i*Math.PI/2)));
    expect(Math.max(...lip)-y).toBeGreaterThan(.6);
  }
});

test('Ravenspike blockhouse routes gain a second entrance after a breach', () => {
  const w = world(id);
  seed(73);
  const m = match(w, fieldBattle(id,'invasion'));
  try {
    const rooms = m.dyn.indoor.rooms.filter(r => r.z>50 && Math.abs(r.x)<100);
    expect(rooms).toHaveLength(4);
    for (const room of rooms) {
      const from = {...roomPoint(room,0,room.d/2+3),y:room.y};
      const route = () => m.dyn.indoor.route(from,room,room.y,m.time);
      expect(route()?.stops[0].passage).toBe(room.door);
      m.damageSection(room.rear!,3);
      m.update(.05);
      expect(route()?.stops[0].passage).toBe(room.rear);
      expect(room.rear?.col).toBeNull();
    }
  } finally { cleanup(w,m); }
});

test('Ravenspike chapel, smoking aisles and strongpoints share the field geometry budget', () => {
  const w = world(id), near = new GeoAcc(), vista = new GeoAcc();
  const h = (x:number,z:number)=>w.terrain.heightAt(x,z);
  let plumes=0;
  ravenChapel({map:w.def, h, acc:()=>near, vista, smoke:(x,y,z)=>{
    expect(y).toBeGreaterThan(h(x,z));
    plumes++;
  }});
  expect(plumes).toBeGreaterThanOrEqual(4);
  for (const g of [near,vista]) {
    expect(g.vertexCount).toBeGreaterThan(0);
    for (const a of [g.pos,g.nor,g.col]) expect(a.every(Number.isFinite)).toBe(true);
  }
  expect((near.vertexCount+vista.vertexCount)/3).toBeLessThanOrEqual(15000);
});

const battles = [
  ['frontlines','signature','ADCBE'],['invasion','breakthrough','ADEC'],['conquest','three-lanes','ACE'],
  ['conquest','signature','ADCBE'],['tdm','signature',''],['koth','signature','C'],
] as const;

test.each(battles)('Ravenspike %s / %s deploys infantry along the intended route', (mode,layer,order) => {
  const w = world(id);
  seed(18);
  const m = match(w,{...fieldBattle(id,mode),layer});
  try {
    expect(m.chain.map(i=>m.objectives[i].def.id).join('')).toBe(order);
    expect(m.vehicles).toHaveLength(0);
    const captures: string[] = [];
    m.ev.on('capture', e => { if (e.team>=0) captures.push(e.obj.def.id); });
    run(m,240);
    expect(sane(m)).toBe('');
    for (const team of m.teams) expect(team.some(s=>s.kills>0)).toBe(true);
    if (mode==='invasion') expect(captures.slice(0,2)).toEqual(['A','D']);
    else if (mode!=='tdm') expect(captures).toContain('C');
  } finally { cleanup(w,m); }
});
