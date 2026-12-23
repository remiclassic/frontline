// Run from the repository root before deploying. Bundle the game's actual simulation.
import {writeFileSync,openSync,unlinkSync,closeSync} from 'node:fs';
import {build} from 'vite';
const lock='server/live/.bundle-lock';
const fd=openSync(lock,'wx');
process.on('exit',()=>{closeSync(fd);unlinkSync(lock);});
await build({configFile:false,publicDir:false,build:{
  outDir:'server/live/generated',emptyOutDir:false,target:'node24',minify:true,
  lib:{entry:'src/living/ThornHunt.ts',formats:['es'],fileName:()=> 'thorn.mjs'},
  rolldownOptions:{output:{codeSplitting:false}}
}}); 
await build({configFile:false,publicDir:false,build:{
  outDir:'server/live/generated',emptyOutDir:false,target:'node24',minify:true,
  lib:{entry:'server/live/field.ts',formats:['es'],fileName:()=> 'field.mjs'},
  rolldownOptions:{output:{codeSplitting:false}}
}}); 
await build({configFile:false,publicDir:false,build:{
  outDir:'server/live/generated',emptyOutDir:false,target:'node24',minify:true,
  lib:{entry:'src/sim/PartyStory.ts',formats:['es'],fileName:()=> 'study.mjs'},
  rolldownOptions:{output:{codeSplitting:false}}
}});
await build({configFile:false,publicDir:false,build:{
  outDir:'server/live/generated',emptyOutDir:false,target:'node24',minify:true,
  lib:{entry:'src/sim/BellRun.ts',formats:['es'],fileName:()=> 'bell.mjs'},
  rolldownOptions:{output:{codeSplitting:false}}
}});
const {allowed,capacity,campaignRoutes}=await import('./generated/field.mjs');
writeFileSync('server/live/generated/campaigns.json',JSON.stringify(campaignRoutes));
writeFileSync('server/live/generated/choices.json',JSON.stringify(Object.fromEntries(Object.entries(allowed).map(([map,modes])=>[map,Object.fromEntries(modes.map(mode=>[mode,capacity(map,mode)]))]))));
