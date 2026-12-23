import {build} from 'vite'
import {writeFileSync} from 'node:fs'
const result=await build({configFile:false,publicDir:false,define:{'import.meta.env.DEV':'false'},build:{write:false,target:'node24',lib:{entry:'tools/woodland-rollout/audit.js',formats:['es']},rolldownOptions:{external:[/^node:/],output:{codeSplitting:false}}}})
writeFileSync('tmp/forest-live/routes.mjs',result[0].output[0].code)
await import('../../tmp/forest-live/routes.mjs')
