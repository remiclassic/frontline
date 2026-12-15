import { expect, it } from 'vitest';
import type { Game } from '../src/Game';
import { MeleeControls } from '../src/player/MeleeControls';
import { Lists } from '../src/sim/Lists';
import { SHIELD_BASH, type Shield } from '../src/sim/Melee';
import { arenaMenu, arms, instructions, results, shields } from '../src/warcamp/ArenaUI';
import { warTable } from '../src/warcamp/WarTable';
import { fieldBattle } from '../src/core/Battlefields';

function controls(shield:Shield='none'){
  const m=new Lists('sabre',21,shield);
  const hero=m.player!;
  const c=new MeleeControls();
  const keys=new Set<string>();
  const mouse={mouseDX:0,mouseDY:0,windowed:false,wheel:0,btnPressed:[false,false,false],buttons:[false,false,false],
    down:(k:string)=>keys.has(k),hit:(k:string)=>keys.has(k),dodgeDir:undefined as {x:number;y:number}|undefined};
  const sample=(invertY=false)=>c.sample(1/60,hero,m.fighters,mouse,{invertY,sens:1});
  return {m,hero,c,keys,mouse,sample};
}

it('maps single clicks, directional cuts and scroll edges independently of held guard',()=>{
  const {keys,mouse,sample}=controls();
  mouse.buttons[2]=true;
  mouse.btnPressed[0]=true;
  expect(sample()).toMatchObject({attack:'slash',guard:true,side:undefined});
  mouse.mouseDX=90;
  expect(sample().side).toBe(-1);
  mouse.mouseDX=-90;
  expect(sample().side).toBe(1);
  keys.add('ShiftLeft');
  expect(sample().side).toBe(-1);
  mouse.btnPressed[0]=false;
  mouse.wheel=-1;
  expect(sample().attack).toBe('thrust');
  mouse.wheel=1;
  expect(sample().attack).toBe('overhead');
  mouse.wheel=0;
  expect(sample()).toMatchObject({attack:undefined,guard:true});
});

it('guards and bashes on a fresh slash without replacing a riposte or a different attack',()=>{
  for(const shield of ['buckler','kite'] as const){
    const {hero,keys,mouse,sample}=controls(shield);
    // Both trigger edges can arrive on the same frame.
    mouse.btnPressed[0]=mouse.btnPressed[2]=true;
    expect(sample()).toMatchObject({guard:true,bash:true,attack:undefined});
    mouse.btnPressed.fill(false);
    mouse.buttons[0]=mouse.buttons[2]=true;
    expect(sample()).toMatchObject({guard:true,bash:false,attack:undefined});
    mouse.btnPressed[0]=true;
    hero.phase='guard';hero.riposte=.25;
    expect(sample()).toMatchObject({guard:true,bash:false,attack:'slash'});
    hero.riposte=0;
    mouse.wheel=1;
    expect(sample()).toMatchObject({bash:false,attack:'overhead'});
    mouse.wheel=0;
    mouse.btnPressed.fill(false);
    mouse.buttons.fill(false);
    keys.add('KeyJ');keys.add('KeyK');
    expect(sample()).toMatchObject({bash:true,guard:true,attack:undefined});
  }
});

it('a single touch Bash survives a frame shorter than the simulation tick',()=>{
  const {m,hero,keys,sample}=controls('kite');
  m.step(3);
  keys.add('ArenaBash');
  m.step(.003,sample());
  keys.clear();
  m.step(.006,sample());
  expect(hero.bashing).toBe(true);
  expect(hero.stamina).toBe(100-SHIELD_BASH.cost);
});

it('combines touch stick and keyboard movement, saving double tap direction for a dodge',()=>{
  const {keys,c,mouse,sample}=controls();
  c.x=.6;
  c.y=.72;
  keys.add('KeyD');
  keys.add('KeyQ');
  expect(sample()).toMatchObject({forward:.72,right:1,feint:true});
  keys.add('Backslash');
  mouse.dodgeDir={x:-1,y:0};
  expect(sample()).toMatchObject({dodge:true,right:-1,forward:0});
  c.reset(.5);
  expect([c.x,c.y,c.yaw]).toEqual([0,0,.5]);
  mouse.mouseDY=100;
  sample(true);
  expect(c.pitch).toBeLessThan(.18);
});

