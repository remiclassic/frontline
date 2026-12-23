import {bellMission} from '../sim/BellRun';
import {battlefield} from '../../server/live/field';
import {mulberry32} from '../core/math';
import type {PeerRoster} from './PeerPanel';
import {practiceChoices} from './PeerChoices';
import {campaignRoutes} from '../sim/LiveCampaign';

type Seat=Parameters<typeof battlefield>[0][number];
import {validControls,type PracticeStep,type Turn} from './PeerProtocol';
const clamp=(n:number,max=1)=>Math.max(-max,Math.min(n,max));
function hash(value:unknown,seed=2166136261){
  const s=JSON.stringify(value);
  for(let i=0;i<s.length;i++)seed=Math.imul(seed^s.charCodeAt(i),16777619);
  return seed>>>0;
}
function normalize(c:number[],prev?:number[]|null){
  const [held,edges,buttons,yaw,pitch,x,y,wheel]=c;
  const length=Math.max(1,Math.hypot(x,y)),prior=prev?.[2]??0;
  const out=[held&0x7fffffff,(edges|(prev?.[1]??0))&0x7fffffff,
    (buttons&0x27ff000)|((buttons&224?buttons:prior)&0x1800000)|(prior&0x7ff000)|
    ((buttons&3840)||(prior&3840))|(buttons&31)|(prior&28)|((buttons&224)||(prior&224)),
    yaw%(2*Math.PI),clamp(pitch,1.5),x/length,y/length,Math.sign(wheel)];
  const request=Number.isInteger(c[8])&&c[8]>=-1&&c[8]<=63?c[8]:0;
  if(request||prev?.[8])out[8]=request||prev![8];
  return out;
}

// Each isolated worker owns the same seeded battlefield and consumes the
// same tick-indexed controls. Promotion changes the source of future inputs
// without serializing the object graph or reapplying any previous damage.
export function createPractice(r:PeerRoster){
  const spec=practiceChoices().find(q=>q.map===r.map&&q.key===r.activity);
  if(!spec||r.players.length>spec.max)throw Error('Unsupported practice');
  const seed=(parseInt(r.room.slice(0,8),16)^(r.journey?.round??0))>>>0||1;
  const mission=r.study?.run?bellMission(r.study.run):spec.op;
  const op:(NonNullable<typeof spec.op>&{seed:number})|undefined=mission?{...mission,seed}:undefined;
  const journey=r.journey,route=campaignRoutes.find(q=>q.id===journey?.id);
  if(journey){
    if(!route||!op?.chapter||journey.index!==op.chapter.index||journey.id!==op.chapter.id)
      throw Error('Mismatched practice route');
    op.chapter={...op.chapter,reserves:journey.reserves,supplies:journey.supplies};
  }
  const random=mulberry32(seed);
  const seeded=<T>(fn:()=>T)=>{
    const before=Math.random;
    try{Math.random=random;return fn();}finally{Math.random=before;}
  };
  const mode=op?(op.versus?'versus':'front'):r.activity==='wild'?'wild':'duel';
  // A late guest must reconstruct the exact original roster when replaying
  // the host's history. The current Captain still appears in the live roster.
  const seats:Seat[]=r.players.map(q=>({id:q.id,ws:true,reserved:!!op?.versus,waitingForPeer:!!q.reserve,captain:q.reserve?
    {name:'Open seat',species:'fox',coat:'natural',silk:'pine'} as typeof q.captain:q.captain,
    setup:{...q.setup,squad:0},last:0,dx:0,dz:0,action:false,aid:0}));
  const sim=seeded(()=>battlefield(seats,true,op,!op,mode==='wild',op?'valley':r.map));
  const mine=r.players.findIndex(q=>q.id===r.me);
  let tick=0,prior=0,online=0,finished=false;
  const pending:(number[]|null)[]=seats.map(()=>null);
  const gear=()=>hash(sim.match.soldiers.map(s=>s.slots.map(slot=>[slot.ammo,slot.reserve,slot.mode])));
  let before={inventory:0,score:[0,0]},lastScore=[0,0];
  const turns:Turn[]=[];
  function step(turn?:Turn){
    if(finished)throw Error('Practice finished');
    return seeded(()=>{
      if(!turns.length)before={inventory:gear(),score:lastScore};
      const input=turn??{online,inputs:pending.splice(0,pending.length,...seats.map(()=>null))};
      turns.push(input);
      for(const [i,p] of seats.entries()){
        p.ws=!!(input.online&(1<<i));
        if(p.ws)p.waitingForPeer=false;
        const c=input.inputs[i];
        if(c&&p.ws){p.controls=normalize(c);p.last=tick;}
      }
      const score=sim.step(++tick).slice();
      if(tick%2)return;
      const players=sim.view(),world=sim.world(),fx=sim.fx(),pack=sim.pack();
      const inventory=gear();
      const check=hash([tick,turns,inventory,score,players.map(p=>p.slice(0,30)),fx,pack,
        world&&[world.sections,world.shells,world.panes,world.props,world.doors,world.vehicles,world.grenades,
          world.smoke,world.flags,world.field,world.wild,world.machinery,world.giants,world.weather]],prior);
      const packet:PracticeStep={t:'state',tick,prior,check,inventory,score,before,turns:turns.splice(0)};
      prior=check;lastScore=score;
      // Resolve the local deployment after hashing the shared world.
      if(world){
        const squad=Number(players[mine][16]),d=world.deployments[squad]??world.deployments[0];
        world.spawns=d.spawns;
        if(world.field){world.field.rally=d.rally;world.field.rallyCd=d.rallyCd;}
        if(op?.versus&&'flags' in d&&Array.isArray(d.flags)){
          world.flags=d.flags;
          if(world.field&&'marks' in d&&Array.isArray(d.marks))world.field.marks=d.marks;
        }
      }
      finished=op?sim.over||tick>=108000:tick>=(r.minutes??5)*1800||Math.max(...score)>=(r.goal??20);
      let winner=op?(sim.over?sim.winner:-1):score[1]===score[0]?-1:Number(score[1]>score[0]);
      const side=sim.match.opts.playerTeam;
      if(op?.chapter&&winner>=0)winner=winner===side?0:1;
      const deployed=sim.match.teams[side].some(s=>s.isPlayer&&s.spawnCount>0);
      // Match the official expedition result. Team tickets alone cannot
      // complete an extraction without banked cargo and evacuation.
      if(finished&&op?.chapter?.story&&sim.match.frontier)
        winner=sim.over&&sim.match.frontier.extracted&&sim.match.frontier.personal>0?0:1;
      const step=journey&&route?.missions[journey.index],win=winner===0;
      const next=finished&&step&&route?.missions[win?step.win:step.loss];
      const proceed=finished&&r.study?{win,deployed,reserves:0}:next?{win,reserves:Math.min(100,Math.round(Math.max(0,sim.match.tickets[side])*.25))}:undefined;
      const reason=next?'Next in 7 seconds · '+next.title:journey?'Practice campaign complete':sim.match.endReason;
      return {packet,frame:{t:'state',phase:finished?'end':'play',mode,tick,score,players,fx,pack,world,
        target:[],shades:[],arena:op?undefined:r.map,winner:finished?winner:undefined,proceed,reason:finished?reason:undefined}};
    });
  }
  return {
    sim,step,get finished(){return finished;},
    roster(players:PeerRoster['players']){online=players.reduce((m,p,i)=>p.connected?m|(1<<i):m,0);},
    input(id:string,c:number[]){
      const i=seats.findIndex(p=>p.id===id);
      if(i>=0&&validControls(c))pending[i]=normalize(c,pending[i]);
    }
  };
}
