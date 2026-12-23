import {sprayMaterial} from './SprayMaterial'
import {crownpineMaterial as v2} from './crownV2/CrownpineMaterial'
import {useCrownV4} from './CrownGrowth'
import {useCrownV2} from './Crownpine'

import {treeMat} from '../render/Look'

let distant:typeof treeMat|undefined
export function crownpineMaterial(level=0,rich=useCrownV4){
  if(useCrownV2)return v2()
  if(level<3)return sprayMaterial(rich)
  // The two skyline meshes have no cutouts. Skip the atlas and discard path.
  if(!distant){
    distant=treeMat.clone()
    distant.emissiveNode=null
    distant.positionNode=null
  }
  return distant
}
