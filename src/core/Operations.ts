import { progressStore } from './CaptainStorage';
import { validateScenario, blankScenario, type Scenario } from '../sim/Scenario';
import type { FactionId } from '../sim/Factions';
import { CAMPAIGNS } from './Campaigns';
import { MORE_EXAMPLES } from './Examples';

/** Build an example from a partial description; every example goes through the same validation as an import. */
function make(p: Partial<Scenario> & { id: string; name: string }): Scenario {
  const { sc } = validateScenario({ ...blankScenario(), ...p });
  if (!sc) throw new Error('bad built-in scenario ' + p.id);
  return sc;
}
const SQ = {
  rifles: { kind: 'infantry', roles: ['leader', 'rifleman', 'medic', 'support', 'rifleman', 'engineer'] },
  light: { kind: 'infantry', roles: ['leader', 'rifleman', 'medic', 'marksman', 'rifleman'] },
  crew: { kind: 'vehicle', roles: ['leader', 'crewman', 'engineer', 'crewman'] },
  recon: { kind: 'recon', roles: ['leader', 'scout', 'marksman', 'medic'] },
  logi: { kind: 'logistics', roles: ['leader', 'engineer', 'support', 'engineer'] },
} as const;
const squad = (k: keyof typeof SQ, extra: object = {}) => ({ ...SQ[k], roles: [...SQ[k].roles], ...extra });

/** Example scenarios: they show what the format can do and can be copied into the editor. */
const FIRST_EXAMPLES: Scenario[] = [
  make({
    id: 'crossing', name: 'Hold the Crossing', map: 'valley', mode: 'conquest', minutes: 12, playerTeam: 0, time: 'sunset', rating: 4,
    desc: 'The bridge at the River Crossing has to stay open for six minutes while the column behind you gets across. The Pact will throw a second wave at it.',
    battlegroups: ['combined', 'mechanized'], tickets: [180, 160], supplies: [100, 0], owners: { D: 0 },
    squads: [[squad('rifles'), squad('light'), squad('logi')], [squad('rifles'), squad('crew'), squad('rifles', { wave: 0 }), squad('light', { wave: 0 })]],
    goals: [{ team: 0, kind: 'hold', obj: 'D', seconds: 360, text: 'Hold the River Crossing for six minutes' }, { team: 1, kind: 'hold', obj: 'D', seconds: 90, text: 'Take the River Crossing and keep it for 90 seconds' }],
    events: [{ at: 4, kind: 'message', team: 0, text: 'Command: the column is crossing now. Keep that bridge open.' }, { at: 150, kind: 'supplies', team: 0, amount: 150, text: 'Command: a supply drop has reached your outposts.' }, { at: 240, kind: 'weather', weather: 'rain', text: 'Command: rain moving in over the river.' }],
    waves: [{ at: 180, team: 1, tickets: 60, text: 'Second wave committed to the crossing.' }],
    victory: [{ team: 0, when: 'goals' }, { team: 1, when: 'goals' }, { team: 0, when: 'tickets' }, { team: 1, when: 'tickets' }],
  }),
  make({
    id: 'breakout', name: 'Armoured Breakout', map: 'dust', mode: 'conquest', minutes: 18, playerTeam: 0, weather: 'clear', time: 'morning', rating: 3,
    desc: 'Tanks lead the way through the basin. Take the Old Market and the Pump Station before the Pact can bring up its reserves.',
    battlegroups: ['armored', 'light'], tickets: [180, 220], vehicles: ['tank', 'apc', 'truck', 'medic', 'rover'],
    squads: [[squad('rifles'), squad('crew'), squad('crew'), squad('logi')], [squad('rifles'), squad('rifles'), squad('light'), squad('recon')]],
    goals: [{ team: 0, kind: 'capture', obj: 'C' }, { team: 0, kind: 'capture', obj: 'E' }, { team: 0, kind: 'destroy', count: 2, text: 'Knock out two enemy vehicles' }],
    events: [{ at: 300, kind: 'tickets', team: 1, amount: 40, text: 'Pact reserves have reached the basin.' }, { at: 600, kind: 'weather', weather: 'fog', text: 'A dust storm is rolling in.' }],
    victory: [{ team: 0, when: 'goals' }, { team: 1, when: 'time' }, { team: 0, when: 'tickets' }, { team: 1, when: 'tickets' }],
  }),
  make({
    id: 'nightraid', name: 'Night Raid', map: 'frost', mode: 'conquest', minutes: 10, playerTeam: 0, time: 'night', weather: 'clear', rating: 4,
    desc: 'A small reconnaissance force slips in after dark. Destroy their vehicles and get out before dawn; there are no reinforcements coming.',
    battlegroups: ['recon', 'mechanized'], tickets: [60, 200], vehicles: ['atv', 'rover', 'apc', 'truck'],
    squads: [[squad('recon'), squad('recon'), squad('light')], [squad('rifles'), squad('crew'), squad('rifles')]],
    goals: [{ team: 0, kind: 'destroy', count: 3, text: 'Destroy three enemy vehicles' }, { team: 0, kind: 'eliminate', count: 15, text: 'Defeat fifteen defenders' }, { team: 1, kind: 'survive', seconds: 600, text: 'Hold out until dawn' }],
    events: [{ at: 3, kind: 'message', team: 0, text: 'Command: radio silence until the first vehicle burns.' }],
    victory: [{ team: 0, when: 'goals' }, { team: 1, when: 'goals' }, { team: 1, when: 'tickets' }],
  }),
];

