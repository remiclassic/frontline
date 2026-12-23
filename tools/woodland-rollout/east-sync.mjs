import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {setTimeout as wait} from 'node:timers/promises'
import {writeFileSync} from 'node:fs'

export async function profile({keys,run,pages,save,file}){
 const monitor=spawn('nvidia-smi',['--query-gpu=utilization.gpu,clocks.gr,power.draw,temperature.gpu','--format=csv,noheader,nounits','-lms','100'],{windowsHide:true})
 const telemetry=[]
 createInterface({input:monitor.stdout}).on('line',line=>{
  const [load,clock,power,temp]=line.split(',').map(Number)
  if(Number.isFinite(load))telemetry.push({t:Date.now(),load,clock,power,temp})
 })
 const started=Date.now()
 try{
  for(const k of keys)await run(k,'east','full',-1,64)
  const replication=file.endsWith('tailorB.jsonl')
  for(const [mode,rounds] of replication?[['game',6]]:[['game',8],['plain',4],['flow',4]]){
   for(const key of keys)await pages[key].evaluate(b=>window.plain=b,mode==='plain')
   for(let i=0;i<rounds;i++){
    // Both scenes idle. Require five consecutive light-load samples.
    const start=Date.now()
    do {
     await wait(250)
     if(Date.now()-start>12000)break
    }while(Date.now()-start<1250||telemetry.length<5||telemetry.slice(-5).some(x=>x.load>20))
    const idle=telemetry.slice(-5)
    if(idle.length!==5)throw Error('No NVIDIA telemetry')
    const order=i%2?[...keys].reverse().join(''):keys
    const block=(mode==='game'?0:mode==='plain'?100:200)+i*2
    const valid=idle.every(x=>x.load<=20)
    save({block,idle,valid,order,phase:mode})
    console.log('gate',block,valid,idle.map(x=>x.load))
    if(!valid){
     if(replication&&Date.now()-started>90000)break
     if(Date.now()-started<180000)i--
     continue
    }
    for(const key of order)await run(key,'east','game',-1,32)
    for(const [j,k] of [...order,...[...order].reverse()].entries()){
     await run(k,'east',mode==='flow'?'flow':'game',block+Math.floor(j/2))
    }
   }
  }
  const visual=await pages.P.evaluate(()=>window.compare('east'))
  save({visual})
  console.log('visual',visual.filter(v=>v.identical).length)
 }finally{
  monitor.kill()
  writeFileSync(file+'.gpu.json',JSON.stringify(telemetry))
 }
}
