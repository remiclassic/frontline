import { describe, test, expect } from 'vitest';
import * as THREE from 'three';
import { Career, MEDALS, ACHIEVEMENTS, COSMETICS, CHALLENGES, DAILY_XP, dailyFor, dayKey, masteryOf, rankOf, type MatchSummary } from '../src/core/Career';
import { GeoAcc, recolor } from '../src/world/Geo';

const base: MatchSummary = { mode: 'conquest', result: 'loss', cls: 'rifleman', score: 0, kills: 0, deaths: 5, revives: 0, captures: 0, logistics: 0, built: 0, leadership: 0, topOfTeam: false, seconds: 300, map: 'valley', events: 0 };
const DAY = new Date(2026, 5, 10, 12).getTime();

describe('career progression', () => {
  test('a match gives experience, class experience, totals and a history entry', () => {
    const c = new Career();
    const r = c.record({ ...base, score: 1000, kills: 7 }, DAY);
    expect(r.xp).toBeGreaterThanOrEqual(1200);
    expect(c.data.classXp.rifleman).toBe(r.xp);
    expect(c.data.totals.kills).toBe(7);
    expect(c.data.history[0].map).toBe('valley');
    expect(r.achievements).toContain('first');
  });
  test('new medals are awarded on their conditions', () => {
    const s = { ...base, result: 'win' as const, deaths: 1, score: 2600, kills: 6, revives: 1, captures: 1, events: 2, seconds: 1300 };
    for (const k of ['samaritan', 'steadfast', 'workhorse', 'combined', 'longhaul']) expect(MEDALS[k].test(s), k).toBe(true);
    for (const k of ['samaritan', 'steadfast', 'workhorse', 'combined', 'longhaul']) expect(MEDALS[k].test(base), k).toBe(false);
  });
  test('class mastery levels rise with class experience', () => {
    expect(masteryOf(0).level).toBe(0);
    expect(masteryOf(1500).name).toBe('Trained');
    expect(masteryOf(1e6).level).toBe(5);
  });
  test('achievements unlock once, from lifetime totals', () => {
    const c = new Career();
    let got: string[] = [];
    for (let i = 0; i < 10; i++) got = got.concat(c.record({ ...base, kills: 12 }, DAY).achievements);
    expect(got.filter((k) => k === 'first').length).toBe(1);
    expect(got).toContain('veteran');
    expect(got).toContain('century');
    expect(Object.keys(ACHIEVEMENTS).length).toBeGreaterThanOrEqual(15);
  });
  test('World Tour needs a win on all five battlefields', () => {
    const c = new Career();
    for (const map of ['valley', 'dust', 'frost', 'iron']) c.record({ ...base, result: 'win', map }, DAY);
    expect(c.data.achievements.tour).toBeUndefined();
    c.record({ ...base, result: 'win', map: 'coast' }, DAY);
    expect(c.data.achievements.tour).toBeTruthy();
  });
  test('daily challenges are the same all day, change between days, pay once and reset', () => {
    expect(dailyFor('2026-06-10')).toEqual(dailyFor('2026-06-10'));
    const days = new Set(Array.from({ length: 30 }, (_, i) => dailyFor(`2026-06-${String(i + 1).padStart(2, '0')}`).join()));
    expect(days.size).toBeGreaterThan(10);
    const c = new Career();
    const idx = dailyFor(dayKey(DAY));
    expect(new Set(idx).size).toBe(3);
    const big = { ...base, result: 'win' as const, cls: 'medic' as const, kills: 50, revives: 9, captures: 9, logistics: 900, built: 2, events: 5, score: 9000, leadership: 900, seconds: 2000 };
    const plain = new Career().record(big, DAY + 86400000 * 400);
    const r1 = c.record(big, DAY);
    const twoMatch = idx.filter((k) => CHALLENGES[k].text === 'Finish 2 battles').length;
    expect(r1.dailyDone.length).toBe(3 - twoMatch);
    const r2 = c.record(big, DAY);
    expect(r2.dailyDone.length).toBe(twoMatch);
    expect(c.record(big, DAY).dailyDone.length).toBe(0);
    expect(r1.xp).toBeGreaterThanOrEqual(DAILY_XP * (3 - twoMatch));
    expect(plain.xp).toBeGreaterThan(0);
    expect(c.dailies(DAY + 86400000).every((q) => !q.done && q.prog === 0)).toBe(true);
  });
});
test('campaign reputation rewards service without requiring eliminations',()=>{
  const c=new Career();
  for(let i=0;i<3;i++)c.record({...base,faction:'nwc',campaign:true,result:'win',revives:1,logistics:100},DAY);
  expect(c.data.totals.rep_nwc).toBe(15);
  expect(c.data.achievements.standard).toBe(DAY);
  expect(c.data.totals.rep_mdp).toBeUndefined();
});
test('older careers keep valid progress when one record is incomplete',()=>{
  const game={...base,date:DAY,minutes:5,xp:42,medals:[]};
  const career=new Career({getItem:()=>JSON.stringify({xp:47,history:[null,{},game],achievements:null,daily:{},classXp:{medic:45},totals:{revives:4,score:'invalid'}})});
  expect(career.data.history).toEqual([game]);
  expect(career.data.totals).toEqual({revives:4});
  expect(career.data.classXp.medic).toBe(45);
  expect(career.data.xp).toBe(47);
  expect(career.data.daily.done).toHaveLength(3);
});

describe('cosmetics', () => {
  test('every slot has a free default; locked items cannot be equipped until earned', () => {
    const c = new Career();
    for (const slot of Object.keys(COSMETICS) as (keyof typeof COSMETICS)[]) {
      expect(COSMETICS[slot].items[0].need).toBeUndefined();
      expect(c.unlocked(slot, COSMETICS[slot].items[0].id)).toBe(true);
    }
    expect(c.setLook('camo', 'olive')).toBe(false);
    expect(c.data.look.camo).toBe('none');
    c.data.xp = 700;
    expect(rankOf(c.data.xp).index).toBe(1);
    expect(c.setLook('camo', 'olive')).toBe(true);
    expect(c.setLook('camo', 'gold')).toBe(false);
    expect(c.setLook('camo', 'nonsense')).toBe(false);
  });
  test('every unlock condition refers to something that exists', () => {
    for (const slot of Object.values(COSMETICS)) for (const it of slot.items) if (it.need?.ach) expect(ACHIEVEMENTS[it.need.ach], it.id).toBeTruthy();
  });
  test('repainting changes only the chosen colour and keeps the vertex count', () => {
    const g = new GeoAcc().box(0, 0, 0, 1, 1, 1, 0x5f6e4e).box(2, 0, 0, 1, 1, 1, 0x232527).build();
    const out = recolor(g, [0xffffff], 0x5f6e4e);
    expect(out).not.toBe(g);
    const a = g.attributes.color as THREE.BufferAttribute, b = out.attributes.color as THREE.BufferAttribute;
    expect(b.count).toBe(a.count);
    let changed = 0, same = 0;
    for (let i = 0; i < a.count; i++) (Math.abs(a.getX(i) - b.getX(i)) > 1e-4 ? changed++ : same++);
    expect(changed).toBe(a.count / 2);
    expect(same).toBe(a.count / 2);
    expect(recolor(g, [0xffffff], 0xff00ff)).toBe(g);
  });
});
