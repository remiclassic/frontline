import { afterEach, expect, test, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import type { Game } from '../src/Game';
import { COMPANY, capacity, firstCamp, Hearth, hearthKey, unlocked, validHearth } from '../src/core/Hearth';
import { assignCompany, companions, settleCompany } from '../src/core/Companions';
import { loyalty } from '../src/core/Loyalty';
import { importSaves } from '../src/core/SaveData';
import { Match } from '../src/sim/Match';
import { checkAgainstMap, scenarioBattle, validateScenario } from '../src/sim/Scenario';
import { MAPS } from '../src/world/maps';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { Walker } from '../src/warcamp/Walker';
import { Settings } from '../src/core/Settings';
import { Career } from '../src/core/Career';
import { FloatTimer, RiverClub } from '../src/warcamp/RiverClub';
import { Homecoming } from '../src/warcamp/Homecoming';
import { household, profile } from '../src/warcamp/Household';
import { match, world } from './harness';

const memory=()=>{
  const data=new Map<string,string>();
  return {getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)};
};
afterEach(()=>vi.unstubAllGlobals());

test('riverbanks count catches before the workshop without unlocking club rewards',()=>{
  const store=memory(),h=new Hearth(store),initial=h.data.crowns;
  expect(h.catchFish()).toBe(false);
  expect(h.catchFish('bank')).toBe(true);
  const reloaded=new Hearth(store);
  expect(reloaded.data.catches).toBe(1);
  expect(reloaded.data.crowns).toBe(initial);
  expect(reloaded.build('workshop')).toBe(true);
  const balance=reloaded.data.crowns;
  expect(reloaded.catchFish('bank')).toBe(true);
  expect(reloaded.data.crowns).toBe(balance+1);
});

test('completed camp projects pay the displayed crowns and bond once, including after a reload',()=>{
  const store=memory(),h=new Hearth(store);
  h.change(d=>{d.crowns=51;return true;});
  for(const id of ['market','fire','barracks','workshop'] as const){
    expect(h.build(id)).toBe(true);
    expect(h.build(id)).toBe(true);
    expect(h.build(id)).toBe(false);
  }
  expect(h.data.crowns).toBe(0);
  expect(capacity(h.data)).toBe(5);
  h.recruit(0);
  h.chat(0);
  expect(h.data.members[0].bond).toBe(5);
  expect(h.catchFish()).toBe(true);
  expect(h.data.crowns).toBe(2);
  const m=match(world('valley'),{teamSize:12,roleLimits:true},{team:1,cls:'leader'});
  m.winner=1;
  expect(settleCompany(m,store)).toBe(true);
  const saved=new Hearth(store);
  expect(saved.data.crowns).toBe(10);
  expect(saved.data.journal[0].crowns).toBe(8);
  expect(saved.celebrate()).toBe(true);
  expect(saved.celebrate()).toBe(false);
  expect(new Hearth(store).data.members[0].bond).toBe(11);
  expect(saved.data.members[1].bond).toBe(0);
});

test('recruitment, rotation, construction, delivery and conversations are persistent, finite and idempotent',()=>{
  const store=memory(),h=new Hearth(store);
  expect(h.recruit(0)).toBe(true);
  expect(h.recruit(0)).toBe(false);
  h.recruit(1);h.recruit(2);
  expect(h.duty(2,'join')).toBe(false);
  expect(h.build('barracks')).toBe(true);
  expect(h.build('barracks')).toBe(false);
  expect(capacity(h.data)).toBe(3);
  h.duty(2,'join');h.duty(2,'first');h.duty(0,'rest');
  expect(h.chat(0)).toBe(true);
  expect(h.chat(0)).toBe(false);
  expect(h.outfit(0,'technician')).toBe(false);
  expect(h.outfit(0,'evac')).toBe(true);
  expect(h.heraldry(0,'oak')).toBe(false);
  expect(h.heraldry(0,'clover')).toBe(false);
  expect(h.heraldry(0,'star')).toBe(true);
  expect(h.delivery()).toBe(true);
  expect(h.delivery()).toBe(false);
  expect(h.celebrate()).toBe(false);
  const loaded=new Hearth(store);
  expect(loaded.data).toMatchObject({active:[2,1],crowns:5,courier:true});
  expect(loaded.data.members[0]).toMatchObject({kit:'evac',badge:'star',bond:2,chats:1});
  expect(validHearth(loaded.data)).toBe(true);
  expect(profile(loaded.data,0,true)).not.toContain('data-camp="loyalty:0"');
  expect(household(loaded.data,true)).toContain('data-camp="member:0"');
});

