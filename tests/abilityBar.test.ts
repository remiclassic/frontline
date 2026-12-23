import { afterEach, expect, onTestFinished, test, vi } from 'vitest';
import { CLASS_IDS, DEFAULT_BATTLE } from '../src/config';
import { buildLookup } from '../src/core/Bindings';
import { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { ABILITY_KEYS, InfantryBar } from '../src/player/InfantryBar';
import { defaultAbilities, ABILITY_PREFIX } from '../src/core/AbilityLoadout';
import { Match } from '../src/sim/Match';
import { updatePowers } from '../src/sim/Powers';
import { cleanup, seed, world } from './harness';

function setup(){
  seed(487);
  const w=world('valley');
  const m=new Match(w.terrain,w.col,w.nav,{
    playerTeam:0,playerClass:'rifleman',training:false,battle:{...DEFAULT_BATTLE,teamSize:8}
  },w.builder.vehicleSpawns,w.builder.dyn);
  onTestFinished(()=>cleanup(w,m));
  m.deployPlayer('hq');
  const p=m.player;
  const bar=new InfantryBar();
  const slots=()=>bar.slots(m);
  return {m,p,bar,slots};
}
afterEach(()=>vi.unstubAllGlobals());

test('each class has two different powers and one signature, with no equipment actions',()=>{
  const {p,slots}=setup();
  for (const cls of CLASS_IDS) {
    p.cls=cls;
    const ids=slots().map(skill=>skill.id);
    expect(ids).toEqual([...defaultAbilities(cls),cls]);
    expect(new Set(ids).size).toBe(3);
  }
  expect(ABILITY_KEYS).toEqual(['Minus','Equal','Slash']);
});

test('default Support keys heal a wounded player and slow a nearby enemy',()=>{
  const {m,p,bar}=setup();
  p.cls='support';
  p.hp=65;
  const enemy=m.teams[1][0];
  m.spawn(enemy,'hq');
  enemy.pos.copy(p.pos).x+=3;
  const speed=enemy.classSpeed;
  bar.handle(m,{hit:key=>key==='Minus'});
  updatePowers(m,.25);
  expect(p.hp).toBeCloseTo(66);
  bar.handle(m,{hit:key=>key==='Equal'});
  expect(m.powers.roots?.targets?.some(t=>t.entity===enemy)).toBe(true);
  expect(enemy.classSpeed).toBeCloseTo(speed*.55);
});

test('saved choices and input route to the same effects with independent timers',()=>{
  vi.stubGlobal('localStorage',{getItem:(key:string)=>key===ABILITY_PREFIX+'rifleman'?'["spring","bramble"]':null});
  const {m,bar,slots}=setup();
  const cast=(key:string)=>bar.handle(m,{hit:code=>key===code});
  expect(slots().map(s=>s.id)).toEqual(['spring','bramble','rifleman']);
  cast('Minus');
  expect(slots().map(s=>s.activeFor>0)).toEqual([true,false,false]);
  cast('Equal');
  expect(m.powers.bramble?.shield).toBe(24);
  cast('Slash');
  expect(slots().every(s=>s.activeFor>0)).toBe(true);
  m.time+=10;
  expect(slots().every(s=>s.readyIn>0 && !s.activeFor)).toBe(true);
  m.time+=14;
  expect(slots().map(s=>s.readyIn===0)).toEqual([true,false,false]);
});

test('previous physical shortcuts are preserved across all new default keys',()=>{
  vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify({binds:{KeyJ:'Minus',KeyR:'Equal',KeyU:'Slash'}})});
  const lookup=buildLookup(new Settings().data.binds);
  expect(ABILITY_KEYS.map(lookup)).toEqual(['KeyJ','KeyR','KeyU']);
  expect(['KeyJ','KeyR','KeyU'].map(lookup)).toEqual(ABILITY_KEYS);
});

