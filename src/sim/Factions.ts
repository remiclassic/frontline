/**
 * Factions: who fights. Everything here is presentation (names, colours, uniforms, headgear, insignia, vehicle
 * paint, headquarters dressing, radio voice). Every faction shares the same simulation, weapons and classes, so any
 * pairing plays the same; battlegroups, not factions, change what a side brings.
 *
 * All six are fictional. The first two are the original sides and keep their exact look.
 */

export type FactionId = 'nwc' | 'mdp' | 'aurora' | 'karst' | 'tidewater' | 'ironwood';
/** Helmet or headgear worn with the standard kit. */
export type HelmetStyle = 'brim' | 'ridged' | 'hood' | 'pot' | 'cover' | 'jungle';
/** What sets the silhouette apart at a distance. */
export type TorsoStyle = 'plates' | 'scarf' | 'smock' | 'coat' | 'vest' | 'webbing';
export type Insignia = 'square' | 'chevron' | 'diamond' | 'bars' | 'ring' | 'leaf';

export interface FactionDef {
  id: FactionId;
  name: string;
  short: string;
  motto: string;
  /** a few lines for the faction picker */
  description: string;
  /** interface accent */
  css: string;
  uniform: number;
  gear: number;
  accent: number;
  vehicle: number;
  /** vehicle camouflage: the base paint is repainted panel by panel from this palette; omitted = plain paint */
  camo?: number[];
  /** tent and tarpaulin canvas, and the cover on supply trucks */
  canvas: number;
  truck: number;
  /** headquarters building walls and roof */
  hqWall: number;
  hqRoof: number;
  helmet: HelmetStyle;
  helmetCol: number;
  torso: TorsoStyle;
  insignia: Insignia;
  /** glove colour, or null for bare hands */
  gloves: number | null;
  /** radio voice: channel band (Hz), its sharpness, voice pitch and the buzz of the carrier */
  radio: { band: number; q: number; pitch: number; wave: OscillatorType };
}

export const FACTIONS: Record<FactionId, FactionDef> = {
  nwc: {
    id: 'nwc', name: 'Northwind Coalition', short: 'NWC', motto: 'Hold the line. Bring everyone home.',
    description: 'A defensive alliance of northern provinces. Olive drab, hard shoulder armour and low brimmed helmets; methodical on the radio.',
    css: '#5aa9e6', uniform: 0x5b6b4a, gear: 0x39422f, accent: 0x3f7fc4, vehicle: 0x5f6e4e,
    canvas: 0x66704f, truck: 0x4f5a3f, hqWall: 0x8f8f88, hqRoof: 0x5e625f,
    helmet: 'brim', helmetCol: 0x4a5a3c, torso: 'plates', insignia: 'square', gloves: 0x2a2622,
    radio: { band: 1500, q: 0.7, pitch: 1, wave: 'sawtooth' },
  },
  mdp: {
    id: 'mdp', name: 'Meridian Pact', short: 'MDP', motto: 'Strike first. Yield nothing.',
    description: 'An expeditionary pact from the southern plains. Sand and khaki, wrapped scarves and tall ridged helmets; terse, rough-channel radio.',
    css: '#e8894a', uniform: 0xa08a5e, gear: 0x5b4a33, accent: 0xc4562f, vehicle: 0xa3916a,
    canvas: 0xa89668, truck: 0x8c7b56, hqWall: 0x8f8f88, hqRoof: 0x5e625f,
    helmet: 'ridged', helmetCol: 0x7a6845, torso: 'scarf', insignia: 'chevron', gloves: null,
    radio: { band: 1150, q: 1.1, pitch: 0.86, wave: 'square' },
  },
  aurora: {
    id: 'aurora', name: 'Aurora Highland Guard', short: 'AHG', motto: 'The high ground answers to us.',
    description: 'Mountain troops from the high valleys. Off-white smocks with hoods worn over the helmet, pale grey kit and ice-blue flashes; vehicles in white and grey splinter.',
    css: '#8fd3f0', uniform: 0xd5d8d3, gear: 0x8a9297, accent: 0x5fb3d9, vehicle: 0xcfd2cc, camo: [0xcfd2cc, 0xcfd2cc, 0x8a9297, 0xe6e8e4],
    canvas: 0xd6d8d2, truck: 0xbfc3bd, hqWall: 0xc8c6be, hqRoof: 0x6f7a80,
    helmet: 'hood', helmetCol: 0xe2e4e0, torso: 'smock', insignia: 'diamond', gloves: 0xdcdedb,
    radio: { band: 1800, q: 0.8, pitch: 1.08, wave: 'triangle' },
  },
  karst: {
    id: 'karst', name: 'Karst Republic', short: 'KRA', motto: 'Every stone a fortress.',
    description: 'A fortress republic of limestone uplands. Field-grey greatcoats, round steel helmets with a wide rim and rust-red collar bars; dark vehicles with a broken band.',
    css: '#e0574a', uniform: 0x5c615b, gear: 0x2f3230, accent: 0xb8453a, vehicle: 0x55594f, camo: [0x55594f, 0x55594f, 0x3a3d36],
    canvas: 0x5f6358, truck: 0x4a4e46, hqWall: 0x7a7468, hqRoof: 0x3f4246,
    helmet: 'pot', helmetCol: 0x4a4f4a, torso: 'coat', insignia: 'bars', gloves: 0x2a2826,
    radio: { band: 950, q: 1.4, pitch: 0.78, wave: 'sawtooth' },
  },
  tidewater: {
    id: 'tidewater', name: 'Tidewater League', short: 'TWL', motto: 'From the sea, by the shore.',
    description: 'A league of harbour cities and their marines. Slate-blue fatigues under sand-coloured padded vests, scrim-covered helmets and teal flashes; grey-blue vehicles.',
    css: '#3fc2b0', uniform: 0x5d6f80, gear: 0xb3a27a, accent: 0x2fa89a, vehicle: 0x7d8a92, camo: [0x7d8a92, 0x5d6a72, 0x7d8a92, 0x95a0a6],
    canvas: 0xa8a084, truck: 0x6a767e, hqWall: 0xd0c8b4, hqRoof: 0x4f6a78,
    helmet: 'cover', helmetCol: 0xa89a70, torso: 'vest', insignia: 'ring', gloves: null,
    radio: { band: 1300, q: 0.9, pitch: 0.95, wave: 'triangle' },
  },
  ironwood: {
    id: 'ironwood', name: 'Ironwood Free Corps', short: 'IFC', motto: 'The forest fights with us.',
    description: 'Volunteer rangers from the great forests. Jungle green with brown webbing crossed on the chest, wide-brimmed hats and gold flashes; vehicles in green and brown stripes.',
    css: '#d6c43a', uniform: 0x4f5f34, gear: 0x5e4a2e, accent: 0xc9b42e, vehicle: 0x4a5a32, camo: [0x4a5a32, 0x3a2f22, 0x4a5a32, 0x5f6a3a],
    canvas: 0x56633a, truck: 0x46542e, hqWall: 0x8a7454, hqRoof: 0x4f5a34,
    helmet: 'jungle', helmetCol: 0x56653a, torso: 'webbing', insignia: 'leaf', gloves: null,
    radio: { band: 1100, q: 0.6, pitch: 0.92, wave: 'square' },
  },
};
export const FACTION_IDS = Object.keys(FACTIONS) as FactionId[];
export const DEFAULT_FACTIONS: [FactionId, FactionId] = ['nwc', 'mdp'];

