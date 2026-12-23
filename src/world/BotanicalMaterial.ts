import {FrontSide,DoubleSide,TextureLoader,type MeshStandardNodeMaterial,type Node} from 'three/webgpu'
import {uv,texture,mix,vec3,smoothstep,normalWorld,positionLocal,fract,sin} from 'three/tsl'
import {LOOK,treeMat} from '../render/Look'
import {crownpineMaterial} from './CrownpineMaterial'
import crownFull from './oak-crowns-2048.webp?url'
import crownSmall from './oak-crowns-1024.webp?url'
import oakFull from './oak-v2-1024.webp?url'
import oakSmall from './oak-v2-512.webp?url'
import {oakFinish} from './OakFinish'
import {type OakVersion,oakVersion,isNeedle,type Botanical} from './BotanicalProfiles'
import full from './botanical-1024.webp?url'
import small from './botanical-512.webp?url'

const library=new Map<string,MeshStandardNodeMaterial>()
const sheets=new Map<string,ReturnType<TextureLoader['load']>>()
export function botanicalMaterial(id:Botanical,level=0,compact=false,version:OakVersion=oakVersion){
 // Headless map builds inspect geometry and collision without loading images.
 if(typeof document==='undefined')return treeMat
 if(typeof version==='string'&&id==='oak')return oakFinish(level,compact,version==='v3'?undefined:version)
 const oak=version&&id==='oak'
 if(isNeedle(id))return crownpineMaterial(level,true)
 const still=level>=2
 const distant=level>=3
 const baked=oak&&distant
 const sheet=Number(baked)+'/'+Number(oak)+'/'+Number(compact)
 const key=sheet+'/'+Number(distant)+'/'+Number(compact)+'/'+Number(still)
 const cached=library.get(key)
 if(cached)return cached
 const map=sheets.get(sheet)??new TextureLoader().load(baked?(compact?crownSmall:crownFull):oak?(compact?oakSmall:oakFull):compact?small:full)
 sheets.set(sheet,map)
 map.anisotropy=compact?1:4
 const m=treeMat.clone()
 m.side=oak&&!baked?FrontSide:DoubleSide
 const coord=uv().fract()
 const pigment=texture(map,coord)
 const rate=uv().fwidth().mul(compact?512:1024)
 m.maskNode=pigment.a.greaterThan(mix(.48,.21,smoothstep(1,9,rate.x.max(rate.y))))
 const wash=pigment.r.sub(.65).mul(1.36).add(1).clamp(.44,1.46)
 const sun=normalWorld.dot(LOOK.sunDir).max(0).mul(LOOK.sunVis)
 const rim=mix(vec3(.94,.99,1.05),vec3(1.16,1.09,.95),sun)
 const base=treeMat.colorNode as Node<'vec3'>
 m.colorNode=baked?base.mul(pigment.rgb.pow(1.85)).mul(1.25):oak?base.mul(pigment.rgb.mul(1.68)).mul(rim):distant?base.mul(1.1):base.mul(wash).mul(rim).mul(1.15)
 const cascade=coord.x.greaterThan(.5).and(coord.x.lessThan(.75)).and(coord.y.greaterThan(.25)).and(coord.y.lessThan(.5))
 m.emissiveNode=still||oak?null:cascade.select(vec3(.046,.006,.064).mul(pigment.r),vec3(0))
 if(still)m.positionNode=null
 else if(!compact&&!oak){
   const fall=fract(LOOK.breeze.mul(.09).add(positionLocal.x.mul(.09)))
   const drift=vec3(sin(fall.mul(9)).mul(.52),fall.mul(-3),fall.mul(.71)).mul(LOOK.windOn)
   m.positionNode=(treeMat.positionNode as Node<'vec3'>).add(uv().x.greaterThan(1).select(drift,vec3(0)))
 }
 m.roughnessNode=null;m.roughness=.96
 library.set(key,m)
 return m
}

