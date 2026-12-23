import {build} from 'vite'
const bundle=await build({logLevel:'error',build:{write:false,copyPublicDir:false}})
const chunks=[bundle].flat().flatMap(b=>b.output).filter(c=>c.type==='chunk')
const leaks=chunks.filter(c=>/Bracket colony|study\/|woodStudy|heroMesh|heartwood.{1,12}bracken/.test(c.code))
console.log(chunks.length,'production chunks',leaks.map(c=>c.fileName))
for(const c of leaks)console.log(c.code.match(/.{0,32}(?:Bracket colony|study\/|woodStudy|heroMesh|heartwood.{1,12}bracken).{0,32}/)?.[0])
if(leaks.length)process.exitCode=1
