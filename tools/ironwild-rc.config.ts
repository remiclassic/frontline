import {mergeConfig} from 'vite'
import base from '../vite.config.ts'
export default mergeConfig(base,{
 define:{'import.meta.env.VITE_IRONWILD_RC':JSON.stringify('1')},
 build:{outDir:'tmp/ironwild-rc-build'},
 preview:{host:'127.0.0.1',port:54989,strictPort:true}
})

