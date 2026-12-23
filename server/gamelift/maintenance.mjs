// Operator-only orchestration. No HTTP handler or ambient credentials.
// The allocator's capacity record gates new demand and idle scale-in atomically.
import {randomUUID} from 'node:crypto';
import {setTimeout as wait} from 'node:timers/promises';
export const stages=Object.freeze([[16,30],[32,30],[64,60],[100,60]].map(([players,minutes])=>Object.freeze({players,minutes})));
const leaseMs=90000;
export function leaseInput(config,owner,action,now){
 const release=action==='release',begin=action==='begin';
 if(!['begin','renew','release'].includes(action))throw Error('Invalid operation');
 return {TableName:config.table,Key:{id:{S:'capacity:'+config.fleet}},
  UpdateExpression:release?'REMOVE qaOwner, qaUntil':'SET qaOwner = :owner, qaUntil = :end',
  ConditionExpression:begin?'(attribute_not_exists(qaUntil) OR qaUntil < :now) AND (attribute_not_exists(busyUntil) OR busyUntil < :now)':
    release?'qaOwner = :owner':'qaOwner = :owner AND qaUntil > :now',
  ExpressionAttributeValues:{':owner':{S:owner},...release?{}:{':now':{N:String(now)},':end':{N:String(now+leaseMs)}}},
  ...(begin?{ReturnValues:'ALL_OLD'}:{})};
}
export async function emptyFleet(send,fleet){
 const ids={FleetIds:[fleet]};
 const result=await send('DescribeFleetCapacity',ids);
 const row=result.FleetCapacity?.[0],counts=row?.InstanceCounts;
 if(row?.FleetId!==fleet||result.NextToken||result.FleetCapacity.length!==1||
    counts?.MAXIMUM!==1||counts.MINIMUM!==0||
    !['DESIRED','PENDING','ACTIVE','TERMINATING'].every(k=>[0,1].includes(counts[k]))||
    counts.ACTIVE+counts.TERMINATING+counts.PENDING>1)throw Error('Unsafe fleet capacity');
 if(counts.PENDING||counts.TERMINATING||counts.ACTIVE!==counts.DESIRED)return false;
 for(const StatusFilter of ['ACTIVE','ACTIVATING','TERMINATING']){
   const r=await send('DescribeGameSessions',{FleetId:fleet,StatusFilter,Limit:1});
   if(!Array.isArray(r.GameSessions))throw Error('Session count unavailable');
   if(r.GameSessions.length||r.NextToken)return false;
 }
 return true;
}
// Adapters must enforce the cancellation signal on every hosted action.
// Only a separately authorized operator may supply a real workload adapter.
export async function benchmark(config,{inspect,update,send,runTier,clock=Date.now,sleep=wait,signal}){
 if(config.authorize!==true||!config.fleet||!config.table||typeof runTier!=='function')throw Error('Maintenance not authorized');
 const start=clock(),deadline=config.deadline;
 if(!Number.isSafeInteger(deadline)||deadline-start<180*60000||deadline-start>6*3600000)throw Error('Invalid maintenance window');
 const owner=randomUUID(),controller=new AbortController();
 const stop=()=>controller.abort(Error('Benchmark cancelled'));
 signal?.throwIfAborted();
 const guard=async()=>{
   controller.signal.throwIfAborted();
   if(clock()>=deadline)throw Error('Window expired');
   const state=await inspect(controller.signal);
   if(state.fleet!==config.fleet||state.table!==config.table||state.protocol!==1||state.publicCap!==8||
      state.singleInstance!==true||state.isolatedBuild!==true||state.maxSeats!==100||
      state.budgetApproved!==true||state.pendingPlacements!==0||state.authorizedUntil<deadline||
      !Number.isSafeInteger(state.authorizedUntil))throw Error('Preflight failed');
 };
 await guard();
 signal?.throwIfAborted();
 signal?.addEventListener('abort',stop,{once:true});
 let acquired=false,renewing=false,last=clock();
 const heartbeat=setInterval(async()=>{
   if(renewing||!acquired)return;
   renewing=true;
   try{
     if(clock()-last>=leaseMs-15000)throw Error();
     await guard();
     const now=clock();
     await update(leaseInput(config,owner,'renew',now));last=now;
   }catch{stop()}finally{renewing=false}
 },20000);
 const cancel=setTimeout(stop,Math.max(0,deadline-clock()));
 try{
   const before=await update(leaseInput(config,owner,'begin',last));
   acquired=true;
   const demand=Number(before.Attributes?.demandAt?.N??0);
   if(!Number.isSafeInteger(demand)||demand>clock())throw Error('Invalid demand clock');
   async function drain(){
     let consecutive=0;
     while(consecutive<2){
       await guard();
       consecutive=clock()-demand>600000&&await emptyFleet(send,config.fleet)?consecutive+1:0;
       if(consecutive<2)await sleep(15000,undefined,{signal:controller.signal});
     }
   }
   const results=[];
   for(const stage of stages){
     await drain();
     if(clock()+stage.minutes*60000>deadline)throw Error('Insufficient time remaining');
     const now=clock();
     await update(leaseInput(config,owner,'renew',now));last=now;
     await guard();
     const report=await runTier({...stage,owner,signal:controller.signal,deadline});
     controller.signal.throwIfAborted();
     if(report?.players!==stage.players||report.completed!==true||report.stable!==true||
        clock()-now<stage.minutes*60000)throw Error('Tier incomplete or unstable');
     results.push(report);
   }
   await drain();return results;
 }finally{
   clearTimeout(cancel);clearInterval(heartbeat);signal?.removeEventListener('abort',stop);
   stop();
   if(acquired)await update(leaseInput(config,owner,'release',clock()));
 }
}