/** A pair of factions for a battle: unknown ids fall back to the defaults, and a side never faces its own faction. */
export function factionPair(want?: readonly string[] | null): [FactionId, FactionId] {
  const ok = (id: unknown, d: FactionId): FactionId => (typeof id === 'string' && id in FACTIONS ? (id as FactionId) : d);
  const a = ok(want?.[0], DEFAULT_FACTIONS[0]);
  let b = ok(want?.[1], DEFAULT_FACTIONS[1]);
  if (b === a) b = FACTION_IDS.find((f) => f !== a && f === DEFAULT_FACTIONS[1]) ?? FACTION_IDS.find((f) => f !== a)!;
  return [a, b];
}

/** Small inline SVG of a faction's insignia, for menus and the scoreboard. */
export function insigniaSvg(f: Pick<FactionDef, 'css' | 'insignia'>, size = 18): string {
  const c = f.css, w = '#e6e4da';
  const body: Record<Insignia, string> = {
    square: `<rect x="3" y="3" width="14" height="14" fill="${c}"/><rect x="7" y="7" width="6" height="6" fill="${w}"/>`,
    chevron: `<path d="M3 6 L10 12 L17 6 L17 10 L10 16 L3 10 Z" fill="${c}"/>`,
    diamond: `<path d="M10 2 L18 10 L10 18 L2 10 Z" fill="${c}"/><path d="M10 6 L14 10 L10 14 L6 10 Z" fill="${w}"/>`,
    bars: `<rect x="3" y="4" width="14" height="4" fill="${c}"/><rect x="3" y="12" width="14" height="4" fill="${c}"/>`,
    ring: `<circle cx="10" cy="10" r="7" fill="none" stroke="${c}" stroke-width="3"/><circle cx="10" cy="10" r="2" fill="${w}"/>`,
    leaf: `<path d="M10 2 C16 6 16 14 10 18 C4 14 4 6 10 2 Z" fill="${c}"/><path d="M10 5 L10 16" stroke="${w}" stroke-width="1.4"/>`,
  };
  return `<svg class="insig" width="${size}" height="${size}" viewBox="0 0 20 20" aria-hidden="true">${body[f.insignia]}</svg>`;
}
