import {it,expect,vi} from 'vitest'
import type {BufferGeometry} from 'three/webgpu'

async function build(search:string){
  vi.resetModules()
  vi.stubGlobal('location',{search})
  const {treeSpecies,treeLevels}=await import('../src/world/TreeLevels')
  const {plantLevels}=await import('../src/world/Botanical')
  const {botanicalIds}=await import('../src/world/BotanicalProfiles')
  const {woodland,portraitSuffix}=await import('../src/world/WoodlandBark')
  const models=new Map<string,BufferGeometry[]>()
  for(const compact of [false,true]){
    for(const type of treeSpecies)models.set('field/'+type+'/'+compact,treeLevels(type,true,66,compact))
    for(const type of botanicalIds)models.set('botanical/'+type+'/'+compact,plantLevels(type,67,true,compact))
    models.set('v7/oak/'+compact,plantLevels('oak',66,false,compact,'mature',false,'7'))
    models.set('v4/crownpine/'+compact,treeLevels('crownpine',false,66,compact))
  }
  return {woodland,portraitSuffix,models}
}

it('changes only wood pigments across five bands, including compact aliases and seasonal trees',async()=>{
 try{
  const before=await build('?bark=legacy')
  const after=await build('')
  expect(before.woodland).toBe(false)
  expect(after.woodland).toBe(true)
  expect(before.portraitSuffix).toBe('.webp')
  expect(after.portraitSuffix).toBe('-woodland.webp')
  for(const [name,levels] of before.models){
   const upgraded=after.models.get(name)!
   expect(new Set(upgraded).size,name).toBe(new Set(levels).size)
   levels.forEach((g,band)=>{
    const h=upgraded[band],msg=name+' band '+band
    expect(Object.keys(h.attributes),msg).toEqual(Object.keys(g.attributes))
    for(const [key,attr] of Object.entries(g.attributes)){
      const a=attr.array,b=h.attributes[key].array
      expect(b.byteLength,msg).toBe(a.byteLength)
      if(key!=='color')expect(a.every((v,i)=>v===b[i]),msg+' '+key).toBe(true)
    }
    if(g.index)expect(g.index.array.every((v,i)=>v===h.index!.array[i]),msg).toBe(true)
    const {color,uv}=g.attributes,c=h.attributes.color
    const changed=(i:number)=>color.getX(i)!==c.getX(i)||color.getY(i)!==c.getY(i)||color.getZ(i)!==c.getZ(i)
    expect(c.array.every(Number.isFinite),msg).toBe(true)
    const excluded=name.includes('/cactus/')||name.startsWith('v7/')&&band>=2
    expect(color.array.some((v,i)=>v!==c.array[i]),msg).toBe(!excluded)
    for(let i=0;i<c.count;i++)if(changed(i)){
      if(uv){
        const u=uv.getX(i),v=uv.getY(i)
        const pine=/\/(pine|crownpine|larch|snowpine|fir|cedar)\//.test(name)
        const valid=pine?u<=1&&v>=.5:name.startsWith('v7/')?u>=.5&&v<=.25:v>=.5&&v<=.75&&u>=.5
        if(!valid)throw Error(msg+' modified nonwood UV '+u+','+v)
      }else if(band===4&&!name.includes('/dead/')&&i>=18)throw Error(msg+' changed skyline canopy')
    }
   })
  }
 }finally{vi.unstubAllGlobals();vi.resetModules()}
},60000)

it('preserves static street trees, scenic palms and pines, Pilgrim branches and snow caps',async()=>{
 async function sample(search:string){
  vi.resetModules()
  vi.stubGlobal('location',{search})
  const {GeoAcc}=await import('../src/world/Geo')
  const {blossomTree}=await import('../src/world/Orchard')
  const {winterElm}=await import('../src/world/FrostfallStreetArt')
  const {scenicTrees}=await import('../src/world/ScenicTrees')
  const {pilgrimTree}=await import('../src/world/PilgrimTree')
  const batch=new GeoAcc()
  const ranges=[0]
  for(const kind of ['apple','cherry','lilac'] as const){
   blossomTree(batch,10,3,1,1,.2,kind);ranges.push(batch.col.length)
  }
  winterElm(batch,12,4,1,.3);ranges.push(batch.col.length)
  for(const kind of ['palm','snowpine'] as const){
   scenicTrees(kind)(batch,20,1,4,7,1,0);ranges.push(batch.col.length)
  }
  pilgrimTree(batch,6,3,4);ranges.push(batch.col.length)
  return {batch,ranges}
 }
 try{
  const a=await sample('?bark=legacy'),b=await sample('?bark=woodland')
  expect(a.ranges).toEqual(b.ranges)
  for(const attr of ['pos','nor'] as const)expect(a.batch[attr].every((v,i)=>v===b.batch[attr][i])).toBe(true)
  for(let i=1;i<a.ranges.length;i++){
    const start=a.ranges[i-1],end=a.ranges[i]
    const changed=a.batch.col.slice(start,end).filter((v,j)=>v!==b.batch.col[start+j]).length
    expect(changed,'static tree '+i).toBeGreaterThan(0)
    expect(b.batch.col.slice(start,end).every(Number.isFinite)).toBe(true)
  }
 }finally{vi.unstubAllGlobals();vi.resetModules()}
},60000)

