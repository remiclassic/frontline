import {vec3,uv} from 'three/tsl'
import {LOOK} from '../src/render/Look'

// Reuse the approved pigment, leaf mask and vertex AO. A cool diffuse
// fill restores the lit planes without lifting every shadow to one value.
export function nightMaple(lib,touch=false){
 const night=LOOK.night.clamp(0,1)
 const near=lib.material(0,touch)
 const bark=uv().y.lessThan(.25).and(uv().x.greaterThan(.5))
 const fill=bark.select(vec3(.056,.093,.146),vec3(.029,.058,.084))
 near.emissiveNode=near.colorNode.mul(fill).mul(night)
 for(const m of new Set([lib.material(2,touch),lib.material(3,touch)])){
  m.colorNode=m.colorNode.mul(vec3(1).add(night.mul(vec3(.28,.32,.26))))
 }
}
