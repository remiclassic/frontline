param([switch]$Benchmark)
# Explicit staging-only smoke. Keep provider credentials in this process tree.
$ErrorActionPreference='Stop'
if($Benchmark){
  foreach($mode in @('silent','legacy')){
    node tools/sfu-browser.mjs $mode
    if($LASTEXITCODE){throw 'Local benchmark failed'}
  }
}
$path=Join-Path $env:LOCALAPPDATA 'FrontlineRTC-staging57.dpapi'
$secure=ConvertTo-SecureString ([IO.File]::ReadAllText($path))
$keys=(ConvertFrom-SecureString -SecureString $secure -AsPlainText)|ConvertFrom-Json
try {
  foreach($name in @('CF_SFU_ID','CF_SFU_SECRET')){
    [Environment]::SetEnvironmentVariable($name,$keys.$name,'Process')
  }
  $env:BIND_HOST='127.0.0.1'
  $env:CF_REALTIME_STAGE='1'
  if($Benchmark){node tools/sfu-browser.mjs sfu}else{node tools/sfu-browser.mjs}
  if($LASTEXITCODE){throw 'SFU smoke failed'}
}finally{
  foreach($name in @('CF_SFU_ID','CF_SFU_SECRET','BIND_HOST','CF_REALTIME_STAGE')){
    [Environment]::SetEnvironmentVariable($name,$null,'Process')
  }
}
