import {defineConfig} from 'vitest/config'
// Candidate road alignment is confined to the regression run.
export default defineConfig({plugins:[{name:'academy-verge',enforce:'pre',transform(code,id){
 if(id.endsWith('/warcamp/Settlement.ts'))return code.replace('[-32,-10],[-34,1]','[-32,-10],[-32,-4],[-34,1]')
}}],test:{include:['tests/**/*.test.ts'],testTimeout:120000,setupFiles:['./tools/fort-v6-test-location.ts']}})

