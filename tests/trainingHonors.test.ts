import { describe, expect, test } from 'vitest';
import { DRILLS, DrillRun, TrainingProgress, drillById } from '../src/core/Training';
import { trainingHonors, trainingSection, trainingTitles } from '../src/core/TrainingHonors';

const memory = (value = '') => ({
  getItem: () => value || null,
  setItem: (_key: string, json: string) => { value = json; },
});

describe('training map and medal case', () => {
  test('each drill has one location and each milestone is distinct and attainable', () => {
    const { sections, count, featured } = trainingHonors(new TrainingProgress(null));
    expect(count).toBe(0);
    expect(featured).toBeNull();
    expect(sections).toHaveLength(7);
    expect(sections.flatMap(s => s.drills.map(d => d.id)).sort()).toEqual(DRILLS.map(d => d.id).sort());
    for (const s of sections) {
      expect(s.tier).toBeNull();
      expect(s.next?.at).toBe(1);
      expect(s.milestones.at(-1)).toEqual({ tier: 'gold', at: s.goal });
      expect(s.milestones.every((m,i) => (s.milestones[i - 1]?.at ?? 0) < m.at)).toBe(true);
    }
  });

  test('legacy progress counts, new runs upgrade one medal and replays add nothing', () => {
    const store = memory(JSON.stringify({ done:['movement','movement','unknown'] }));
    const p = new TrainingProgress(store);
    const basics = () => trainingSection(p,'Basics');
    expect(basics().tier).toBe('bronze');
    const replay = new DrillRun(drillById('movement'), p);
    for (const step of replay.drill.steps) replay.mark(step.flag);
    expect(basics().earned).toBe(1);
    basics().drills.slice(1,5).forEach(d => p.complete(d.id));
    expect(basics().tier).toBe('silver');
    expect(trainingHonors(p).count).toBe(1);
    expect(p.next('capture', 'Basics')?.id).toBe('photo');
    basics().drills.forEach(d => p.complete(d.id));
    expect(p.next('capture','Basics')).toBeNull();
    expect(trainingHonors(new TrainingProgress(store))).toMatchObject({ title: trainingTitles.Basics, tier:'gold', count:1 });
  });

  test('two drills can reach gold, and editor progress uses saved steps', () => {
    const store = memory();
    const p = new TrainingProgress(store);
    p.complete('logistics');
    expect(trainingSection(p,'Logistics').next).toEqual({tier:'gold',at:2});
    p.complete('outposts');
    expect(trainingSection(p,'Logistics').tier).toBe('gold');
    for (const [i, step] of drillById('editor').steps.entries()) {
      p.note(step.flag);
      p.note(step.flag);
      const section = trainingSection(new TrainingProgress(store),'Tools');
      expect(section.tier).toBe(['bronze','silver','gold'][i]);
      expect(section.done).toBe(Number(i===2));
    }
  });

  test('cannot pin unearned honors, all seven golds award the Crown, and reset clears everything', () => {
    const store = memory(JSON.stringify({featured:'Crown', done:['movement']}));
    const p = new TrainingProgress(store);
    expect(trainingHonors(p).featured).toBe('Basics');
    for (const d of DRILLS) if (!d.offline) p.complete(d.id);
    expect(trainingHonors(p).complete).toBe(false);
    drillById('editor').steps.forEach(st => p.note(st.flag));
    expect(trainingHonors(p)).toMatchObject({ complete:true, count:7, featured:'Crown', title:trainingTitles.Crown });
    p.feature('Medical');
    expect(trainingHonors(new TrainingProgress(store)).title).toBe(trainingTitles.Medical);
    p.reset();
    const fresh = new TrainingProgress(store);
    expect(fresh.featured).toBeNull();
    expect(trainingHonors(fresh)).toMatchObject({ count:0, complete:false, featured:null, tier:null });
  });
});
