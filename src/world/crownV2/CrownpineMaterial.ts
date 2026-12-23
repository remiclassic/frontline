import * as T from 'three/webgpu'
import {cameraPosition, distance, mix, normalWorld, positionWorld, smoothstep, texture, uv, vec3} from 'three/tsl'
import {LOOK,treeMat} from '../../render/Look'
import paint from './crownpine.png?url'

let shared:T.MeshStandardNodeMaterial|undefined
export function crownpineMaterial(){
  if(shared)return shared
  const m=shared=treeMat.clone()
  const atlas=new T.TextureLoader().load(paint)
  atlas.anisotropy=4
  const pigment=texture(atlas,uv()).rgb
  const near=smoothstep(12,43,distance(cameraPosition,positionWorld)).oneMinus()
  const wash=mix(vec3(1),pigment.sub(.69).mul(mix(.78,1.23,smoothstep(.49,.51,uv().y))).add(1).clamp(.36,1.63),near)
  const sun=smoothstep(.12,.76,normalWorld.dot(LOOK.sunDir)).mul(LOOK.sunVis)
  const tint=mix(vec3(1.02,1,.99),vec3(1.12,1.055,.96),sun)
  const leaf=smoothstep(.49,.51,uv().y).oneMinus()
  // Let grazing light warm the outer shoots without lighting the shaded bark.
  const through=normalWorld.dot(LOOK.sunDir).negate().max(0).mul(LOOK.sunVis)
  const growth=smoothstep(.16,.48,uv().y).mul(leaf)
  const light=mix(vec3(1),vec3(1.3,1.04,1.13).add(through.mul(.14)),growth)
  m.colorNode=(treeMat.colorNode as T.Node<'vec3'>).mul(wash).mul(tint).mul(light)
    .mul(mix(vec3(1),vec3(1.32,1.37,1.19),smoothstep(.2,.85,normalWorld.y).oneMinus())).mul(LOOK.night.mul(1.19).add(1.15))
  m.emissiveNode=null
  m.roughnessNode=mix(.97,.96,smoothstep(.49,.51,uv().y))
  return m
}

