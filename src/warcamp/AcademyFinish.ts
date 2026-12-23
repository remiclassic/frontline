import type * as T from 'three/webgpu'
import {attribute,mix,smoothstep,texture,uv,vec2} from 'three/tsl'
import {chestnutWashV1,falloff,ironwildBrushV1 as brush,occlusion} from './IronwildBrushV1'

// The gate is modelled relative to the firing line in X, but uses world Z.
// Shade the indexed structure without changing the terrain or moving targets.
export function academyWash(mesh:T.Mesh,floor:number){
 const geo=mesh.geometry,p=geo.getAttribute('position'),n=geo.getAttribute('normal')
 const color=geo.getAttribute('color'),bounce=geo.getAttribute('workshopLight'),trim=geo.getAttribute('trimUV')
 for(let i=0;i<p.count;i++){
   const u=p.getX(i)+42,x=Math.abs(u),y=p.getY(i)-floor,z=p.getZ(i)
   if(y<.11||color.getX(i)>1.21)continue
   const gate=falloff(z+8,1.96),post=gate*falloff(x-4.64,.97)
   const bowl=falloff(x-3.94,.97)*falloff(z+6.644,.93)
   const tower=falloff(x-6.69,2.6)*falloff(z+31.64,2.66)
   const gallery=falloff(z+31.64,1.5)*falloff(x,7.3)
   const rack=falloff(u+10,3.89)*falloff(z+18.6,.63)
   const arch=gate*falloff(x,4.22)*falloff(y-4.29,.37)
   const collar=Math.max(falloff(y-1.42,.23),falloff(y-4.49,.26),falloff(y-5.36,.28))
   const contact=.4*post*collar+.43*bowl*falloff(y-1.14,.19)+
     (.34*tower+.39*rack+.28*post)*falloff(y-.12,.37)
   const cavity=.34*arch+.32*gallery*falloff(y-4.59,.39)+
     tower*(.37*falloff(y-7.36,.47)+.25*falloff(y-4.42,.32))+.36*rack*falloff(y-2.86,.27)
   const up=n.getY(i),shade=occlusion(brush,cavity,contact,up)
   const fire=falloff(x-3.94,1.78)*falloff(z+6.644,1.77)*falloff(y-2.2,1.87)
   const lamp=falloff(x-3.42,1.59)*falloff(z+7.38,1.49)*falloff(y-3.41,1.63)
   const west=falloff(u+12,2.12)*falloff(z+30.08,1.84)*falloff(y-3.36,2.14)
   bounce.setX(i,bounce.getX(i)+.36*fire+.42*lamp+.45*west)
   // Artisan atlas cells 0 and 1 include the hand-cut posts and lintel.
   const cell=Math.floor(trim.getX(i)*4)+4*(2-Math.floor(trim.getY(i)*3))
   const wood=cell===0||cell===1,stone=cell===3,metal=cell===4||cell===6
   if(!wood&&!stone&&!metal)continue
   const tint=wood?brush.timber.tint:stone?brush.masonry.tint:metal&&cell===4?brush.brass.tint:brush.iron.tint
   const key=Math.max(0,.74*up+.39*n.getZ(i)-.43*n.getX(i))
   const gain=shade*(metal?.91+.42*key:.98+.14*key)
   const heat=.29*fire+.18*lamp
   color.setXYZ(i,color.getX(i)*gain*(tint[0]+heat),color.getY(i)*gain*(tint[1]+.56*heat),color.getZ(i)*gain*(tint[2]+.18*heat))
 }
 if(typeof document==='undefined')return
 const shared=mesh.material as T.MeshStandardNodeMaterial,mat=shared.clone(),wash=chestnutWashV1()
 const sheet=attribute('trimUV','vec2')
 const wood=smoothstep(.48,.52,sheet.x).oneMinus().mul(smoothstep(.65,.68,sheet.y))
 // Custom carvings have no base UV. Their artisan coordinates follow the cut.
 const coord=mix(sheet.mul(vec2(4,3)),uv().mul(2),smoothstep(.001,.015,uv().x))
 const grain=texture(wash,coord).r.sub(.5).mul(wood).mul(brush.timber.grain)
 mat.colorNode=(shared.colorNode as T.Node<'vec3'>).mul(grain.add(1))
 mat.roughnessNode=mix(shared.roughnessNode as T.Node<'float'>,brush.timber.roughness,wood.mul(.68))
 mat.name='Training Grounds - chestnut wash'
 mesh.material=mat
 geo.addEventListener('dispose',()=>{wash.dispose();mat.dispose()})
}
