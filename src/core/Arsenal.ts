import type { WeaponDef } from '../config';
import { FACTIONS, type FactionId } from '../sim/Factions';

export const families = {
  assault: 'Assault rifles', battle: 'Battle rifles', carbine: 'Carbines',
  smg: 'Submachine guns', marksman: 'Marksman rifles', sniper: 'Sniper rifles',
  light: 'Light machine guns', heavy: 'Heavy machine guns', shotgun: 'Shotguns',
  launcher: 'Pulse launchers', pistol: 'Pistols', melee: 'Melee', hunt: 'Beast Hunts',
};
export type Family = keyof typeof families;
export type ArsenalSlot = 'primary' | 'secondary' | 'melee' | 'hunt';
type Base = 'rifle' | 'carbine' | 'smr' | 'pdw' | 'dmr' | 'lmg' | 'pistol';
export interface ArsenalItem {
  id: string;
  name: string;
  family: Family;
  variant: number;
  base: Base;
  color: number;
  origin: FactionId;
  slot: ArsenalSlot;
}

// The seven original IDs double as animation profiles. Their tuned definitions
// stay in config so old kits and guided exercises keep their original behaviour.
type Entry = [id:string, name:string, base:Base, origin:FactionId, ...stats:[] | [power:number, pace:number, capacity:number, reach:number]];
const catalogue: Record<Family, Entry[]> = {
  assault: [
    ['rifle','KR-7 Sentinel','rifle','nwc'],
    ['vanguard','KR-12 Vanguard','rifle','nwc',28,665,32,83],
    ['ashguard','Ashguard','rifle','ironwood',32,565,25,98],
    ['suncrest','Suncrest','rifle','mdp',27,702,28,77],
    ['northstar','Northstar','rifle','aurora',34,526,24,108],
    ['redoubt','Redoubt','rifle','karst',31,600,28,92],
    ['kingtide','Kingtide','carbine','tidewater',26,735,34,71],
    ['foxglove','Foxglove','rifle','ironwood',29,644,29,85],
    ['tamarack','Tamarack','rifle','aurora',33,548,26,102],
    ['sandlark','Sandlark','carbine','mdp',25,765,32,73],
    ['jetty','Jetty Guard','rifle','tidewater',30,605,36,87],
    ['brassrook','Brass Rook','rifle','karst',35,507,22,112],
  ],
  battle: [
    ['ironwood','Ironwood MK-II','rifle','ironwood',43,365,18,126],
    ['cairn','Cairn','rifle','karst',48,315,14,141],
    ['highpass','Highpass','rifle','aurora',46,335,16,135],
    ['mariner','Mariner','rifle','tidewater',39,428,22,110],
    ['oathkeeper','Oathkeeper','rifle','nwc',41,390,20,120],
    ['dunestag','Dune Stag','rifle','mdp',37,455,24,105],
  ],
  carbine: [
    ['carbine','Stoat Carbine','carbine','nwc'],
    ['thornstrike','Thornstrike','carbine','ironwood',29,602,25,82],
    ['blackthorn','Blackthorn Viper','pdw','karst',23,799,32,55],
    ['skiff','Skiff','carbine','tidewater',25,730,28,67],
    ['cloudpine','Cloudpine','carbine','aurora',31,555,22,88],
    ['swift','Desert Swift','carbine','mdp',27,651,34,68],
  ],
  smg: [
    ['smr','Wren SMR','smr','mdp'],
    ['pdw','Marten PDW','pdw','nwc'],
    ['foxfire','Foxfire','smr','ironwood',21,853,33,48],
    ['pipit','Pipit','pdw','aurora',20,899,36,42],
    ['brine','Brine Runner','smr','tidewater',25,675,28,57],
    ['tunnelrat','Tunnel Rat','pdw','karst',23,755,27,53],
  ],
  marksman: [
    ['dmr','Heron DMR','dmr','tidewater'],
    ['longwatch','Longwatch','dmr','nwc',61,197,9,225],
    ['frostline','Frostline','dmr','aurora',65,179,8,246],
    ['treeline','Treeline','dmr','ironwood',49,287,14,152],
    ['bellspire','Bellspire','dmr','karst',58,210,11,201],
    ['sunhawk','Sunhawk','dmr','mdp',52,252,12,165],
  ],
  sniper: [
    ['warden','Warden','dmr','nwc',84,72,6,298],
    ['snowblind','Snowblind','dmr','aurora',94,53,4,360],
    ['whisper','Pine Whisper','dmr','ironwood',75,104,8,238],
    ['sundial','Sundial','dmr','mdp',81,85,7,279],
    ['belfry','Belfry','dmr','karst',90,60,5,325],
    ['seaglass','Sea Glass','dmr','tidewater',78,96,7,255],
  ],
  light: [
    ['lmg','Bulwark LMG','lmg','nwc'],
    ['oakhammer','Oakhammer','lmg','ironwood',30,558,88,103],
    ['foghorn','Foghorn','lmg','tidewater',25,712,112,88],
    ['mountaincat','Mountain Cat','lmg','aurora',32,525,75,112],
    ['locust','Locust','lmg','mdp',23,782,120,78],
    ['riveter','Riveter','lmg','karst',28,625,95,96],
  ],
  heavy: [
    ['ironfang','Ironfang','lmg','karst',36,455,140,123],
    ['oxcart','Oxcart','lmg','nwc',35,482,125,115],
    ['grandfir','Grand Fir','lmg','ironwood',39,403,110,137],
    ['breakwater','Breakwater','lmg','tidewater',33,512,155,107],
    ['avalanche','Avalanche','lmg','aurora',42,363,96,149],
    ['sandstorm','Sandstorm','lmg','mdp',32,548,165,100],
  ],
  shotgun: [
    ['thunderbark','Thunderbark','carbine','ironwood',104,98,6,19],
    ['downpour','Downpour','smr','tidewater',82,163,10,14],
    ['boarbell','Boar Bell','carbine','karst',112,81,4,23],
    ['drift','Snowdrift','carbine','aurora',98,113,7,21],
    ['doorkeeper','Doorkeeper','carbine','nwc',94,128,8,17],
    ['dustdevil','Dust Devil','smr','mdp',88,145,9,15],
  ],
  launcher: [
    ['kingsguard','Kingsguard','lmg','nwc',74,83,4,68],
    ['starfall','Starfall','carbine','aurora',82,67,3,77],
    ['cindercone','Cindercone','lmg','karst',90,55,2,84],
    ['dewburst','Dewburst','carbine','ironwood',52,135,7,49],
    ['moonpool','Moonpool','carbine','tidewater',63,105,6,58],
    ['flarefin','Flarefin','carbine','tidewater',57,121,8,52],
    ['sunshard','Sunshard','lmg','mdp',79,74,3,74],
    ['briarstar','Briar Star','carbine','ironwood',69,93,5,62],
  ],
  pistol: [
    ['pistol','P9 Sidearm','pistol','nwc'],
    ['copperhead','Copperhead','pistol','mdp',32,305,10,39],
    ['silverclaw','Silverclaw','pistol','aurora',39,233,8,47],
    ['pebble','Pebble','pistol','karst',22,486,16,27],
    ['minnow','Minnow','pistol','tidewater',24,447,15,31],
    ['rosehip','Rosehip','pistol','ironwood',30,336,11,36],
    ['brassjack','Brass Jack','pistol','karst',45,190,6,50],
    ['bluejay','Blue Jay','pistol','nwc',28,365,13,34],
  ],
  melee: [
    ['briar','Briar Knife','pistol','ironwood',39,158,1,2],
    ['timber','Timber Axe','pistol','ironwood',61,83,1,2.5],
    ['acorn','Acorn Maul','pistol','nwc',82,55,1,2.7],
    ['sabre','Royal Sabre','pistol','nwc',52,98,1,2.8],
    ['badger','Badger Pick','pistol','karst',65,76,1,2.4],
    ['moonhook','Moonhook','pistol','tidewater',47,111,1,2.6],
    ['dirk','Thistle Dirk','pistol','aurora',35,174,1,1.9],
    ['hatchet','Copper Hatchet','pistol','mdp',55,94,1,2.3],
    ['rowan','Rowan Hammer','pistol','karst',75,64,1,2.5],
    ['winterblade','Winterblade','pistol','aurora',58,86,1,2.9],
  ],
  hunt: [
    ['beastbreaker','Beastbreaker','rifle','nwc',52,321,16,119],
    ['frostfang','Frostfang Repeater','carbine','aurora',32,560,32,86],
    ['stormwing','Stormwing','dmr','tidewater',81,179,10,190],
    ['stonemaw','Stonemaw Guardian','lmg','karst',37,490,60,96],
    ['emberdrake','Emberdrake','rifle','mdp',45,355,22,107],
    ['galefeather','Galefeather','smr','nwc',26,771,35,58],
    ['thornback','Thornback Aegis','carbine','ironwood',29,654,28,83],
    ['rosehart','Rosehart','dmr','ironwood',74,184,9,175],
    ['nightglider','Nightglider','carbine','tidewater',34,530,30,92],
    ['cragbell','Cragbell','dmr','karst',88,152,8,210],
    ['bloodbloom','Bloodbloom','smr','mdp',24,738,38,55],
    ['skylark','Skylark','rifle','aurora',42,428,26,128],
  ],
};

