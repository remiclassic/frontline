import { CLASS_IDS, MODE_IDS, SQUAD_KINDS, MAX_SQUAD_SIZE, MAX_SQUADS, type ClassId, type GameMode, type SquadKind, type Weather, type TimeOfDay, type Difficulty, type BattleConfig, DEFAULT_BATTLE } from '../config';
import { BATTLEGROUP_IDS, type BattlegroupId } from './Battlegroups';
import { factionPair, type FactionId } from './Factions';
import type { VehicleType } from './Vehicle';
import type { Match } from './Match';
import type { Verdict } from './Modes';
import type { Soldier } from './Soldier';
import type { Vehicle } from './Vehicle';
import { Journey, hasJourney, journeyTransport } from './Journey';

/**
 * Scenarios are plain data: a battle setup, the forces on each side, mission goals, things that happen at set times
 * and the conditions for winning. They are checked field by field when loaded or imported and never contain code:
 * anything that is not one of the known fields with an allowed value is dropped.
 */
export interface ScenarioSquad {
  name?: string; kind: SquadKind; roles: ClassId[];
  /** Held back until this reinforcement wave (index into waves). */
  wave?: number;
  /** First appearance of an authored patrol. Never imported. */
  opening?: { x:number; z:number; yaw:number };
}
export type GoalKind = 'capture' | 'hold' | 'destroy' | 'eliminate' | 'survive';
type ServiceGoal = 'rescue' | 'transport' | 'recover' | 'journey';
// Only authored missions can supply the corresponding vehicle, landing or route.
// These goals and the staging fields below are deliberately outside the import format.
type FieldGoal = 'checkin' | 'outpost' | 'rail' | 'afloat' | 'survey' | 'breach';
export interface ScenarioGoal {
  team: 0 | 1; kind: GoalKind | ServiceGoal | FieldGoal; /** objective letter for capture and hold */ obj?: string; seconds?: number; count?: number; text?: string;
  /** an optional goal earns a bonus but is not needed to win */ optional?: boolean;
}
export type EventKind = 'message' | 'weather' | 'tickets' | 'supplies';
export interface ScenarioEvent { at: number; kind: EventKind; team?: 0 | 1; amount?: number; text?: string; weather?: Weather; }
export interface ScenarioWave { at: number; team: 0 | 1; tickets: number; text?: string; }
export interface Victory { team: 0 | 1; when: 'goals' | 'time' | 'tickets'; }
export interface Scenario {
  format: 'frontline-scenario'; version: 1;
  id: string; name: string; desc: string;
  map: string; layer: string; mode: GameMode;
  playerTeam: 0 | 1; minutes: number; difficulty: Difficulty; weather: Weather; time: TimeOfDay;
  battlegroups: [BattlegroupId, BattlegroupId];
  /** starting tickets of each side */
  tickets: [number, number];
  /** extra construction supplies loaded on each side's supply trucks at the start */
  supplies: [number, number];
  /** vehicle types allowed; empty list = no vehicles; null = whatever the map and battlegroups give */
  vehicles: VehicleType[] | null;
  /** AI squads of each side; an empty list means the usual squads for the battle size */
  squads: [ScenarioSquad[], ScenarioSquad[]];
  teamSize: number;
  goals: ScenarioGoal[];
  events: ScenarioEvent[];
  waves: ScenarioWave[];
  victory: Victory[];
  /** faction of each side (west, east); omitted = the original two. Looks and radio only. */
  factions?: [FactionId, FactionId];
  /** briefing shown before the battle: situation, intent, what to watch for */
  briefing?: string;
  /** how hard it is meant to be for the player, 1 (gentle) to 5 (brutal); for the content browser */
  rating?: number;
  /** who holds an objective at the start, by letter: 0 or 1 for a side, -1 for nobody. Others start as the mode sets them. */
  owners?: Record<string, -1 | 0 | 1>;
  /** Built-in staging, scoped to this match. */
  openingRide?: 'truck' | 'boat' | 'heli' | 'plane' | 'airship' | 'train' | 'amphibian';
  strandedMedic?: { x:number; z:number };
}

