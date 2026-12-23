import {test,expect} from 'vitest';
import {createPractice} from '../src/warcamp/PeerSimulation';
import {validStep} from '../src/warcamp/PeerProtocol';
import type {PeerRoster} from '../src/warcamp/PeerPanel';
import {practiceChoices} from '../src/warcamp/PeerChoices';
import {arenaMaps} from '../src/sim/LiveInfantry';
import {defaults} from '../src/core/Captain';

function room(activity='front:conquest',map='valley',n=3){
  const players=Array.from({length:n},(_,i)=>({id:'seat'+i,name:'Player '+i,
    captain:{...defaults,name:'Player '+i},setup:{cls:'rifleman',kit:'default'},connected:true}));
  return {room:'103BABE025',activity,map,me:'seat0',players} as PeerRoster;
}

test('compatible hosted games match authoritative limits',async()=>{
  const {practiceLimit}=await import('../server/live/peers.mjs');
  const all=practiceChoices();
  expect(arenaMaps).toHaveLength(35);
  expect(all.filter(q=>q.key==='duel').map(q=>q.map)).toEqual(arenaMaps);
  for(const q of all)expect(practiceLimit(q.map,q.key),q.map+' / '+q.key).toBe(q.max);
  expect(practiceLimit('dust','front:__proto__')).toBe(0);
  expect(practiceLimit('dust','bell:D04:0')).toBe(0);
  expect(practiceLimit('dust','route:highpass:-1')).toBe(0);
});

test('opposing-team browser reserves stay inactive until arrival, then retain their replay identity',()=>{
  const r=room('versus:conquest','valley',4);
  r.late=true;
  for(const i of [1,3])Object.assign(r.players[i],{reserve:true,connected:false});
  const game=createPractice(r);
  const after=structuredClone(r);
  after.me=after.players[1].id;
  Object.assign(after.players[1],{connected:true,name:'Guest'});
  after.players[1].captain.name='Guest';
  const guest=createPractice(after);
  try{
    game.roster(r.players);
    guest.roster(after.players);
    for(let t=0;t<30;t+=2){
      if(t===14)game.roster(after.players);
      game.step();const result=game.step()!;
      guest.step(result.packet.turns[0]);const replay=guest.step(result.packet.turns[1])!;
      expect(replay.packet.check).toBe(result.packet.check);
      expect(result.frame.players[1][10]).toBe(t<14?'dead':'alive');
      expect(result.frame.players[3][10]).toBe('dead');
    }
  }finally{game.sim.dispose();guest.sim.dispose();}
},20000);

test('migration increments are ordered, bounded and reject duplicate ticks',()=>{
  const msg={t:'state' as const,tick:2,prior:0,check:1,inventory:0,score:[0,0],turns:[0,1].map(()=>({online:3,inputs:[null,Array(8).fill(0)]}))};
  expect(validStep(msg,2)).toBe(true);
  expect(validStep(msg,2,msg)).toBe(false);
  expect(validStep({...msg,tick:4},2,msg)).toBe(false);
  expect(validStep(msg,1)).toBe(false);
  msg.turns[0].inputs[1]![4]=NaN;
  expect(validStep(msg,2)).toBe(false);
});

