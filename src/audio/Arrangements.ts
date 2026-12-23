import type instruments from './orchestra.json';

export type Cue = 'menu' | 'camp' | 'night' | 'atlas' | 'deploy' |
  'hollow' | 'horde' | 'frenzy' |
  'field' | 'tension' | 'active' | 'crisis' | 'win' | 'loss' | 'draw' | 'quiet';
export type Voice = keyof typeof instruments;
export type Note = {voice: Voice, midi: number, beats: number, level: number};
type Play = (voice: Voice, midi: number, beats: number, level: number) => void;

// One step is an eighth note. The four battlefield arrangements share a
// conductor and harmony, so a change in pressure never restarts the phrase.
export const bpm: Record<Cue, number> = {
  menu: 82, camp: 70, night: 58, atlas: 76, deploy: 102,
  hollow: 136, horde: 136, frenzy: 136,
  field: 122, tension: 122, active: 122, crisis: 122,
  win: 88, loss: 66, draw: 74, quiet: 60,
};
export function movement(cue: Cue) {
  if (cue === 'horde' || cue === 'frenzy') return 'hollow';
  return cue === 'tension' || cue === 'active' || cue === 'crisis' ? 'field' : cue;
}

// Open voicings leave the middle register free for the soloist.
const chords = {
  Dm: [38,53,57], D: [38,54,57], D5: [38,50,57], D9: [38,52,57],
  F: [41,53,57], C: [36,52,55], C9: [36,50,55], Bb: [34,50,53],
  Gm: [31,50,58], G: [31,50,59], A: [33,52,61], Am: [33,52,60],
  A5: [33,52,57], Eb: [39,55,58], Em: [40,55,59], Bm: [35,54,62],
};
type Progression = (keyof typeof chords)[];
// A phrase is a series of [entrance, pitch, duration] triples within a bar.
type Phrase = number[][];
function line(play: Play, voice: Voice, phrase: Phrase, bar: number, step: number, level: number) {
  const notes = phrase[bar];
  for (let i = 0; i < notes.length; i += 3)
    if (notes[i] === step) play(voice, notes[i+1], notes[i+2], level);
}

const campSongs: {changes: Progression, melody: Phrase}[] = [
  { // The embers
    changes: ['Dm','C9','Bb','Dm','Gm','Bb','A5','D9'],
    melody: [[2,57,3, 5,60,1, 6,62,3], [3,60,2, 5,55,3], [0,53,5, 6,50,2], [],
      [2,58,2, 4,57,2, 6,55,3], [2,53,2, 4,50,4], [1,52,5], [0,50,6]],
  },
  { // Crossing the valley
    changes: ['Am','G','F','C','Dm','Am','Em','A5'],
    melody: [[0,64,5, 6,67,1], [0,62,4, 5,59,2], [1,60,2, 3,57,5], [],
      [0,62,4, 4,65,2, 6,64,2], [0,60,5, 5,57,2], [2,59,4, 6,55,2], [0,57,6]],
  },
  { // Ash and snow
    changes: ['Gm','Eb','Bb','C9','Gm','Dm','C9','Gm'],
    melody: [[], [0,58,3, 3,60,2, 5,62,4], [2,65,2, 4,62,3], [0,60,5],
      [0,58,2, 2,55,4], [0,53,3, 4,50,3], [1,55,4, 6,57,2], [0,55,5]],
  },
];

