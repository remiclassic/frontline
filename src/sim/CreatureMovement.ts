import type { ClassId } from '../config';

// The controller, wardrobe and selection screens must all resolve the same hero.
export const CLASS_CHARACTER = {
  leader: 'fox', rifleman: 'badger', medic: 'rabbit', engineer: 'otter',
  support: 'stag', marksman: 'owl', scout: 'squirrel', crewman: 'beaver',
} as const satisfies Record<ClassId, string>;
export type CharacterId = typeof CLASS_CHARACTER[ClassId];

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