test('backups reject invalid rolls, and concurrent or damaged records are never overwritten',()=>{
  const store=memory(),a=new Hearth(store),b=new Hearth(store);
  a.recruit(1);expect(b.recruit(0)).toBe(false);
  expect(b.warning).toContain('another tab');
  expect(b.data.active).toEqual([1]);
  for(const change of [{active:[1,1]},{crowns:-1},{journal:[{map:'<button>'}]},{members:[]},{levels:null}]){
    const value=JSON.stringify({...a.data,...change});
    expect(importSaves(JSON.stringify({app:'frontline',data:{[hearthKey]:value}}),store as Storage).ok).toBe(false);
  }
  store.setItem(hearthKey,'{"members":[]}');
  const damaged=new Hearth(store);
  expect(damaged.recruit(0)).toBe(false);
  expect(store.getItem(hearthKey)).toBe('{"members":[]}');
});

test('shared campaign credit follows a switched companion and never pays the same match twice',()=>{
  const store=memory(),h=new Hearth(store);
  h.recruit(0);h.recruit(1);h.outfit(0,'evac');h.build('market');h.chat(0);
  const m=match(world('valley'),{teamSize:12,roleLimits:true},{team:1,cls:'leader'});
  companions(m,'campaign',0,false,store);
  assignCompany(m,store);
  const clover=m.squad.find(s=>s.name==='Clover')!;
  expect(clover).toMatchObject({cls:'medic',kit:'evac'});
  const bramble=m.squad.find(s=>s.name==='Bramble')!;
  m.spawn(clover,'hq');m.spawn(bramble,'hq');
  m.player=clover;clover.ai=null;clover.revives=2;bramble.captures=1;m.winner=1;
  companions(m,'campaign',0,true,store);
  expect(settleCompany(m,store)).toBe(true);
  expect(settleCompany(m,store)).toBe(false);
  const saved=new Hearth(store);
  expect(saved.data).toMatchObject({wins:1,battles:1,crowns:7});
  expect(saved.data.members[0]).toMatchObject({bond:18,rescues:2,missions:1,wins:1});
  expect(saved.data.members[1]).toMatchObject({bond:13,banners:1,missions:1,wins:1});
  expect(saved.heraldry(0,'oak')).toBe(true);
  expect(saved.heraldry(0,'clover')).toBe(false);
  expect(unlocked(saved.data.members[0])).toBe(true);
  expect(profile(saved.data,0,true)).toContain('data-camp="loyalty:0"');
  expect(profile(saved.data,0,false)).not.toContain('data-camp="loyalty:0"');
  expect(saved.celebrate()).toBe(true);
  expect(saved.celebrate()).toBe(false);
  expect(saved.data.members[0].bond).toBe(20);
  expect(store.getItem('frontline.bonds.1.campaign.0')).toBeNull();
});

test('authored role slots and custom role limits survive assignment, and training pays nothing',()=>{
  const store=memory(),h=new Hearth(store);
  h.recruit(3);h.recruit(6);
  const w=world('valley'),m=match(w,{roleLimits:true},{cls:'support'});
  assignCompany(m,store);
  expect(m.squad.filter(s=>s.cls==='support')).toHaveLength(1);
  expect(m.squad.find(s=>s.name==='Timber')?.cls).toBe('crewman');
  const sc=structuredClone(loyalty[0]);
  sc.squads[0]=[{kind:'infantry',roles:['leader','medic','medic']}];
  const scripted=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'leader',training:false,battle:scenarioBattle(sc),scenario:sc},w.builder.vehicleSpawns,w.builder.dyn);
  assignCompany(scripted,store);
  expect(scripted.squad.map(s=>s.cls)).toEqual(sc.squads[0][0].roles);
  const training=match(w,{},{training:true});
  expect(assignCompany(training,store)).toBe(false);
  expect(settleCompany(training,store)).toBe(false);
});

test('each personal mission runs on its own map with reachable goals and one unique keepsake',()=>{
  expect(loyalty).toHaveLength(COMPANY.length);
  for(const [i,sc] of loyalty.entries()){
    expect(validateScenario(sc)).toMatchObject({errors:[],warnings:[]});
    expect(checkAgainstMap(sc,MAPS[sc.map].objectives.map(o=>o.id))).toEqual([]);
    const w=world(sc.map),store=memory(),h=new Hearth(store);
    h.recruit(i);
    h.change(d=>{d.members[i].missions=d.battles=1;d.members[i].bond=10;return true});
    const m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'leader',training:false,battle:scenarioBattle(sc),scenario:sc},w.builder.vehicleSpawns,w.builder.dyn);
    assignCompany(m,store);
    const hero=m.squad.find(s=>s.name===COMPANY[i].name)!;
    expect(hero.cls).toBe(COMPANY[i].cls);
    m.spawn(hero,'hq');
    for(const g of sc.goals){
      if(g.obj){
        const o=m.objectives.find(q=>q.def.id===g.obj);
        expect(o,sc.name).toBeDefined();
        o!.owner=0;
      }
      if(g.kind==='transport'){
        const ride=m.vehicles.find(v=>v.team===0&&v.seats.length>=2)!;
        expect(ride,sc.name).toBeDefined();
        m.spawn(m.player,'hq');
        ride.seats[0]=m.player;ride.seats[1]=hero;
        for(let k=0;k<33;k++){
          ride.pos.x+=5;
          m.scenario!.tick(1);
        }
      }
    }
    m.scenario!.tick(160);
    expect(m.scenario!.verdict()?.winner,sc.name).toBe(0);
    m.winner=0;settleCompany(m,store);
    const saved=new Hearth(store).data;
    expect(saved.members[i].completed).toBe(true);
    expect(new Hearth(store).heraldry(i,'clover')).toBe(true);
    expect(saved.crowns).toBe(16);
    expect(saved.journal[0].story).toBe(i);
    m.disposeBattleObjects();
  }
});

