// Emits CloudFormation JSON to stdout. No AWS clients, credentials or deploy actions.
import {pathToFileURL} from 'node:url';
const ref=Ref=>({Ref}),attr=(id,key)=>({'Fn::GetAtt':[id,key]}),sub=value=>({'Fn::Sub':value});
const eq=(a,b)=>({'Fn::Equals':[a,b]}),when=(cond,a,b=ref('AWS::NoValue'))=>({'Fn::If':[cond,a,b]});
const enabled=eq(ref('ApprovePaidQA'),'yes');
const paid=(Type,Properties,extra={})=>({Type,Condition:'Paid',Properties,...extra});
const text=(AllowedPattern,opts={})=>({Type:'String',AllowedPattern,...opts});
const role=(Service,Statement)=>paid('AWS::IAM::Role',{
  AssumeRolePolicyDocument:{Version:'2012-10-17',Statement:[
    {Effect:'Allow',Principal:{Service},Action:'sts:AssumeRole'}]},
  Policies:[{PolicyName:'QaAccess',PolicyDocument:{Version:'2012-10-17',Statement}}]
});
const allow=(Action,Resource,extra={})=>({Effect:'Allow',Action,Resource,...extra});
const build=ref('FleetBuild');
const processAt=i=>({LaunchPath:'/local/game/start.sh',ConcurrentExecutions:1,
  Parameters:sub(String(7400+i)+' ${FleetBuild}')});
function atLeast(n){
  const below=Array.from({length:n-1},(_,j)=>eq(ref('ProcessCount'),String(j+1)));
  return {'Fn::Not':[below.length===1?below[0]:{'Fn::Or':below}]};
}
const alertEmail=ref('AlertEmail');
const alarm=(Namespace,MetricName,Name,Value,Statistic,ComparisonOperator,Threshold,periods=1)=>
  paid('AWS::CloudWatch::Alarm',{Namespace,MetricName,Dimensions:[{Name,Value}],Statistic,Period:60,
    EvaluationPeriods:periods,ComparisonOperator,Threshold,TreatMissingData:'notBreaching',
    AlarmActions:[ref('Alerts')],OKActions:[ref('Alerts')]});
const fleetDimension=ref('Fleet');
const accept=ref('Admission');
const gameActions=['SearchGameSessions','CreateGameSession','DescribeGameSessions','DescribePlayerSessions',
  'CreatePlayerSession','StartMatchmaking','DescribeMatchmaking','StopMatchmaking'].map(s=>'gamelift:'+s);
const rules={name:'FrontlineQA',ruleLanguageVersion:'1.0',
  teams:['red','blue'].map(name=>({name,minPlayers:1,maxPlayers:4})),
  rules:[{name:'EqualSizes',type:'comparison',measurements:['count(teams[red].players)'],
    referenceValue:'count(teams[blue].players)',operation:'='}]};
