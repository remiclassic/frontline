import type { WakeSave } from './Blackwake';
import { clamp } from '../core/math';

export const wakePlaces={
  coast:'Shattered Coast',gatehouse:'Blackwake Gate',chapel:'Flooded Chapel',well:'Sea Well',
  canal:'Underfleet Canal',works:'The Sluice Works',spire:'Toll Spire',sanctum:'Sanctum of Tides',vault:'The Brass Vault',done:'East Bridge'
};
export type WakeZoneId=keyof typeof wakePlaces;
export type WakeEntry='west'|'east'|'north'|'south'|'lift'|'bridge';
export type WakeDepths={
  zone:WakeZoneId,entry:WakeEntry,key:boolean,drain:boolean,lift:boolean,trial:boolean,boss:boolean,prize:boolean
};
export const baseZones:WakeZoneId[]=['coast','gatehouse','chapel','well','done'];
export const blankDepths=(room:number):WakeDepths=>({
  zone:baseZones[room],entry:'south',key:room>=2,drain:false,lift:false,trial:false,boss:false,prize:false
});

type Prop='pillar'|'crate'|'rock'|'wall'|'cargo'|'clinic'|'gate'|'cache'|'lever'|'bridge'|'sink'|'cage'|
  'portal'|'key'|'valve'|'hoard'|'supply'|'trial'|'trap'|'lift'|'inscription'|'seal';
export type WakeFixture={
  kind:Prop,x:number,y:number,z:number,w:number,d:number,solid:boolean,active:boolean,
  to?:WakeZoneId,entry?:WakeEntry,rune?:number,label?:string
};

export function floorLevel(zone:WakeZoneId,x:number,z:number){
  switch(zone){
    case 'canal':return clamp((Math.abs(x)-5)*.4,0,2);
    case 'works':return clamp((8-z)*.25,0,4);
    case 'spire':return clamp((24-z)/5,0,3)+clamp((6-z)/5,0,3)+clamp((-12-z)/5,0,3);
    case 'sanctum':return clamp((Math.abs(x)-6)*.25,0,2);
    default:return 0;
  }
}

/** Keep transitions in authored passages so the same data drives navigation,
 * validation, map overlays and the physical gates in the scene. */
