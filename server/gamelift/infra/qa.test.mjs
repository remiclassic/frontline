import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {template as cf} from './qa.mjs';

const props=name=>cf.Resources[name].Properties;
function evaluate(value,vars){
  const run=v=>evaluate(v,vars);
  if(!value||typeof value!=='object')return value;
  if(Array.isArray(value))return value.map(run).filter(x=>x!==undefined);
  const [[k,v]]=Object.entries(value);
  switch(k){
    case 'Fn::Equals':return run(v[0])===run(v[1]);
    case 'Fn::Not':return !run(v[0]);
    case 'Fn::Or':return v.some(run);
    case 'Fn::And':return v.every(run);
    case 'Fn::If':return run(cf.Conditions[v[0]])?run(v[1]):run(v[2]);
    case 'Ref':return vars[v];
    case 'Fn::Sub':return v.replace(/\$\{([^}]+)\}/g,(_,name)=>vars[name]);
    default:return Object.fromEntries(Object.entries(value).map(([name,item])=>[name,run(item)]));
  }
}
test('idle defaults, explicit regional gate, restricted network and cost controls',()=>{
  const vars={'AWS::Region':'us-east-1',ApprovePaidQA:cf.Parameters.ApprovePaidQA.Default};
  assert.equal(cf.Parameters.Admission.Default,'closed');
  assert.equal(cf.Parameters.ProcessCount.Default,2);
  for(const entry of [...Object.values(cf.Resources),...Object.values(cf.Outputs)]){
    const gate=cf.Conditions[entry.Condition];
    assert.equal(evaluate(gate,vars),false);
    assert.equal(evaluate(gate,{...vars,ApprovePaidQA:'yes'}),true);
    assert.equal(evaluate(gate,{ApprovePaidQA:'yes','AWS::Region':'us-west-2'}),false);
  }
  const fleet=props('Fleet');
  assert.deepEqual(fleet.Locations,[{Location:{Ref:'AWS::Region'},LocationCapacity:{DesiredEC2Instances:1,MinSize:0,MaxSize:1}}]);
  assert.equal(fleet.CertificateConfiguration.CertificateType,'GENERATED');
  assert.equal(fleet.EC2InstanceType,'c6i.large');
  assert.deepEqual(fleet.EC2InboundPermissions,[{FromPort:7400,ToPort:7407,Protocol:'TCP',IpRange:{Ref:'QaCidr'}}]);
  assert.doesNotMatch('0.0.0.0/0',new RegExp('^'+cf.Parameters.QaCidr.AllowedPattern+'$'));
  assert.deepEqual(props('Budget').NotificationsWithSubscribers.map(x=>x.Notification.Threshold),[5,25,30]);
  assert.equal(props('Budget').Budget.BudgetLimit.Amount,30);
  assert.ok(cf.Resources.Fleet.DependsOn.includes('Budget'));
});
test('all eight process counts map to unique ports and pass the same pinned build',()=>{
  assert.equal(props('Linux').OperatingSystem,'AMAZON_LINUX_2023');
  assert.ok(readFileSync(new URL('../go.mod',import.meta.url),'utf8').includes('sdk/v5 v'+props('Linux').ServerSdkVersion));
  for(let n=1;n<=8;n++){
    const servers=evaluate(props('Fleet').RuntimeConfiguration.ServerProcesses,{ProcessCount:String(n),FleetBuild:'smoke-56'});
    assert.deepEqual(servers,Array.from({length:n},(_,i)=>({LaunchPath:'/local/game/start.sh',ConcurrentExecutions:1,Parameters:(7400+i)+' smoke-56'})));
  }
  assert.deepEqual(props('Linux').Version,{Ref:'FleetBuild'});
  assert.deepEqual(props('Allocator').Environment.Variables.FLEET_BUILD,props('Linux').Version);
  assert.deepEqual(props('Matches').GameProperties,[{Key:'build',Value:props('Linux').Version},{Key:'workload',Value:'battlefield'}]);
  assert.deepEqual(props('Matches').GameSessionQueueArns,[{'Fn::GetAtt':['Queue','Arn']}]);
  const rules=JSON.parse(props('Ruleset').RuleSetBody);
  assert.equal(rules.teams.reduce((n,t)=>n+t.maxPlayers,0),8);
});
test('only the POST allocator is exposed. Role has the handler actions and no fleet controls',()=>{
  assert.equal(props('Allocator').Handler,'allocator.handler');
  assert.equal(props('Allocator').Runtime,'nodejs22.x');
  assert.doesNotMatch('*',new RegExp('^'+cf.Parameters.QaOwners.AllowedPattern+'$'));
  assert.deepEqual(props('Api').CorsConfiguration.AllowOrigins,['https://frontlineascendant.com']);
  assert.equal(props('AllocateRoute').RouteKey,'POST /allocate');
  assert.ok(props('PermitApi').SourceArn['Fn::Sub'].endsWith('/qa/POST/allocate'));
  const code=readFileSync(new URL('../allocator.mjs',import.meta.url),'utf8');
  const calls=[...new Set([...code.matchAll(/send\('([A-Za-z]+)'/g)].map(m=>'gamelift:'+m[1]))].sort();
  const allowed=props('AllocatorRole').Policies[0].PolicyDocument.Statement.flatMap(s=>s.Action).filter(a=>a.startsWith('gamelift:')).sort();
  assert.deepEqual(allowed,calls);
  assert.ok(!allowed.some(a=>/Fleet|Build|Capacity|\*/.test(a)));
});
