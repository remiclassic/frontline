import type { CharacterId } from '../sim/CreatureMovement';

// These IDs are saved in the wardrobe. A character's first performance
// is theirs from the start. The other two can be learnt in Warcamp.
const catalogue = {
  fox: [
    ['fox-flourish','Brush Flourish',3.35,'Sweep a paw across your heart and flick your tail in a grand salute.'],
    ['fox-trot','Fox Trot',3.85,'Lead a quick two-step, switch sides and dip into a bow.'],
    ['fox-crown','Crown Heist',3.6,'Look both ways and crown yourself with a flourish.'],
  ],
  badger: [
    ['badger-drum','Thunder Drum',3.3,'Beat a rhythm on your chest and finish with a mighty stomp.'],
    ['badger-lift','Boulder Lift',3.8,'Mime a mighty overhead lift and show off both biceps.'],
    ['badger-dig','Dig Deep',3.5,'Dig like mad and hold your imaginary treasure high.'],
  ],
  rabbit: [
    ['rabbit-thump','Double Thump',3.15,'Thump both heels in turn and pop your paws up like ears.'],
    ['rabbit-heart','Heart Hop',3.55,'Bounce up, gather a little heart and send it to the crowd.'],
    ['rabbit-kicks','Clover Kicks',3.7,'Kick left, kick right, then strike a chorus line pose.'],
  ],
  otter: [
    ['otter-ripple','River Ripple',3.4,'Send a rolling wave from one paw to the other and back.'],
    ['otter-shell','Shell Toss',3.65,'Toss an imaginary shell skyward and catch it in the other paw.'],
    ['otter-swim','Backstroke',3.9,'Paddle backwards with a cheeky kick and shake off the spray.'],
  ],
  stag: [
    ['stag-antlers','Antler Crown',3.55,'Raise a second set of antlers and stand tall.'],
    ['stag-prance','Royal Prance',3.95,'Parade with high knees and offer the crowd a sweeping bow.'],
    ['stag-call','Valley Call',3.65,'Cup your paws, call across the valley and listen for the echo.'],
  ],
  owl: [
    ['owl-wings','Wingspan',3.5,'Unfold your wings in two great beats and hold a soaring pose.'],
    ['owl-peek','Peekaboo',3.45,'Hide behind your wings, peek out twice and surprise the crowd.'],
    ['owl-clock','Midnight Chime',3.85,'Tick like a clock, then throw both wings up at midnight.'],
  ],
  squirrel: [
    ['squirrel-shuffle','Acorn Shuffle',3.25,'Guard your prize with a quick shuffle and a cheeky grin.'],
    ['squirrel-spring','Branch Bounce',3.6,'Wind up in a crouch and spring twice with your tail flying.'],
    ['squirrel-swing','Canopy Swing',3.8,'Swing hand over hand, then hang on by a single paw.'],
  ],
  beaver: [
    ['beaver-timber','Timber!',3.4,'Swing twice, watch the tree fall and lean out of the way.'],
    ['beaver-stack','Master Builder',3.7,'Stack three pretend logs and give two thumbs up.'],
    ['beaver-roll','Log Roll',3.8,'Run on a rolling log, wobble and stick the landing.'],
  ],
} as const satisfies Record<CharacterId, readonly [string,string,number,string][]>;

export type SignatureId = typeof catalogue[CharacterId][number][0];
export interface Signature {
  id: SignatureId;
  label: string;
  duration: number;
  description: string;
  character: CharacterId;
  cost: number;
}

const prices = [0,100,250];
const byId = new Map<string,Signature>();
const byCharacter = new Map<CharacterId,readonly Signature[]>();
for (const character of Object.keys(catalogue) as CharacterId[]) {
  const moves = catalogue[character].map(([id,label,duration,description],i) => {
    const move = {id,label,duration,description,character,cost:prices[i]};
    byId.set(id,move);
    return move;
  });
  byCharacter.set(character,moves);
}

export function signature(id: string) { return byId.get(id); }
export function signaturesFor(character: CharacterId) { return byCharacter.get(character)??[]; }