const VEH: VehicleType[] = ['rover', 'apc', 'truck', 'atv', 'medic', 'tank', 'heli', 'boat'];
const WEATHERS: Weather[] = ['clear', 'overcast', 'fog', 'rain'];
const TIMES: TimeOfDay[] = ['morning', 'afternoon', 'sunset', 'night'];
const DIFFS: Difficulty[] = ['casual', 'normal', 'veteran'];
const GOALS: ScenarioGoal['kind'][] = ['capture', 'hold', 'destroy', 'eliminate', 'survive','rescue','transport','recover','journey'];
const EVENTS: EventKind[] = ['message', 'weather', 'tickets', 'supplies'];
export const GOAL_NAMES: Record<GoalKind, string> = { capture: 'Capture an objective', hold: 'Hold an objective for a time', destroy: 'Destroy enemy vehicles', eliminate: 'Defeat enemy soldiers', survive: 'Hold out for a time' };
export const EVENT_NAMES: Record<EventKind, string> = { message: 'Radio message', weather: 'Weather changes', tickets: 'Tickets added', supplies: 'Supplies delivered to outposts' };

export function blankScenario(): Scenario {
  return {
    format: 'frontline-scenario', version: 1, id: 'scenario', name: 'New scenario', desc: '', map: 'valley', layer: '', mode: 'conquest',
    playerTeam: 0, minutes: 15, difficulty: 'normal', weather: 'clear', time: 'afternoon', battlegroups: ['combined', 'combined'],
    tickets: [200, 200], supplies: [0, 0], vehicles: null, squads: [[], []], teamSize: 12, goals: [], events: [], waves: [], victory: [{ team: 0, when: 'tickets' }, { team: 1, when: 'tickets' }],
  };
}

