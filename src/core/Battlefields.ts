import { colossusMode, DEFAULT_BATTLE, mechMode, MECH_MODE_IDS, MECH_POWER, MECH_WRECKS, MODE_IDS, type BattleConfig, type GameMode } from '../config';
import { pickLayer } from '../world/Layers';
import type { MapDef } from '../world/MapDef';
import { expeditions } from '../world/atlas/Activities';
import { ATLAS_MAP_IDS, MAP_IDS, MAPS, MECH_MAP_IDS } from '../world/maps';

// The first mode is the featured match. The rest are good fits for the same terrain.
// On the new fields the layer itself names the modes its routes were designed for.
const classics: Record<string, GameMode[]> = {
  windlass: ['skyfall','koth','tdm','sandbox'],
  ebbgate: ['siege','conquest','sandbox'],
  glacier: ['survival','sandbox'],
  ledger: ['survival','sandbox'],
  cairns: ['survival','sandbox'],
  hollow: ['survival','conquest','sandbox'],
  reedlight: ['survival','conquest','sandbox'],
  longnight: ['survival','tdm','sandbox'],
  cinder: ['convoy','conquest','tdm','sandbox'],
  oathstone: ['siege','conquest','sandbox'],
  vermilion: ['siege','conquest','koth','tdm','sandbox'],
  meridian: ['koth','conquest','sandbox'],
  valley: ['conquest', 'convoy', 'aas', 'sandbox'],
  coast: ['invasion', 'conquest', 'sandbox'],
  dust: ['territory', 'conquest', 'raas'],
  iron: ['tdm', 'frontlines', 'koth'],
  frost: ['frontlines', 'convoy', 'aas'],
  alpine: ['raas', 'territory', 'caches'],
  reactor: ['aas', 'conquest', 'convoy'],
  medcoast: ['invasion', 'crowns', 'koth'],
  jungle: ['caches', 'survival', 'raas'],
  capital: ['frontlines', 'koth', 'tdm'],
  oakheart: ['siege', 'crowns', 'invasion'],
  frostwatch: ['siege', 'survival', 'crowns'],
  sunstone: ['siege', 'invasion', 'crowns'],
};

export function fieldModes(m: MapDef): GameMode[] {
  if (MECH_MAP_IDS.includes(m.id)) return [...MECH_MODE_IDS];
  const signature = m.layers?.find(l => l.id === 'signature');
  const modes = signature?.modes ? [...new Set([...signature.modes,...m.layers!.flatMap(l=>l.modes??[])])] :
    classics[m.id] ?? MODE_IDS.filter(id => m.modes.includes(id));
  if (m.modes.includes('skyfall') && (m.size ?? 600) <= 600 && !modes.includes('skyfall')) return [...modes, 'skyfall' as const];
  return modes;
}

export function fitsMode(m: MapDef, mode: GameMode) {
  if (mechMode(mode)) return MECH_MAP_IDS.includes(m.id) && m.modes.includes(mode);
  if (colossusMode(mode)) return m.id === 'titans-reach' && m.modes.includes(mode);
  return m.modes.includes(mode) && (mode !== 'siege' || m.props.some(p => p.k === 'gatehouse'));
}

export const signatureFields = MAP_IDS.filter(id => MAPS[id].layers?.some(l => l.id === 'signature'));
export const castles = MAP_IDS.filter(id => fitsMode(MAPS[id], 'siege'));
export const railAvailable = (id: string) => id === 'valley' || id === 'frostbite';

// Airship decks seat up to three squads. Keep the landing zone infantry-only.
export const dropSizes = [4,6,8,12];
export function skyfallPreset() {
  return {
    mode:'skyfall' as const, layer:'standard', teamSize:4, squadSize:4, minutes:5, tickets:100,
    vehicles:false, transport:'standard' as const, events:false, hazards:false, waves:0 as const,
    respawn:true, battlegroups:['light','light'] as [string,string],
  };
}