function camp(play: Play, bar: number, step: number, night: boolean, take: number) {
  const b = bar % 8, passage = Math.floor(bar / 8) + take;
  const song = campSongs[(passage + (night ? 2 : 0)) % campSongs.length];
  const [root, mid, top] = chords[song.changes[b]];
  const rest = passage % 3 === 2 && b >= 6;
  if (rest) return;
  if (!step) {
    play('cello', root + 12, 7.7, night ? .115 : .13);
    if (!night || b % 2 === 0) play('viola', top, 7.9, .077);
    if (b < 6) play(night ? 'bass' : 'harp', root + (night ? 0 : 12), 6, night ? .08 : .17);
  }
  if (night) {
    if (step === 4 && b % 2 === 0) play('harp', mid, 6, .115);
    if (b === 1 || b === 4 || b === 5) line(play,'clarinet',song.melody,b,step,.092);
    if (b === 3 && !step) play('violin', top + 12, 7, .05);
    return;
  }
  if (b < 7 && step === (b % 2 ? 3 : 2)) play('harp', mid, 4.5, .138);
  if (b % 3 !== 1 && step === 5) play('harp', top + (b === 3 ? 12 : 0), 5, .105);
  // Let a different player answer the first four bars each time around.
  const solo = (passage + Math.floor(b / 4)) % 3;
  if (solo === 0) line(play,'clarinet',song.melody,b,step,.135);
  if (solo === 1) line(play,'cello',song.melody,b,step,.18);
  if (solo === 2) line((v,n,d,l) => play(v,n+12,d,l),'flute',song.melody,b,step,.086);
}

const muster: Progression = ['D5','Dm','Bb','C9','Gm','Dm','A5','D9'];
const march: Progression = ['Em','Em','C','D5','Am','C','Bm','Em'];
const map: Progression = ['Am','Em','G','Dm','F','C9','G','A5'];
const call: Phrase = [[0,50,5, 6,57,2], [0,62,5, 5,60,1, 6,57,2], [0,53,6], [],
  [0,55,3, 3,58,1, 4,62,4], [0,57,6], [2,52,4], [0,50,6]];
const advance: Phrase = [[0,52,2, 3,52,1, 4,59,3], [0,64,5, 6,62,2], [0,60,4, 4,55,3], [0,57,5],
  [0,57,3, 4,60,3], [0,64,3, 3,62,1, 4,60,3], [0,59,6], [0,52,6]];
const survey: Phrase = [[1,60,3, 4,64,4], [0,59,6], [], [2,57,2, 4,53,4],
  [0,57,3, 4,60,3], [1,55,5], [0,50,4, 5,55,2], [0,52,6]];

function planning(play: Play, bar: number, step: number, cue: Cue, take: number) {
  const b = bar % 8, section = Math.floor(bar / 8) + take;
  const atlas = cue === 'atlas', deploying = cue === 'deploy';
  const second = (section + Number(deploying)) % 2 === 1;
  const [root, mid, top] = chords[(atlas ? map : second ? march : muster)[b]];
  if (!step) {
    play('cello', root + 12, 8, .14);
    play('viola', top, 8, .089);
    if (!atlas) play('bass', root, 7.3, .14);
    if (b === 0 && !atlas) play('gong', 53, 12, .105);
  }
  if (atlas) {
    if (step === 0 || step === 3 || (step === 6 && b % 2))
      play('harp', step === 0 ? root + 12 : step === 3 ? mid : top, 5, .18);
    if (section % 3 !== 2) line(play, second ? 'viola' : 'clarinet',survey,b,step,.135);
  } else {
    if (!deploying && section % 3 === 2) {
      if (step === 2) play('violin', mid+12, 6, .082);
      if (step === 4) play('harp', top, 6, .132);
      return;
    }
    if (!step && (deploying || b % 2 === 0)) play('drum', 33, 5, deploying ? .34 : .22);
    if (deploying && [0,3,4,6].includes(step)) play('spiccato', step === 4 ? root + 7 : root+12, 1.6, .17);
    if (deploying && (step === 2 || step === 6 || (b % 2 && step === 7))) play('snare',42,1.6,step === 7 ? .06 : .124);
    line(play, section % 3 === 1 ? 'violin' : 'horn',second ? advance : call,b,step,.14);
  }
}