for(const [key,map] of [['front:conquest','valley'],['front:siege','oathstone'],['bell:D04:0','frost'],
  ['wild','iron'],['route:highpass:0','alpine'],['versus:raas','valley']]){
  test(key+' on '+map+' replays on a second worker and promotes without resetting its world',()=>{
    const r=room(key,map);
    const host=createPractice(r),guest=createPractice({...r,me:'seat1'});
    try{
      for(const g of [host,guest]){
        g.roster(r.players);
        const m=g.sim.match;
        if(m.dyn.sections.length)m.dyn.setStage(m.col,m.dyn.sections[0],3);
        if(m.dyn.doors.length)m.dyn.setDoor(m.col,m.dyn.doors[0],true);
        const s=m.soldiers[1];
        s.slot.ammo=Math.max(0,s.slot.ammo-2);
        m.throwGrenade(s,s.pos.x,s.pos.y+2,s.pos.z,0,1,0,5,true);
      }
      for(let i=0;i<6;i++){
        host.input('seat1',[1,0,0,.15,0,0,0,0]);
        host.step();
        const {packet}=host.step()!;
        const wire=JSON.parse(JSON.stringify(packet));
        guest.step(wire.turns[0]);
        expect(guest.step(wire.turns[1])!.packet.check).toBe(packet.check);
      }
      const m=guest.sim.match,grenade=m.grenades[0],ammo=m.soldiers[1].slot.ammo,t=m.time;
      expect(grenade).toBeDefined();
      const fuse=grenade.fuse;
      r.players[0].connected=false;guest.roster(r.players);
      guest.step();const promoted=guest.step()!;
      expect(promoted.packet.tick).toBe(14);
      expect(m.time).toBeGreaterThan(t);
      expect(m.grenades[0]).toBe(grenade);
      expect(grenade.fuse).toBeLessThan(fuse);
      expect(m.soldiers[1].slot.ammo).toBe(ammo);
      if(m.dyn.sections.length)expect(m.dyn.sections[0].stage).toBe(3);
      if(m.dyn.doors.length)expect(m.dyn.doors[0].open).toBe(true);
    }finally{host.sim.dispose();guest.sim.dispose();}
  },30000);
}

// Exhaustive launch and handoff check. No synthetic outcomes or reward writes.
if(process.env.PEER_MATRIX==='1')test('all hosted maps and activities launch, replay and migrate',()=>{
 const failures:string[]=[];
 let count=0;
 for(const q of practiceChoices()){
   if(q.key==='blackwake'||q.key==='story'||q.key.startsWith('campaign:'))continue;
   let host:ReturnType<typeof createPractice>|undefined,guest:typeof host;
   try{
     const r=room(q.key,q.map,2);
     host=createPractice(r);guest=createPractice({...r,me:'seat1'});
     host.roster(r.players);guest.roster(r.players);
     for(let n=0;n<4;n++){
       host.input('seat1',[1,0,0,.15,0,0,0,0]);
       host.step();const {packet}=host.step()!;
       const wire=JSON.parse(JSON.stringify(packet));
       guest.step(wire.turns[0]);
       if(guest.step(wire.turns[1])!.packet.check!==packet.check)throw Error('diverged');
     }
     r.players[0].connected=false;guest.roster(r.players);
     guest.step();
     if(guest.step()!.packet.tick!==10)throw Error('lost simulation tick');
     if(++count%25===0)console.log('Hosted rounds checked',count);
   }catch(e){failures.push(q.key+'/'+q.map+' '+String(e).slice(0,120));}
   finally{guest?.sim.dispose();host?.sim.dispose();}
 }
 console.log('Hosted rounds',count,'failures',failures.length);
 expect(failures).toEqual([]);
},1800000);

test('host and guest agree on independent Protector draws, guarding and rifle swaps',()=>{
  const r=room('duel','valley',2);
  const host=createPractice(r),guest=createPractice({...r,me:'seat1'});
  try{
    host.roster(r.players);
    guest.roster(r.players);
    for(let tick=0;tick<52;tick+=2){
      host.input('seat0',[0,0,tick===0||tick===36?8:2,0,0,0,0,0]);
      host.input('seat1',[0,0,tick===0?8:2,Math.PI,0,0,0,0]);
      host.step();const next=host.step()!;
      guest.step(next.packet.turns[0]);const replica=guest.step(next.packet.turns[1])!;
      expect(replica.packet.check).toBe(next.packet.check);
      expect(replica.frame.players).toEqual(next.frame.players);
      if(tick===30){
        for(const s of guest.sim.match.soldiers)expect(guest.sim.match.bladeOf(s)?.fighter.phase).toBe('guard');
      }
    }
    const [a,b]=guest.sim.match.soldiers;
    expect(a.slot.def.id).not.toBe('sabre');
    expect(b.slot.def.id).toBe('sabre');
  }finally{host.sim.dispose();guest.sim.dispose();}
},30000);
