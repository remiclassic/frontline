import type {GeoAcc} from './Geo'
import {enabledPlants,type Botanical} from './BotanicalProfiles'

// Static districts have no cutout UVs. Forward only opted-in plantings to
// their owning world's instancer. Miniatures and detached batches stay intact.
type Sink=(id:Botanical,x:number,y:number,z:number,s:number,yaw:number)=>void
const sinks=new WeakMap<GeoAcc,{send:Sink,plants:ReadonlySet<Botanical>}>()
export function plantSink(batch:GeoAcc,send:Sink,plants:ReadonlySet<Botanical>=enabledPlants){sinks.set(batch,{send,plants})}
export function stamp(batch:GeoAcc,id:Botanical,x:number,y:number,z:number,s:number,yaw:number){
 const sink=sinks.get(batch)
 if(!sink?.plants.has(id))return false
 sink.send(id,x,y,z,s,yaw)
 return true
}
export function scenicFir(batch:GeoAcc,x:number,y:number,z:number,height:number){
 return stamp(batch,'fir',x,y-height*.5,z,height/11.2,x*.42+z*.15)
}