// Three 12-bar battle movements. The opening low pedal, the answering
// phrase and the final turnaround share a pulse but use different accents.
const battles: {changes: Progression, melody: Phrase, accents: number[]}[] = [
  { changes: ['D5','Dm','Bb','C9','Gm','Bb','Dm','A5','Bb','C','Gm','A'],
    melody: [[0,50,3, 3,57,4], [0,62,4, 4,60,2, 6,57,2], [0,58,6], [0,55,3, 4,52,3],
      [], [4,53,2, 6,58,2], [0,57,6], [], [0,53,3, 3,58,4], [0,60,6], [0,62,4, 4,58,3], [0,57,6]],
    accents: [0,3,6] },
  { changes: ['D5','Bb','Gm','Dm','Eb','C9','Gm','A5','Dm','F','C9','D5'],
    melody: [[0,57,4, 4,50,2, 6,53,2], [0,58,5, 6,57,2], [0,55,6], [], [0,55,2, 2,58,2, 4,63,3],
      [0,62,2, 2,60,4], [0,58,7], [0,57,4], [], [2,57,2, 4,60,4], [0,55,6], [0,50,7]],
    accents: [0,2,5] },
  { changes: ['Em','Em','C','D5','Am','C','G','Bm','C','D5','Em','Em'],
    melody: [[0,52,2, 3,55,1, 4,59,3], [0,64,6], [0,60,4, 4,55,3], [0,57,5], [], [4,55,1, 6,60,2],
      [0,59,5, 6,55,2], [0,54,6], [0,52,3, 3,55,3, 6,60,2], [0,62,4, 4,57,4], [0,59,6], []],
    accents: [0,4,7] },
];

function battlefield(play: Play, bar: number, step: number, cue: Cue, take: number) {
  const b = bar % 12, section = Math.floor(bar / 12) + take;
  const song = battles[section % battles.length];
  const [root, mid, top] = chords[song.changes[b]];
  const peak = cue === 'crisis', fight = peak || cue === 'active';
  const accent = song.accents.includes(step);
  if (cue === 'field') {
    // Breathing space for terrain, feet and distant calls.
    if (b === 6 || b === 7 || b === 11) return;
    if (!step) {
      play('bass', root, 8.3, .13);
      play('cello', top, 7.6, .101);
      if (b % 4 === 2) play('viola', mid+12, 7, .066);
    }
    if (step === 4 && (b === 1 || b === 5 || b === 9)) play('horn', top-5, 6, .062);
    return;
  }
  if (!step) {
    play('bass', root, 8, fight ? .18 : .15);
    play('cello', root+12, 7.7, fight ? .14 : .106);
    if (fight || b % 2 === 0) play('viola', top, 7.8, .10);
    if (b === 0 || b === 8) play('cymbal', 53, 12, fight ? .12 : .046);
  }
  if (!fight) {
    if (accent) play('spiccato', step === 0 ? root + 12 : root+7, 1.7, step === 0 ? .17 : .112);
    if (step === 0 || (step === 5 && b % 2)) play('frame', 39, 3, .175);
    if (b % 4 === 2 && step === 3) play('violin',mid+12,9,.07);
    return;
  }

  // Drop the ostinato under the middle response, except at peak pressure.
  const open = !peak && (b === 6 || b === 7);
  if (accent || (!open && (peak || step !== 1 && step !== 5))) {
    const pulse = [root+12, root+12, root+7, root+12, mid, root+7, top, root+12];
    play('spiccato', pulse[step], 1.55, accent ? .19 : .103);
  }
  if (step === 0 || (step === 4 && (peak || b % 2))) play('drum', b % 2 ? 34 : 31, 5, .46);
  if (!open && step === song.accents[1]) play('drum', 36, 4, .28);
  if (accent) play('frame', step ? 43 : 39, 3, .26);
  if (!open && (step === 2 || step === 6 || (step === 7 && b % 2))) play('tenor', 44, 2, .23);
  if ((peak || b >= 8) && (step === 2 || step === 6 || (b % 4 === 3 && step > 4)))
    play('snare', 43, 1.8, step % 2 ? .09 : .158);
  if (step === 4 && (b === 7 || b === 11)) play('swell', 58, 10, .112);
  if (!step && (peak || b < 4 || b >= 8)) play('brass', root+7, peak ? 4 : 2.5, .109);
  line(play,'horn',song.melody,b,step,.196);
  if (peak || b >= 8) line((v,n,d,l) => play(v,n+12,d,l),'violin',song.melody,b,step,.121);
}

