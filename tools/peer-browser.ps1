param([switch]$Fallback)
# Explicit staging-only smoke. Keep provider credentials in this process tree.
$ErrorActionPreference='Stop'
$path=Join-Path $env:LOCALAPPDATA 'FrontlineRTC-staging57.dpapi'
$secure=ConvertTo-SecureString ([IO.File]::ReadAllText($path))
$keys=(ConvertFrom-SecureString -SecureString $secure -AsPlainText)|ConvertFrom-Json
try {
  foreach($name in @('CF_TURN_ID','CF_TURN_SECRET')){
    [Environment]::SetEnvironmentVariable($name,$keys.$name,'Process')
  }
  $env:BIND_HOST='127.0.0.1'
  $env:CF_REALTIME_STAGE='1'
  if($Fallback){node tools/peer-browser.mjs --fallback}
  else {node tools/peer-browser.mjs --relay}
  if($LASTEXITCODE){throw 'TURN smoke failed'}
}finally{
  foreach($name in @('CF_TURN_ID','CF_TURN_SECRET','BIND_HOST','CF_REALTIME_STAGE')){
    [Environment]::SetEnvironmentVariable($name,$null,'Process')
  }
}


