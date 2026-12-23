// Test-only import hook inherited by the forked service's battle workers.
// Redirect only the simulation factory called by squad.mjs, never the engine
// imported by the driver itself. No source rewriting or file generation.
import {registerHooks} from 'node:module';
import {isMainThread,workerData} from 'node:worker_threads';
if(!isMainThread&&workerData?.op?.chapter?.story){
  const squad=new URL('./squad.mjs',import.meta.url).href;
  registerHooks({resolve(name,ctx,next){
    if(ctx.parentURL===squad&&name==='./generated/field.mjs')
      return {url:new URL('./bellJourneyDriver.mjs',import.meta.url).href,shortCircuit:true};
    return next(name,ctx);
  }});
}