/** Every example: the three from 0.5 first (other code refers to them by position), then the 0.6 set. */
export const EXAMPLE_SCENARIOS: Scenario[] = [...FIRST_EXAMPLES, ...MORE_EXAMPLES];

export interface OpMission { title: string; brief: string; scenario: Scenario; /** next mission after a win / a loss; -1 ends the operation */ win: number; loss: number; }
export interface Operation {
  id: string; name: string; desc: string; missions: OpMission[];
  /** campaigns (0.6) say which faction the player leads, against whom, and from which side */
  campaign?: boolean; player?: FactionId; enemy?: FactionId; side?: 0 | 1;
}

/** Connected missions. What happens in one decides which comes next, and what is left over carries forward. */
const EARLY_OPERATIONS: Operation[] = [
  {
    id: 'riverline', name: 'Operation Riverline', desc: 'Three battles along the valley river and into the basin beyond. Losing a battle does not end the operation; it changes the next one.',
    missions: [
      { title: 'The Crossing', brief: 'Hold the bridge while the column crosses.', scenario: EXAMPLE_SCENARIOS[0], win: 1, loss: 2 },
      { title: 'Push to the Depot', brief: 'The crossing held. Drive east and take the Industrial Depot.', win: 3, loss: 3, scenario: make({ id: 'riverline2', name: 'Push to the Depot', map: 'valley', mode: 'aas', layer: 'armour', minutes: 15, battlegroups: ['mechanized', 'combined'], tickets: [200, 180], squads: [[squad('rifles'), squad('crew'), squad('rifles'), squad('logi')], [squad('rifles'), squad('rifles'), squad('crew'), squad('light')]], goals: [{ team: 0, kind: 'capture', obj: 'E', text: 'Take the Industrial Depot' }], victory: [{ team: 0, when: 'goals' }, { team: 1, when: 'time' }, { team: 0, when: 'tickets' }, { team: 1, when: 'tickets' }], desc: 'Drive east and take the Industrial Depot.' }) },
      { title: 'Fall Back to the Farmstead', brief: 'The crossing fell. Hold the Farmstead until the rest of the force has pulled back.', win: 3, loss: -1, scenario: make({ id: 'riverline2b', name: 'Fall Back to the Farmstead', map: 'valley', mode: 'conquest', minutes: 10, time: 'night', battlegroups: ['light', 'mechanized'], tickets: [150, 220], squads: [[squad('rifles'), squad('light'), squad('logi')], [squad('rifles'), squad('crew'), squad('rifles'), squad('rifles')]], goals: [{ team: 0, kind: 'hold', obj: 'A', seconds: 420, text: 'Hold the Farmstead for seven minutes' }, { team: 1, kind: 'capture', obj: 'A' }], victory: [{ team: 0, when: 'goals' }, { team: 1, when: 'goals' }, { team: 1, when: 'tickets' }, { team: 0, when: 'tickets' }], desc: 'Hold the Farmstead while the force pulls back.' }) },
      { title: 'Basin Breakout', brief: 'Into the Dust Basin with whatever is left.', scenario: EXAMPLE_SCENARIOS[1], win: -1, loss: -1 },
    ],
  },
  {
    id: 'coldfront', name: 'Operation Cold Front', desc: 'A raid in the mountains, then a landing on the coast to finish the job.',
    missions: [
      { title: 'Night Raid', brief: 'Destroy their vehicles in the dark.', scenario: EXAMPLE_SCENARIOS[2], win: 1, loss: 1 },
      { title: 'Harbour Landing', brief: 'Take the Harbour and the Old Fort while their armour is still out of action.', win: -1, loss: -1, scenario: make({ id: 'coldfront2', name: 'Harbour Landing', map: 'coast', mode: 'conquest', minutes: 15, time: 'morning', battlegroups: ['airmobile', 'combined'], tickets: [200, 200], squads: [[squad('rifles'), squad('light'), squad('recon'), squad('logi')], [squad('rifles'), squad('rifles'), squad('crew'), squad('light')]], goals: [{ team: 0, kind: 'capture', obj: 'E', text: 'Take the Harbour' }, { team: 0, kind: 'capture', obj: 'D', text: 'Take the Old Fort' }], victory: [{ team: 0, when: 'goals' }, { team: 1, when: 'time' }, { team: 0, when: 'tickets' }, { team: 1, when: 'tickets' }], desc: 'Take the Harbour and the Old Fort.' }) },
    ],
  },
];

