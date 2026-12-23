$ErrorActionPreference='Stop'
$path=Join-Path $env:LOCALAPPDATA 'FrontlineRTC-staging57.dpapi'
$secure=ConvertTo-SecureString ([IO.File]::ReadAllText($path))
$keys=(ConvertFrom-SecureString -SecureString $secure -AsPlainText)|ConvertFrom-Json
try {
 foreach($name in @('CF_SFU_ID','CF_SFU_SECRET','CF_TURN_ID','CF_TURN_SECRET')){
  [Environment]::SetEnvironmentVariable($name,$keys.$name,'Process')
 }
 $env:BIND_HOST='127.0.0.1'
 $env:CF_REALTIME_STAGE='1'
 node --input-type=module -e "import {realtime} from './server/live/cloudflare.mjs';await realtime(process.env,async(...args)=>{const r=await fetch(...args);console.log(args[0].includes('/turn/')?'TURN':'SFU',r.status);return r}).probe();console.log('Both APIs ready')"
 if($LASTEXITCODE){throw 'Provider check failed'}
}finally{
 foreach($name in @('CF_SFU_ID','CF_SFU_SECRET','CF_TURN_ID','CF_TURN_SECRET','BIND_HOST','CF_REALTIME_STAGE')){
  [Environment]::SetEnvironmentVariable($name,$null,'Process')
 }
}
