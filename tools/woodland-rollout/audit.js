import {BIG_VALLEY} from '../../src/world/BigValley'
import {EMBER_PASS,SHATTERPEAKS} from '../../src/world/MountainMaps'
import {Scene} from 'three/webgpu'
import {Terrain} from '../../src/world/Terrain'
import {ColliderWorld} from '../../src/world/Colliders'
import {NavGrid} from '../../src/world/NavGrid'
import {WorldBuilder} from '../../src/world/WorldBuilder'
import {setActiveMap} from '../../src/world/Layout'
import {MAPS} from '../../src/world/maps'
import {GeoAcc} from '../../src/world/Geo'
import {FROSTFALL} from '../../src/world/Frostfall'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {CAMP_MAP} from '../../src/warcamp/Settlement'
import {WATER_Y,trenchDist,roadDist,siteDist} from '../../src/world/Layout'
import {planFloor} from '../../src/world/BiomeFloor'
const report=[]
for(const def of [CAMP_MAP,...Object.values(MAPS),FROSTFALL,BIG_VALLEY,EMBER_PASS,SHATTERPEAKS]){
 setActiveMap(def)
 const t=new Terrain();t.generate()
 const col=new ColliderWorld(),nav=new NavGrid()
 const w=new WorldBuilder(new Scene(),t,col,nav,def.terrain.seed*7+1260)
 GeoAcc.geometryEnabled=false
 try{w.build()}finally{GeoAcc.geometryEnabled=true}
 const before=nav.blocked.slice(),n=col.count
 const original=t.colors.slice()
 const row={id:def.id,biome:def.biome}
 for(const compact of [false,true]){
  t.colors.set(original)
  const inst={...w.inst}
  const start=performance.now()
  const {zone,canopy,batches,soil}=planFloor(def,t,inst,nav,w.paths,trenchDist,WATER_Y,compact)
  const ms=performance.now()-start
  const counts={}
  for(const [id,data] of batches){
   counts[id]=data.length/9
   assert.ok(data.every(Number.isFinite))
   for(let i=0;i<data.length;i+=9){
    const x=data[i],z=data[i+2]
    assert.ok(t.heightAt(x,z)>(['ebbgate','ledger'].includes(def.id)?Math.max(3.8,WATER_Y):WATER_Y)+.45)
    assert.ok(!nav.isBlocked(x,z)&&t.isWild(x,z)&&trenchDist(x,z)>5&&roadDist(x,z)>6.5&&siteDist(x,z)>8)
    assert.ok(!w.paths.some(([a,b,r,s])=>Math.abs(x-a)<r+.7&&Math.abs(z-b)<s+.7))
   }
  }
  for(const [key,ids] of [['rock',['ledge','tor']],['stump',['heartwood']],['log',['windfall']]]){
   assert.equal((w.inst[key]?.length||0)-(inst[key]?.length||0),9*ids.reduce((n,id)=>n+(counts[id]||0),0))
  }
  assert.deepEqual(before,nav.blocked);assert.equal(col.count,n)
  row.zone=zone;row.cells=canopy;row[compact?'low':'high']={counts,soil,ms}
 }
 report.push(row)
 console.log(row.id,row.zone,row.cells,Object.values(row.high.counts).reduce((a,b)=>a+b,0))
 writeFileSync('output/woodland-rollout/routes.json',JSON.stringify(report,null,2))
}