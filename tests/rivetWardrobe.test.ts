import {it,expect} from 'vitest'
import * as T from 'three/webgpu'
import {stitches} from '../src/core/Stitches'
import {armorDyes} from '../src/core/ArtisanLook'
import {features,type Appearance} from '../src/core/Captain'
import {RivetLook,fittedGear} from '../src/render/creatures/RivetLook'
import {SpeechTrack} from '../src/render/creatures/SpeechTrack'

const hats=['graveking','dawnwoken','royal-dawn','royal-eclipse','royal-wildwood','made-hood','made-goggles',...Object.keys(armorDyes).map(k=>'made-'+k),...stitches.filter(s=>s.style[0]).map(s=>'stitch-'+s.id)]
it.each(hats)('builds finite, drawable %s geometry',hat=>{
 const g=fittedGear(hat)!
 expect(g).toBeDefined()
 expect(g.attributes.position.count).toBeGreaterThan(0)
 expect(g.attributes.finish.count).toBe(g.attributes.position.count)
 expect(g.attributes.position.array.every(Number.isFinite)).toBe(true)
 g.dispose()
})
const keys=['coat','secondary','pattern','marking','left','right','ears','cheeks','hood','notch','scar','earring','eyewear','tuft','ornament','whiskers'] as const
for(const k of keys)it.each([...features[k]])('preserves template for '+k+' %s',value=>{
 const obj=new T.Group(),root=new T.Group(),look=new RivetLook(),mat=new T.MeshStandardMaterial()
 mat.name='Clean cheek fur'
 const g=new T.SphereGeometry(.26,16,16),mesh=new T.Mesh(g,mat)
 const original=g.attributes.position.array.slice()
 obj.add(mesh);root.add(obj)
 const style={species:'otter',coat:'natural',silk:'pine',[k]:value} as Appearance
 look.apply(obj,root,'standard',style,mat)
 root.traverse(c=>{
   if(!(c instanceof T.Mesh))return
   for(const a of Object.values(c.geometry.attributes) as T.BufferAttribute[])expect(a.array.every(Number.isFinite)).toBe(true)
 })
 let freed=0
 g.addEventListener('dispose',()=>freed++)
 mat.addEventListener('dispose',()=>freed++)
 look.dispose()
 expect(freed).toBe(0)
 expect(g.attributes.position.array).toEqual(original)
 expect(mat.vertexColors).toBe(false)
 g.dispose();mat.dispose()
})
it('accepts R07 tuple keys and restores silence',()=>{
 const track=new SpeechTrack(),c={paused:false,currentTime:.5,ended:false,currentSrc:'test',seeking:false}
 track.playCues(c,[[0,'Rest'],[1,'OH'],[1.5,'Rest']])
 expect(track.sample()?.OH).toBe(.5)
 c.currentTime=1.5
 expect(track.sample()).toEqual({})
 expect(()=>track.playCues(c,[[0,'invalid']])).toThrow()
 expect(track.sample()).toBeUndefined()
})