export function wakeRoom(save:WakeSave){
  const depth=save.depths??blankDepths(save.room),{zone}=depth;
  const fixtures:WakeFixture[]=[];
  function add(kind:Prop,x:number,z:number,w:number,d:number,solid=true,active=false){
    const f:WakeFixture={kind,x,y:floorLevel(zone,x,z),z,w,d,solid,active};
    fixtures.push(f);
    return f;
  }
  function door(x:number,z:number,to:WakeZoneId,entry:WakeEntry,open=true){
    const f=add('portal',x,z,3.6,1.1,true,open);
    f.to=to;f.entry=entry;f.label=wakePlaces[to];
  }
  function item(kind:Prop,x:number,z:number,label:string,used=false,rune=0){
    const f=add(kind,x,z,1.35,1.35,true,used);
    f.label=label;f.rune=rune;
  }
  function trap(x:number,z:number){add('trap',x,z,2.6,2.6,false)}
  if(zone==='coast'){
    // Place the alternate entrances outside the arrival prompt so that the
    // first objective stays in view on both previously unlocked landings.
    door(-17.5,24,'canal','west',!!save.clues);
    door(17.5,24,'canal','east',!!save.clues);
    item('supply',4,-10,'Field stores');
    add('cargo',-13,11,3,2,true,!!(save.clues&1));
    add('clinic',13,11,3,2,true,!!(save.clues&2));
    add('gate',0,-23,5,2,true,!!save.clues);
    add('rock',-7,17,4,3);
    add('rock',6,20,5,3);
    add('crate',-6,8,3,2);
    add('crate',8,6,3,3);
    add('wall',-6.5,0,8,4);
    add('wall',6.5,0,8,4);
    add('bridge',0,0,5,4,!save.shortcut,save.shortcut);
    add('lever',-2.3,4,1,1,true,save.shortcut);
    add('rock',14,-12,4,4);
    add('wall',7,-16,3,6);
    add('rock',-6,-8,4,3);
    // The archive opens when a name from the ward matches a cargo number.
    add('wall',-10,-20,1.5,12);
    add('wall',-18,-14,4,1.5);
    add('wall',-13,-14,6,1.5,save.clues!==3,save.clues===3);
    add('cache',-15,-20,2,1.5,true,save.secret);
    return {width:40,depth:52,fixtures};
  }
  if(zone==='canal'){
    if(!save.room){door(-16,30,'coast','west');door(16,30,'coast','east')}
    door(-16,-26,'works','west');door(16,12,'works','east');
    door(0,-30,'chapel','south',save.room===2&&depth.key);
    for(const side of [-1,1]){
      add('wall',side*15,20,7,2);
      add('pillar',side*10,8,2.3,2.3);
      add('wall',side*18,0,10,2);
      add('crate',side*10,-9,3,3);
      trap(side*12,-14);trap(side*10,15);
    }
    add('wall',17,-20,5,2);
    item('supply',-19,5,'Pump stores');
    item('inscription',15,-24,'Read the tide marks');
    return {width:46,depth:66,fixtures};
  }
  if(zone==='works'){
    if(save.room<3){door(-16,23,'canal','west');door(16,23,'canal','east')}
    door(-16,-23,'vault','south',depth.drain);
    door(16,-23,'spire','lift',depth.lift);
    item('inscription',0,15,'Read the engineer’s last entry');
    item('key',0,-21,'Take the brass chapel key',depth.key);
    item('supply',-7,12,'Dry lockers');
    for(const s of [-1,1]){
      item('valve',s*15,1,s===1?'East · II':'West · I',depth.drain,s===1?2:1);
      for(let i=0;i<4;i++)add('wall',s*6,(i-1.5)*3.25,2,3.25);
      add('pillar',s*9,-15,2,2);
      add('crate',s*15,-8,3,3);
      trap(s*11,6);trap(s*10,-10);
    }
    item('valve',0,-12,'Crown · III',depth.drain,3);
    return {width:44,depth:52,fixtures};
  }
  if(zone==='sanctum'){
    door(16,24,'spire','south');
    door(0,-25,'well','south',false);
    for(const s of [-1,1]){
      item('seal',s*17,-11,s<0?'Break the seal of ash':'Break the seal of salt');
      add('wall',s*12,7,10,2);
      add('pillar',s*7,-12,2.8,2.8);
      add('rock',s*15,-19,4,4);
      trap(s*7,-1);trap(s*16,0);
    }
    add('wall',0,-5,8,1.5);
    item('inscription',-14,18,'Read the oath');
    item('supply',-4,12,'Relief stores');
    return {width:48,depth:56,fixtures};
  }
  if(zone==='spire'){
    door(0,30,'sanctum','east');
    door(14,-30,'works','lift',depth.lift);
    door(-14,-30,'vault','north',depth.lift&&depth.drain);
    item('lift',8,-24,'Lower the works lift',depth.lift);
    item('trial',0,-20,'Ring the trial bell',depth.trial);
    item('supply',12,21,'Tower stores');
    for(const s of [-1,1]){
      add('wall',s*10,11,10,2);
      add('pillar',s*7,-7,2,2);
      add('crate',s*13,-15,3,3);
      trap(s*13,-2);trap(s*6,3);
    }
    add('wall',0,-1,9,2);trap(0,14);
    return {width:40,depth:68,fixtures};
  }
  if(zone==='vault'){
    door(0,18,'works','north');
    if(depth.lift)door(0,-18,'spire','north');
    item('hoard',9,-15,'Open the brass vault',depth.prize);
    item('supply',-9,13,'Diver’s stores');
    for(const s of [-1,1]){
      item('valve',s*12,0,'Vent the diving bell',depth.boss,s<0?1:2);
      add('pillar',s*6,7,2.6,2.6);
      add('pillar',s*6,-7,2.6,2.6);
      trap(0,s*8);
    }
    return {width:34,depth:42,fixtures};
  }
  if(zone==='gatehouse'){
    for(const x of [-6,6])for(const z of [-5,5])add('pillar',x,z,2.4,2.4);
  }else if(zone==='chapel'){
    add('cage',0,4,2.5,2.5);
    door(-8,12,'canal','north');
  }else if(zone==='well'){
    for(const x of [-11.5,11.5])add('sink',x,0,5,30,false);
    door(-6,12,'sanctum','north');
  }
  if(zone!=='done')item('supply',8,9,'Emergency stores');
  return {width:28,depth:30,fixtures};
}
