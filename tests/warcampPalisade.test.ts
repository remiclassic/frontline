import {test,expect} from 'vitest'
import {sampleBay} from '../src/warcamp/PalisadeStudy'
import {Surface} from '../src/warcamp/TimberFinish'

test('three metre samples share sockets and cut directly into all four trunks',()=>{
 const counts=new Set<number>()
 for(const variant of [0,1,2] as const){
  const c=sampleBay(variant),g=c.a.build()
  c.finish.apply(g,c.uv,'C',true)
  g.computeBoundingBox()
  expect(g.boundingBox!.min.x).toBeCloseTo(-1.5)
  expect(g.boundingBox!.max.x).toBeCloseTo(1.5)
  expect(g.attributes.uv.array.every(v=>v>=0&&v<=1)).toBe(true)
  const tips=new Set<string>(),logs=new Set<string>()
  for(let i=0;i<c.a.vertexCount;i++){
   const p=c.a.pos.slice(i*3,i*3+3)
   // Only the two grain-bearing surfaces own the shoulder ring. A dark
   // check painted across the split can also sit above the upper rail.
   if(p[1]>3.9&&c.uv[2*i+1]>.125)(c.finish.kinds[i]===Surface.Axe?tips:logs).add(p.join('/'))
  }
  expect(logs.size).toBe(40)
  expect([...logs].every(p=>tips.has(p))).toBe(true)
  counts.add(c.a.vertexCount)
  g.dispose()
 }
 expect(counts.size).toBe(3)
})

test('eight deterministic log profiles carry matching grain over each cut at both distances',()=>{
 const heights=new Set<number>()
 for(const seed of [183,254]){
  const profiles:number[][]=[]
  for(const near of [true,false]){
   const c=sampleBay(0,near,seed),g=c.a.build()
   c.finish.apply(g,c.uv,'C',near)
   const rings=new Map<string,string>(),shared=new Set<string>(),tops=[0,0,0,0]
   const {position:p,uv}=g.attributes
   for(let i=0;i<p.count;i++){
    if(p.getY(i)<3.9||uv.getY(i)<=.125)continue
    const point=[p.getX(i),p.getY(i),p.getZ(i)].join('/')
    const grain=[uv.getX(i),uv.getY(i)].join('/')
    if(c.finish.kinds[i]===Surface.Axe){
     const index=Math.floor((p.getX(i)+1.5)/.75)
     tops[index]=Math.max(tops[index],p.getY(i))
     if(rings.has(point)){
      expect(grain).toBe(rings.get(point))
      shared.add(point)
     }
    }else rings.set(point,grain)
   }
   expect(shared.size).toBe(40)
   profiles.push(tops)
   g.dispose()
  }
  expect(profiles[0]).toEqual(profiles[1])
  profiles[0].forEach(h=>heights.add(h))
 }
 expect(heights.size).toBe(8)
})
