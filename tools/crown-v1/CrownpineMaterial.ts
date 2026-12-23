import * as T from 'three/webgpu'
import {cameraPosition, distance, mix, normalWorld, positionWorld, smoothstep, texture, uv, vec3} from 'three/tsl'
import {LOOK,treeMat} from '../../src/render/Look'
import paint from './crownpine.png?url'

let shared:T.MeshStandardNodeMaterial|undefined
export function crownpineMaterial(){
  if(shared)return shared
  const m=shared=treeMat.clone()
  const atlas=new T.TextureLoader().load(paint)
  atlas.anisotropy=4
  const pigment=texture(atlas,uv()).rgb
  const near=smoothstep(12,43,distance(cameraPosition,positionWorld)).oneMinus()
  const wash=mix(vec3(1),pigment.sub(.69).mul(1.86).add(1).clamp(.36,1.63),near)
  const sun=smoothstep(.12,.76,normalWorld.dot(LOOK.sunDir)).mul(LOOK.sunVis)
  const tint=mix(vec3(.96,1,1.12),vec3(1.28,1.12,.91),sun)
  m.colorNode=(treeMat.colorNode as T.Node<'vec3'>).mul(wash).mul(tint)
    .mul(mix(vec3(1),vec3(1.35,1.34,1.52),smoothstep(.2,.85,normalWorld.y).oneMinus())).mul(LOOK.night.mul(.64).add(1.15))
  m.emissiveNode=null
  m.roughnessNode=mix(.86,.98,smoothstep(.49,.51,uv().y))
  return m
}
