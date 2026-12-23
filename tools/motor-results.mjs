import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const path='docs/warcamp/motor/profile/';
const get=name=>JSON.parse(readFileSync(path+name+'.json','utf8'));
const median=arr=>{
 const x=arr.filter(v=>Number.isFinite(v)).sort((a,b)=>a-b);
 if(!x.length)return null;
 return (x[(x.length-1)>>1]+x[x.length>>1])/2;
};
const fmt=x=>x==null?'—':Number(x.toFixed(3)).toString();
const summary=[],sources=[];
const labels={desktop:'WebGPU',fallback:'WebGL 2',mobile:'Touch emulation'};
for(const [tag,label] of Object.entries(labels)){
 const files=[tag,tag+'2'].filter(f=>existsSync(path+f+'.json')&&get(f).runs.length===16);
 if(!files.length)continue;
 sources.push(...files);
 const runs=files.flatMap(f=>get(f).runs);
 for(const view of ['front','inside']){
  const poses=runs.filter(r=>r.view===view);
  const versions=['original','optimized'].map(v=>{
   const rows=poses.filter(r=>r.variant===v);
   const metric=key=>median(rows.map(row=>row[key]));
   const triple=key=>[0,1,2].map(i=>median(rows.map(row=>row[key][i])));
   return {frame:triple('frame'),cpu:triple('cpu'),gpu:triple('gpu'),calls:metric('calls'),triangles:metric('triangles'),
    garage:metric('garage'),mesh:metric('mesh')/1048576,textures:metric('textures')/1048576};
  });
  const deltas=[];
  for(let j=0;j<poses.length;j+=2){
   const [a,b]=poses.slice(j,j+2).sort((a,b)=>a.variant==='original'?-1:1);
   if(a.run!==b.run||a.variant===b.variant)throw Error('Mismatched run');
   const diff=key=>a[key].map((x,k)=>x==null?null:+(b[key][k]-x).toFixed(5));
   deltas.push({frame:diff('frame'),cpu:diff('cpu'),gpu:diff('gpu')});
  }
  const paired=key=>[0,1,2].map(i=>median(deltas.map(d=>d[key][i])));
  summary.push({label,view,n:poses.length/2,versions,paired:{frame:paired('frame'),cpu:paired('cpu'),gpu:paired('gpu')},deltas});
 }
}
const deltaHeader=['Backend','View','Pairs','Δ median','Δ p95','Δ p99','Δ CPU','Δ GPU'];
const deltaRows=summary.map(r=>[r.label,r.view,r.n,...[...r.paired.frame,r.paired.cpu[0],r.paired.gpu[0]].map(fmt)]);
const deltaText='Optimized minus original in milliseconds. Each pair compares adjacent runs of the same camera in the same browser session. The table shows the median difference across pairs. Negative means faster. This can differ from subtracting the two separate medians when the machine switches between faster and slower periods.';
const deltaData=[deltaHeader,...deltaRows].map(r=>'| '+r.join(' | ')+' |');
deltaData.splice(1,0,'|'+deltaHeader.map(()=>'---').join('|')+'|');
const header=['Backend','View','Runs each','Frame p50','Frame p95','Frame p99','CPU p50','GPU p50','Calls','Triangles','Mesh MiB','Textures MiB'];
const rows=summary.map(({label,view,n,versions})=>{
 const items=versions.map(v=>[...v.frame,v.cpu[0],v.gpu[0],Math.round(v.calls),Math.round(v.triangles),v.mesh,v.textures]);
 return [label,view,n,...items[0].map((v,i)=>fmt(v)+' → '+fmt(items[1][i]))];
});
const visual=get('visual'),ssim=get('similarity');
const intro='Original garage → optimized redesign. Each number is the median of the individual run statistics. Times in milliseconds. Calls, triangles and renderer memory cover the whole scene.';
const body=[
 'The WebGPU samples, including touch emulation, fell on a 0.065536 ms grid within reporting precision. Averaging the middle two pair differences can give half a step. A positive half-step does not establish exact equality. Touch emulation uses a desktop GPU.',

 'The two active views use the same clear afternoon, camera and fixed render resolution as the previous review. Chrome '+visual.chrome+' on Windows. Desktop runs use 1152 × 648 medium. Touch is 844 × 390 low with desktop Chrome touch emulation.',
 'Each pair uses one browser and separate pages. Only the measured page advances its game loop. Both load the current camp. The control substitutes the archived garage, skips the display batch and keeps the original truck material. The comparison uses the same vehicle and course. A second pass reverses page loading order. Within a pass the measured page alternates first each round.',
 'The first round discards 100 frames per view. Subsequent rounds discard 40. Each sample uses the next 180 frame intervals. CPU is time spent submitting the render. GPU is the last available asynchronous renderer timestamp and can repeat. Frame intervals include game logic and scheduler delays. The p99 of 180 intervals is sensitive to outliers.',
 'The camera override runs after world culling, as in the previous benchmark. The garage gets a distance update for the review camera. NPC activity, texture streaming, other workspace activity and tab scheduling can vary between runs. Whole-scene texture residency can differ. No texture was removed or downscaled. Results do not verify physical mobile hardware, live multiplayer or all possible camera positions.',
 'The saved redesign and optimized garage were also rendered from nine matching views. The visual check uses full-frame luma similarity averaged over 8 × 8 blocks and mean absolute RGB difference on a 0–255 scale. Moving residents, vegetation and lighting contribute to these numbers. The comparisons are not pixel-identical.'
];
const individual=[['Backend','View','Pairs 1–4 GPU','Pairs 5–8 GPU','Pairs 1–4 P99','Pairs 5–8 P99'],...summary.map(r=>{
 const values=r.deltas;
 const split=fn=>[values.slice(0,4),values.slice(4)].map(a=>a.map(d=>fmt(fn(d))).join(', '));
 return [r.label,r.view,...split(d=>d.gpu[0]),...split(d=>d.frame[2])];
})];
const pairs=individual.map(r=>'| '+r.join(' | ')+' |');
pairs.splice(1,0,'|'+individual[0].map(()=>'---').join('|')+'|');
const data=[header,...rows].map(r=>'| '+r.join(' | ')+' |');
data.splice(1,0,'|'+header.map(()=>'---').join('|')+'|');
writeFileSync(path+'Results.md',['# Motor Pool performance comparison',intro,data.join('\n'),'## Adjacent paired differences',deltaText,deltaData.join('\n'),...body,'## Individual differences in ms',pairs.join('\n'),'[Profiling and implementation](README.md)','## Raw paired results',sources.map(f=>'['+f+']('+f+'.json)').join(' · ')].join('\n\n')+'\n');
writeFileSync(path+'summary.json',JSON.stringify(summary,null,2));
const views=['front','inside','night','angle','rear','roof','bench','medium','far'];
const title=['Front','Inside','Night','Three-quarter','Rear','Roof','Workbench','Medium','Far'];
const details=views.map((view,i)=>{
 const tris=['prior','optimized'].map(v=>visual.runs.find(r=>r.view===view&&r.variant===v).garage);
 return '<figure><figcaption>'+title[i]+' · '+tris.join(' → ')+' triangles · similarity '+ssim[view][0]+' · mean RGB difference '+ssim[view][1]+'</figcaption><div>'+['prior','optimized'].map(v=>{
  const src='visual-'+v+'-'+view+'.png';
  return '<a href="'+src+'"><img loading="lazy" src="'+src+'" alt="'+v+' '+view+'"></a>';
 }).join('')+'</div></figure>';
}).join('');
const table=items=>items.map((r,i)=>'<tr>'+r.map(cell=>i?'<td>'+cell+'</td>':'<th>'+cell+'</th>').join('')+'</tr>').join('');
writeFileSync(path+'index.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Motor Pool · Performance review</title>
<style>
body{background:#111622;color:#f4e6ce;margin:3%;font:16px/1.55 system-ui}header,a{color:#f1be70}header{letter-spacing:.13em;text-transform:uppercase}h1,h2{font:700 2em Georgia}h1{font-size:3.2em;margin:.4em 0}p{max-width:95ch;color:#c7d1dd}section{overflow:auto}
table{border-collapse:collapse;width:100%;white-space:nowrap;font-variant-numeric:tabular-nums;font-size:.9em}th,td{padding:.7em;text-align:right;border-bottom:1px solid #344051}th{color:#f1be70}td:first-child{text-align:left}tr:nth-child(even){background:#1d2534}
figure{margin:1.6rem 0}figure div{display:grid;grid-template-columns:1fr 1fr;gap:6px}img{width:100%;display:block}figcaption{margin-bottom:.6em}summary{cursor:pointer;color:#f1be70}nav{display:flex;gap:1em;flex-wrap:wrap}
</style><header>Frontline / Warcamp / Local review</header><h1>Motor Pool</h1>
<h2>Original garage → optimized redesign</h2><p>${intro}</p><section><table>${table([header,...rows])}</table></section>
<h2>Paired changes</h2><p>${deltaText}</p><section><table>${table([deltaHeader,...deltaRows])}</table></section>
<details><summary>Individual paired differences in ms</summary><section><table>${table(individual)}</table></section></details>
<p><a href="README.md">Profiling notes</a> · <a href="Results.md">Results and methodology</a> · <a href="summary.json">Summary data</a></p>
<details><summary>How the comparison works</summary>${body.map(t=>'<p>'+t+'</p>').join('')}<nav>${sources.map(f=>'<a href="'+f+'.json">'+f+'</a>').join('')}</nav></details>
<h2>Visual check</h2><p>The saved redesign is on the left. The optimized version is on the right. Triangle counts below cover the garage batch only. Select an image for full resolution.</p>${details}</html>`);
console.log(data.join('\n'),deltaData.join('\n'));
