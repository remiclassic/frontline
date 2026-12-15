import { DRILLS, type Drill, TrainingProgress } from './Training';
import { bankStitchMilestones } from './StitchFeats';

type Group = Drill['group'];
export type Metal = 'bronze' | 'silver' | 'gold';
export const trainingTitles: Record<Group | 'Crown', string> = {
  Basics: 'Pathfinder', Squad: 'Banner Captain', Roles: 'Vanguard', Medical: 'Lifekeeper',
  Logistics: 'Quartermaster', Vehicles: 'Wayfarer', Tools: 'Worldsmith', Crown: 'Champion of the Realms',
};

const groups = Object.keys(trainingTitles).filter((k): k is Group => k !== 'Crown');
const courses = groups.map(group => ({ group, drills: DRILLS.filter(d => d.group === group) }));
export const metalName = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' };

/** A medal upgrades in place. Every milestone must be distinct and reachable.
 * The editor is a single drill whose three steps persist independently. */
export function trainingSection(progress: TrainingProgress, group: Group) {
  const { drills } = courses.find(c => c.group === group)!;
  const total = drills.length;
  const done = drills.filter(d => progress.done.has(d.id)).length;
  const byStep = total === 1 && drills[0].offline;
  const retained = group==='Basics' && progress.legacyPathfinder && !progress.done.has('parkour');
  const goal = byStep ? drills[0].steps.length : retained ? total-1 : total;
  const earned = byStep && !done
    ? Math.min(goal - 1, drills[0].steps.filter(s => progress.seen.has(s.flag)).length)
    : done === total ? goal : done;
  const milestones: {tier: Metal; at: number}[] = [];
  if (goal > 1) milestones.push({ tier: 'bronze', at: 1 });
  if (goal > 2) milestones.push({ tier: 'silver', at: Math.ceil(goal / 2) });
  milestones.push({ tier: 'gold', at: goal });
  const tier = milestones.filter(m => earned >= m.at).at(-1)?.tier ?? null;
  const next = milestones.find(m => earned < m.at);
  return { group, drills, done, total, earned, goal, unit: byStep ? 'step' : 'drill',
    milestones, tier, next, title: trainingTitles[group] };
}

export type TrainingSection = ReturnType<typeof trainingSection>;

export function trainingHonors(progress: TrainingProgress) {
  const sections = groups.map(group => trainingSection(progress, group));
  const complete = sections.every(s => s.tier === 'gold');
  const medals = sections.filter(s => s.tier);
  // A new player can immediately show off their best medal. A deliberate pin takes priority.
  const pin = medals.find(s => s.group === progress.featured);
  const best = medals.find(s => s.tier === 'gold') ?? medals.find(s => s.tier === 'silver') ?? medals[0];
  const featured: TrainingProgress['featured'] = pin?.group ?? (complete ? 'Crown' : best?.group ?? null);
  const tier = featured === 'Crown' ? 'gold' : (pin ?? best)?.tier ?? null;
  const title = featured && tier === 'gold' ? trainingTitles[featured]
    : featured ? metalName[tier!] + ' · ' + featured : 'Recruit';
  return { sections, complete, featured, tier, title, count: medals.length };
}

/** An old Pathfinder still counts for the Crown, but never implies a timed lap. */
export function trainingStitches(progress: TrainingProgress) {
  const {sections}=trainingHonors(progress);
  const medical=sections.find(s=>s.group==='Medical')!;
  return {
    '04':{have:Number(sections.some(s=>s.group==='Basics'&&s.tier)),need:1},
    '30':{have:Number(progress.parkourBest.length>0),need:1},
    '34':{have:sections.filter(s=>s.tier==='gold').length,need:sections.length},
    'S03':{have:medical.earned,need:medical.goal},
  };
}

/** Read the saved drills before the player erases their medal case. */
export function bankTrainingStitches(store?:Pick<Storage,'getItem'|'setItem'>){
  return bankStitchMilestones(trainingStitches(new TrainingProgress(store)),store);
}
