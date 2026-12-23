import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {appendFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const seconds=Number(process.argv[2]??30);
assert.ok(Number.isInteger(seconds)&&seconds>=10&&seconds<=120);
const plans=[[2,8],[4,8],[2,16],[4,16],[2,32],[3,32],[1,64],[1,100],[4,24],
  ...['capital','jungle','valley','iron','coast'].map(map=>[1,8,'versus',map,'conquest']),
  [1,8,'versus','oakheart','siege'],[1,8,'wild','valley']];
function run(size,mode,map,variant){
  return new Promise((resolve,reject)=>{
    const c=spawn(process.execPath,[fileURLToPath(new URL('./capacity.mjs',import.meta.url)),String(seconds),String(size),mode,map,variant],{
      env:{...process.env,SUSTAINED:'1',CAPACITY_REJOIN_SECONDS:'0',CAPACITY_VOICE:'off',LARGE_MATCH_CAP:'100'},windowsHide:true,timeout:(seconds+60)*1000});
    let out='',err='';
    c.stdout.on('data',b=>out+=b);c.stderr.on('data',b=>err+=b);
    c.on('error',reject);
    c.on('close',code=>{
      try{if(code!==0)throw Error(err.slice(-800)||'timeout');
        resolve(JSON.parse(out.trim().split(String.fromCharCode(10)).at(-1)));
      }catch(e){reject(e)}
    });
  });
}
// Separate Node servers and client processes, concurrent wall time. Aggregate
// peaks are conservative. Client CPU and GameLift lifecycle processes excluded.
for(const [count,size,mode='duel',map='dust',variant='tdm'] of plans){
 const rows=await Promise.allSettled(Array.from({length:count},()=>run(size,mode,map,variant)));
 const runs=rows.map(r=>r.value??{error:r.reason.message});
 const data={count,size,mode,map,variant,runs};
 if(process.argv[3])appendFileSync(process.argv[3],JSON.stringify(data)+'\n');
 console.log(count,size,map,variant,runs.map(r=>r.error??[r.activeHz,r.gaps.combat,r.skips]));
 if(rows.some(r=>r.status==='rejected'))process.exitCode=1;
}
