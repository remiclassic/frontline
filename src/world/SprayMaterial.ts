import * as T from 'three/webgpu'
import {bool,mix,normalWorld,smoothstep,texture,uv,vec2,vec3} from 'three/tsl'
import {treeMat,LOOK} from '../render/Look'
import sheet from './crown-sprays.png?url'
import painted from './crown-sprays-v4.webp?url'
import bark from './crownpine.png?url'

const materials=new Map<boolean,T.MeshStandardNodeMaterial>()
export function sprayMaterial(rich=false){
 const cached=materials.get(rich)
 if(cached)return cached
 const m=treeMat.clone()
 materials.set(rich,m)
 const loader=new T.TextureLoader()
 const leaves=loader.load(rich?painted:sheet),wood=loader.load(bark)
 leaves.anisotropy=4
 const coord=uv().sub(vec2(2,0))
 const leaf=texture(leaves,coord)
 const card=uv().x.greaterThan(1.5)
 // Lower the cutoff for minified sprays as their narrowest tips blend into gaps.
 const footprint=coord.fwidth().mul(vec2(1024,512))
 const threshold=mix(.48,.24,smoothstep(1,9,footprint.x.max(footprint.y)))
 m.maskNode=card.select(leaf.a.greaterThan(threshold),bool(true))
 const pigment=card.select(leaf.rgb.sub(.68).mul(1.26).add(1),texture(wood,uv()).rgb.sub(.69).mul(.85).add(1))
 const sun=normalWorld.dot(LOOK.sunDir)
 const through=sun.negate().max(0).mul(.16).mul(LOOK.sunVis)
 const warm=mix(vec3(.98,1,.99),vec3(1.17,1.09,.96),smoothstep(.06,.87,sun).mul(LOOK.sunVis))
 m.colorNode=(treeMat.colorNode as T.Node<'vec3'>).mul(pigment.clamp(.47,1.41)).mul(warm.add(through)).mul(LOOK.night.mul(1.13).add(1.19))
 if(rich){
   const raised=smoothstep(.22,.88,normalWorld.y)
   const tip=smoothstep(.46,.96,coord.x.mul(4).fract())
   const sunSide=smoothstep(-.22,.71,sun).mul(LOOK.sunVis)
   const skylight=raised.mul(.51).add(sunSide.mul(.49))
   const wash=mix(vec3(.76,.92,1.16),vec3(1.1,1.06,.97),skylight)
   const glint=tip.mul(skylight).mul(.36).add(through.mul(.46))
   const barkWash=texture(wood,uv()).rgb.sub(.67).mul(1.68).add(1).clamp(.53,1.54)
   const ink=card.select(leaf.rgb.sub(.66).mul(1.55).add(1).clamp(.56,1.48)
     .mul(wash.add(vec3(1,.68,.24).mul(glint))),barkWash)
   m.colorNode=(treeMat.colorNode as T.Node<'vec3'>).mul(ink).mul(LOOK.night.mul(1.32).add(1.18))
 }
 m.emissiveNode=null
 m.roughness=.97
 m.roughnessNode=null
 return m
}
