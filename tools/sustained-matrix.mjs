// Offline-only workload. No remote host, paid provider, public lobby or auth.
// Default prints the plan. Use --run to actually start the hours-long matrix.
import assert from 'node:assert/strict';
import {mkdirSync,appendFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline';
const root=fileURLToPath(new URL('../',import.meta.url));
const flags=process.argv.slice(2);
for(const flag of flags)assert.ok(['--run','--reconnect','--conquest'].includes(flag)||/^--seats=\d+(,\d+)*$/.test(flag)||
  /^--voice=(off|legacy|mock-sfu|all)$/.test(flag),'Unknown option');
const voice=flags.find(x=>x.startsWith('--voice='))?.slice(8)??'off';
assert.ok(voice==='off'||!flags.includes('--reconnect'),'Separate voice comparisons from forced reconnect checks');
const variants=voice==='all'?['off','legacy','mock-sfu']:[voice];
const requested=flags.find(x=>x.startsWith('--seats='))?.slice(8).split(',').map(Number);
const minutes=new Map([[2,10],[4,15],[8,30],[16,30],[32,30],[64,30],[100,60]]);
const plan=(requested??[...minutes.keys()]).flatMap(size=>{
  assert.ok(minutes.has(size),'Unknown seat count');
  const conquest=flags.includes('--conquest')&&size<=8;
  return variants.map(variant=>({size,voice:variant,seconds:60*minutes.get(size),mode:conquest?'versus':'duel',map:conquest?'valley':'dust',
    disconnectEverySec:flags.includes('--reconnect')?120:0}));
});
console.table(plan);
if(!flags.includes('--run'))process.exit(0);
const folder=fileURLToPath(new URL('../tmp/bench-'+Date.now()+'/',import.meta.url));
mkdirSync(folder,{recursive:true});
console.log('Local results',folder);
for(const item of plan){
  const {size,seconds,mode,map,disconnectEverySec}=item;
  const record=data=>appendFileSync(folder+size+(item.voice==='off'?'':'-'+item.voice)+'.jsonl',JSON.stringify(data)+'\n');
  record({...item,started:new Date()});
  const child=spawn(process.execPath,['server/live/capacity.mjs',seconds,size,mode,map],{
    cwd:root,windowsHide:true,stdio:['ignore','pipe','inherit'],
    env:{...process.env,LARGE_MATCH_CAP:'100',SUSTAINED:'1',CAPACITY_VOICE:item.voice,CAPACITY_REJOIN_SECONDS:String(disconnectEverySec)}
  });
  const exit=once(child,'close');
  const stop=()=>child.kill();
  process.once('SIGINT',stop);process.once('SIGTERM',stop);
  let final;
  try{
    for await(const line of createInterface({input:child.stdout})){
      const result=JSON.parse(line);
      if(result.window)final=result;
      record(result);console.log(size,line);
    }
    const [code]=await exit;
    assert.equal(code,0);
    assert.ok(final?.window.elapsedSec>=seconds-.01,'Incomplete run');
    assert.equal(final.seatsPerMatch,size);
    if(disconnectEverySec)assert.ok(final.recoveries>0);
    record({completed:new Date()});
  }finally{
    if(child.exitCode===null)stop();
    process.off('SIGINT',stop);process.off('SIGTERM',stop);
  }
}
