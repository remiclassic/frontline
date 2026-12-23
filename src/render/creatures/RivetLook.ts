import * as T from 'three/webgpu'
import {GeoAcc} from '../../world/Geo'
import {appearanceOf,coats,eyes,accents,type Appearance} from '../../core/Captain'
import {adorn,faceDetail,jewelry,onSide} from './CaptainArt'
import {hood} from './Faces'
import {both,FOX} from './Fox'
import {finish} from './Finish'
import {crown} from './GraveSovereign'
import {circlet} from './Dawnwoken'
import {stitchStyle} from '../../core/Stitches'
import {artisanHelm} from './ArtisanArmor'
import {transformSince} from './Sculpt'

const band=['cap','beret','boonie','visor']
export function fittedGear(hat:string,eyewear:Appearance['eyewear']='none'){
 const a=new GeoAcc()
 if(hat==='graveking')crown(a,.284,false)
 else if(hat==='dawnwoken')circlet(a,.278)
 else if(!artisanHelm(a,.278,hat,'otter'))return
 const g=a.build().setAttribute('finish',finish(a,'hat:'+hat))
 // The native helmet patterns assume a wider skull and a much deeper occiput.
 const cut=stitchStyle(hat)?.style[0]
 if(hat==='made-goggles'){
   const p=g.getAttribute('position')
   for(let i=0;i<p.count;i++){
     const z=p.getZ(i),back=T.MathUtils.smoothstep(z,-.10,.11)
     // Raise the lens housings clear of the separate glasses, tapering
     // the displacement out along the strap so its rear fit is unchanged.
     const lift=eyewear==='none'?0:.038*(1-back)
     p.setXYZ(i,p.getX(i)*(.94-.09*back),p.getY(i)-back*.048+lift,z*(.88-.2*back))
   }
 }else if(hat==='graveking'||hat==='dawnwoken'){
   g.scale(1.025,1,1).translate(0,-.007,0)
 }else{
   const open=cut==='band'||cut==='crown'||cut==='spire'
   const p=g.getAttribute('position')
   for(let i=0;i<p.count;i++){
     const z=p.getZ(i),back=T.MathUtils.smoothstep(z,-.13,.15)
     p.setXYZ(i,p.getX(i)*(open?.86:.97),p.getY(i)-(open?.029:.014)-back*.018,z*(open?.75:.91))
   }
 }
 g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox()
 return g
}
export function wearsGoggles(hat:string,style?:Appearance){
 return (hat==='standard'||band.includes(hat))&&style?.hood!=='hood'
}

