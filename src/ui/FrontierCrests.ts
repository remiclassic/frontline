import { BEASTS } from '../core/Hunts';
import type { FieldId } from '../core/FrontierLedger';
import { crestInlays } from '../core/FrontierInlays';
import type { Good } from '../core/FrontierGoods';

type Entry={
  name:string; kind:string; trophy:string; tip:string; drops:Good[];
};
export const fieldGuide:Record<FieldId,Entry>={
  razorbug:{
    name:'Razorbug', kind:'Swarm scout', trophy:'Ember mandibles', drops:['chitin','resin'],
    tip:'The wing cases flash orange as the pack closes in. Keep moving in a wide arc so the insects can’t surround you.',
  },
  burrower:{
    name:'Burrower',kind:'Sand worm',trophy:'Shale shovel',drops:['chitin','ore'],
    tip:'Dust follows the worm as it digs. Move clear of the growing circle before its jaws break the surface.',
  },
  spitter:{
    name:'Spitter',kind:'Hive sentry',trophy:'Venom pearl',drops:['resin','herbs'],
    tip:'The bright throat swells before a spray. Step across the narrow cone to avoid its reach.',
  },
  nightstalker:{
    name:'Night Stalker',kind:'Dusk wolf',trophy:'Midnight fang',drops:['hide','bark'],
    tip:'Stay on the move after the first pounce. The wolf can spring again the moment it lands.',
  },
  ironclaw:{
    name:'Ironclaw',kind:'Armored hive guard',trophy:'Sickle claw',drops:['shell','claw'],
    tip:'A lowered crown signals a short rush. Move sideways, wait for the claws to pass and watch for cracks in the plates.',
  },
  thornback:{
    name:BEASTS.thornback.name,kind:BEASTS.thornback.kind,trophy:BEASTS.thornback.trophy,drops:['hide','tusk','bark'],
    tip:'The bull swings its tusks after a rush. Give it room to turn and circle around the exposed shoulder.',
  },
  frostfang:{
    name:BEASTS.frostfang.name,kind:BEASTS.frostfang.kind,trophy:BEASTS.frostfang.trophy,drops:['hide','crystal'],
    tip:BEASTS.frostfang.hint,
  },
  stormwing:{
    name:'Stormwing',kind:'Thunderbird',trophy:'Lightning pinion',drops:['silk','amber'],
    tip:'Stormwing folds its wings before a dive. Watch the landing circle and sprint away from its center.',
  },
  broodmother:{
    name:'Broodmother',kind:'Hive queen',trophy:'Crown of the brood',drops:['resin','heart','shell'],
    tip:'Step beyond the queen’s quake and keep moving. Her young pour out as soon as the ground settles.',
  },
  tidebreaker:{
    name:'Tidebreaker',kind:'Coastal leviathan',trophy:'Reef fang',drops:['pearl','fragment','heart'],
    tip:'Watch for a crest ahead of its jaws. Move across the wave’s path and leave the shallows before it breaks.',
  },
  stonemaw:{
    name:BEASTS.stonemaw.name,kind:BEASTS.stonemaw.kind,trophy:BEASTS.stonemaw.trophy,drops:['fragment','amber','heart'],
    tip:BEASTS.stonemaw.hint,
  },
  worldbreaker:{
    name:'Worldbreaker',kind:'Legendary titan',trophy:'Heart of the caldera',drops:['heart','fragment','relic'],
    tip:'Count three shock waves after a slam. Wait for each ring to reach you before jumping.',
  },
};
export function crest(id:FieldId){
  const mask=crestInlays[id].map(([color,xy])=>
    `<polygon fill="#${color.toString(16).padStart(6,'0')}" points="${xy.join(' ')}"/>`).join('');
  return `<svg class="wsIcon" viewBox="0 0 100 100" aria-hidden="true">${mask}<g transform="translate(100 0) scale(-1 1)">${mask}</g></svg>`;
}
