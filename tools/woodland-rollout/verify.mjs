import {readFileSync} from 'node:fs'
const root='tmp/forest-live/biomes/'
for(const path of JSON.parse(readFileSync(root+'files.json'))){
 const res=await fetch('https://frontlineascendant.com/'+path+(path==='play.html'?'?camp&v=bf26713905dd':''))
 const bytes=Buffer.from(await res.arrayBuffer())
 const same=bytes.equals(readFileSync(root+path))
 console.log(path.slice(0,22),res.status,bytes.length,same)
 if(!same)throw Error('Unexpected public file '+path)
}
