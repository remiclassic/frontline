import {test} from 'node:test';
import assert from 'node:assert/strict';
import {template as t} from './launch.mjs';
import {template as qa} from './qa.mjs';
test('launch stages RTC before fleet, restricts config and capacity writes, and schedules idle checks',()=>{
 const r=t.Resources,props=key=>r[key].Properties;
 for(const resource of Object.values(r))assert.equal(resource.Condition,'Paid');
 assert.ok(r.Fleet.DependsOn.includes('RtcStage'));
 assert.equal(props('RtcStage').StageName,'$default');
 assert.equal(props('RtcRoute').RouteKey,'POST /v1/rtc');
 assert.equal(props('RtcFunction').Handler,'rtcUsage.handler');
 assert.equal(props('Allocator').ReservedConcurrentExecutions,undefined);
 assert.equal(props('Stage').DefaultRouteSettings.ThrottlingRateLimit,4);
 assert.equal(props('RtcTable').BillingMode,'PAY_PER_REQUEST');
 assert.equal(props('RtcTable').KeySchema[0].AttributeName,'id');
 const allow=props('FleetRole').Policies[0].PolicyDocument.Statement;
 assert.equal(allow.length,1);
 assert.equal(allow[0].Action,'ssm:GetParameter');
 assert.ok(allow[0].Resource['Fn::Sub'].endsWith(':parameter/frontline/live/config'));
 for(const entry of props('Fleet').RuntimeConfiguration.ServerProcesses){
   const launch=entry['Fn::If']?.[1]??entry;
   assert.ok(launch.Parameters['Fn::Sub'].endsWith(' '+t.Outputs.RtcOrigin.Value['Fn::Sub']+' ${FleetRole.Arn}'));
 }
 assert.equal(props('CapacityTick').ScheduleExpression,'rate(2 minutes)');
 assert.equal(props('Allocator').Environment.Variables.AUTO_SCALE,'1');
 const resize=props('AllocatorRole').Policies[0].PolicyDocument.Statement.find(a=>a.Action==='gamelift:UpdateFleetCapacity');
 assert.deepEqual(resize.Resource,{'Fn::GetAtt':['Fleet','FleetArn']});
 assert.equal(qa.Resources.Allocator.Properties.Environment.Variables.AUTO_SCALE,undefined);
});
test('public release defaults closed, retains QA isolation and caps compute',()=>{
 assert.equal(t.Parameters.ApprovePaidLaunch.Default,'no');
 assert.equal(t.Parameters.Audience.Default,'testers');
 assert.equal(t.Parameters.Admission.Default,'closed');
 assert.equal(t.Conditions.Paid['Fn::And'][0]['Fn::Equals'][0].Ref,'ApprovePaidLaunch');
 assert.equal(t.Resources.Fleet.Properties.Locations[0].LocationCapacity.MaxSize,1);
 assert.equal(t.Resources.Fleet.Properties.EC2InboundPermissions[0].Protocol,'TCP');
 assert.deepEqual(t.Resources.Allocator.Properties.Environment.Variables.QA_OWNERS['Fn::If'],['PublicAudience','*',{Ref:'QaOwners'}]);
 assert.equal(qa.Parameters.ApprovePaidQA.Default,'no');
 assert.equal(qa.Resources.Fleet.Properties.EC2InboundPermissions[0].IpRange.Ref,'QaCidr');
});