test('river club uses the timber deck and clears the float, party and display meshes',()=>{
  const h=new Hearth(memory());h.build('workshop');
  const {col,terrain}=world('warcamp',CAMP_MAP);
  const scene=new THREE.Scene();
  const game={choice:{cls:'leader'},career:new Career(),gr:{scene,camera:new THREE.PerspectiveCamera(78,16/9)},
    terrain,col,settings:new Settings(),audio:{step(){},land(){},uiClick(){},kingdom(){}}} as unknown as Game;
  const w=new Walker(game),display=new Homecoming(game),river=new RiverClub(game,w,h);
  const before=scene.children.length;
  display.sync(firstCamp());
  expect(scene.children.length).toBe(before);
  display.sync(h.data);
  expect(scene.children.length).toBe(before+1);
  river.start();river.act();
  expect(w.y).toBeCloseTo(2.15);
  expect(col.resolveCircle({x:w.x,z:w.z},.39,w.y,1.76,.4)).toBe(false);
  expect(river.tick(6)).toContain('bite');
  river.act();
  expect(h.data.catches).toBe(1);
  expect(h.data.crowns).toBe(2);
  display.salute();
  expect(scene.children.length).toBe(before+3);
  display.tick(6);
  expect(scene.children.length).toBe(before+2);
  river.stop();display.dispose();
  expect(scene.children.length).toBe(before);
  w.dispose();
  const timer=new FloatTimer();
  timer.cast(1);timer.tick(.5,1);expect(timer.reel()).toBe(false);
  timer.cast(1);timer.tick(1,1);timer.tick(1,1);expect(timer.reel()).toBe(false);
});

test('Warcamp bank casting works without a workshop, including between schools',()=>{
  const h=new Hearth(memory());
  const {col,terrain}=world('warcamp',CAMP_MAP);
  const scene=new THREE.Scene();
  const game={choice:{cls:'leader'},career:new Career(),gr:{scene,camera:new THREE.PerspectiveCamera(78,16/9)},
    terrain,col,world:{updateRiver:{spots:[]}},settings:new Settings(),audio:{step(){},land(){},uiClick(){},kingdom(){}}} as unknown as Game;
  const w=new Walker(game),river=new RiverClub(game,w,h);
  const initial=scene.children.length;
  for(const [x,z,side] of [[106,0,1],[124,-90,-1],[106,65,1]]){
    w.teleport(x,z,-side*Math.PI/2);
    w.poseFirst(true);
    const pitch=w.pitch;
    expect(river.castHere()).toBe(true);
    expect(river.tick(10)).toContain('Choose');
    expect(river.action).toBe('Cast');
    river.act();
    expect(river.tick(6)).toContain('bite');
    river.act();
    expect(river.tick(.1)).toContain(' cm ');
    river.stop();
    expect([w.x,w.z,w.pitch,w.first]).toEqual([x,z,pitch,true]);
    expect(scene.children.length).toBe(initial);
  }
  expect(h.data.catches).toBe(3);
  h.change(d=>{
    d.tackle={owned:[0,2],rod:2,bait:2,portions:[0,0,1]};
    return true;
  });
  const crowns=h.data.crowns;
  w.teleport(106,0,-Math.PI/2);
  expect(river.castHere()).toBe(true);
  expect(river.tick(10)).toContain('Choose');
  river.stop();
  h.reload();
  expect(h.data.tackle?.portions[2]).toBe(1);
  expect(river.castHere()).toBe(true);
  river.cycleGear('rod');
  river.cycleGear('bait');
  river.act();
  expect(river.tick(.1)).toContain('Bamboo · Bare hook');
  expect(river.tick(6)).toContain('bite');
  river.cycleGear('rod');
  river.cycleGear('bait');
  expect(river.tick(.01)).toContain('bite');
  expect(h.data.tackle?.portions[2]).toBe(1);
  river.act();
  expect(river.tick(.1)).toContain(' cm ');
  river.act();
  expect(river.tick(.1)).toContain('Kingfisher · Moonflies');
  river.cycleGear('bait');
  h.reload();
  expect(h.data.tackle).toEqual({owned:[0,2],rod:2,bait:0,portions:[0,0,0]});
  expect(h.data.crowns).toBe(crowns);
  river.stop();
  w.teleport(106,0,Math.PI/2);
  expect(river.castHere()).toBe(false);
  w.teleport(116,0,-Math.PI/2);
  w.actor.soldier.swimming=true;
  expect(river.castHere()).toBe(false);
  w.dispose();
});
