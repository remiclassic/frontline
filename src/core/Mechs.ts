import { progressStore } from './CaptainStorage';
/** The whole stable is available from the first visit. Only the call-in is earned per battle. */
export const MECH_COST = 250;
export const MECH_KEY = 'frontline.mech.v1';
export const MECH_COLORS = { crimson:0x932d32, pine:0x37593e, royal:0x30547c, ochre:0xc4822e, ivory:0xd8c8a4 };
export const MECH_CRESTS = {stag:'Stag', tower:'Tower', sun:'Sun'};
export const MECH_CHARMS = {fox:'Fox plush', acorn:'Acorn', dice:'Lucky dice', owl:'Owl', none:'Bare cord'};
export const MECH_FRAMES = {
  scout: {name:'Scout', hp:950, speed:15, height:4.55, width:1.32, clip:12, cycle:.34, power:100,
    ability:'Recon pulse', effect:'Mark rivals within 95 m for your team.', duration:0, cooldown:14},
  assault: {name:'Assault', hp:1450, speed:11, height:5, width:1.65, clip:30, cycle:.14, power:48,
    ability:'Overdrive', effect:'Stride and fire faster for 5 seconds.', duration:5, cooldown:18},
  siege: {name:'Siege', hp:2100, speed:7.5, height:5.45, width:1.88, clip:4, cycle:1.26, power:360,
    ability:'Bulwark', effect:'Absorb half of incoming damage for 6 seconds.', duration:6, cooldown:23},
  support: {name:'Support', hp:1250, speed:10, height:4.7, width:1.58, clip:18, cycle:.23, power:62,
    ability:'Repair field', effect:'Restore 60 hull per second to you and allies within 22 m.', duration:6, cooldown:19},
} as const;
export type MechFrame = keyof typeof MECH_FRAMES;
export interface MechLoadout {
  frame: MechFrame;
  paint: keyof typeof MECH_COLORS;
  crest: keyof typeof MECH_CRESTS;
  charm: keyof typeof MECH_CHARMS;
}
export const DEFAULT_MECH: MechLoadout = {frame:'assault', paint:'crimson', crest:'stag', charm:'fox'};

export function validMech(value: unknown): value is MechLoadout {
  if (!value || typeof value !== 'object') return false;
  const {frame,paint,crest,charm} = value as MechLoadout;
  return typeof frame==='string' && Object.hasOwn(MECH_FRAMES,frame)
    && typeof paint==='string' && Object.hasOwn(MECH_COLORS,paint)
    && typeof charm==='string' && Object.hasOwn(MECH_CHARMS,charm)
    && typeof crest==='string' && Object.hasOwn(MECH_CRESTS,crest);
}

export function loadMech(): MechLoadout {
  try {
    const v = JSON.parse(progressStore().getItem(MECH_KEY) ?? 'null');
    if (validMech(v)) return {frame:v.frame,paint:v.paint,crest:v.crest,charm:v.charm};
  } catch { /* A blocked or damaged store leaves the starter frame intact. */ }
  return {...DEFAULT_MECH};
}

export function saveMech(v: MechLoadout) {
  try { progressStore().setItem(MECH_KEY, JSON.stringify(v)); return true; }
  catch { return false; }
}
