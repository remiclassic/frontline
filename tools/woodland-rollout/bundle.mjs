import {build} from 'vite'
import {writeFileSync} from 'node:fs'
const bindings=['bindings','../render/Look','./Layout','./Colliders']
const result=await build({configFile:false,publicDir:false,plugins:[{
 name:'west-wood', enforce:'pre',
 resolveId(id,from){
  if(bindings.includes(id)&&(id==='bindings'||from?.endsWith('WestWood.ts')))return '\0bindings'
  if(id==='../render/CoverField')return {id:'field-cover',external:true}
 },
 load(id){if(id==='\0bindings')return 'export let worldMat,foliageMat,WORLD_HALF,terrainMat;export const MAT_STONE=0,MAT_WOOD=1;export function configure(w,f,h,t){worldMat=w;foliageMat=f;WORLD_HALF=h;terrainMat=t}'}
}],build:{write:false,target:'es2022',lib:{entry:'tools/woodland-rollout/entry.js',formats:['es']},rolldownOptions:{treeshake:{moduleSideEffects:false},external:[/^three/],output:{codeSplitting:false}}}})
writeFileSync('tmp/forest-live/biomes.js',result[0].output[0].code)