// Short service operation. Existing operations keep both their ids and ordering.
const serviceMission=(id:string,name:string,goals:Scenario['goals'],extra:Partial<Scenario>={})=>make({
  id,name,goals,map:'valley',minutes:6,playerTeam:0,mode:'conquest',tickets:[180,180],
  squads:[[squad('rifles'),squad('crew'),squad('light')],[squad('rifles'),squad('light'),squad('recon')]],
  vehicles:['medic','rover','truck'],owners:{A:0},
  victory:[{team:0,when:'goals'},{team:1,when:'tickets'},{team:1,when:'time'}],...extra
});
const lantern:Operation={
  id:'lantern',name:'Operation Lantern Road',
  desc:'A relief convoy is due at Oakheart Keep. Rescue the valley crew, then escort passengers or recover a broken truck.',
  missions:[
    {title:'First Light',brief:'Your whole team counts. Join the medics or park a medical transport beside a fallen ally.',win:1,loss:2,
      scenario:serviceMission('lantern-aid','First Light',[
        {team:0,kind:'rescue',count:2,text:'Bring two teammates back to their feet'},
        {team:0,kind:'hold',obj:'A',seconds:90,text:'Hold Farmstead for 90 seconds'},
        {team:0,kind:'transport',count:80,text:'Carry passengers for 80 m',optional:true}
      ],{time:'morning'})},
    {title:'The Long Road',brief:'The team shares a travel tally. A driver alone earns no distance. Keep the village open for arrivals.',win:3,loss:2,
      scenario:serviceMission('lantern-ride','The Long Road',[
        {team:0,kind:'transport',count:120,text:'Carry passengers for 120 m'},
        {team:0,kind:'hold',obj:'C',seconds:40,text:'Hold Central Village for 40 seconds'},
        {team:0,kind:'rescue',count:2,optional:true}
      ],{weather:'overcast'})},
    {title:'The Broken Axle',brief:'Find the supply truck on the road just east of Farmstead. Repair it as a vehicle specialist or connect a recovery vehicle and park to restore it.',win:3,loss:-1,
      scenario:serviceMission('lantern-service','The Broken Axle',[
        {team:0,kind:'recover',text:'Restore the truck east of A to 85% hull and 75% mobility'},
        {team:0,kind:'capture',obj:'C',optional:true}
      ],{time:'sunset'})},
    {title:'Lights over Oakheart',brief:'Take the banners in order up to High Keep. Hold Use at a gate to lower the bridge or breach the wall at a split gold seal.',win:-1,loss:-1,
      scenario:serviceMission('lantern-keep','Lights over Oakheart',[
        {team:0,kind:'capture',obj:'D',text:'Reach and secure the High Keep'},
        {team:0,kind:'rescue',count:4,optional:true}
      ],{map:'oakheart',mode:'siege',time:'night',minutes:12,vehicles:null,owners:{}})}
  ]
};
import { LEGENDS } from './Legends';
export const OPERATIONS: Operation[] = [...CAMPAIGNS, ...EARLY_OPERATIONS,lantern,...LEGENDS];

