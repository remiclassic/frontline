import {writeFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
const targets={
 "valley": [
  -214.1186361014843,
  32.126445164904,
  3.5342917352885173
 ],
 "oakheart": [
  -178.70631458703429,
  -148.96562184905633,
  3.9269908169872414
 ],
 "frost": [
  -115.14369275188074,
  207.37950773211196,
  0
 ],
 "jungle": [
  132.34502097126096,
  275.5298707028851,
  0.7853981633974483
 ],
 "dreadmarsh": [
  243.40824739076197,
  -52.152462913654745,
  1.1780972450961724
 ],
 "hollowlands": [
  -39.90926943393424,
  218.87156714079902,
  2.356194490192345
 ],
 "medcoast": [
  -145.5216029798612,
  14.328364739194512,
  4.319689898685965
 ],
 "ravenspike": [
  101.02658214513212,
  -168.4888615878299,
  3.9269908169872414
 ],
 "titans-reach": [
  -326.4734180131927,
  -50.594075575936586,
  3.141592653589793
 ]
}
export async function profileMaps({pages,open,run,save,folder,select}){
 let index=0
 for(const id of process.argv.slice(2)){
  const repeat=!!process.env.FOREST_REPEAT
  const label=id+(repeat?'-repeat':'')
  const path=folder+label+'.jsonl'
  if(existsSync(path))throw Error('Existing output '+path)
  const view=targets[id]
  if(!view)throw Error('Missing matched viewpoint for '+id)
  select(id,view,path)
  const keys=(index++%2||repeat)?'PL':'LP'
  console.log('MAP',id)
  for(const k of keys)await open(k)
  if(repeat){
   for(let i=0;i<60;i++){
    await wait(1200)
    const load=Number(execFileSync('nvidia-smi',['--query-gpu=utilization.gpu','--format=csv,noheader,nounits'],{encoding:'utf8'}).trim())
    if(load<=20){save({idle:load});break}
    if(i===59)throw Error('GPU busy')
   }
  }
  for(const k of keys)await run(k,'east','full',-1,64)
  for(const mode of ['game','flow','auditGame']){
   for(let i=0;i<(mode==='auditGame'?2:6);i++)for(const k of i%2?[...keys].reverse():keys)await run(k,'east',mode,i)
  }
  const visual=await pages.P.evaluate(()=>window.compare('east'))
  save({visual})
  console.log('pixels',id,visual.map(v=>v.diff.pixels))
  writeFileSync(folder+label+'.png',Buffer.from(await pages.P.evaluate(()=>window.sample.split(',')[1]),'base64'))
  for(const k of keys)await pages[k].close()
 }
}
