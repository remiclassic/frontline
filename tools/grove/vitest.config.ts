import {defineConfig} from 'vitest/config'
export default defineConfig({test:{include:['tools/grove/navigation.test.ts'],environment:'node'}})
