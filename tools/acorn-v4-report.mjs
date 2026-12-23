// Usage on Windows with the stdout from the four matched runs in tmp.
import {readFileSync,writeFileSync} from 'node:fs';
const out='docs/warcamp/acorn/v4/';
const captures=[];
function metric(text,key){
 const value=text.match(new RegExp('^ +'+key+": '?([^,\\n']+)","m"));
 if(!value)throw Error('Missing '+key);
 return value[1].trim();
}
for(const [log,edition] of [['Matched3','V3'],['V4','V4'],['MatchedGL','V3'],['V4GL','V4']]){
 const input=readFileSync('tmp/'+log+'.log','utf8');
 for(const pass of input.split('CAPTURE ').slice(1)){
  const name=pass.split(/\r?\n/)[0];
  const profile=name.endsWith('Mobile')?'Touch':name.includes('GL')?'GL':'GPU';
  for(const shot of pass.split('Measure ').slice(1)){
    const view=shot.split(/\r?\n/)[0];
    const lod=shot.match(/lod: \[ (\d+), (\d+), (\d+) \]/).slice(1).map(n=>Number(n)/3);
    const stats={edition,profile,view,lod};
    for(const k of ['boot','resolution'])stats[k]=k==='boot'?Number(metric(pass,k)):pass.match(/resolution: \[ (\d+, \d+) \]/)[1];
    for(const k of ['active','meshBytes','sceneBytes','texturesSize','frameCalls','frameTris','casters','lights'])stats[k]=Number(metric(shot,k));
    for(const k of ['interval','cpu','gpuDist'])stats[k]=metric(shot,k);
    stats.shadowOff=shot.match(/No shadow \[ .*?, ([\d.]+) \]/)?.[1];
    stats.lightsOff=shot.match(/No lights \[ .*?, ([\d.]+) \]/)?.[1];
    captures.push(stats);
  }
 }
}
const front=captures.filter(r=>r.view==='front');
if(front.length!==6)throw Error('Missing camera');
const sorted=xs=>xs.sort((a,b)=>(a.profile+a.view+a.edition).localeCompare(b.profile+b.view+b.edition));
const table=(header,rows)=>[header,header.split('|').map(()=>'---').join('|'),...rows.map(row=>row.join(' | '))].join('\n');
const overview=table('Run | Camera | Calls | Scene triangles | Frame interval | CPU submit | GPU',sorted(captures).map(r=>[r.edition+' '+r.profile,r.view,r.frameCalls,r.frameTris,r.interval,r.cpu,r.gpuDist]));
const budget=table('Run | Active tavern triangles | Boot ms | Scene geometry bytes | Texture metric | Casters | Lights',sorted(front).map(r=>[r.edition+' '+r.profile,r.active/3+(r.edition==='V4'?384:0),r.boot,r.sceneBytes,r.texturesSize,r.casters,r.lights]));
const shadows=table('Edition | Full | Shadows off | Lamps off',front.filter(r=>r.profile==='GPU').map(r=>[r.edition,r.gpuDist.split('/')[0],Number(r.shadowOff).toFixed(3),Number(r.lightsOff).toFixed(3)]));
const report=`# The Copper Acorn · V4 local benchmark

The V3 archive was replayed using the same browser script and quality settings as V4. Local Chrome on Windows. GPU means WebGPU high at 1920 × 1080. GL means WebGL2 medium at 1152 × 648. Touch means WebGL2 low at 844 × 390 in desktop touch emulation. This is not physical mobile evidence.

## Geometry

Tier | V3 | V4 main | V4 including 32 battens | Change
--- | --- | --- | --- | ---
Street / coarse | 31,844 | 30,162 | 30,546 | −4.1%
Middle | 65,356 | 71,678 | 72,062 | +10.3%
Near | 82,536 | 90,678 | 91,062 | +10.3%

Index counts divided by three. Includes 384 triangles in the extra instanced draw and excludes identical cellar bottle instances and sign lettering in both releases. The main geometry buffer grows from 12,383,632 to 12,969,252 bytes. The growth pays for relief courses, angular corner cuts, articulated plants and joinery. The secondary seals are deferred at street distance. The new battens do not cast shadows. The atlas is 124,616 bytes on disk.

${budget}

## Frame distribution

Milliseconds at p50 / p90 / p95 / p99 after omitting the first 20 samples in a run of at least 170 frames. Intervals include browser scheduling. CPU measures submission. GPU is the renderer timer. Counts cover the live scene including other actors. The runs are short and sequential. Host load, moving actors, shader compilation and thermal state are uncontrolled. No production speedup is inferred from triangle counts.

${overview}

## Front diagnostic

GPU milliseconds from separate temporary toggles. Shadow and light effects can interact, so differences are not additive.

${shadows}

## Reproduce

Use the capture commands in [review.md](review.md) and redirect standard output into tmp with the matching label and .log suffix. Also run node tools/acorn-v4.mjs MatchedGL --v3 --webgl --bench --pair --skip-kit for the archived fallback. Run node tools/acorn-v4-report.mjs to regenerate this file and [the machine-readable measurements](measurements.json).
`;
writeFileSync(out+'measurements.json',JSON.stringify(captures,null,2)+'\n');
writeFileSync(out+'performance.md',report);
