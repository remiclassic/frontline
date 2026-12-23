import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hostedBenchmark} from './hostedBenchmark.mjs';
const policy=()=>({fleet:'alpha',table:'control',buildId:'private-id',publicBuild:'live',qaBuild:'private',protocol:1,
  authorize:true,deadline:Date.now()+225*60000,authorizedUntil:Date.now()+240*60000,publicCap:8,
  remainingUSD:4,worstCaseUSD:3,allocatorLeaseAware:true,pendingPlacements:0,budgetApproved:true});
function fake(p){
  const writes=[];
  const deps={ledger:{send:async cmd=>{writes.push(cmd.input);return {}}},approval:async()=>p,
    exercise:async()=>{throw Error('unexpected load')},gameLift:{send:async cmd=>{
      switch(cmd.constructor.name){
        case 'DescribeFleetAttributesCommand':return {FleetAttributes:[{FleetId:'alpha',BuildId:'private-id',Status:'ACTIVE'}]};
        case 'DescribeFleetCapacityCommand':return {FleetCapacity:[{FleetId:'alpha',InstanceCounts:{MAXIMUM:1,MINIMUM:0,PENDING:0,TERMINATING:0,DESIRED:0,ACTIVE:0}}]};
        case 'DescribeRuntimeConfigurationCommand':return {RuntimeConfiguration:{ServerProcesses:[{Parameters:p.params??'7400 private qa-100'}]}};
        case 'DescribeGameSessionsCommand':throw Error('drain interrupted');
        default:throw Error('unexpected AWS operation');
      }
    }}};
  return {writes,deps};
}
test('unsafe budgets, queued placements, unprepared builds and missing approval cannot acquire the lease',async()=>{
 for(const bad of [{authorize:false},{remainingUSD:2},{pendingPlacements:1},{params:'7400 live'},{allocatorLeaseAware:false},{publicCap:16}]){
   const p={...policy(),...bad}, {writes,deps}=fake(p);
   await assert.rejects(hostedBenchmark(p,deps));assert.equal(writes.length,0);
 }
});
test('adapter only mutates the approved capacity row and unlocks on drain failure',async()=>{
 const p=policy(),{writes,deps}=fake(p);
 await assert.rejects(hostedBenchmark(p,deps),/drain interrupted/);
 assert.equal(writes.length,2);
 for(const row of writes){assert.equal(row.TableName,'control');assert.equal(row.Key.id.S,'capacity:alpha')}
 assert.equal(writes[1].ConditionExpression,'qaOwner = :owner');
});
