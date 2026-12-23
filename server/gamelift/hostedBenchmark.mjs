// Only callable by the administration process. No game message, scheduler
// event or public API route can start a maintenance lease.
import {benchmark} from './maintenance.mjs';
import {UpdateItemCommand} from '@aws-sdk/client-dynamodb';
import {DescribeFleetAttributesCommand,DescribeFleetCapacityCommand,DescribeGameSessionsCommand,DescribeRuntimeConfigurationCommand} from '@aws-sdk/client-gamelift';

const reads={DescribeFleetCapacity:DescribeFleetCapacityCommand,DescribeGameSessions:DescribeGameSessionsCommand};
export async function hostedBenchmark(config,{gameLift,ledger,approval,exercise,signal}){
  if(!config?.authorize||typeof approval!=='function'||typeof exercise!=='function'||
     !config.buildId||!config.qaBuild||!config.publicBuild||config.publicBuild===config.qaBuild)
    throw Error('Missing isolated build or operator controls');
  const {fleet,table,buildId,qaBuild}=config;
  const inspect=async abortSignal=>{
    const ok=await approval(abortSignal);
    if(ok?.fleet!==fleet||ok.table!==table||ok.buildId!==buildId||ok.publicBuild!==config.publicBuild||
       ok.allocatorLeaseAware!==true||ok.pendingPlacements!==0||ok.budgetApproved!==true||
       !Number.isFinite(ok.remainingUSD)||!Number.isFinite(ok.worstCaseUSD)||
       ok.remainingUSD>85||ok.worstCaseUSD<=0||ok.worstCaseUSD>ok.remainingUSD)
      throw Error('Operator approval, placement or budget check failed');
    const opts={abortSignal};
    const [a,c,r]=await Promise.all([
      gameLift.send(new DescribeFleetAttributesCommand({FleetIds:[fleet]}),opts),
      gameLift.send(new DescribeFleetCapacityCommand({FleetIds:[fleet]}),opts),
      gameLift.send(new DescribeRuntimeConfigurationCommand({FleetId:fleet}),opts)
    ]);
    const attr=a.FleetAttributes?.[0],row=c.FleetCapacity?.[0],counts=row?.InstanceCounts;
    const procs=r.RuntimeConfiguration?.ServerProcesses;
    if(attr?.FleetId!==fleet||attr.BuildId!==buildId||attr.Status!=='ACTIVE'||row?.FleetId!==fleet||
       counts?.MAXIMUM!==1||counts.MINIMUM!==0||!Array.isArray(procs)||!procs.length||
       !procs.every(p=>p.Parameters?.trim().split(/\s+/).slice(-2).join(' ')===qaBuild+' qa-100'))
      throw Error('Fleet is not configured for isolated benchmarks');
    return {...ok,isolatedBuild:true,maxSeats:100,singleInstance:true};
  };
  const send=(op,input)=>{
    if(!Object.hasOwn(reads,op))throw Error('Unexpected maintenance operation');
    return gameLift.send(new reads[op](input),{abortSignal:signal});
  };
  const update=input=>ledger.send(new UpdateItemCommand(input),{abortSignal:AbortSignal.timeout(10000)});
  const runTier=async stage=>{
    // Exercise owns its seats, teardown and metering. Never close public seats.
    const report=await exercise({...stage,fleet,qaBuild});
    if(report?.fleet!==fleet||report.build!==qaBuild||report.released!==true||
       !Number.isFinite(report.bytes)||report.bytes<0||!Number.isFinite(report.estimatedUSD)||report.estimatedUSD<0||
       report.rendered+report.simulated!==stage.players||
       ![report.rendered,report.simulated].every(n=>Number.isInteger(n)&&n>=0)||
       !Number.isFinite(report.hz)||report.hz<=0||!Number.isFinite(report.tickP99Ms)||report.tickP99Ms<0)
      throw Error('Incomplete benchmark evidence');
    return report;
  };
  return benchmark(config,{inspect,send,update,runTier,signal});
}
