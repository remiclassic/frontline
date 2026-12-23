import {DoubleSide,TextureLoader,type Node} from 'three/webgpu'
import {frontFacing,texture,uv,mix,smoothstep} from 'three/tsl'
import {treeMat} from '../render/Look'
import large from './oak5-2048.webp?url'
import small from './oak5-1024.webp?url'
const library=new Map<number,typeof treeMat>()
export function branchFinish(compact=false,master=false){
 const key=Number(compact)+2*Number(master)
 const hit=library.get(key)
 if(hit)return hit
 const map=new TextureLoader().load(compact?small:large)
 map.anisotropy=compact?1:4
 const m=treeMat.clone(),paint=texture(map,uv())
 m.side=DoubleSide;m.emissiveNode=null
 const rate=uv().fwidth().mul(compact?1024:2048)
 const alpha=master&&compact?paint.a.greaterThan(.34):paint.a.greaterThan(mix(.48,.27,smoothstep(2,12,rate.x.max(rate.y))))
 // Bark occupies the last two cells. Keep both sides of the foliage.
 m.maskNode=master?alpha.and(frontFacing.or(uv().y.greaterThan(.25)).or(uv().x.lessThan(.5))):alpha
 m.colorNode=(treeMat.colorNode as Node<'vec3'>).mul(master&&compact?paint.rgb.mul(1.52):paint.rgb.pow(1.18).mul(1.73))
 m.roughnessNode=null;m.roughness=.96
 library.set(key,m)
 return m
}
