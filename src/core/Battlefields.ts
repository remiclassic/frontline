import { DEFAULT_BATTLE, MODE_IDS, type BattleConfig, type GameMode } from '../config';
import { pickLayer } from '../world/Layers';
import type { MapDef } from '../world/MapDef';
import { MAP_IDS, MAPS } from '../world/maps';

// The first mode is the featured match. The rest are good fits for the same terrain.
// On the new fields the layer itself names the modes its routes were designed for.
const classics: Record<string, GameMode[]> = {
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
  const signature = m.layers?.find(l => l.id === 'signature');
  if (signature?.modes) return [...new Set([ ...signature.modes,...m.layers!.flatMap(l=>l.modes??[]) ])];
  return classics[m.id] ?? MODE_IDS.filter(id => m.modes.includes(id));
}

export function fitsMode(m: MapDef, mode: GameMode) {
  return m.modes.includes(mode) && (mode !== 'siege' || m.props.some(p => p.k === 'gatehouse'));
}

export const signatureFields = MAP_IDS.filter(id => MAPS[id].layers?.some(l => l.id === 'signature'));
export const castles = MAP_IDS.filter(id => fitsMode(MAPS[id], 'siege'));
export const railAvailable = (id: string) => id === 'valley' || id === 'frostbite';

/** A hand-picked battle, independent of the player's saved custom setup. */
export function fieldBattle(map: string, want?: GameMode, low = false): BattleConfig {
  const m = MAPS[map], modes = fieldModes(m);
  const mode = want && modes.includes(want) ? want : modes[0];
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
