import type { ClassId } from '../config';

// The controller, wardrobe and selection screens must all resolve the same hero.
export const CLASS_CHARACTER = {
  leader: 'fox', rifleman: 'badger', medic: 'rabbit', engineer: 'otter',
  support: 'stag', marksman: 'owl', scout: 'squirrel', crewman: 'beaver',
} as const satisfies Record<ClassId, string>;
export type CharacterId = typeof CLASS_CHARACTER[ClassId];

/** Match specialities complement the existing air moves. The camp fitting
 * screen only teaches abilities available to its walking controller. */
export const traversalFor:Record<CharacterId,string>={
  fox: 'Steer as you jump out of a slide or kick off a wall to aim a longer pounce.',
  badger: 'Cover more ground in a heavy shoulder roll. A Power dive hits the ground with a thump.',
  rabbit: 'Jump late in a dodge to travel farther. Start a revive while sliding and stay low to finish it faster.',
  otter: 'Slides last longer and turn more sharply. A timed landing slide costs no stamina.',
  stag: 'Jump at full sprint to bound farther and clear obstacles with extra lift.',
  owl: 'Kick off a wall to glide on the way down, even before your second jump.',
  squirrel: 'Run farther along walls and use Dodge beside a tree trunk to kick away.',
  beaver: 'Kick harder away from walls or backward in midair. Recover faster after a shoulder roll.',
};

const abilities: Record<CharacterId, { name: string; hint: string }> = {
  fox:      { name: 'Pounce',      hint: 'Steer on the second jump to dart in that direction.' },
  badger:   { name: 'Power dive',  hint: 'Dodge in the air to dive straight down.' },
  rabbit:   { name: 'High spring', hint: 'Your second jump carries you higher.' },
  otter:    { name: 'River slide', hint: 'Keep moving as you land a double jump to slide. Swim faster.' },
  stag:     { name: 'Long bound',  hint: 'Hold forward on your second jump to clear wider gaps.' },
  owl:      { name: 'Glide',       hint: 'Float down slowly after your second jump.' },
  squirrel: { name: 'Branch turn', hint: 'Switch direction or brake sharply in the air.' },
  beaver:   { name: 'Tail kick',   hint: 'Dodge once in the air to kick in any direction.' },
};

export function movementFor(cls: ClassId) { return abilities[CLASS_CHARACTER[cls]]; }