// Hollow Night. The low D persists under a falling semitone. Between waves
// only strings and the distant pluck remain. The next wave rejoins in time.
const vigil: Progression = ['Dm','Eb','Dm','A5','Bb','Gm','Eb','A'];
const warning: Phrase = [[0,69,5, 6,70,2], [0,69,6], [3,65,4], [0,64,6], [],
  [0,62,3, 3,63,4], [0,62,4, 6,60,2], [0,61,7]];
function hollowNight(play: Play, bar: number, step: number, cue: Cue, take: number) {
  const b = bar % 8, answer = (Math.floor(bar/8) + take) % 2;
  const [root, mid, top] = chords[vigil[b]];
  const rest = cue === 'hollow', rush = cue === 'frenzy';
  if (!step) {
    play('bass', b < 3 ? 38 : root, 8.4, rest ? .11 : .18);
    play('cello', mid, 7.6, rest ? .085 : .13);
    if (!b && !rest) play('gong', 48, 10, .12);
  }
  if (rest) {
    if (b % 2 === 0 && step === 3) play('harp', top+12, 7, .1);
    if (b === 6 && !step) play('violin', 75, 10, .045);
    return;
  }
  const accent = step === 0 || step === (answer ? 2 : 3) || step === (answer ? 5 : 6);
  if (accent || rush) {
    play('spiccato', accent ? root+12 : step % 2 ? mid : top, 1.38, accent ? .195 : .105);
    if (accent) play('frame', step ? 41 : 36, 2.6, .22);
  }
  if (!step || step === 1 || (rush && step === 4))
    play('drum', step === 1 ? 39 : 33, 3.5, step === 1 ? .21 : .4);
  if (rush && (step === 2 || step >= 6)) play('tenor', 45, 1.7, .2);
  if (rush && !step) play('brass', root+7, 4, .125);
  if (rush || answer) line(play, 'violin', warning, b, step, rush ? .113 : .07);
  else if (!step && b % 2) play('viola', top, 7.5, .088);
}

const endings: Record<'win'|'loss'|'draw', {changes: Progression, melody: Phrase}> = {
  win: {changes:['Bb','C','D5','D'], melody:[[0,53,3, 3,58,4], [0,60,3, 3,55,2, 5,60,3], [0,62,7], [0,62,8]]},
  loss: {changes:['Dm','Bb','Gm','Dm'], melody:[[0,57,6], [0,53,5, 5,52,3], [0,50,5, 5,46,3], [0,45,7]]},
  draw: {changes:['C9','Gm','D9','D5'], melody:[[0,55,6], [0,53,6], [0,52,6], [0,50,7]]},
};

export function scoreStep(cue: Cue, index: number, take = 0): Note[] {
  const notes: Note[] = [];
  const play: Play = (voice,midi,beats,level) => notes.push({voice,midi,beats,level});
  const bar = Math.floor(index/8), step = index % 8;
  switch (cue) {
    case 'quiet': break;
    case 'win': case 'loss': case 'draw': {
      if (bar >= 4) break;
      const [root, mid, top] = chords[endings[cue].changes[bar]];
      if (!step) {
        play('bass',root,8,.17);
        play('viola',mid,8,.134);
        play('violin',top+12,8,.096);
        if (bar === 0) play('gong',cue === 'win' ? 58 : 49,12,.18);
        if (cue === 'win') play('drum',34,5,.285);
      }
      line(play,cue === 'win' ? 'horn' : 'cello',endings[cue].melody,bar,step,.185);
      break;
    }
    case 'camp': case 'night': camp(play,bar,step,cue === 'night',take); break;
    case 'hollow': case 'horde': case 'frenzy': hollowNight(play,bar,step,cue,take); break;
    case 'menu': case 'atlas': case 'deploy': planning(play,bar,step,cue,take); break;
    default: battlefield(play,bar,step,cue,take);
  }
  return notes;
}