/** Clean an untrusted scenario. Returns the scenario and the problems found; null when it cannot be used at all. */
export function validateScenario(raw: unknown): { sc: Scenario | null; errors: string[]; warnings: string[] } {
  const errors: string[] = [], warnings: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { sc: null, errors: ['Not a scenario: expected a JSON object.'], warnings };
  const r = raw as Record<string, unknown>;
  if (r.format !== undefined && r.format !== 'frontline-scenario') errors.push('The "format" field is not "frontline-scenario".');
  const str = (v: unknown, n: number, d = '') => (typeof v === 'string' ? v.replace(/[<>&"`]/g, '').trim().slice(0, n) : d);
  const num = (v: unknown, d: number, lo: number, hi: number) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
  const pick = <T>(v: unknown, list: readonly T[], d: T) => (list.includes(v as T) ? (v as T) : d);
  const team = (v: unknown): 0 | 1 => (v === 1 ? 1 : 0);
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  const b = blankScenario();
  const sc: Scenario = {
    format: 'frontline-scenario', version: 1,
    id: str(r.id, 32, 'scenario').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'scenario',
    name: str(r.name, 48, b.name) || b.name, desc: str(r.desc, 400),
    map: str(r.map, 64, 'valley') || 'valley', layer: str(r.layer, 24), mode: pick(r.mode, MODE_IDS, 'conquest'),
    playerTeam: team(r.playerTeam), minutes: Math.round(num(r.minutes, 15, 2, 60)), difficulty: pick(r.difficulty, DIFFS, 'normal'),
    weather: pick(r.weather, WEATHERS, 'clear'), time: pick(r.time, TIMES, 'afternoon'),
    battlegroups: [pick(arr(r.battlegroups)[0], BATTLEGROUP_IDS, 'combined'), pick(arr(r.battlegroups)[1], BATTLEGROUP_IDS, 'combined')],
    tickets: [Math.round(num(arr(r.tickets)[0], 200, 1, 2000)), Math.round(num(arr(r.tickets)[1], 200, 1, 2000))],
    supplies: [Math.round(num(arr(r.supplies)[0], 0, 0, 1000)), Math.round(num(arr(r.supplies)[1], 0, 0, 1000))],
    vehicles: r.vehicles === null || r.vehicles === undefined ? null : arr(r.vehicles).filter((v) => VEH.includes(v as VehicleType)) as VehicleType[],
    squads: [[], []],
    teamSize: Math.round(num(r.teamSize, 12, 2, 50)),
    goals: [], events: [], waves: [], victory: [],
  };
  if (r.mode !== undefined && r.mode !== sc.mode) warnings.push(`Unknown mode "${String(r.mode).slice(0, 20)}": using Conquest.`);
  arr(r.waves).slice(0, 12).forEach((w: any) => { if (w && typeof w === 'object') sc.waves.push({ at: Math.round(num(w.at, 60, 0, 3600)), team: team(w.team), tickets: Math.round(num(w.tickets, 20, 0, 500)), ...(w.text ? { text: str(w.text, 120) } : {}) }); });
  const sq = arr(r.squads);
  for (const t of [0, 1] as const) {
    arr(sq[t]).slice(0, MAX_SQUADS).forEach((q: any, i: number) => {
      if (!q || typeof q !== 'object') return;
      const roles = arr(q.roles).filter((c) => CLASS_IDS.includes(c as ClassId)).slice(0, MAX_SQUAD_SIZE) as ClassId[];
      if (roles.length < 1) { warnings.push(`Squad ${i + 1} of side ${t + 1} has no valid roles and was left out.`); return; }
      const s: ScenarioSquad = { kind: pick(q.kind, Object.keys(SQUAD_KINDS) as SquadKind[], 'infantry'), roles };
      if (q.name) s.name = str(q.name, 16);
      if (Number.isInteger(q.wave) && q.wave >= 0 && q.wave < sc.waves.length) s.wave = q.wave;
      sc.squads[t].push(s);
    });
  }
  if (sc.squads[sc.playerTeam].length && sc.squads[sc.playerTeam][0].wave !== undefined) { delete sc.squads[sc.playerTeam][0].wave; warnings.push('The player\'s squad cannot be held back for a wave.'); }
  arr(r.goals).slice(0, 12).forEach((g: any) => {
    if (!g || typeof g !== 'object' || !GOALS.includes(g.kind)) { warnings.push('A goal of an unknown kind was left out.'); return; }
    const goal: ScenarioGoal = { team: team(g.team), kind: g.kind };
    if(goal.kind==='journey' && (!hasJourney({...sc,goals:[goal]}) || sc.goals.some(q=>q.kind==='journey'))){
      warnings.push('A journey needs its original operation layout.');return;
    }
    if (g.kind === 'capture' || g.kind === 'hold') { goal.obj = str(g.obj, 2).toUpperCase(); if (!goal.obj) { warnings.push('A capture or hold goal has no objective letter and was left out.'); return; } }
    if (g.kind === 'hold' || g.kind === 'survive') goal.seconds = Math.round(num(g.seconds, 120, 10, 3600));
    if (['destroy','eliminate','rescue','transport'].includes(g.kind)) goal.count = Math.round(num(g.count, 3, 1, 500));
    if (g.text) goal.text = str(g.text, 120);
    if (g.optional === true) goal.optional = true;
    sc.goals.push(goal);
  });
  arr(r.events).slice(0, 40).forEach((e: any) => {
    if (!e || typeof e !== 'object' || !EVENTS.includes(e.kind)) { warnings.push('An event of an unknown kind was left out.'); return; }
    const ev: ScenarioEvent = { at: Math.round(num(e.at, 60, 0, 3600)), kind: e.kind };
    if (e.kind !== 'weather') ev.team = team(e.team);
    if (e.kind === 'tickets' || e.kind === 'supplies') ev.amount = Math.round(num(e.amount, 50, -1000, 1000));
    if (e.kind === 'weather') ev.weather = pick(e.weather, WEATHERS, 'rain');
    if (e.text) ev.text = str(e.text, 160);
    sc.events.push(ev);
  });
  if(sc.goals.some(g=>g.kind==='journey')&&!hasJourney(sc))errors.push('A recovery and a journey cannot share the same mission transport.');
  sc.events.sort((a, b) => a.at - b.at);
  arr(r.victory).slice(0, 6).forEach((v: any) => { if (v && ['goals', 'time', 'tickets'].includes(v.when)) sc.victory.push({ team: team(v.team), when: v.when }); });
  if (!sc.victory.length) { sc.victory = b.victory; warnings.push('No victory conditions: tickets decide.'); }
  for (const v of sc.victory) if (v.when === 'goals' && !sc.goals.some((g) => g.team === v.team && !g.optional)) warnings.push(`Side ${v.team + 1} wins by goals but has none that are required.`);
  if (sc.victory.filter((v) => v.when === 'time').length > 1) errors.push('Only one side can win when time runs out.');
  // added in 0.6: all optional, so older files load unchanged
  if (r.factions !== undefined) { const f = arr(r.factions); sc.factions = factionPair([f[0], f[1]] as string[]); if (f[0] !== sc.factions[0] || f[1] !== sc.factions[1]) warnings.push('Unknown or matching factions were replaced.'); }
  if (r.briefing !== undefined) { const t = typeof r.briefing === 'string' ? r.briefing.replace(/[<>&"`]/g, '').trim().slice(0, 900) : ''; if (t) sc.briefing = t; }
  if (r.rating !== undefined) sc.rating = Math.round(num(r.rating, 3, 1, 5));
  if (r.owners && typeof r.owners === 'object' && !Array.isArray(r.owners)) {
    const own: Record<string, -1 | 0 | 1> = {};
    for (const [k, v] of Object.entries(r.owners as Record<string, unknown>).slice(0, 12)) { const id = str(k, 2).toUpperCase(); if (/^[A-Z][0-9]?$/.test(id) && (v === -1 || v === 0 || v === 1)) own[id] = v; }
    if (Object.keys(own).length) sc.owners = own;
  }
  return { sc: errors.length ? null : sc, errors, warnings };
}

/** Check a scenario against the battlefield it names: objective letters must exist there. */
export function checkAgainstMap(sc: Scenario, objectiveIds: string[]): string[] {
  const out: string[] = [];
  for (const g of sc.goals) if ((g.kind==='capture'||g.kind==='hold'||g.kind==='checkin'||g.kind==='survey'||g.kind==='breach') && g.obj && !objectiveIds.includes(g.obj)) {
    const name=g.kind==='capture'||g.kind==='hold'?GOAL_NAMES[g.kind]:goalText(g);
    out.push(`Goal "${name}" names objective ${g.obj}, which this battlefield does not have.`);
  }
  for (const k of Object.keys(sc.owners ?? {})) if (!objectiveIds.includes(k)) out.push(`Starting owner given for objective ${k}, which this battlefield does not have.`);
  return out;
}

/** The battle settings a scenario plays with. */
export function scenarioBattle(sc: Scenario): BattleConfig {
  const size = Math.max(sc.squads[0].reduce((a, q) => a + q.roles.length, 0), sc.squads[1].reduce((a, q) => a + q.roles.length, 0));
  return { ...DEFAULT_BATTLE, ...(hasJourney(sc)?{transport:journeyTransport(sc)}:{}), ...(sc.goals.some(g=>g.kind==='recover')?{transport:'recovery' as const}:{}), map: sc.map, layer: sc.layer, mode: sc.mode, minutes: sc.minutes, difficulty: sc.difficulty, weather: sc.weather, time: sc.time, battlegroups: [...sc.battlegroups], factions: sc.factions ? [...sc.factions] : [...DEFAULT_BATTLE.factions!] as [string, string], tickets: Math.max(sc.tickets[0], sc.tickets[1]), teamSize: Math.max(2, Math.min(50, size || sc.teamSize)), vehicles: !(sc.vehicles && sc.vehicles.length === 0) };
}

/** A goal in words: its own text if it has one, otherwise made from its kind. */
export function goalText(g: ScenarioGoal) {
  if (g.text) return g.text;
  if(g.kind==='rescue')return 'Revive '+g.count+' teammates';
  if(g.kind==='transport')return 'Carry passengers for '+g.count+' m';
  if(g.kind==='recover')return 'Return the disabled truck to service';
  if(g.kind==='journey')return 'Complete the marked route';
  if(g.kind==='outpost')return 'Build a forward camp';
  if(g.kind==='afloat')return 'Travel by water for '+(g.seconds??3)+' s';
  if(g.kind==='rail')return 'Deliver the train';
  if(g.kind==='survey')return 'Survey '+g.obj;
  if(g.kind==='breach')return 'Break through to '+g.obj;
  if(g.kind==='checkin')return 'Report to friendly '+g.obj+(g.seconds?' for '+g.seconds+' s':'');
  return g.kind === 'capture' ? `Capture ${g.obj}` : g.kind === 'hold' ? `Hold ${g.obj} for ${Math.round(g.seconds! / 60 * 10) / 10} min` : g.kind === 'destroy' ? `Destroy ${g.count} enemy vehicles` : g.kind === 'eliminate' ? `Defeat ${g.count} enemy soldiers` : `Hold out for ${Math.round(g.seconds! / 60 * 10) / 10} min`;
}

export interface GoalState { done: boolean; progress: number; }

/** Runs a scenario inside a match: goals, timed events, reinforcement waves and victory. */
export class ScenarioRunner {
  journey?:Journey;
  private ride?:Vehicle;
  goals: GoalState[];
  private next = 0;
  private wavesDone = new Set<number>();
  private kills = [0, 0];
  private wrecks = [0, 0];
  private rescues=[0,0];
  private travelled=[0,0];
  readonly fieldGoals=new Map<Soldier,number>();
  readonly passengerDistance=new Map<Soldier,number>();
  private escort?:{v:Vehicle;x:number;z:number;team:number;driver?:Soldier|null}[];
  private recoveries=new Map<number,Vehicle>();
  log: string[] = [];

  constructor(private m: Match, public sc: Scenario) {
    this.goals = sc.goals.map(() => ({ done: false, progress: 0 }));
    if(hasJourney(sc))this.journey=new Journey(m,sc.id);
    if(sc.openingRide){
      this.ride=m.vehicles.find(v=>v.team===sc.playerTeam && (v.type===sc.openingRide || v.variant===sc.openingRide));
      if(this.ride)this.ride.reserved=true;
    }
    m.ev.on('kill', (e: { attacker: Soldier | null; target: Soldier }) => { if (e.attacker && e.target && e.attacker.team !== e.target.team) this.kills[e.attacker.team]++; });
    m.ev.on('vehicleDestroyed', (v: Vehicle) => { this.wrecks[1 - v.team]++; });
    if(sc.goals.some(g=>g.kind==='rescue'))m.ev.on('revive',({target}:{target:Soldier})=>this.rescues[target.team]++);
    if(sc.goals.some(g=>g.kind==='transport')){
      this.escort=m.vehicles.map(v=>({v,x:v.pos.x,z:v.pos.z,team:-1}));
    }
    for(const goal of sc.goals)if(goal.kind==='recover'){
      const team=goal.team;
      const truck=m.vehicles.find(v=>v.team===team && v.type===(sc.strandedMedic?'medic':'truck') && !v.convoy);
      if(!truck)continue;
      this.recoveries.set(team,truck);
      const stranded=()=>{
        // The road east of Green Valley's Farmstead lies outside passive HQ service.
        if(sc.map==='valley' && sc.id==='lantern-service')truck.pos.set(-124,m.terrain.heightAt(-124,-41),-41);
        if(sc.strandedMedic){
          const {x,z}=sc.strandedMedic;
          truck.pos.set(x,m.terrain.heightAt(x,z),z);
        }
        truck.mob=0;
        truck.hp=truck.spec.hp*0.35;
        truck.requested=true;
      };
      stranded();
      m.ev.on('vehicleRespawn',(v:Vehicle)=>{if(v===truck&&this.recoveries.has(team))stranded();});
    }
  }

  /** Squads waiting for a wave stay out of the battle. */
  held(s: Soldier) { const q = this.sc.squads[s.team][s.squad]; return !!q && q.wave !== undefined && !this.wavesDone.has(q.wave); }

  deploy(s:Soldier,key:string) {
    this.journey?.deploy(s,key);
    const v=this.ride;
    if(v?.alive && !v.occupied && s.isPlayer && key==='hq' && s.spawnCount===1 && this.m.enterVehicle(s,v)){
      s.pos.copy(v.pos);
      s.yaw=v.yaw;
    }
  }

  marker() {
    if(this.journey)return this.journey.marker();
    const m=this.m, team=this.sc.playerTeam;
    const van=this.sc.strandedMedic && this.recoveries.get(team);
    if(van)return {x:van.pos.x,z:van.pos.z,y:van.pos.y+4,label:van.alive?'Restore the Haven':'Replacement incoming'};
    const v=this.ride;
    if(!v)return;
    const g=this.sc.goals.find((q,i)=>!this.goals[i].done && q.team===team && !q.optional);
    if(!g)return;
    if(!m.player.vehicle && ['rail','afloat','outpost'].includes(g.kind))
      return {x:v.pos.x,z:v.pos.z,y:v.pos.y+4,label:v.alive?v.spec.name:'Await replacement'};
    if(g.kind==='rail')return {
      x:v.home.x-Math.sin(v.home.yaw)*v.railLength,z:v.home.z-Math.cos(v.home.yaw)*v.railLength,
      y:v.pos.y+4,label:'Switchback siding'
    };
    if(g.kind==='survey'){
      const o=m.objectives.find(q=>q.def.id===g.obj)?.def;
      if(o)return {x:o.x,z:o.z,y:m.terrain.heightAt(o.x,o.z)+15,label:'Survey '+o.name};
    }
  }

  tick(dt: number) {
    const m = this.m, sc = this.sc, t = m.time;
    while (this.next < sc.events.length && sc.events[this.next].at <= t) this.fire(sc.events[this.next++]);
    sc.waves.forEach((w, i) => {
      if (this.wavesDone.has(i) || t < w.at) return;
      this.wavesDone.add(i);
      m.tickets[w.team] += w.tickets;
      for (const s of m.teams[w.team]) if (s.state === 'dead' && !this.held(s) && s.respawnT > 1e6) s.respawnT = Math.random() * 4;
      this.say(w.team, w.text || `Reinforcements have arrived: ${w.tickets} more tickets.`);
    });
    if(this.escort)for(const ride of this.escort){
      const {v}=ride;
      const team=v.alive&&v.driver?.state==='alive'&&v.passengers?v.team:-1;
      if(team>=0 && ride.team===team){
        // A blocked wheel, a respawn or an ownership change must not count as travel.
        const d=Math.hypot(v.pos.x-ride.x,v.pos.z-ride.z);
        if(d<=v.spec.maxSpeed*dt+0.15){
          this.travelled[team]+=d;
          if(v.driver && v.driver===ride.driver)
            this.passengerDistance.set(v.driver,(this.passengerDistance.get(v.driver)??0)+d);
        }
      }
      ride.x=v.pos.x;ride.z=v.pos.z;ride.team=team;ride.driver=v.driver;
    }
    const operators=m.opts.liveStory?m.teams[m.opts.playerTeam].filter(p=>p.isPlayer&&p.state==='alive'):[m.player];
    sc.goals.forEach((g, i) => {
      let operator=m.player;
      const st = this.goals[i];
      if (st.done) return;
      // Deliver the freight or send the signal before the garrison's watch
      // begins. Optional assignments may still be completed en route.
      if(this.journey&&!this.journey.reached&&!g.optional&&(g.kind==='hold'||g.kind==='capture'))return;
      // Reports close a leg of the route. Don't count a visit made before
      // the preceding work (delivery, repairs, reconnaissance) is complete.
      if((g.kind==='checkin'||g.kind==='breach') && sc.goals.some((q,j)=>j<i && q.team===g.team && !q.optional && !this.goals[j].done))return;
      if (g.kind === 'capture') { const o = m.objectives.find((q) => q.def.id === g.obj); st.progress = o && o.owner === g.team ? 1 : 0; }
      else if (g.kind === 'hold') { const o = m.objectives.find((q) => q.def.id === g.obj); st.progress = o && o.owner === g.team ? st.progress + dt / g.seconds! : 0; }
      else if (g.kind === 'destroy') st.progress = this.wrecks[g.team] / g.count!;
      else if (g.kind === 'eliminate') st.progress = this.kills[g.team] / g.count!;
      else if (g.kind === 'survive') st.progress = t / g.seconds!;
      else if(g.kind==='rescue')st.progress=this.rescues[g.team]/g.count!;
      else if(g.kind==='transport')st.progress=this.travelled[g.team]/g.count!;
      else if(g.kind==='journey')st.progress=this.journey?.tick(dt)??0;
      else if(g.kind==='outpost')st.progress=Number(m.fobs.some(f=>f.team===g.team));
      else if(g.kind==='rail'){
        const v=this.ride;
        if(v?.railLength)st.progress=v.delivered?1:Math.min(.99,v.railDistance/v.railLength);
      }
      else if(g.kind==='afloat'){
        operator=operators.find(p=>p.vehicle?.alive&&(p.vehicle.type==='boat'||p.vehicle.afloat)&&Math.abs(p.vehicle.speed)>1)??m.player;
        const v=operator.vehicle;
        if(v?.alive && (v.type==='boat'||v.afloat) && Math.abs(v.speed)>1)st.progress+=dt/(g.seconds??3);
      }
      else if(g.kind==='survey'||g.kind==='checkin'||g.kind==='breach'){
        // A squad can secure a flag in advance. Only the human operator can
        // report from it, even after taking control of another soldier.
        const o=m.objectives.find(q=>q.def.id===g.obj);
        if(!o)return;
        operator=operators.find(s=>{
          const dist=Math.hypot(s.pos.x-o.def.x,s.pos.z-o.def.z);
          if(g.kind==='survey'&&s.vehicle?.spec.move==='air'&&s.vehicle.alt>=12)return dist<=45;
          return dist<=o.def.r&&(g.kind==='checkin'?(s.vehicle?.alt??0)<3.5:!s.vehicle);
        })??m.player;
        const p=operator;
        if(!o||p.state!=='alive'||p.team!==g.team)return;
        const dist=Math.hypot(p.pos.x-o.def.x,p.pos.z-o.def.z);
        if(g.kind==='breach'){
          if(!p.vehicle && dist<=o.def.r && !m.curtains.blocking(m.objectives[0].def.x,o.def.x))st.progress=1;
        }else if(g.kind==='survey'){
          const air=p.vehicle?.spec.move==='air' && p.vehicle.alt>=12;
          if(air ? dist<=45 : !p.vehicle && dist<=o.def.r)st.progress=1;
        }else if(o.owner===g.team && dist<=o.def.r && (p.vehicle?.alt??0)<3.5){
          if(g.seconds)st.progress+=dt/g.seconds;
          else st.progress=1;
        }
      }
      else if(g.kind==='recover'){
        const q=this.recoveries.get(g.team);
        if(q?.alive && q.team===g.team){
          st.progress=Math.min(q.hp/(q.spec.hp*0.85),q.mob/0.75);
          if(st.progress>=1)this.recoveries.delete(g.team);
        }else st.progress=0;
      }
      if (st.progress >= 1) {
        st.done = true; st.progress = 1;
        // Only credit a personal completion when the goal requires an
        // identifiable operator. Team goals can finish anywhere on the map.
        const by = g.kind==='journey' ? this.journey?.ride?.driver : g.kind==='rail' ? this.ride?.driver :
          ['survey','breach','checkin','afloat'].includes(g.kind) ? operator : null;
        if(by?.team===g.team && !g.optional)this.fieldGoals.set(by,(this.fieldGoals.get(by)??0)+1);
        this.say(g.team, `Goal complete: ${this.goalText(g)}`);
        m.ev.emit('scenarioGoal', { goal: g, team: g.team });
      }
    });
  }

  private say(team: number, text: string) { this.log.push(`${Math.floor(this.m.time / 60)}:${String(Math.floor(this.m.time % 60)).padStart(2, '0')} ${text}`); this.m.radio(team, null, [text], {}, true); }

  private fire(e: ScenarioEvent) {
    const m = this.m;
    if (e.kind === 'message') this.say(e.team ?? 0, e.text || '…');
    else if (e.kind === 'tickets') { m.tickets[e.team ?? 0] = Math.max(0, m.tickets[e.team ?? 0] + (e.amount ?? 0)); if (e.text) this.say(e.team ?? 0, e.text); }
    else if (e.kind === 'supplies') {
      const own = m.fobs.filter((f) => f.team === (e.team ?? 0));
      for (const f of own) f.supplies = Math.max(0, Math.min(600, f.supplies + (e.amount ?? 0) / Math.max(1, own.length)));
      for (const v of m.vehicles) if (v.type === 'truck' && v.team === (e.team ?? 0) && !own.length) v.cargo += Math.max(0, e.amount ?? 0);
      this.say(e.team ?? 0, e.text || `${e.amount} construction supplies delivered.`);
    } else if (e.kind === 'weather' && e.weather) { m.battle.weather = e.weather; m.ev.emit('weatherChange', e.weather); if (e.text) this.say(m.player.team, e.text); }
  }

  goalText(g: ScenarioGoal) { return goalText(g); }
  /** Keep the whole checklist on the tactical map. On Bell Day the
   * field prompt follows the player from the village to the opening. */
  hudGoals(team:number) {
    const lines=this.goalLines(team);
    if (this.sc.id!=='bell-01' || team!==0) return lines;
    if (!this.goals[0].done) return [lines[0],lines[2]];
    const [village,court]=this.m.objectives;
    const closed=this.m.curtains.blocking(village.def.x,court.def.x);
    const action=closed?'○ Breach the gate or cracked wall':'○ Enter Castle Grounds B on foot';
    return [this.goals[1].done?lines[1]:action,lines[2]];
  }

  /** How many of a side's goals are done: [required done, required], [optional done, optional]. */
  tally(team: number): [[number, number], [number, number]] {
    const all = this.sc.goals.map((g, i) => ({ g, st: this.goals[i] })).filter((q) => q.g.team === team);
    const req = all.filter((q) => !q.g.optional), opt = all.filter((q) => q.g.optional);
    return [[req.filter((q) => q.st.done).length, req.length], [opt.filter((q) => q.st.done).length, opt.length]];
  }
  /** The marker tag for an objective a goal names: what the player's side has to do there, if anything is left. */
  tag(obj: string, team: number): string {
    for (let i = 0; i < this.sc.goals.length; i++) {
      const g = this.sc.goals[i];
      if (g.obj !== obj || this.goals[i].done) continue;
      if (g.team === team) return (g.kind==='survey'?'SURVEY':g.kind==='checkin'||g.kind==='breach'?'REACH':g.kind === 'hold' ? 'HOLD' : 'TAKE') + (g.optional ? '?' : '');
      if (!g.optional) return 'DEFEND';
    }
    return '';
  }
  goalLines(team: number) { return this.sc.goals.map((g, i) => ({ g, st: this.goals[i] })).filter((q) => q.g.team === team).map((q) => `${q.st.done ? '✓' : '○'} ${q.g.optional ? '(optional) ' : ''}${this.goalText(q.g)}${!q.st.done && q.st.progress > 0 && q.g.kind !== 'capture' ? ` ${Math.floor(q.st.progress * 100)}%` : ''}`); }

  verdict(): Verdict | null {
    const m = this.m;
    for (const v of this.sc.victory) {
      if (v.when === 'goals') { const mine = this.sc.goals.map((g, i) => ({ g, st: this.goals[i] })).filter((q) => q.g.team === v.team && !q.g.optional); if (mine.length && mine.every((q) => q.st.done)) return { winner: v.team, reason: 'Mission goals complete' }; }
      else if (v.when === 'tickets' && m.tickets[1 - v.team] <= 0) return { winner: v.team, reason: 'Enemy out of reinforcements' };
      else if (v.when === 'time' && m.time >= m.duration) return { winner: v.team, reason: 'Held until the end' };
    }
    if (m.time >= m.duration) { const a = Math.ceil(m.tickets[0]), b = Math.ceil(m.tickets[1]); return { winner: a === b ? -1 : a > b ? 0 : 1, reason: 'Time expired' }; }
    if (m.tickets[0] <= 0 && m.tickets[1] <= 0) return { winner: -1, reason: 'Both sides exhausted' };
    return null;
  }
}
