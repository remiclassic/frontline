import { expect,test,vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { CLASS_IDS } from '../src/config';
import { Career } from '../src/core/Career';
import { COMPANY, Hearth, validHearth } from '../src/core/Hearth';
import { HUNTER_KEY, loadHunter, newHunter } from '../src/core/Hunts';
import { Settings } from '../src/core/Settings';
import type { Game } from '../src/Game';
import { Walker } from '../src/warcamp/Walker';
import { Social } from '../src/warcamp/housing/Social';
import { FARE, order, shiftAt, story } from '../src/warcamp/housing/SocialMenu';
import { DELIVERIES, dining,nearestChair } from '../src/warcamp/housing/SocialRoom';
import { FLOOR, INN, TABLES } from '../src/warcamp/housing/InnPlan';
import { ColliderWorld } from '../src/world/Colliders';
import { GeoAcc } from '../src/world/Geo';
import { InnArt } from '../src/warcamp/housing/InnArt';
import { rooftop, structure } from '../src/warcamp/housing/InnStructure';
import { restaurant } from '../src/warcamp/housing/InnDining';

function memory(){
  const values=new Map<string,string>();
  return {getItem:(id:string)=>values.get(id)??null,setItem:(id:string,v:string)=>values.set(id,v)};
}

test('the seasonal menu checks hours, balances, guest eligibility and stale tabs on every order',()=>{
  const store=memory(),h=new Hearth(store),old=new Hearth(store);
  expect(FARE.length).toBe(14);
  expect(new Set(FARE.map(d=>d.id)).size).toBe(FARE.length);
  expect([4.9,5,10.9,11,16.9,17,21.9,22].map(shiftAt)).toEqual(['Night','Morning','Morning','Afternoon','Afternoon','Evening','Evening','Night']);
  expect(order(h,'stew',8)).toBeDefined();
  expect(order(old,'stew',8)).toBeUndefined();
  expect(old.warning).toContain('another tab');
  expect(order(h,'supper',8)).toBeUndefined();
  expect(order(h,'pie',8,0)).toBeUndefined();
  expect(order(h,'duet',8)).toBeUndefined();
  expect(order(h,'free',8)).toBeUndefined();
  expect(h.data.crowns).toBe(5);
  h.recruit(0);
  expect(order(h,'feast',8,0)).toBeDefined();
  expect(order(h,'feast',8,0)).toBeUndefined();
  const saved=new Hearth(store);
  expect(saved.data.members[0].bond).toBe(4);
  expect(saved.data.crowns).toBe(2);
  expect(validHearth(saved.data)).toBe(true);
});

test('a home guest can share one story and victory gift per battle, including across reloads',()=>{
  const store=memory(),h=new Hearth(store);
  h.recruit(0);
  h.change(d=>{
    d.battles=d.wins=1;
    d.journal=[{turn:1,map:'valley',party:[0],win:true,story:-1,crowns:5}];
    return true;
  });
  expect(story(h,0,true)).toEqual({changed:true,gift:true});
  const loaded=new Hearth(store);
  expect(story(loaded,0,true)).toEqual({changed:false,gift:false});
  expect(loaded.chat(0)).toBe(false);
  expect(loaded.data.crowns).toBe(7);
  expect(loaded.data.members[0].bond).toBe(2);
});

function setup() {
  const h=new Hearth(memory());
  const col=new ColliderWorld(),scene=new THREE.Scene();
  const {x,y,z}=INN;
  col.addBox(x,z,12,10,0,y-.22,y);
  const art=new InnArt(col);
  restaurant(art,new GeoAcc());
  art.material.dispose();
  const g={choice:{cls:'leader'},career:new Career(),gr:{scene,camera:new THREE.PerspectiveCamera(78,16/9),hour:18},
    terrain:{heightAt:()=>4,raycast:()=>Infinity},col,settings:new Settings(),
    audio:{step(){},land(){},play(){},uiClick(){},award(){},kingdom(){},deny(){},storyNote(){},pack(){}}} as unknown as Game;
  const w=new Walker(g);
  w.teleport(x,z,0,y);
  const social=new Social(g,w,h);
  return {h,g,w,social,scene};
}

test('sit at each public table, order and remove the serving automatically on departure',()=>{
  const {h,w,social,scene}=setup();
  for(const t of TABLES.slice(0,4)){
    w.teleport(INN.x+t.x+2.1,INN.z+t.z,0,INN.y);
    expect(dining(w)).toBe(true);
    const seat=nearestChair(w);
    social.open();
    expect(social.panel()).toContain('Goldleaf stew');
    expect(social.act('buy:stew')).toBe(true);
    expect(w.actor.emoteName).toBe('sit');
    expect(w.x).toBeCloseTo(seat.x);
    expect(w.y).toBeCloseTo(seat.y);
    expect(w.actor.root.getObjectByName('Golden Fox · bowl')).toBeDefined();
    for(let n=0;n<25;n++){w.tick(.05,0,0,0,0,false,false);social.tick(.05);}
    expect(w.actor.emoteName).toBe('sit');
    w.tick(.08,1,0,0,0,false,false);
    social.tick(.08);
    expect(w.actor.emoteName).toBe('idle');
    expect(w.actor.root.getObjectByName('Golden Fox · bowl')).toBeUndefined();
  }
  expect(h.data.crowns).toBe(2);
  expect(scene.getObjectByName('Golden Fox · host')).toBeDefined();
  social.dispose();
  expect(scene.children).toEqual([w.actor.root]);
  w.dispose();
});

test('inn cooking and packing use the existing workshop inventory and leave crown balances alone',()=>{
  const store=memory(),before=newHunter();
  Object.assign(before.inventory,{Mushrooms:2,Roots:1});
  store.setItem(HUNTER_KEY,JSON.stringify(before));
  vi.stubGlobal('localStorage',store);
  try{
    const {h,w,social}=setup();
    social.open();social.act('provisions');
    expect(social.panel()).toContain('Mushrooms 2/2');
    social.act('cook:stew');
    expect(loadHunter().works?.meals.stew).toBe(1);
    social.act('cook:stew');
    social.act('cook:kit');
    const after=loadHunter();
    expect(after.works?.meals).toEqual({stew:1});
    expect(after.inventory).toMatchObject({Mushrooms:0,Roots:0});
    social.act('pack:stew');
    expect(loadHunter().works?.packed).toBe('stew');
    expect(h.data.crowns).toBe(6);
    social.dispose();
    w.dispose();
  }finally{vi.unstubAllGlobals();}
});

test('all eight species raise a drink from the table and release it on movement',()=>{
  const {h,w,social,scene}=setup();
  h.change(d=>{d.crowns=CLASS_IDS.length;return true;});
  for(const cls of CLASS_IDS){
    w.appearance(cls);
    w.teleport(INN.x,INN.z,0,INN.y);
    social.open();social.act('sweets');
    expect(social.act('buy:tea')).toBe(true);
    const cup=w.actor.root.getObjectByName('Golden Fox · tea')!;
    const point=new THREE.Vector3();
    const step=(ticks:number)=>{
      for(let i=0;i<ticks;i++)w.tick(.05,0,0,0,0,false,false);
      return cup.getWorldPosition(point).y-INN.y;
    };
    const sip=step(29),rest=step(31);
    expect(sip,cls).toBeGreaterThan(rest+.09);
    expect(rest,cls).toBeGreaterThan(.78);
    w.tick(.1,1,0,0,0,false,false);
    social.tick(.1);
    expect(cup.parent).toBeNull();
  }
  social.dispose();
  w.dispose();
  expect(scene.children).toHaveLength(0);
});

test('a porter can visit every landing and the roof and return to the street',()=>{
  const col=new ColliderWorld(),art=new InnArt(col);
  structure(art,new GeoAcc(),new GeoAcc());
  restaurant(art,new GeoAcc());
  rooftop(art,new GeoAcc());
  const route=DELIVERIES.flatMap(path=>[...path,...path.slice(0,-1).reverse()]);
  let y=4;
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z;
    const steps=Math.ceil(Math.hypot(dx,dz)/.15);
    for(let j=1;j<=steps;j++){
      const x=a.x+dx*j/steps,z=a.z+dz*j/steps;
      const next=Math.max(4,col.groundTop(x,z,y));
      if(Math.abs(next-y)>.26||col.resolveCircle({x,z},.34,next,1.76,.4))throw Error(`Obstructed courier at ${x}, ${next}, ${z}`);
      y=next;
    }
    expect(Math.abs(y-b.y)).toBeLessThan(.2);
  }
  art.material.dispose();
});