export const familyIds = Object.keys(families) as Family[];
const gems = [0xeab64b,0x97e5ff,0xae99ff,0x96aca8,0xfb6938,0x69ded6,0xa4d55a,0xef8892,0x8593ec,0xde9355,0xd74655,0x80cdfb];
export const arsenal: readonly ArsenalItem[] = familyIds.flatMap(family =>
  catalogue[family].map(([id,name,base,origin],variant):ArsenalItem => ({
    id,name,family,base,origin,variant,
    slot: family==='hunt' || family==='melee' ? family : family==='pistol' ? 'secondary' : 'primary',
    color: family==='hunt' ? gems[variant] : FACTIONS[origin].accent,
  })));
const byId = new Map(arsenal.map(a => [a.id,a]));
export const arsenalItem = (id:string) => byId.get(id);

/** Build game definitions from a shared animation profile and each item's tradeoffs. */
export function registerArsenal(defs:Record<string,WeaponDef>) {
  for (const item of arsenal) {
    const {id,name,family,base,variant} = item;
    const row = catalogue[family][variant];
    if (row.length===4) continue;
    const [,,,,dmg,rpm,mag,range] = row;
    const source=defs[base];
    const d:WeaponDef = {...source,id,name,dmg,rpm,mag,range,
      reserve:mag * Math.ceil(source.reserve/source.mag),
      reload: Math.round(source.reload * (0.84 + 0.16 * mag / source.mag) * 100)/100};
    if (family==='battle' || family==='shotgun' || family==='launcher' || family==='sniper') {
      d.modes=['semi'];
      d.auto=false;
    }
    switch(family) {
      case 'battle': Object.assign(d,{zoom:1.8,recoil:1.35,ads:.0024}); break;
      case 'sniper': Object.assign(d,{zoom:4.6,recoil:2.2,ads:.0007}); break;
      case 'heavy': Object.assign(d,{reload:5.8,recoil:1.45,hip:.061,ads:.01,suppress:.26,reserve:2*d.mag}); break;
      case 'shotgun': Object.assign(d,{hip:.055,ads:.036,zoom:1.16,recoil:1.6,reserve:6*d.mag}); break;
      case 'launcher': Object.assign(d,{reload:2.8,zoom:1.25,hip:.038,ads:.009,reserve:4*d.mag}); break;
      case 'melee': Object.assign(d,{auto:true,modes:['auto'],reserve:0,reload:0,zoom:1,hip:0,ads:0,recoil:0,suppress:0}); break;
    }
    defs[id]=d;
  }
}
