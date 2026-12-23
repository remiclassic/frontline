import {distanceLevels} from './TreeLevels'
import {botanical,plantLevels} from './Botanical'
import type {Botanical} from './BotanicalProfiles'
import {TreeCache} from './TreeCache'

// Field variants keep the same six template variants and the authored tree height.
// Detached geometry remains owned by each world and can be disposed on exit.
const habits=['mature','slender','broad','mature','dense','mature'] as const
const cache=new TreeCache((type,autumn,seed,compact)=>{
 if(type==='crownpine')throw Error('Crownpine is a settlement batch')
 const distance=distanceLevels(type,autumn,seed)
 const habit=habits[seed%habits.length]
 const near=(level:number)=>{
   const g=botanical(type,level,seed,autumn,habit,false,false,true)
   // Match the planted height and crown width at the first distance switch.
   // Leave the root pivot and the instance transform untouched.
   const b=g.boundingBox!, ref=distance[0].boundingBox!
   const width=(ref.max.x-ref.min.x+ref.max.z-ref.min.z)/(b.max.x-b.min.x+b.max.z-b.min.z)
   const k=Math.min(1.17,Math.max(.76,width))
   return g.scale(k,ref.max.y/b.max.y,k)
 }
 const close=near(1)
 return [compact?close:near(0),close,...distance]
})

export function fieldLevels(id:Botanical,seed:number,autumn:boolean,compact:boolean,authored=false){
 if(authored||id==='apple'||id==='lilac'||id==='cherry')
   return plantLevels(id,seed,autumn,compact,'mature',false,false,true)
 return cache.get(id,autumn,seed,compact)
}
