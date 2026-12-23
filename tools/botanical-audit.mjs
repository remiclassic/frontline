import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage()
 await p.goto('http://127.0.0.1:5792/tools/crown.html')
 await p.waitForFunction(()=>window.draw)
 const result=await p.evaluate(async()=>{
 const {treeSpecies,treeLevels}=await import('/src/world/TreeLevels')
 const {MAPS}=await import('/src/world/maps/index')
 const {CAMP_MAP}=await import('/src/warcamp/Settlement')
 const {blossomTree}=await import('/src/world/Orchard')
 const {GeoAcc}=await import('/src/world/Geo')
 const stats=g=>[(g.index?.count??g.attributes.position.count)/3,Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,g.index?.array.byteLength??0),+g.boundingBox.max.y.toFixed(2)]
 const species={}
 for(const id of [...treeSpecies,'crownpine'])species[id]=[false,true].map(f=>treeLevels(id,f,66).map(stats))
 for(const id of ['lilac','apple','cherry']){
 const a=new GeoAcc();blossomTree(a,0,0,0,1,0,id);const g=a.build();g.computeBoundingBox();species[id]=[[stats(g)]]
 }
 const maps=Object.values({...MAPS,warcamp:CAMP_MAP}).map(m=>[m.id,m.biome,m.vegetation.treeA,m.vegetation.treeB,m.season??(['oakheart','reactor'].includes(m.id)?'Autumn':'base'),m.weather.precip])
 return {species,maps}
 })
 const dir='docs/ironwild-botanical/'
 writeFileSync(dir+'inventory.json',JSON.stringify(result,null,2))
 writeFileSync(dir+'inventory.md',['# Original library at seed 66','','Counts run from LOD0 to LOD4. Orchard trees are static. The JSON also records attribute and index bytes and top height.','','| ID | Base triangles | Autumn triangles |','|---|---|---|',...Object.entries(result.species).map(([k,v])=>[k,...v.map(a=>a.map(t=>t[0]).join(' / '))].join(' | ')),'','## Registered maps and camp','','The two slots are biome inputs, before local promotions and authored placements.','','| ID | Biome | A | B | Season | Precipitation |','|---|---|---|---|---|---|',...result.maps.map(a=>a.join(' | '))].join('\n'))
}finally{await b.close()}