export interface OpRecord { mission: number; title: string; outcome: 'win' | 'loss' | 'draw'; score: number; kills: number; tickets: number; reason: string; goals?: [number, number]; optional?: [number, number]; }
export interface OpProgress { cur: number; history: OpRecord[]; reserves: number; supplies: number; done: boolean; }

const KEY = 'frontline.operations';
export function loadOps(): Record<string, OpProgress> { try { const r = JSON.parse(progressStore().getItem(KEY) || '{}'); return r && typeof r === 'object' ? r : {}; } catch { return {}; } }
function saveOps(p: Record<string, OpProgress>) { try { progressStore().setItem(KEY, JSON.stringify(p)); } catch { /* storage unavailable */ } }
export function opProgress(id: string): OpProgress { return loadOps()[id] ?? { cur: 0, history: [], reserves: 0, supplies: 0, done: false }; }
export function resetOp(id: string) { const all = loadOps(); delete all[id]; saveOps(all); }

/** The scenario of the current mission, with what the earlier missions left over added on. */
export function missionScenario(op: Operation, p: OpProgress): Scenario {
  const sc: Scenario = JSON.parse(JSON.stringify(op.missions[p.cur].scenario));
  const t = sc.playerTeam;
  sc.tickets[t] += p.reserves;
  sc.supplies[t] += p.supplies;
  return sc;
}

/**
 * Record how a mission went and move the operation on. Reserves: a quarter of the tickets left over (at most 100).
 * Supplies: 100 construction supplies for every mission won, carried by the next convoy.
 */
export function recordMission(opId: string, mission: number, r: Omit<OpRecord, 'mission' | 'title'>): OpProgress {
  const op = OPERATIONS.find((o) => o.id === opId)!;
  const all = loadOps(), p = all[opId] ?? { cur: 0, history: [], reserves: 0, supplies: 0, done: false };
  if (p.done || p.cur !== mission) return p;
  const m = op.missions[mission];
  p.history.push({ mission, title: m.title, ...r });
  p.reserves = Math.min(100, Math.round(Math.max(0, r.tickets) * 0.25));
  p.supplies = r.outcome === 'win' ? Math.min(300, p.supplies + 100) : 0;
  const next = r.outcome === 'win' ? m.win : m.loss;
  if (next < 0) p.done = true; else p.cur = next;
  all[opId] = p;
  saveOps(all);
  return p;
}

// ---------------------------------------------------------------- saved scenarios

const SC_KEY = 'frontline.scenarios';
export function loadScenarios(): Scenario[] {
  try { const r = JSON.parse(localStorage.getItem(SC_KEY) || '[]'); return Array.isArray(r) ? r.map((x) => validateScenario(x).sc).filter((x): x is Scenario => !!x) : []; } catch { return []; }
}
export function saveScenarios(list: Scenario[]) { try { localStorage.setItem(SC_KEY, JSON.stringify(list)); return true; } catch { return false; } }
