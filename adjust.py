exec(open('warm.py').read().split("edit(c+'Rivet'")[0])
edit(c+'RivetLook',"import {artisanHelm}", """import {stitchStyle} from '../../core/Stitches'
import {artisanHelm}""")
edit(c+'RivetLook',' return g.scale(1.06,1,1.04)',""" // The native helmet patterns assume a wider skull and a much deeper occiput.
 const cut=stitchStyle(hat)?.style[0]
 if(hat==='made-goggles'){
   const p=g.getAttribute('position')
   for(let i=0;i<p.count;i++){
     const z=p.getZ(i),back=T.MathUtils.smoothstep(z,-.10,.11)
     p.setXYZ(i,p.getX(i)*(.94-.09*back),p.getY(i)-back*.048,z*(.88-.2*back))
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
 return g""")
p=Path('gallery.py');s=p.read_text().replace('r.root.updateMatrixWorld(true)','r.root.updateMatrixWorld(true);g.views.batch?.sync()').replace("name=f'{label}","name=f'fit-{label}")
s=s.replace("r.force.lids=lid","r.force.lids=lid\n      if(clip&&r.rivet.speech)r.rivet.speech.stop()")
Path('fitted.py').write_text(s)
for name in ('verify','bots','finalflows','probe'):
 p=Path(name+'.py')
 s=p.read_text().replace('52731','52736').replace('length===5','length===7').replace('rigs.slice(0,5)','rigs.slice(0,7)').replace('5 hats mounted, 2 special fallback','7 hats mounted including 2 rare')
 p.write_text(s)