// Buffers and materials made here belong only to this rig. The GLB's maps remain shared.
export class RivetLook {
 private owned:(T.BufferGeometry|T.Material)[]=[]
 dispose(){for(const item of this.owned)item.dispose();this.owned=[]}
 apply(model:T.Group,group:T.Group,hat:string,source:Appearance|undefined,material:T.Material|T.Material[]){
   const grave=hat==='graveking',dawn=hat==='dawnwoken',rare=grave||dawn
   if(!rare&&!source)return
   const style=appearanceOf(source??{species:'otter',coat:'natural',silk:'pine'})
   const {pattern,coat,marking,ears,notch,scar}=style
   const fur=coats[coat]?.fur??0x754328
   const a=new GeoAcc()
   if(!rare){
     if(style.hood==='hood')hood(a,false,undefined,style)
     // R07's raised muzzle covers the inner rim at the native otter depth.
     // Seat the bridge forward and above the muzzle without moving the eyes.
     adorn(a,{...style,tuft:hat==='standard'?style.tuft:'none'},[59,181,-106,25,21],272,fur)
     if(style.hood!=='hood'&&style.earring!=='none'){
       for(const sign of [1,-1])if(onSide(style.earringSide,sign)){
         const start=a.vertexCount
         jewelry(a,style,136,219,-14)
         if(sign<0)transformSince(a,start,new T.Matrix4().makeScale(-1,1,1))
       }
     }
     if(style.whiskers!=='classic')both(a,()=>faceDetail(a,style,FOX))
   }
   if(a.vertexCount){
     const g=a.build().scale(.001,.001,.001).setAttribute('finish',finish(a,'head:otter'))
     this.owned.push(g)
     const piece=new T.Mesh(g,material)
     piece.castShadow=true
     group.add(piece)
   }
   model.traverse(o=>{
     if(!(o as T.Mesh).isMesh)return
     const m=o as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
     const eye=m.name.startsWith('Eye')
     if(eye){
       const iris=m.name.endsWith('L')||style.right==='match'?style.left:style.right
       const tint=grave?0xff4515:dawn?0x77efff:eyes[iris]
       if(!tint)return
       const mat=m.material=m.material.clone()
       this.owned.push(mat)
       mat.color.setHex(tint).multiplyScalar(2)
       mat.emissive.setHex(tint).multiplyScalar(rare?.7:.085)
       return
     }
     if(m.material.name!=='Clean cheek fur'&&m.material.name!=='Lid fur')return
     if(!rare&&coat==='natural'&&pattern==='plain'&&marking==='none'&&ears==='classic'&&notch==='none'&&scar==='none'&&style.cheeks==='classic'&&style.secondary==='natural')return
     const g=m.geometry=m.geometry.clone(),mat=m.material=m.material.clone()
     this.owned.push(g,mat)
     const p=g.getAttribute('position'),cols=new Float32Array(p.count*3)
     const color=new T.Color(),base=new T.Color(rare?(grave?0xffe6cc:0xacd4e7):fur)
     const accent=new T.Color(accents[style.secondary]??({...accents,chocolate:0x693725})[style.pigment])
     const strength=style.strength==='bold'?.95:style.strength==='medium'?.65:.38
     const lid=m.material.name==='Lid fur'
     for(let i=0;i<p.count;i++){
       const sx=-p.getX(i)*.365,x=Math.abs(sx),y=p.getY(i)*.365+.034,z=.006-p.getZ(i)*.365
       const ear=T.MathUtils.smoothstep(x,.074,.107)*T.MathUtils.smoothstep(y,.196,.245)
       if(!lid&&ear){
         const cut=notch!=='none'&&onSide(style.notchSide,Math.sign(sx))&&
           (Math.abs(y-.251)<.006||notch==='double'&&Math.abs(y-.235)<.005)
         const dk=ears==='short'?-.017:ears==='long'?.019:0
         p.setY(i,p.getY(i)+ear*dk/.365)
         p.setX(i,p.getX(i)+Math.sign(p.getX(i))*ear*((ears==='flared'?.012:ears==='tilted'?-.012:0)-(cut?.014:0))/.365)
       }
       const cheek=y<.168&&y>.086&&z<-.054
       if(!lid&&cheek&&style.cheeks!=='classic')p.setX(i,p.getX(i)*(style.cheeks==='fine'?.94:1.045))
       color.setRGB(1,1,1)
       if(rare||coat!=='natural'){
         color.copy(base).multiplyScalar(rare?3.6:2.65)
         if(cheek&&!rare)color.lerp(new T.Color(0xffffff),.8)
       }
       const mark=z<-.046&&(marking==='blaze'&&x<.016&&y>.145||
          marking==='patch'&&sx>.025&&y>.115&&y<.21||
          marking==='diamond'&&x+Math.abs(y-.216)<.031||
          marking==='brows'&&Math.abs(y-.21)<.009&&x>.026||
          marking==='freckles'&&cheek&&Math.sin(375*x)*Math.cos(257*y)>.58)
       const coatMark=pattern==='striped'&&Math.sin(142*z+40*y)>.55||
          pattern==='brindle'&&Math.sin(203*x+81*z+4*Math.cos(60*y))>.36||
          pattern==='mask'&&y>.138&&y<.202&&z<0||
          pattern==='spotted'&&Math.sin(134*z)*Math.cos(137*y)>.63||
          pattern==='piebald'&&x+y+.04*Math.sin(z*71)>.27
       if(!rare&&!lid&&(mark||coatMark||style.secondary!=='natural'&&cheek))color.lerp(accent,strength)
       if(!lid&&scar!=='none'&&onSide(style.scarSide,Math.sign(sx))&&z<-.055&&Math.abs(x-.063)<.04){
         const d=y+.5*(x-.06)
         if((scar!=='cheek'&&Math.abs(d-.213)<.006)||(scar!=='brow'&&Math.abs(d-.147)<.005))color.setRGB(.5,.14,.09)
       }
       color.toArray(cols,i*3)
     }
     mat.vertexColors=true
     g.setAttribute('color',new T.BufferAttribute(cols,3))
     g.computeVertexNormals()
     g.computeBoundingSphere()
   })
 }
}
