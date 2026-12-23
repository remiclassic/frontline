import fs from 'node:fs'
const dir='output/ironwild-final/'
const logs=fs.readFileSync(dir+'activity.log','utf8').trim().split(/\r?\n/).map(line=>({t:Number(line.split(' ')[0]),items:[...line.matchAll(/pid_(\d+)_luid_(\w+?)_phys_\d+_eng_\d+_engtype_(\w+)=([.\d]+)/g)].map(([,p,l,e,v])=>({pid:+p,l,e,v:+v}))}))
const q=(a,p)=>+a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]?.toFixed(2)
const stats=a=>[.5,.95,.99,1].map(p=>q(a,p))
const results=[]
const audit=[],runs=new Map()
for(const file of fs.readdirSync(dir).filter(n=>/^(desktop|mobile).*json$/.test(n))){
 const d=JSON.parse(fs.readFileSync(dir+file))
 for(const b of d.blocks){
  const idx=logs.findIndex(o=>o.t>=b.start),end=logs.findIndex(o=>o.t>=b.end)
  const samples=logs.slice(idx,end+1)
  const adapter=samples.flatMap(o=>o.items).filter(i=>i.pid===d.pid&&i.e==='3D').sort((a,b)=>b.v-a.v)[0]?.l
  const other=samples.flatMap(o=>o.items.filter(i=>i.l===adapter&&i.pid!==d.pid&&!(i.pid===4&&i.e==='Copy')))
  b.other=[...new Set(other.map(o=>o.pid))]
  b.peak=Math.max(0,...other.map(o=>o.v))
  b.clean=!!adapter&&idx>0&&end>=idx&&logs.slice(idx,end+1).every((s,i)=>s.t-logs[i+idx-1].t<900)&&!other.length
  audit.push({file,view:b.key,start:b.start,end:b.end,pid:d.pid,adapter,samples:samples.length,otherProcesses:b.other,peak:b.peak,accepted:b.clean})
  console.log(file,b.key,b.clean?'OK':('reject '+b.other+' '+b.peak),stats(b.frames.map(f=>f[0])))
 }
 const group=file.replace(/-retry\d*\.json$/,'.json')
 runs.set(group,[...(runs.get(group)??[]),...d.blocks])
}
for(const [file,all] of runs){
 for(const key of ['gate','east','overview']){
  const blocks=all.filter(b=>b.key===key&&b.clean).sort((a,b)=>a.start-b.start).slice(0,2),a=blocks.flatMap(b=>b.frames)
  if(!a.length)continue
  results.push({file,key,n:a.length,ms:stats(a.map(f=>f[0])),cpu:stats(a.map(f=>f[1])),render:stats(a.map(f=>f[4])),gpu:stats(blocks.flatMap(b=>b.gpu)),over16:a.filter(f=>f[0]>1000/60).length})
 }
}
fs.writeFileSync(dir+'results.json',JSON.stringify(results,null,2))
fs.writeFileSync(dir+'audit.json',JSON.stringify(audit,null,2))


