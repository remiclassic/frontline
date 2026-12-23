import {test,expect} from 'vitest';
import {createPractice} from '../src/warcamp/PeerSimulation';
import {practiceChoices} from '../src/warcamp/PeerChoices';
import type {PeerRoster} from '../src/warcamp/PeerPanel';
import {defaults} from '../src/core/Captain';
import {freshBell,bellLobby,bellMission} from '../src/sim/BellRun';
import {appendFileSync} from 'node:fs';

// Optional long-running check using the same input-only drivers as the official campaign.
if(process.env.PEER_COMBAT==='1'){
  const fields=practiceChoices().filter(q=>q.key.startsWith('bell:'));
  for(const q of fields)test('practice story '+q.key,async()=>{
    const [,id,field]=q.key.split(':');
    const run={...freshBell(),id,field:Number(field),stage:'battle' as const};
    const players=[0,1].map(i=>({id:'seat'+i,name:'Player '+i,captain:{...defaults,name:'Player '+i},
      setup:{cls:id==='13'&&!i?'crewman':id==='D06'?'scout':id==='D07'&&i?'medic':'rifleman',kit:'default'},connected:true}));
    const r={room:process.env.PEER_SEED?(Number(process.env.PEER_SEED)>>>0).toString(16).padStart(8,'0')+'AB':id==='D06'?'00000013AB':id==='D07'?'00000019AB':['09','D12'].includes(id)?'0000002AAB':'0000021FAB',activity:'story',map:'ninth-bell',me:'seat0',players,study:bellLobby(run)} as PeerRoster;
    const op=bellMission(run);
    const {reader}=await import('../server/live/bellCombat.mjs');
    const {titanReader}=await import('../server/live/bellTitanControls.mjs');
    const {huntReader}=await import('../server/live/bellHuntControls.mjs');
    const game=createPractice(r);
    try{
      game.roster(r.players);
      const m=game.sim.match,actors=m.teams[op.side].slice(0,2);
      expect(actors.every(s=>s.isPlayer)).toBe(true);
      const drive=m.hunt?huntReader:id==='16'?titanReader:reader;
      const controls=actors.map((s,i)=>drive(m,s,i,id));
      let last,tick=0;
      while(!game.finished&&tick<36000){
        for(const [i,control] of controls.entries()){
          const s=actors[i],f=m.frontier;
          // Practice parties may request extraction after either Captain banks cargo.
          const call=f?.personal&&f.atExit(s.team,s.pos)&&!f.load(s);
          let command=control(tick);
          if(call){
            command=[2048,tick%10===0?2048:0,0,s.yaw,0,0,0,0];
            const threats=f.wild.beasts.filter(b=>b.hp&&!b.buried).sort((a,b)=>a.pos.distanceToSquared(s.pos)-b.pos.distanceToSquared(s.pos));
            const b=threats[0];
            if(b&&b.pos.distanceTo(s.pos)<40){
              const x=s.pos.x-b.pos.x,z=s.pos.z-b.pos.z,y=b.pos.y+b.spec.height*.8-s.pos.y-s.eye;
              command[2]=tick%3===1?7:tick%3===2?3:2;
              command[3]=Math.atan2(x,z);command[4]=Math.atan2(y,Math.hypot(x,z));
            }
          }
          game.input(players[i].id,command);
        }
        last=game.step();tick++;
      }
      appendFileSync('tmp/peer-combat-results.log',JSON.stringify({id,field,tick,actors:actors.map(s=>[s.state,s.pos.x,s.pos.z]),points:m.objectives.map(o=>[o.def.id,o.owner]),seed:r.room,goals:m.scenario?.goalLines(op.side),win:last?.frame.proceed?.win,reason:m.endReason})+'\n');
      expect(last?.frame.proceed?.deployed).toBe(true);
      expect(game.finished).toBe(true);
      expect(last?.frame.proceed).toBeDefined();
      expect(last?.frame.proceed?.win||['03','10'].includes(id)).toBe(true);
    }finally{game.sim.dispose();}
  },240000);
}else test.skip('set PEER_COMBAT=1 to drive every practice story battle',()=>{});
