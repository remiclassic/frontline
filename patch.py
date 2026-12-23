from pathlib import Path
def edit(file,a,b):
 p=Path('src/'+file+'.ts')
 s=p.read_text('utf8');assert a in s,a;p.write_text(s.replace(a,b,1),'utf8')
c='render/creatures/'
edit(c+'Faces','function goggles(', 'export function goggles(')
s=Path('../FrontlineR07/preview.js').read_text().split('export async')[0].split('\n',1)[1].replace('./src/render/creatures/','./').replace('./src/core/','../../core/')
s=s.replace('const cache=',"""import {SpeechTrack,shapes} from './SpeechTrack'
const cache=""").replace('new Map(),get=(k,f)','new Map<string,T.BufferGeometry>(),get=(k:string,f:()=>T.BufferGeometry)').replace('return cache.get(k)','return cache.get(k)!').replace('gear(hat)','gear(hat:string)').replace('kit=helmet=>','kit=(helmet:string)=>')
s+=Path('../FrontlineR07/surface.js').read_text().split('const neckCache')[1].split('export function covers')[0].replace('=new WeakMap()','const neckCache=new WeakMap<T.BufferGeometry,T.BufferGeometry>()').replace('fitNeck(r)','fitNeck(cloth:T.Mesh)').replace('cloth=r.spine.children[0],','').replace('neckCache.get(src)','neckCache.get(src)!')
Path('src/'+c+'Rivet.ts').write_text(s,'utf8')
r=c+'CharacterRig'
edit(r,'import ', """import {Rivet} from './Rivet'
import """)
edit(r,'  private lids:', '  readonly rivet?:Rivet;\n  private lids:')
edit(r,"    if(character==='fox'&&!variant){","""    const hat=wardrobe?.helmet??'standard'
    if(character==='otter' && s.cls==='engineer' && !variant && !s.captain &&
      ['standard','cap','boonie','beret','visor'].includes(hat) &&
      !(import.meta.env.DEV && typeof location!=='undefined' && new URLSearchParams(location.search).has('r07native')) && typeof document!=='undefined'){
      this.rivet=new Rivet(this.head,this.expression,this.lids,this.ears,this.spine.children[0] as THREE.Mesh,hat)
    }
    if(character==='fox'&&!variant){""")
edit(r,'  disposeCape(){','  disposeCape(){\n    this.rivet?.dispose()')
edit(r,'    this.lod = level;', '    this.lod = level;\n    this.rivet?.detail(!level)')
edit(r,'    // ---- ears:',"""    this.rivet?.update(s.state==='dead')
    // ---- ears:""")
edit('render/ActorBatch','if (!m.isMesh ||','if (m.userData.rivetPart || !m.isMesh ||')
edit('warcamp/CampActor','this.head.morphTargetInfluences![0]=Math.max(pose.jaw,jaw)',"""this.rivet?.update(sleeping,Math.max(pose.jaw,this.rivet.voiceMotion?jaw:0))
      this.head.morphTargetInfluences![0]=Math.max(pose.jaw,jaw)""")
edit('main','const choice = selectCaptain();',"""const training=import.meta.env.DEV && new URLSearchParams(location.search).has('r07test')
  const choice = training?Promise.resolve('normal' as const):selectCaptain();""")
edit('main','await game.boot(entry);',"""await game.boot(entry);
  if(training){
    Object.assign(window,{r07game:game})
    game.choice.cls='engineer'
    game.settings.data.thirdPerson=true
    Object.assign(game,{autoDeploy:true})
    game.startMatch(true)
  }""")
