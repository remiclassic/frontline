import {uv,texture} from 'three/tsl'
import {DoubleSide,TextureLoader} from 'three/webgpu'
import {treeMat} from '../src/render/Look'
import sheet from '../src/world/oak8-2048.webp?url'
export function masterPaint(){
 const mat=treeMat.clone(),atlas=new TextureLoader().load(sheet)
 const pigment=texture(atlas,uv())
 mat.side=DoubleSide;mat.emissiveNode=null;mat.roughness=.96;mat.roughnessNode=null
 mat.maskNode=pigment.a.greaterThan(.46)
 mat.colorNode=treeMat.colorNode.mul(pigment.rgb.pow(1.18).mul(1.73))
 return mat
}
