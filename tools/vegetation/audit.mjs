import {build} from 'vite'
await build({configFile:false,publicDir:false,build:{outDir:'node_modules/.tree-map-inventory',target:'node24',minify:false,lib:{entry:'tools/vegetation/maps.js',formats:['es'],fileName:()=> 'maps.mjs'},rolldownOptions:{external:['node:fs'],output:{codeSplitting:false}}}})
await import('../../node_modules/.tree-map-inventory/maps.mjs')