it('focus follows only live opponents and can be switched or released',()=>{
  const {m,c,keys,sample}=controls();
  keys.add('KeyF');
  sample();
  expect(c.target).toBe(m.fighters[5]);
  keys.clear();
  keys.add('KeyH');
  sample();
  const second=c.target!;
  expect(second.team).toBe(1);
  expect(second).not.toBe(m.fighters[5]);
  second.hp=0;
  keys.clear();
  sample();
  expect(c.target).toBe(m.fighters[5]);
  keys.add('KeyF');
  sample();
  expect(c.target).toBeUndefined();
});

it('Next acquires focus from free look and cycles through the whole enemy team',()=>{
  const {m,c,keys,sample}=controls();
  keys.add('KeyH');
  const seen=new Set<number>();
  for(let i=0;i<5;i++){
    sample();
    expect(c.focus).toBe(true);
    seen.add(c.target!.id);
  }
  expect(seen).toEqual(new Set(m.fighters.filter(f=>f.team===1).map(f=>f.id)));
  sample();
  expect(c.target).toBe(m.fighters[5]);
});

it('the war table keeps the arena accessible alongside story, with a distinct seat route and rematch',()=>{
  for(const page of [0,1,2]){
    const html=warTable(fieldBattle('twinfang'),page,false);
    expect(html).toContain('data-camp="arena"');
    expect(html).toContain('data-camp="modal:story"');
  }
  for(const k of arms){
    const menu=arenaMenu(k);
    expect(menu).toContain(`data-arena="pick:${k}" aria-pressed="true"`);
    expect(menu.match(/data-arena="pick:\w+" aria-pressed="true"/g)).toHaveLength(1);
    expect(menu.match(/data-arena="shield:\w+" aria-pressed="true"/g)??[]).toHaveLength(k==='sabre'?1:0);
    for(const id of shields)expect(menu).toContain(`data-arena="shield:${id}"`);
    for(const id of ['fight','watch','practice','help','camp'])expect(menu).toContain(`data-arena="${id}"`);
  }
  const spectator=new Lists(null);
  spectator.winner=1;
  expect(results(spectator,0)).toContain('Watch again');
  const fighter=new Lists('axe');
  fighter.winner=0;
  expect(results(fighter,3)).toContain('3 parries');
});

it('shows the default buckler, explicit offhand selection and the selected shield on the scorecard',()=>{
  expect(arenaMenu('sabre')).toContain('data-arena="shield:buckler" aria-pressed="true"');
  for(const id of shields){
    expect(arenaMenu('sabre',id)).toContain(`data-arena="shield:${id}" aria-pressed="true"`);
    const m=new Lists('sabre',133,id);
    m.winner=0;
    expect(results(m,2)).toContain(id==='none'?'Sabre &nbsp;':id==='kite'?'Sabre + Kite':'Sabre + Buckler');
  }
});

it('teaches the active guard chord and the dedicated touch bash only to fighters',()=>{
  const game={settings:{data:{binds:{}}},input:{padActive:false}} as unknown as Game;
  expect(instructions(game,false)).toContain('Hold RMB and press LMB');
  game.input.padActive=true;
  expect(instructions(game,true)).toContain('Hold LT and press RT');
  const touch={...game,touch:true} as unknown as Game;
  expect(instructions(touch,true)).toContain('Tap Bash');
  expect(instructions(touch,true,true)).not.toContain('Tap Bash');
});

it('teaches counters and target cycling on the active input device and explains untimed practice',()=>{
  const game={settings:{data:{binds:{KeyH:'KeyP'}}},input:{padActive:false}} as unknown as Game;
  const keys=instructions(game,false);
  expect(keys).toContain('<kbd>P</kbd> Next target');
  expect(keys).toContain('perfect dodge or parry, tap LMB');
  game.input.padActive=true;
  expect(instructions(game,true)).toContain('<kbd>R3</kbd> Next target');
  expect(instructions(game,true)).toContain('perfect dodge or parry, tap RT');
  const touch={...game,touch:true} as unknown as Game;
  expect(instructions(touch,true)).toContain('Next to switch targets');
  const duel=instructions(touch,true,false,true);
  expect(duel).toContain('Practice duel');
  expect(duel).toContain('perfect dodge or parry, tap Slash');
  expect(duel).toContain('without a time limit');
  expect(duel).toContain('End duel');
  expect(duel).not.toContain('five rivals');
  expect(instructions(touch,true,true)).not.toContain('perfect dodge');
});
