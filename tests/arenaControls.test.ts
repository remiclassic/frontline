import { expect, it } from 'vitest';
import { MeleeControls } from '../src/player/MeleeControls';
import { Lists } from '../src/sim/Lists';
import { arenaMenu, arms, results } from '../src/warcamp/ArenaUI';
import { warTable } from '../src/warcamp/WarTable';
import { fieldBattle } from '../src/core/Battlefields';

function controls(){
  const m=new Lists('sabre',21);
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

it('the war table keeps the arena accessible alongside story, with a distinct seat route and rematch',()=>{
  for(const page of [0,1,2]){
    const html=warTable(fieldBattle('twinfang'),page,false);
    expect(html).toContain('data-camp="arena"');
    expect(html).toContain('data-camp="modal:story"');
  }
  for(const k of arms){
    const menu=arenaMenu(k);
    expect(menu).toContain(`data-arena="pick:${k}" aria-pressed="true"`);
    expect(menu.match(/aria-pressed="true"/g)).toHaveLength(1);
    for(const id of ['fight','watch','help','camp'])expect(menu).toContain(`data-arena="${id}"`);
  }
  const spectator=new Lists(null);
  spectator.winner=1;
  expect(results(spectator,0)).toContain('Watch again');
  const fighter=new Lists('axe');
  fighter.winner=0;
  expect(results(fighter,3)).toContain('3 parries');
});
