import {build} from 'vite'
import {writeFileSync} from 'node:fs'
const r=await build({configFile:false,publicDir:false,build:{write:false,target:'es2022',lib:{entry:'tools/field-woods/runtime.js',formats:['es']},rolldownOptions:{treeshake:{moduleSideEffects:false},external:[/^three/],output:{codeSplitting:false}}}})
writeFileSync('output/field-perf/runtime.js',r[0].output[0].code)

