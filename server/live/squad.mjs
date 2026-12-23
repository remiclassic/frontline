import {conclude} from './campaign.mjs';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';

// Each match owns a worker. Hold its budget until termination actually completes.
const active=new Set();
let largeWorker;
// Per-process gate. Leave active matches and reconnecting seats untouched.
// Sample a whole two-second window so a single late frame cannot close the pool.
export function framePressure(){
  let start,firstTick,slow=0,blocked=false;
  return (tick,now,online=true)=>{
    if(!online||start===undefined||tick<firstTick){
      start=now;firstTick=tick;slow=0;blocked=false;
    }else if(now-start>=2000){
      const hz=(tick-firstTick)*1000/(now-start);
      if(hz<27){if(++slow>=2)blocked=true;}
      else{slow=0;if(hz>=29)blocked=false;}
      start=now;firstTick=tick;
    }
    return blocked;
  };
}
const pressured=new Set();
const slots=Number(process.env.FIELD_WORKERS??2);
export const workerLimit=Number.isInteger(slots)&&slots>=1&&slots<=8?slots:1;
export const workerCount=()=>active.size;
export const largeOccupied=()=>!!largeWorker;
// A large arena may share the pool with at most one ordinary match.
// Reserve through exit, including while an old worker is terminating.
export function available(room){
  if(pressured.size||active.size>=workerLimit)return false;
  if(room?.op?.large)return !largeWorker&&active.size<2;
  return !largeWorker||active.size<2;
}
export function launch(room){
  if(!available(room)||room.field)throw Error('Field occupied');
  const seats=[...room.players];
  const wild=room.mode==='wild',duel=wild||room.mode==='duel',first=duel||room.mode==='front'||room.mode==='versus';
  // Keep simulation/input at 30 Hz. Sample the worker and network at the
  // same rate so effects and positions stay on the same snapshot timeline.
  const stride=room.op?.large&&seats.length>64?3:2;
  const worker=new Worker(new URL(import.meta.url),{workerData:{stride,first,duel,wild,arena:duel?room.op?.map:undefined,op:duel?undefined:room.op,seats:seats.map(({id,captain,setup,hunter})=>({id,captain,setup,hunter}))}});
  active.add(worker);
  const pressure=framePressure();
  worker.once('exit',()=>pressured.delete(worker));
  if(room.op?.large)largeWorker=worker;
  let ended=false;
  const watchdog=setInterval(()=>{if(Date.now()-lastFrame>30000){room.reason='Battlefield timed out';end();}},5000);
  let lastFrame=Date.now();
  const end=()=>{
    if(ended)return;
    ended=true;clearInterval(watchdog);
    room.phase='end';
    room.field=undefined;
    worker.terminate();
  };
  // World creation is asynchronous. A seat can leave or disconnect between
  // launch and the first frame. Never publish a stale starting roster.
  const retryStart=()=>{
    if(ended)return true;
    if(room.phase!=='queue')return false;
    if(room.readyForField&&seats.length===room.players.size&&
       seats.every(p=>p.room===room&&room.players.has(p)))return false;
    end();
    room.queue(room.mode,room.op);
    return true;
  };
  worker.on('error',e=>{console.error('Battlefield unavailable',e.message);end();});
  worker.on('exit',()=>{
    active.delete(worker);
    if(largeWorker===worker)largeWorker=undefined;
    if(!ended)end();
  });
  worker.on('message',frame=>{
    if(ended||room.field!==field||retryStart())return;
    if(frame.cost){field.cost.push(...frame.cost);return;}
    lastFrame=Date.now();
    if(pressure(frame.tick,performance.now()))pressured.add(worker);
    else pressured.delete(worker);
    room.phase='play';room.tick=frame.tick;room.score=frame.score;
    field.players=frame.players;
    field.world=frame.world;field.pack=frame.pack;field.fx=frame.fx;
    if(room.op?.large)room.onArenaFrame?.();
    if(room.op&&!duel){
      if(frame.over&&room.op.chapter?.story){end();room.finishBell(room,seats,frame);return;}
      if(frame.over){conclude(room,frame);if(room.op.chapter)void room.settle?.(room,seats);end();}
    }else if(frame.tick>=(first?9000:2700)||Math.max(...room.score)>=(room.op?.large?150:20)){
      if(duel){
        const [a,b]=room.score;
        room.winner=a===b?-1:a>b?0:1;
      }
      end();
    }
  });
  // First-person arena controls are fixed-width numbers. Clone a single
  // buffer per tick instead of hundreds of nested arrays. Keep the worker
  // message independent of the next tick by using postMessage's copy.
  const packed=room.op?.large?new Float64Array(12*seats.length):null;
  const field={stride,players:[],cost:[],end,send(){
    if(retryStart())return;
    if(!room.online.length){
      lastFrame=Date.now();
      pressure(room.tick,performance.now(),false);pressured.delete(worker);
    }
    if(packed){
      for(let i=0;i<seats.length;i++){
        const p=seats[i],k=12*i;
        if(p.room!==room||!room.players.has(p)){packed[k]=0;continue;}
        packed[k]=p.ws?1:p.expires>Date.now()?-1:0;
        packed[k+1]=p.last;
        packed[k+2]=p.controls?.length??0;
        if(p.controls)packed.set(p.controls,k+3);
        p.controls=null;p.mark=false;
      }
      worker.postMessage(packed);
      return;
    }
    worker.postMessage(seats.map(p=>{
      const present=p.room===room&&room.players.has(p);
      if(!present)return [false,0,0,false,0,false,null,false];
      const input=[!!p.ws,p.dx,p.dz,p.action,p.last,p.mark,p.controls,present&&!p.ws&&p.expires>Date.now()];
      p.controls=null;
      p.mark=false;
      return input;
    }));
  }};
  return field;
}
if(!isMainThread){
  const {battlefield}=await import('./generated/field.mjs');
  const seats=workerData.seats.map(seat=>({...seat,ws:true,dx:0,dz:0,action:false,last:0}));
  const sim=battlefield(seats,workerData.first,workerData.op,workerData.duel,workerData.wild,workerData.arena);
  let tick=0;
  function apply(i,ws,dx,dz,action,last,mark,controls,reserved){
    Object.assign(seats[i],{ws,reserved,dx,dz,action,last,mark:mark||seats[i].mark});
    if(!ws){seats[i].controls=undefined;seats[i].mark=false;}
    else if(controls){
      if(!controls[8]&&seats[i].controls?.[8])controls[8]=seats[i].controls[8];
      controls[1]|=seats[i].controls?.[1]??0;
      const previous=seats[i].controls?.[2]??0;
      if(!(controls[2]&224))controls[2]=(controls[2]&~0x1800000)|(previous&0x1800000);
      if(!(controls[2]&3840))controls[2]|=previous&3840;
      controls[2]|=(previous&0x7ff01c)|((controls[2]&224)?0:previous&224);
      seats[i].controls=controls;
    }
  }
  parentPort.on('message',inputs=>{
    if(inputs instanceof Float64Array){
      for(let i=0;i<seats.length;i++){
        const k=i*12,status=inputs[k],len=inputs[k+2];
        const controls=status===1&&len?Array.from(inputs.subarray(k+3,k+3+len)):null;
        apply(i,status===1,0,0,false,inputs[k+1],false,controls,status===-1);
      }
    }else inputs.forEach((row,i)=>apply(i,...row));
  });
  // Schedule against the simulation clock so timer rounding cannot accumulate.
  const period=1000/30;
  let due=performance.now()+period;
  const costs=process.env.PROFILE_TICKS==='1'?[]:null;
  function advance(){
    // Hold the clock, AI and combat state while the whole party reconnects.
    if(!seats.some(p=>p.ws)){due=performance.now()+period;setTimeout(advance,period);return;}
    const begin=performance.now();
    const score=sim.step(++tick);
    if(tick%workerData.stride===0)parentPort.postMessage({tick,score,pack:sim.pack(),fx:sim.fx?.(),world:sim.world(),over:sim.over,deployed:sim.match.teams[sim.match.opts.playerTeam].some(s=>s.isPlayer&&s.spawnCount>0),
      storyWin:sim.match.frontier?sim.match.frontier.extracted&&sim.match.frontier.personal>0:undefined,winner:sim.winner,reason:sim.match.endReason,reserve:sim.match.tickets[sim.match.opts.playerTeam],players:sim.view()});
    const now=performance.now();
    if(costs){costs.push(now-begin);if(costs.length>=30)parentPort.postMessage({cost:costs.splice(0)});}
    due=Math.max(now-period,due+period);
    setTimeout(advance,Math.max(0,due-now));
  }
  setTimeout(advance,period);
}