test('a previous binding on slash keeps its key and frees the old shortcut for the signature',()=>{
  vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify({binds:{KeyT:'Slash',KeyK:'KeyT'}})});
  const lookup=buildLookup(new Settings().data.binds);
  expect([lookup('Slash'),lookup('KeyT'),lookup('KeyK')]).toEqual(['KeyT','KeyK','Slash']);
});

test('a previous binding on apostrophe keeps its key and leaves holster accessible',()=>{
  vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify({binds:{KeyR:'Quote'}})});
  const lookup=buildLookup(new Settings().data.binds);
  expect([lookup('Quote'),lookup('KeyR')]).toEqual(['KeyR','Quote']);
});

function controller() {
  const buttons=Array.from({length:16},()=>({pressed:false,value:0}));
  const pad={mapping:'standard',connected:true,axes:[0,0,0,0],buttons};
  vi.stubGlobal('navigator',{getGamepads:()=>[pad]});
  vi.stubGlobal('document',new EventTarget());
  vi.stubGlobal('window',new EventTarget());
  const inp=new Input({} as HTMLElement);
  inp.fakeLock=true;
  const frame=(...down:number[])=>{
    inp.endFrame();
    buttons.forEach((b,i)=>{b.pressed=down.includes(i);b.value=Number(b.pressed);});
    inp.pollPad(.02);
  };
  return {inp,frame};
}
test('View and X toggle holster once without opening the map or reloading on release',()=>{
  const {inp,frame}=controller();
  frame(8,2);
  expect(inp.hit('Quote')).toBe(true);
  frame(2);
  expect(inp.hit('Quote') || inp.down('KeyR') || inp.down('KeyM')).toBe(false);
  frame();
  frame(8,2);
  frame(8);
  frame();
  expect(inp.hit('KeyM')).toBe(false);
  frame(2);
  expect(inp.hit('KeyR')).toBe(true);
  frame(2,8);
  expect(inp.hit('Quote')).toBe(false);
});
test('View and D-pad Up open the emote wheel without spilling into orders or the map',()=>{
  const {inp,frame}=controller();
  frame(8,12);
  expect(inp.hit('F2')).toBe(true);
  frame(12);
  expect(inp.down('KeyQ')||inp.down('KeyM')).toBe(false);
  frame();
  frame(8,12);
  frame(8);
  frame();
  expect(inp.hit('KeyM')).toBe(false);
  frame(6,8,12);
  expect(inp.hit('Slash')).toBe(true);
  expect(inp.hit('F2')).toBe(false);
});
test('LT and D-pad Up never double-trigger a signature and an order',()=>{
  const {inp,frame}=controller();
  frame(6,12);
  expect(inp.hit('Slash')).toBe(true);
  frame(12);
  expect(inp.hit('KeyQ')).toBe(false);
  frame();
  frame(12);
  frame(12,6);
  expect(inp.down('KeyQ')).toBe(true);
  expect(inp.down('Slash')).toBe(false);
});
test('View tap opens the map, while slot chords keep the original action until release',()=>{
  const {inp,frame}=controller();
  frame(8);
  expect(inp.down('KeyM')).toBe(false);
  frame();
  expect(inp.hit('KeyM')).toBe(true);
  for (const [i,key,avoid] of [[0,'Minus','Space'],[1,'Equal','KeyC'],[5,'F8','KeyF']] as const) {
    frame(8,i);
    expect(inp.hit(key)).toBe(true);
    expect(inp.hit(avoid)).toBe(false);
    frame(i);
    expect(inp.down(key)).toBe(true);
    expect(inp.hit('KeyM')).toBe(false);
    expect(inp.hit(avoid)).toBe(false);
    frame();
    expect(inp.down(key)).toBe(false);
  }
  frame(8,13);
  expect(inp.hit('Backspace')).toBe(true);
  expect(inp.hit('KeyB')).toBe(false);
  frame();
  expect(inp.hit('KeyM')).toBe(false);
});
