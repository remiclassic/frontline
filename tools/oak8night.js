// Review only. Keep the Stage D library independently reproducible.
import {mix,vec3} from 'three/tsl'
import {LOOK} from '../src/render/Look'
import {library as original} from './oak8d-runtime'
export {ReviewLod} from './oak8d-runtime'

export async function library(bake){
 const lib=await original(bake)
 if(!bake){
  // Both shared portrait sheets store daylight radiance. Apply one linear
  // light multiplier after texture decoding, leaving masks and fog alone.
  const light=mix(vec3(1),vec3(.08,.14,.26),LOOK.night.clamp(0,1))
  for(const mat of new Set([lib.material(2),lib.material(3),lib.material(2,true)])){
   mat.colorNode=mat.colorNode.mul(light)
  }
 }
 return lib
}
