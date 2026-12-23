import {readFileSync,writeFileSync} from 'node:fs'
const dir='docs/maple-night/'
const {results}=JSON.parse(readFileSync(dir+'clearance.json'))
const {mat:m}=JSON.parse(readFileSync(dir+'probes.json'))[94]
const {x,z,r,play}=results[94]
const [px,y,pz]=play.example.at
const buf=readFileSync('docs/maple-refined/play.bin')
const segments=[]
for(let i=0;i<1755;i++){
 const tri=[0,1,2].map(k=>{
  const o=8+16*buf.readUInt16LE(8+16*buf.readUInt32LE()+6*i+2*k)
  return [0,1,2].map(j=>m[12+j]+[0,1,2].reduce((s,a)=>s+m[a*4+j]*buf.readInt16LE(o+2*a)/2850,0))
 })
 for(let h=1.05;h<1.351;h+=.015){
  const line=[]
  tri.forEach(([u,v,w],j)=>{
   const [a,b,c]=tri[(j+1)%3]
   if((v>y+h)===(b>y+h))return
   const t=(y+h-v)/(b-v)
   line.push([(u+t*(a-u)-x).toFixed(3),(w+t*(c-w)-z).toFixed(3)])
  })
  if(line.length===2)segments.push('M'+line[0]+'L'+line[1])
 }
}
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 4.5 4"><rect x="-2" y="-2" width="4.5" height="4" fill="#251e26"/><path d="'+segments.join('')+'" fill="none" stroke="#ff9939" stroke-width=".014"/><circle r="'+r+'" stroke="#abe6ff" fill="#abe6ff30" stroke-width=".023"/><circle cx="'+(px-x)+'" cy="'+(pz-z)+'" r=".34" stroke="white" stroke-width=".018" fill="#ffffff22"/><path d="M-1.65 1.65h1" stroke="#fff" stroke-width=".023"/><text x="-1.65" y="1.54" font-family="sans-serif" font-size=".14" fill="white">1 m</text></svg>'

const out='docs/warcamp-trees/'
const points=JSON.parse(readFileSync(out+'strides.json'))[94].map(path=>path.at(-1))
const stops=points.map(([u,_,v])=>'<circle cx="'+(u-x)+'" cy="'+(v-z)+'" r=".034" fill="#c6ec81"/>').join('')
writeFileSync(out+'gate.svg',svg.replace('-2 -2 4.5 4','-3.5 -3.5 7 7').replace('</svg>',stops+'</svg>'))