/** A hand-picked battle, independent of the player's saved custom setup. */
export function fieldBattle(map: string, want?: GameMode, low = false): BattleConfig {
  const m = MAPS[map], modes = fieldModes(m);
  const mode = want && modes.includes(want) ? want : modes[0];
  const expedition=mode==='survival' ? expeditions[map] : undefined;
  if(expedition)return {...DEFAULT_BATTLE,map,mode,layer:'standard',teamSize:expedition.crew,
    minutes:30,vehicles:!!expedition.boats,events:false,respawn:true,transport:'standard',
    time:m.weather.time,weather:m.weather.default};
  if (mode === 'skyfall' || (want === 'skyfall' && m.modes.includes(want))) {
    const evening = map==='ravenspike';
    return {...DEFAULT_BATTLE, ...skyfallPreset(), map,
      weather:evening ? 'clear' : m.weather.default, time:evening ? 'sunset' : m.weather.time};
  }
  if (mechMode(mode)) return {
    ...DEFAULT_BATTLE, map, mode, layer:'standard', teamSize:low ? 4 : 6, squadSize:3,
    minutes:10, tickets:mode==='mechclash'?MECH_WRECKS:MECH_POWER,
    vehicles:false, vehicleTickets:false, events:false, wildlife:false, switching:'off',
    time:m.weather.time, weather:m.weather.default,
  };
  if (colossusMode(mode)) return {
    ...DEFAULT_BATTLE, map, mode, layer:'standard', teamSize:low ? 12 : 20,
    minutes:mode==='duel' ? 15 : 30, tickets:400, vehicles:false, events:false,
    time:m.weather.time, weather:m.weather.default, battlegroups:['light','light'],
  };
  const layer = pickLayer(m, m.layers?.find(l=>l.modes?.includes(mode))?.id ?? 'signature', mode);
  const infantry = layer.vehicles === 'none' || ['tdm', 'skirmish', 'koth', 'survival'].includes(mode);
  const size = mode === 'skirmish' ? 6 : mode === 'tdm' ? 8 : infantry ? 12 :
    mode === 'convoy' ? 12 : (m.size ?? 600) >= 800 || mode === 'territory' ? 20 : 16;
  const minutes = mode === 'skirmish' ? 5 : map==='ravenspike' && !['tdm','koth'].includes(mode) ? 15 : infantry ? 10 :
    mode === 'invasion' || mode === 'siege' || mode === 'territory' ? 30 : 15;
  return {
    ...DEFAULT_BATTLE, map, mode, layer: layer.id, minutes,
    teamSize: low ? Math.min(8, size) : size,
    tickets: minutes <= 10 ? 100 : 250,
    vehicles: !infantry, events: !infantry && layer.events !== false,
    transport: infantry ? 'standard' : map === 'frostbite' ? 'train' :
      m.terrain.coast ? 'amphibian' : 'standard',
    weather: layer.weather ?? m.weather.default, time: layer.time ?? m.weather.time,
    battlegroups: layer.battlegroups ? [...layer.battlegroups] :
      infantry ? ['light', 'light'] : ['combined', 'combined'],
    hazards: map === 'emberfall',
  };
}

/** A fixed first mission, independent of the rotating Quick Play recommendation. */
export function firstConquest(low: boolean): BattleConfig {
  return {...fieldBattle(low ? 'valley' : 'ironwood', 'conquest', low), difficulty: 'casual'};
}

/** A self-contained assault. Keep custom Breakthrough's 30-minute rules intact. */
export function flagshipBattle(low = false): BattleConfig {
  return {
    ...fieldBattle('titans-reach', 'breakthrough', low),
    flagship: true, minutes: 15, squadSize: 3, teamSize: low ? 12 : 18,
    pace: 'arcade', weather: 'clear', time: 'afternoon', wildlife: false, switching: 'off',
  };
}

/** The picker changes the field rules but leaves the player's factions, difficulty and controls alone. */
export function suggestedSettings(map: string, mode: GameMode, low: boolean) {
  const b = fieldBattle(map, mode, low);
  return {
    mode:b.mode, layer:b.layer, teamSize:b.teamSize, minutes:b.minutes, tickets:b.tickets,
    vehicles:b.vehicles, transport:b.transport, battlegroups:b.battlegroups,
    weather:b.weather, time:b.time, hazards:b.hazards, events:b.events,
    respawn:b.respawn, destruction:b.destruction, waves:b.waves, squadSize:b.squadSize,
  };
}

/** Keep user choices where possible. A named layout belongs to its own field. */
export function selectField(b: BattleConfig, id: string, m: MapDef) {
  if(b.map!==id && ATLAS_MAP_IDS.includes(id)){
    Object.assign(b,{map:id},suggestedSettings(id,fieldModes(m)[0],b.teamSize<=8));
    return;
  }
  if(b.teamSize<4 && !expeditions[id])b.teamSize=4;
  if (m.skyfall && b.mode !== 'skyfall') Object.assign(b,skyfallPreset());
  if (id === 'titans-reach' && b.map !== id) {
    Object.assign(b,{map:id},suggestedSettings(id,'breakthrough',b.teamSize<=12));
    return;
  }
  if (b.map !== id) b.layer = '';
  b.map = id;
  if ((m.modes[0] === 'siege' && !fieldModes(m).includes(b.mode)) || !fitsMode(m, b.mode)) {
    b.mode = fieldModes(m).find(mode => fitsMode(m, mode)) ??
      MODE_IDS.find(mode => fitsMode(m, mode)) ?? 'conquest';
  }
  b.weather = m.weather.default;
  b.time = m.weather.time;
  if (b.transport === 'train' && !railAvailable(id)) b.transport = 'standard';
}

export function checkLayout(b: BattleConfig, m: MapDef) {
  if (b.layer && b.layer !== 'random') {
    const layer = pickLayer(m, b.layer, b.mode);
    if (layer.id !== b.layer) b.layer = '';
  }
}
