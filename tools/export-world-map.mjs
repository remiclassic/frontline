// Build the same Three.js terrain, camera and controls into a single offline file.
import {build} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const bundle=await build({
  configFile:false,publicDir:false,
  build:{
    write:false,target:'es2022',
    lib:{entry:resolve('src/ui/ascendant/Portable.ts'),name:'Ascendant',formats:['iife']},
  },
});
const files=[bundle].flat().flatMap(result=>result.output);
const js=files.find(file=>file.type==='chunk'&&file.isEntry).code;
const css=files.find(file=>file.fileName.endsWith('.css')).source;
const html=`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Frontline · The Shattered Realms of Ascendant</title>
<style>
:root{--royal-heading:Georgia,'Times New Roman',serif;--font:Bahnschrift,'Segoe UI',sans-serif}
*{box-sizing:border-box}body,h2,h3,p{margin:0}body{background:#03121e}
button{cursor:pointer}button:disabled{cursor:default}
${css}
#world-map .atlas-bar [data-atlas=close]{display:none}
</style>
</head><body>
<dialog open id="world-map" aria-label="World map of Ascendant">Opening Ascendant…</dialog>
<script>
${js.replace(/<\/script/gi,'<\\/script')}
</script>
</body></html>`;
await mkdir('output',{recursive:true});
await writeFile('output/Ascendant-World-Map.html',html);
console.log('Saved output/Ascendant-World-Map.html');
