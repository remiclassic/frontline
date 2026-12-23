import {defineConfig} from 'vitest/config'
export default defineConfig({define:{'import.meta.env.VITE_IRONWILD_RC':JSON.stringify('1')},test:{
 include:['tests/**/*.test.ts'],testTimeout:120000,setupFiles:['./tools/ironwild-location.ts']
}})