test('the afternoon delivery reaches the roof even if the player waits upstairs and night falls',()=>{
  const {h,w,g,scene,social:old}=setup();
  old.dispose();
  const art=new InnArt(g.col);
  structure(art,new GeoAcc(),new GeoAcc());
  rooftop(art,new GeoAcc());
  g.gr.hour=13;
  const social=new Social(g,w,h);
  const roof=INN.y+3*FLOOR;
  w.teleport(INN.x-9,INN.z-5,0,roof);
  g.gr.camera.position.set(INN.x-7,roof+1.6,INN.z+1);
  let arrived=false,returned=false;
  for(let tick=0;tick<1000;tick++){
    if(tick===180)g.gr.hour=23;
    social.tick(.1);
    const porter=scene.getObjectByName('Golden Fox · courier');
    if(!porter?.visible)continue;
    const {x,y,z}=porter.position;
    if(g.col.resolveCircle({x,z},.34,y,1.76,.4))throw Error(`Porter clipped at ${x}, ${y}, ${z}`);
    if(y>roof-.1&&z<INN.z-4)arrived=true;
    if(arrived&&y<roof-2){returned=true;break;}
  }
  expect(arrived&&returned).toBe(true);
  social.dispose();
  art.material.dispose();
  w.dispose();
});

test('the waiter, companions and visitors share the normal rig and do not leave props behind',()=>{
  const {h,w,social,scene,g}=setup();
  const count=(role:string)=>scene.children.filter(o=>o.name==='Golden Fox · '+role&&o.visible).length;
  social.open();
  expect(social.act('sit')).toBe(true);
  for(let i=0;i<7;i++)social.tick(.1);
  expect(count('diner')).toBe(4);
  g.gr.hour=23;
  social.tick(.1);
  expect(count('diner')).toBe(1);
  social.open();
  social.act('listen');
  expect(social.panel()).toContain('hunts:contracts');
  social.act('invite');
  expect(social.panel()).toContain('Recruit & invite');
  social.act('guest:0');
  social.tick(.1);
  expect(social.guestName).toBe(COMPANY[0].name);
  social.act('talk');
  expect(social.panel()).toContain(COMPANY[0].story);
  expect(social.act('buy:tea')).toBe(true);
  expect(h.data.members[0].bond).toBe(3);
  expect(h.data.crowns).toBe(5);
  w.teleport(0,27,0);
  w.tick(.1,0,0,0,0,false,false);
  social.tick(.1);
  expect(count('diner')).toBe(0);
  expect(social.guestName).toBeUndefined();
  const home={x:INN.x-4,y:INN.y+FLOOR,z:INN.z,yaw:0,room:201,trophy:'Frost shard'};
  g.col.addBox(home.x,home.z,3,3,0,home.y-.22,home.y);
  w.teleport(home.x+1,home.z,0,home.y);
  w.tick(.1,0,0,0,0,false,false);
  expect(social.prompt()).toBeUndefined();
  social.invite(home);
  social.act('guest:2');
  expect(social.panel()).toContain('Let Rivet in');
  social.act('admit');
  expect(social.panel()).toContain('fox:decor');
  social.act('decor');
  expect(social.panel()).toContain('Frost shard');
  social.tick(.1);
  expect(social.prompt()).toBe('Talk to Rivet');
  social.tick(.1,true);
  expect(social.guestName).toBeUndefined();
  social.dispose();
  w.dispose();
  expect(scene.children).toHaveLength(0);
});
