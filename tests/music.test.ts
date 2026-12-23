import { afterEach, describe, expect, it, vi } from 'vitest';
import { EventBus } from '../src/core/Events';
import { MusicDirector } from '../src/audio/MusicDirector';
import { WoodlandScore, scoreStep, type Cue } from '../src/audio/WoodlandScore';
import { bpm, movement } from '../src/audio/Arrangements';
import bank from '../src/audio/orchestra.json';
import type { Game } from '../src/Game';
import type { Match } from '../src/sim/Match';

function scene() {
  const player = { pos:{x:0,z:0}, state:'alive', team:0, hp:100, lastShotT:-99, lastHurtT:-99, suppress:0, vehicle:{} };
  const objective = {def:{x:125,z:0,r:14}, contested:true};
  const m = { player, time:10, duration:360, ev:new EventBus(), opts:{training:false}, objectives:[objective],
    over:false, winner:-1, frontier:{evac:false}, hunt:{state:'rest',phase:1} };
  const game = { state:'playing', match:m, ui:{onAtlas:false}, audio:{night:false}, camp:{atWarTable:false} };
  const director = new MusicDirector();
  director.bind(m as unknown as Match);
  return { m, game, player, objective, cue: () => director.cue(game as unknown as Game) };
}

describe('live music direction', () => {
  it('lets warcamp, night, the table and atlas keep their own music even after combat', () => {
    const {game, player, cue} = scene();
    player.suppress = .7;
    expect(cue()).toBe('crisis');
    game.state = 'menu';
    expect(cue()).toBe('camp');
    game.audio.night = true;
    expect(cue()).toBe('night');
    game.camp.atWarTable = true;
    expect(cue()).toBe('menu');
    game.ui.onAtlas = true;
    expect(cue()).toBe('atlas');
  });

  it('ignores a running vehicle and far fighting, builds over distance, and recedes in stages', () => {
    const {m, player, cue} = scene();
    const shot = (x:number, team=1) => m.ev.emit('shot',{s:{team},ox:x,oz:0});
    shot(155); shot(2,0);
    expect(cue()).toBe('field');
    shot(64);
    expect(cue()).toBe('tension');
    shot(19);
    expect(cue()).toBe('active');
    player.hp = 25;
    player.lastHurtT = m.time;
    expect(cue()).toBe('crisis');
    m.time += 6;
    expect(cue()).toBe('active');
    m.time += 6;
    expect(cue()).toBe('tension');
    m.time += 6;
    expect(cue()).toBe('field');
    player.lastShotT = m.time;
    expect(cue()).toBe('active');
  });

  it('hears contested objectives, nearby blasts, hunts and extraction, and respects pause and results', () => {
    const {m, game, player, objective, cue} = scene();
    objective.def.x = 15;
    expect(cue()).toBe('active');
    m.ev.emit('explosion',{x:5,z:2});
    expect(cue()).toBe('crisis');
    game.state = 'paused';
    expect(cue()).toBe('quiet');
    game.state = 'deploy';
    expect(cue()).toBe('deploy');
    game.state = 'playing';
    objective.contested = false;
    expect(cue()).toBe('field');
    m.hunt.state = 'windup';
    expect(cue()).toBe('active');
    m.hunt.phase = 3;
    expect(cue()).toBe('crisis');
    m.hunt.state = 'rest';
    m.time += 21;
    m.frontier.evac = true;
    expect(cue()).toBe('crisis');
    m.over = true;
    expect(cue()).toBe('draw');
    m.winner = 1 - player.team;
    expect(cue()).toBe('loss');
    m.winner = player.team;
    expect(cue()).toBe('win');
    game.state = 'results';
    expect(cue()).toBe('win');
  });
});

describe('orchestration and timing', () => {
  afterEach(() => vi.unstubAllGlobals());
  const passage = (cue:Cue, start=0, count=64) => Array.from({length:count},(_,i)=>scoreStep(cue,start+i));

  it('rotates distinct melodies with quiet overnight and patrol arrangements and bounded endings', () => {
    for (const [cue,bars] of [['camp',8],['active',12]] as const) {
      const songs = [0,1,2].map(i=>passage(cue,i*bars*8,bars*8));
      expect(new Set(songs.map(s=>JSON.stringify(s.flat().map(n=>n.midi)))).size).toBe(3);
    }
    expect(passage('night').flat().length).toBeLessThan(passage('camp').flat().length);
    for (const cue of ['win','loss','draw'] as const) {
      expect(passage(cue).flat().length).toBeGreaterThan(0);
      expect(passage(cue,32).flat()).toEqual([]);
    }
    let density = 0;
    for (const cue of ['field','tension','active','crisis'] as const) {
      expect(movement(cue)).toBe('field');
      expect(bpm[cue]).toBe(bpm.field);
      const notes = passage(cue,0,288).flat();
      expect(notes.length).toBeGreaterThan(density);
      expect(notes.every(n=>n.beats>0 && n.level>0 && n.midi>0 && bank[n.voice])).toBe(true);
      density = notes.length;
    }
  });

  it('stays on the beat when intensifying or resuming, and skips missed steps after a long frame', async () => {
    const starts: number[] = [];
    const gain = {setValueAtTime(){},setTargetAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
    const ctx = {
      currentTime:0, createGain:()=>({gain,connect(){}}), decodeAudioData:async()=>({}),
      createBufferSource:()=>({playbackRate:{value:1},connect(){},start(t:number){starts.push(t)},stop(){}}),
    };
    vi.stubGlobal('fetch',async()=>new Response('samples'));
    const score = new WoodlandScore(ctx as unknown as BaseAudioContext,{} as AudioNode,3);
    expect(await score.ready).toBe(true);
    score.update('field');
    starts.length = 0;
    ctx.currentTime = .24;
    score.update('crisis');
    expect(starts.length).toBeGreaterThan(0);
    expect(starts.every(t=>t>.51 && t<.56)).toBe(true);
    starts.length = 0;
    score.update('quiet');
    ctx.currentTime = 50;
    score.update('quiet');
    expect(starts).toEqual([]);
    score.update('active');
    expect(starts.length).toBeGreaterThan(0);
    expect(starts.length).toBeLessThan(8);
    starts.length = 0;
    ctx.currentTime = 140;
    score.update('active');
    expect(starts.every(t=>t>=140)).toBe(true);
    expect(starts.length).toBeLessThan(20);
  });
});
