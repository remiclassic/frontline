import type { Weather, TimeOfDay } from '../config';
import type { MapLayer } from './Layers';
import type { Ambience } from '../audio/Audio';

/** What gets built at a capture point. */
export type SiteKind = 'court' | 'farm' | 'radio' | 'village' | 'bridge' | 'depot' | 'outpost' | 'compound' | 'blocks' | 'ruins' | 'plant' | 'harbour' | 'temple' | 'plaza' | 'lodge';
export type TreeKind = 'pine' | 'broad' | 'snowpine' | 'palm' | 'cactus' | 'dead' | 'fir' | 'olive' | 'cypress' | 'jungle';
export type VehicleKind = 'rover' | 'apc' | 'truck' | 'tank' | 'atv' | 'medic' | 'heli' | 'boat';
export type PropKind = 'aidpost' | 'depotcrate' | 'bastion' | 'rampart' | 'gatehouse' | 'drawbridge' | 'tower' | 'wreck' | 'checkpoint' | 'house' | 'ruin' | 'wall' | 'fence' | 'sandbags' | 'crates' | 'barrels' | 'container' | 'tent' | 'barrier' | 'rocks'
  | 'cooling' | 'pylon' | 'tank' | 'crane' | 'chapel' | 'lighthouse' | 'hut' | 'statue' | 'fountain' | 'bunker' | 'arch' | 'boat' | 'chalet';

export interface ObjectiveDef { id: string; name: string; x: number; z: number; r: number; site?: SiteKind; /** extra height added to the flattened site (hilltops) */ raise?: number; }
export interface Site { x: number; z: number; r: number; h: number; kind: string; }
/** A placed asset. Lines (wall, fence, sandbags) use x2/z2; boxes use w/d; s is a free scale / count. */
export interface Prop { curtain?: boolean; damage?: number; k: PropKind; x: number; z: number; yaw?: number; x2?: number; z2?: number; w?: number; d?: number; s?: number; }

export type PaletteKey = 'grassA' | 'grassB' | 'dry' | 'forest' | 'dirt' | 'dirtDark' | 'rock' | 'rockHi' | 'sand' | 'wet' | 'fieldA' | 'fieldB' | 'fieldC' | 'hq' | 'village' | 'depot' | 'farm' | 'trench' | 'peak';

export interface TerrainParams {
  /** seeds every noise layer of the map */
  seed: number;
  base: number; amp: number; freq: number; detail: number;
  /** sharp mountain ridges added on top of the rolling base */
  ridge?: { amp: number; freq: number };
  /** wind-blown ripples */
  dunes?: { amp: number; len: number };
  hills?: { x: number; z: number; h: number; r: number }[];
  /** free-form sculpting from the editor: an n x n grid of height offsets over the playable area, 2 cm steps, little-endian int16, base64 */
  sculpt?: { n: number; d: string };
  /** north-south river: x = x0 + a1 sin(z f1) + a2 sin(z f2 + p2) */
  river?: { x: number; a1: number; f1: number; a2: number; f2: number; p2: number; ford?: number };
  ponds?: { x: number; z: number; r: number; depth: number }[];
  /** open sea: land falls below the water line beyond z0 (towards +z) */
  coast?: { z0: number; z1: number };
  /** height of the ring of mountains around the playable area */
  border: number;
  siteMin: number; siteMax: number;
  /** altitude above which the 'peak' colour takes over */
  peakLine?: number;
}

export interface MapDef {
  /** The second pair lands by the two outer paths. Distances are measured
   * from the flag, with the same approach depth from either team. */
  skyfall?: {
    north: [depth:number, offset:number];
    south: [depth:number, offset:number];
    callouts: [name:string, x:number, z:number][];
  };
  /** The temporary Tidewatch layout has a tidal passage under its western headland. */
  pearlSound?: boolean;
  /** Seasonal terrain, including frozen inland water in winter. */
  season?: 'Spring' | 'Summer' | 'Autumn' | 'Winter';
  id: string;
  name: string;
  description: string;
  biome: string;
  /** side length of the playable square in metres (see MAP_SIZES) */
  size?: number;
  terrain: TerrainParams;
  palette: Partial<Record<PaletteKey, number>>;
  water: { color: number; opacity: number };
  hq: { x: number; z: number }[];
  objectives: ObjectiveDef[];
  /** index of the objective used for King of the Hill */
  koth: number;
  roads: number[][][];
  trenches: number[][][];
  fields: number[][];
  props: Prop[];
  vegetation: { treeA: TreeKind; treeB: TreeKind; forest: number; lone: number; bushes: number; grass: number; rocks: number; tint: [number, number, number]; hay: boolean; rockTint?: [number, number, number] };
  buildings: { walls: number[]; roofs: number[]; flatRoofs?: boolean; /** fill the land beside roads with city buildings on a grid of this spacing (metres) */ urban?: number };
  /** vehicles parked at each headquarters, in bay order */
  vehicles: VehicleKind[];
  /** snow: how much snow lies on the ground between snowfalls on a snowy map, 0..1 (default 0.55) */
  lighting: { sun: number; sky: number; fog: number; exposure: number; snow?: number };
  audio: { ambience: Ambience };
  weather: { allowed: Weather[]; default: Weather; time: TimeOfDay; precip: 'rain' | 'snow' | 'dust' };
  modes: string[];
  /** editor: hand-painted ground colour patches */
  paint?: { x: number; z: number; r: number; key: PaletteKey }[];
  /** editor: painted vegetation — extra groves of trees, or clearings where none grow */
  groves?: { x: number; z: number; r: number; clear?: boolean }[];
  /** editor: extra vehicle spawns placed by hand, on top of the ones parked at each headquarters */
  spawns?: { team: number; type: VehicleKind; x: number; z: number; yaw: number }[];
  /** map layers made in the editor, on top of the six standard ones every map gets */
  layers?: MapLayer[];
}