const key=text('[a-zA-Z0-9_./-]{1,256}\\.zip');
export const template={
  AWSTemplateFormatVersion:'2010-09-09',
  Description:'Frontline private QA in us-east-1. Paid resources require explicit approval. Cost alerts are advisory.',
  Parameters:{
    ApprovePaidQA:{Type:'String',Default:'no',AllowedValues:['no','yes']},
    Admission:{Type:'String',Default:'closed',AllowedValues:['closed','open']},
    ProcessCount:{Type:'Number',Default:2,AllowedValues:[1,2,3,4,5,6,7,8]},
    FleetBuild:text('[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}'),
    ArtifactBucket:text('[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]'),
    ServerZip:key,AllocatorZip:key,
    PublicKey:text('[a-zA-Z0-9._-]{20,2048}',{NoEcho:true,Description:'Supabase publishable or anon key only'}),
    QaOwners:text('[a-f0-9-]{36}(,[a-f0-9-]{36}){0,31}',{NoEcho:true}),
    AlertEmail:text('[^@\\s]+@[^@\\s]+\\.[^@\\s]+'),
    QaCidr:text('([0-9]{1,3}\\.){3}[0-9]{1,3}/(2[4-9]|3[0-2])',{Description:'Restricted QA IPv4 network, prefer /32'})},
  Rules:{SeparateArchives:{Assertions:[{Assert:{'Fn::Not':[eq(ref('ServerZip'),ref('AllocatorZip'))]},
    AssertDescription:'Linux and Lambda archives must be distinct.'}]}},
  Conditions:{
    Paid:{'Fn::And':[enabled,eq(ref('AWS::Region'),'us-east-1')]},
    ...Object.fromEntries(Array.from({length:7},(_,i)=>['AtLeast'+(i+2),atLeast(i+2)]))},
  Resources:{
    Budget:paid('AWS::Budgets::Budget',{
      Budget:{BudgetType:'COST',TimeUnit:'MONTHLY',BudgetLimit:{Amount:30,Unit:'USD'},
        CostTypes:{UseBlended:false,UseAmortized:false,IncludeCredit:false,IncludeRefund:false}},
      NotificationsWithSubscribers:[5,25,30].map(Threshold=>({
        Notification:{NotificationType:'ACTUAL',Threshold,ThresholdType:'ABSOLUTE_VALUE',ComparisonOperator:'GREATER_THAN'},
        Subscribers:[{SubscriptionType:'EMAIL',Address:alertEmail}]}))}),
    Alerts:paid('AWS::SNS::Topic',{Subscription:[{Protocol:'email',Endpoint:alertEmail}]}),
    AlertPolicy:paid('AWS::SNS::TopicPolicy',{Topics:[ref('Alerts')],PolicyDocument:{
      Version:'2012-10-17',Statement:[allow('sns:Publish',ref('Alerts'),{
        Principal:{Service:'cloudwatch.amazonaws.com'},
        Condition:{StringEquals:{'aws:SourceAccount':ref('AWS::AccountId')},
          ArnLike:{'aws:SourceArn':sub('arn:${AWS::Partition}:cloudwatch:${AWS::Region}:${AWS::AccountId}:alarm:*')}}})]}}),
    BuildReader:role('gamelift.amazonaws.com',[
      allow(['s3:GetObject','s3:GetObjectVersion'],sub('arn:${AWS::Partition}:s3:::${ArtifactBucket}/${ServerZip}'))]),
    Linux:paid('AWS::GameLift::Build',{Name:sub('frontline-${FleetBuild}'),Version:build,
      OperatingSystem:'AMAZON_LINUX_2023',ServerSdkVersion:'5.6.1',
      StorageLocation:{Bucket:ref('ArtifactBucket'),Key:ref('ServerZip'),RoleArn:attr('BuildReader','Arn')}}),
    Fleet:paid('AWS::GameLift::Fleet',{
      Name:sub('frontline-qa-${FleetBuild}'),BuildId:ref('Linux'),ComputeType:'EC2',FleetType:'ON_DEMAND',
      EC2InstanceType:'c6i.large',CertificateConfiguration:{CertificateType:'GENERATED'},
      EC2InboundPermissions:[{FromPort:7400,ToPort:7407,IpRange:ref('QaCidr'),Protocol:'TCP'}],
      ApplyCapacity:'ON_CREATE_AND_UPDATE',
      Locations:[{Location:ref('AWS::Region'),LocationCapacity:{DesiredEC2Instances:1,MinSize:0,MaxSize:1}}],
      NewGameSessionProtectionPolicy:'NoProtection',
      RuntimeConfiguration:{MaxConcurrentGameSessionActivations:1,GameSessionActivationTimeoutSeconds:120,
        ServerProcesses:[processAt(0),...Array.from({length:7},(_,i)=>when('AtLeast'+(i+2),processAt(i+1)))]}
    },{DependsOn:['Budget','Alerts']}),
    Queue:paid('AWS::GameLift::GameSessionQueue',{Name:sub('fa-queue-${FleetBuild}'),TimeoutInSeconds:90,
      Destinations:[{DestinationArn:attr('Fleet','FleetArn')}]}),
    Ruleset:paid('AWS::GameLift::MatchmakingRuleSet',{Name:sub('fa-rules-${FleetBuild}'),RuleSetBody:JSON.stringify(rules)}),
    Matches:paid('AWS::GameLift::MatchmakingConfiguration',{
      Name:sub('fa-match-${FleetBuild}'),RuleSetName:ref('Ruleset'),FlexMatchMode:'WITH_QUEUE',
      AcceptanceRequired:false,BackfillMode:'MANUAL',RequestTimeoutSeconds:150,
      GameProperties:[{Key:'build',Value:build},{Key:'workload',Value:'battlefield'}],
      GameSessionQueueArns:[attr('Queue','Arn')]}),
    AllocatorRole:role('lambda.amazonaws.com',[
      allow(gameActions,'*',{Condition:{StringEquals:{'aws:RequestedRegion':ref('AWS::Region')}}}),
      allow(['logs:CreateLogStream','logs:PutLogEvents'],attr('Logs','Arn'))]),
    Logs:paid('AWS::Logs::LogGroup',{LogGroupName:sub('/aws/lambda/fa-qa-${AWS::StackName}'),RetentionInDays:7}),
    Allocator:paid('AWS::Lambda::Function',{
      Handler:'allocator.handler',Runtime:'nodejs22.x',Role:attr('AllocatorRole','Arn'),Timeout:24,MemorySize:256,
      Code:{S3Bucket:ref('ArtifactBucket'),S3Key:ref('AllocatorZip')},
      LoggingConfig:{LogGroup:ref('Logs')},ReservedConcurrentExecutions:4,
      Environment:{Variables:{FLEET_ID:fleetDimension,FLEET_BUILD:build,ADMISSION:accept,
        MATCH_CONFIG:ref('Matches'),PUBLIC_KEY:ref('PublicKey'),QA_OWNERS:ref('QaOwners')}}}),
    Api:paid('AWS::ApiGatewayV2::Api',{ProtocolType:'HTTP',CorsConfiguration:{
      AllowOrigins:['https://frontlineascendant.com'],AllowHeaders:['authorization','content-type'],AllowMethods:['POST']}}),
    Proxy:paid('AWS::ApiGatewayV2::Integration',{ApiId:ref('Api'),IntegrationType:'AWS_PROXY',
      IntegrationUri:attr('Allocator','Arn'),PayloadFormatVersion:'2.0',TimeoutInMillis:25000}),
    AllocateRoute:paid('AWS::ApiGatewayV2::Route',{ApiId:ref('Api'),RouteKey:'POST /allocate',Target:sub('integrations/${Proxy}')}),
    PermitApi:paid('AWS::Lambda::Permission',{FunctionName:ref('Allocator'),Action:'lambda:InvokeFunction',
      Principal:'apigateway.amazonaws.com',
      SourceArn:sub('arn:${AWS::Partition}:execute-api:${AWS::Region}:${AWS::AccountId}:${Api}/qa/POST/allocate')}),
    Stage:paid('AWS::ApiGatewayV2::Stage',{ApiId:ref('Api'),StageName:'qa',AutoDeploy:true,
      DefaultRouteSettings:{ThrottlingBurstLimit:8,ThrottlingRateLimit:4}},{DependsOn:['AllocateRoute','PermitApi']}),
    Errors:alarm('AWS/Lambda','Errors','FunctionName',ref('Allocator'),'Sum','GreaterThanOrEqualToThreshold',1),
    Throttle:alarm('AWS/Lambda','Throttles','FunctionName',ref('Allocator'),'Sum','GreaterThanOrEqualToThreshold',1),
    ApiErrors:alarm('AWS/ApiGateway','5xx','ApiId',ref('Api'),'Sum','GreaterThanOrEqualToThreshold',1),
    Processes:alarm('AWS/GameLift','ActiveServerProcesses','FleetId',fleetDimension,'Minimum','LessThanThreshold',1,3),
    Capacity:alarm('AWS/GameLift','ActiveInstances','FleetId',fleetDimension,'Maximum','GreaterThanThreshold',1)},
  Outputs:{
    AllocatorUrl:{Condition:'Paid',Value:sub('https://${Api}.execute-api.${AWS::Region}.${AWS::URLSuffix}/qa/allocate')},
    FleetId:{Condition:'Paid',Value:fleetDimension},MatchConfig:{Condition:'Paid',Value:ref('Matches')}}
};
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  process.stdout.write(JSON.stringify(template,null,2)+'\n');
