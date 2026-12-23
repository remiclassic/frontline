import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const dir='output/ironwild-final/'
const until=Date.now()+3600000
const report=()=>execFileSync(process.execPath,['tools/ironwild-report.mjs'])
const check=()=>{
 const asset='tmp/ironwild-rc-build/assets/Warcamp-Dv8HwVCw.js'
 if(createHash('sha256').update(fs.readFileSync(asset)).digest('hex')!=='bf34ae362c886350c7d6de6c1d87213ba240215a923bfd5980bb944533c4f342')throw Error('Staged bundle has changed')
}
const plan=['desktop-build','mobile-build','desktop-build-trace','mobile-trace','desktop']
console.log('Deadline',new Date(until).toISOString())
report()
for(const name of plan){
 for(let attempt=1;attempt<=5&&Date.now()<until;attempt++){
  check()
  const audit=JSON.parse(fs.readFileSync(dir+'audit.json'))
  const have=audit.filter(b=>b.accepted&&b.file.replace(/-retry\d+\.json$/,'.json')===name+'.json')
  const queue=['gate','east','overview','overview','east','gate']
  for(const b of have){
   const i=queue.indexOf(b.view)
   if(i>=0)queue.splice(i,1)
  }
  if(!queue.length)break
  let label=name,i=0
  while(fs.existsSync(dir+label+'.json'))label=name+'-retry'+(++i)
  console.log(new Date().toISOString(),label,queue)
  try{
   execFileSync(process.execPath,['tools/ironwild-final.mjs',label,...queue],{stdio:'inherit',env:{...process.env,IRONWILD_UNTIL:String(until)}})
  }finally{report()}
 }
}
console.log('End',new Date().toISOString())

