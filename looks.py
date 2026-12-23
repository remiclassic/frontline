exec(open('warm.py').read().split("edit(c+'Rivet'")[0])
p=Path('src/render/creatures/RivetLook.ts')
p.write_text(Path('appearance.txt').read_text())
edit(c+'Faces','function hood(', 'export function hood(')
edit(c+'CharacterRig','import {Rivet,stockFace}', 'import {Rivet}')
edit(c+'CharacterRig',"""!variant && stockFace(s.captain) &&
      ['standard','cap','boonie','beret','visor'].includes(hat) &&""","""!variant &&""")
edit(c+'CharacterRig','[0] as THREE.Mesh,hat)','[0] as THREE.Mesh,hat,s.captain)')
edit(c+'Rivet','import {defaults,type Appearance}',"""import {RivetLook,fittedGear,wearsGoggles} from './RivetLook'
import {defaults,type Appearance}""")
edit(c+'Rivet',' private disposed=false',' private look=new RivetLook()\n private customGear?:T.BufferGeometry\n private disposed=false')
edit(c+'Rivet','private cloth:T.Mesh,hat:string)','private cloth:T.Mesh,hat:string,style?:Appearance)')
edit(c+'Rivet',"""     for(const k of hat==='standard'?[hat]:['lower',hat]){
       const piece=new T.Mesh(gear(k),head.material)""","""     this.look.apply(model,group,hat,stockFace(style)?undefined:style,head.material)
     const pieces:T.BufferGeometry[]=[]
     if(wearsGoggles(hat,style))pieces.push(gear(hat==='standard'?'standard':'lower'))
     if(['cap','boonie','beret','visor'].includes(hat))pieces.push(gear(hat))
     else if(hat!=='standard'){
       this.customGear=fittedGear(hat)
       if(!this.customGear)throw Error('Unrecognized headgear')
       pieces.push(this.customGear)
     }
     for(const geometry of pieces){
       const piece=new T.Mesh(geometry,head.material)""")
edit(c+'Rivet','   this.model?.removeFromParent()',"""   this.model?.removeFromParent()
   this.look.dispose()
   this.customGear?.dispose()""")
edit(c+'Rivet',"'gender','face'","'silk','gender','face'")
edit('warcamp/VoiceChat','    this.indicate(m.id,m.channel);',"""    // Silence packets keep the playout buffer fed but do not represent speech.
    let energy=0
    for(const v of samples)energy+=v*v
    if(energy/samples.length>0.000025)this.indicate(m.id,m.channel);""")
