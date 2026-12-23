import {execFileSync} from 'node:child_process'
import {statSync} from 'node:fs'
const decode=path=>execFileSync('ffmpeg',['-loglevel','error','-i',path,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','-'],{maxBuffer:40*1024*1024})
for(const dir of ['public/ironwood/v8n1','public/wisteria/v1','docs/maple-refined','src/world']){
 for(const stem of dir==='src/world'?['oak7-2048','oak7-1024']:['forest','far']){
  const path=dir+'/'+stem
  const old=decode(path+'.webp'),next=decode(path+'-woodland.webp')
  let diff=0,peak=0,holes=0
  for(let i=3;i<old.length;i+=4){
   if(old[i]!==next[i]){diff++;peak=Math.max(peak,Math.abs(old[i]-next[i]))}
   if((old[i]>99)!==(next[i]>99))holes++
  }
  console.log(path,statSync(path+'-woodland.webp').size-statSync(path+'.webp').size,diff,peak,holes)
  if(old.length!==next.length||diff)process.exitCode=1
 }
}
