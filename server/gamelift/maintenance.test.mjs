import {test} from 'node:test';
import assert from 'node:assert/strict';
import {benchmark,leaseInput} from './maintenance.mjs';
import {capacity} from './allocator.mjs';
function harness(){
 let now=2000000,active=true;
 const config={authorize:true,deadline:now+240*60000,table:'ledger',fleet:'official'};
 const events=[];
 const deps={
   clock:()=>now,
   sleep:async ms=>{events.push('wait');now+=ms;active=false},
   inspect:async()=>({...config,authorizedUntil:config.deadline,protocol:1,publicCap:8,singleInstance:true,
     isolatedBuild:true,maxSeats:100,budgetApproved:true,pendingPlacements:0}),
   update:async i=>{events.push(i.UpdateExpression.startsWith('REMOVE')?'release':'lease');return {}},
   send:async(name,p)=>{
     if(name==='DescribeFleetCapacity')return {FleetCapacity:[{FleetId:'official',InstanceCounts:{DESIRED:1,ACTIVE:1,PENDING:0,TERMINATING:0,MAXIMUM:1,MINIMUM:0}}]};
     assert.equal(name,'DescribeGameSessions');
     return {GameSessions:active&&p.StatusFilter==='ACTIVE'?[{}]:[]};
   },
   runTier:async({players,minutes})=>{
     assert.equal(active,false);events.push(players);now+=minutes*60000;
     return {players,stable:true,completed:true};
   }
 };
 return {config,deps,events};
}
test('no authorization, no maintenance mutation',async()=>{
 const {config,deps,events}=harness();
 await assert.rejects(benchmark({...config,authorize:false},deps));
 await assert.rejects(benchmark(config,{...deps,inspect:async()=>({})}));
 assert.deepEqual(events,[]);
});
test('drain before progression and restore on completion',async()=>{
 const {config,deps,events}=harness();
 await benchmark(config,deps);
 assert.deepEqual(events.slice(0,3),['lease','wait','wait']);
 assert.deepEqual(events.filter(Number.isInteger),[16,32,64,100]);
 assert.equal(events.at(-1),'release');
});
test('failed stage and unreadable health both restore the owned lease',async()=>{
 for(const key of ['runTier','send']){
  const {config,deps,events}=harness();
  await assert.rejects(benchmark(config,{...deps,[key]:async()=>{throw Error('fault')}}));
  assert.equal(events.at(-1),'release');
 }
});
test('single owner release, expiration and admission block',async()=>{
 const {config}=harness();
 assert.equal(leaseInput(config,'test','release',0).ConditionExpression,'qaOwner = :owner');
 assert.equal(leaseInput(config,'test','begin',42).ExpressionAttributeValues[':end'].N,'90042');
 const now=Date.now();
 const reply=await capacity({AUTO_SCALE:'1',FLEET_ID:'official',RTC_TABLE:'ledger'},async op=>{
   assert.equal(op,'DescribeFleetAttributes');return {FleetAttributes:[{FleetId:'official',CreationTime:new Date(now-1000)}]};
 },false,async()=> 'maintenance',now);
 assert.equal(reply.statusCode,503);
 assert.equal(JSON.parse(reply.body).status,'MAINTENANCE');
});
