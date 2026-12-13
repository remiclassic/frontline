// Evaluate the unchanged eight-minute default battle fixture with fresh maps.
// node docs/reliability10b/pacing.mjs [revision, AIrev+CommanderRev or current] [seeds...]
import { createServer } from 'vite';
import { execFileSync } from 'node:child_process';

const [, , revision = 'current', ...requested] = process.argv;
const seeds = requested.length ? requested.map(Number) : [21,17,37,53,67,79,85,101];
const files = ['src/sim/AI.ts','src/sim/Commander.ts'];
const revisions = revision.split('+');
const prior = revision === 'current' ? [] : files.map((file,i) => [
  '/' + file, execFileSync('git',['show',(revisions[i] ?? revisions[0]) + ':' + file],{encoding:'utf8'})
]);
const server = await createServer({
  configFile:false, logLevel:'error', appType:'custom',
  plugins:[{name:'comparison',enforce:'pre',load(id){return prior.find(([suffix])=>id.endsWith(suffix))?.[1]}}],
  server:{middlewareMode:true,watch:null,hmr:false},
  optimizeDeps:{noDiscovery:true,include:[]}
});
try {
  const {world,match,seed,cleanup,run} = await server.ssrLoadModule('/tests/harness.ts');
  for (const value of seeds) {
    const w = world('valley',undefined,true);
    seed(value);
    const m = match(w);
    const metrics = m.teams.map(()=>({active:0,mounted:0,medevac:0,standby:0,treating:0,kills:0}));
    for (let t=1;t<=480 && !m.over;t++) {
      run(m,1);
      m.teams.forEach((team,i)=>{
        const c=metrics[i];
        c.kills=team.reduce((total,s)=>total+s.kills,0);
        for(const s of team) {
          if(s.state!=='alive')continue;
          c.active++;
          const job=m.tasks.jobs.get(s);
          if(process.env.PACING_JOBS && job?.duty==='transport' && (t%3===0 || t-job.start<1)){
            const v=s.vehicle,p=job.target;
            console.log(t,i,job.stage,'speed',v?.speed.toFixed(1),'remaining',p.downT.toFixed(1),
              'distance',s.pos.distanceTo(p.pos).toFixed(1),'patient onboard',p.vehicle===v,
              'aid',!!p.aid,'progress',p.reviveProg.toFixed(1),'waypoints',v?.ai?.pi,v?.ai?.path.length);
          }
          if(job?.duty==='transport')c.medevac++;
          if(job?.duty==='rescue')c.treating++;
          if(s.vehicle)c.mounted++;
          if(!job && s.vehicle?.driver===s && s.vehicle.spec.heal && Math.abs(s.vehicle.speed)<1)c.standby++;
        }
      });
      if(process.env.PACING_TRACE && t%30===0)console.log(t,metrics.map(c=>Object.values(c).join('/')));
    }
    console.log(JSON.stringify({revision,seed:value,over:m.over,metrics}));
    cleanup(w,m);
  }
} finally {await server.close()}
