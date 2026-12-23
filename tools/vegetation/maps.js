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
import {treeSpecies} from '../../src/world/TreeLevels'
import {CAMP_MAP} from '../../src/warcamp/Settlement'
import {FROSTFALL} from '../../src/world/Frostfall'
import {writeFileSync} from 'node:fs'
const rows=[]
GeoAcc.geometryEnabled=false
for(const def of [CAMP_MAP,...Object.values(MAPS),FROSTFALL,BIG_VALLEY,EMBER_PASS,SHATTERPEAKS]){
 setActiveMap(def)
 const terrain=new Terrain();terrain.generate()
 const world=new WorldBuilder(new Scene(),terrain,new ColliderWorld(),new NavGrid(),def.terrain.seed*7+1260)
 world.build()
 const counts=Object.entries(world.inst).filter(([k])=>treeSpecies.includes(k)||k==='crownpine').map(([k,v])=>k+' × '+v.length/9)
 rows.push([def.id,def.biome,def.season||'map',counts.join(', ')||'—'])
 console.log(def.id)
 writeFileSync('output/vegetation/maps.json',JSON.stringify(rows,null,1))
}
