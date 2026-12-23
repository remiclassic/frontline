import {build} from 'vite'
import {execFileSync} from 'node:child_process'
await build({configFile:false,publicDir:false,build:{outDir:'node_modules/.field-woods-inventory',target:'node24',minify:false,lib:{entry:'tools/field-woods/inventory.js',formats:['es'],fileName:()=> 'maps.mjs'},rolldownOptions:{external:[/^node:/],output:{codeSplitting:false}}}})
for(const search of ['?bark=legacy&vegetation=legacy','?vegetation=fields']){
 execFileSync(process.execPath,['--input-type=module','-e',"globalThis.location=new URL('http://localhost/play.html"+search+"');await import('./node_modules/.field-woods-inventory/maps.mjs')"],{stdio:'inherit'})
}
