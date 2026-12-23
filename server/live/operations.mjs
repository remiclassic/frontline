import {createServer} from 'node:http';
import {monitorEventLoopDelay} from 'node:perf_hooks';

export function matchBudget(rooms,value=process.env.OFFICIAL_MATCH_LIMIT){
 const limit=Number(value);
 if(!Number.isSafeInteger(limit)||limit<1)return Infinity;
 let free=limit;
 for(const room of rooms)if(room.field||room.phase==='play')free--;
 return Math.max(0,free);
}

export function operations({rooms,sessions,community,rtcStats,port=Number(process.env.OPS_PORT)}){
 if(!Number.isInteger(port)||port<1||port>65535)return;
 const alpha=alphaStats(Date.now,process.env.PEER_STORY_PATH&&join(dirname(process.env.PEER_STORY_PATH),'alpha-stats.json'));
 const sockets=new Map(),delay=monitorEventLoopDelay({resolution:20});
 delay.enable();
 let bytes=0,voice=0,errors=0,started=performance.now(),last=started,used=process.cpuUsage();
 let day=new Date().toISOString().slice(0,10),daily=0,dayStart=started,report={status:'warming up'};
 const ticks=new WeakMap();
 function collect(s){
   const entry=sockets.get(s);
   if(!entry)return;
   const n=Math.max(0,s.bytesWritten-entry.last);
   bytes+=n;if(entry.audio)voice+=n;
   entry.last=s.bytesWritten;
 }
 function connect(s,audio){
   sockets.set(s,{audio,last:0});
   s.once('close',()=>{collect(s);sockets.delete(s)});
 }
 function update(){
   alpha.flush();
   const now=performance.now(),seconds=(now-last)/1000;
   const today=new Date().toISOString().slice(0,10);
   if(today!==day){day=today;dayStart=last;daily=0}
   for(const socket of sockets.keys())collect(socket);
   daily+=bytes;
   const cpu=process.cpuUsage(used);used=process.cpuUsage();
   let matches=0,camps=0,minTick=null;
   for(const r of rooms){
     if(r.phase==='camp'&&!r.code)camps++;
     if(r.phase!=='play')continue;
     matches++;
     if(r.field){
       if(ticks.has(r.field))minTick=Math.min(minTick??Infinity,(r.tick-ticks.get(r.field))/seconds);
       ticks.set(r.field,r.tick);
     }
   }
   const mbps=bytes*8/seconds/1e6,monthly=daily/1e9*2592000000/(now-dayStart);
   const warnings=[];
   if(minTick!==null&&minTick<28)warnings.push('slow simulation');
   if(mbps>Number(process.env.OPS_WARN_MBPS))warnings.push('bandwidth');
   const media=rtcStats?.();
   if(media?.rtcOff)warnings.push('Cloudflare stopped');
   else if(media?.rtcLevel>=500)warnings.push('Cloudflare usage threshold '+media.rtcLevel+' GB');
   report={...media,status:warnings.join(', ')||'monitoring',players:[...sessions.values()].filter(p=>p.ws).length,
     matches,publicCamps:camps,communityServers:community.list().length,
     cpuPercentOneCore:(cpu.user+cpu.system)/seconds/10000,rssMiB:process.memoryUsage.rss()/1048576,
     outboundMbps:mbps,voiceMbps:voice*8/seconds/1e6,minimumFieldHz:minTick,eventLoopP99ms:delay.percentile(99)/1e6,
     dayUTC:day,observedGBToday:daily/1e9,projectionGB30Days:monthly,
     interruptedMatches:errors,uptimeSeconds:(now-started)/1000};
   last=now;bytes=voice=0;delay.reset();
 }
 const timer=setInterval(update,5000);timer.unref();
 const server=createServer((req,res)=>{
   if(req.method!=='GET'||req.headers.host!=='127.0.0.1:'+port||req.headers.origin&&req.headers.origin!=='http://127.0.0.1:'+port){
     res.writeHead(403).end();return;
   }
   res.setHeader('Cache-Control','no-store');
   res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'");
   if(req.url==='/alpha/history'){
     res.setHeader('Content-Type','application/json');res.end(JSON.stringify(alpha.history()));return
   }
   if(req.url==='/alpha'){
     res.setHeader('Content-Type','application/json');res.end(JSON.stringify(alpha.report()));return
   }
   if(req.url==='/stats'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(report));return}
   if(req.url!=='/'){res.writeHead(404).end();return}
   res.setHeader('Content-Type','text/html; charset=utf-8');
   res.end(`<!doctype html><meta http-equiv="refresh" content="5"><title>Frontline operations</title>
   <style>body{background:#14221f;color:#f7f0d6;font:16px system-ui;margin:5vh auto;max-width:660px}p{color:#b0cec3}section{padding:9px;border-bottom:1px solid #38584f}b{float:right;color:#ffda92}</style>
   <h1>Frontline operations</h1><p>Local process · 5 second samples · outbound WebSocket traffic only</p>
   ${Object.entries(report).map(([key,value])=>'<section><b>'+(typeof value==='number'?value.toFixed(2):value??'—')+'</b>'+key.replace(/([a-z])([A-Z])/g,'$1 $2')+'</section>').join('')}
   <h2>Alpha playtest · UTC today</h2>
   <p>Daily counts reset at midnight UTC. Active windows include today. Retention is the percent of each first-seen cohort that returned today. A dash indicates no cohort. Visit history expires after 31 days of inactivity. Returning counts use a seven-day lookback. Starts and finishes count participating clients. Game and performance samples are voluntary. Crashes are self-reported.</p>
   ${Object.entries(alpha.report()).map(([name,n])=>'<section><b>'+n+'</b>'+name.replaceAll('_',' ')+'</section>').join('')}
   <p>Monthly estimates include $7 Warcamp and configured extra expenses only. Actual billing may differ.</p>
   <p>Daily counters start at process launch or UTC midnight. Monthly estimates assume continuous use at the observed rate. RTC thresholds restrict media and relays. Provider billing can differ.</p>`);
 });
 server.on('error',e=>{clearInterval(timer);delay.disable();console.warn('Operations listener unavailable',e.code)});
 server.listen(port,'127.0.0.1');server.unref();
 return {connect,alpha,interrupted(){errors++},close(){alpha.flush();clearInterval(timer);delay.disable();server.close()}};
}

import {createHmac,randomBytes} from 'node:crypto';
import choices from './generated/choices.json' with {type:'json'};
import {dirname,join} from 'node:path';
import {existsSync,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs';
const characters=new Set('fox badger rabbit otter stag owl squirrel beaver'.split(' '));
const weapons=new Set('rifle smr carbine lmg pistol dmr pdw emberwake shatterbell'.split(' '));
const classes=new Set('leader rifleman medic engineer support marksman scout crewman'.split(' '));
const mobileFields=['fps','ms','frameMs','touchMs','rttMs','backgrounds','interruptions','decline'];
// One writer (the private operations listener). Only keyed pseudonyms and
// coarse visit days survive. Never retain socket, account or equipment IDs.
export function alphaStats(clock=Date.now,file){
 let key=randomBytes(32),dirty=false,writable=!!file,status=file?'pending':'memory';
 const sessions=new WeakMap(),visits=new Map(),archive=new Map();
 const maps=new Set([...Object.keys(choices),'blackwake']);
 const modes=new Set([...Object.values(choices).flatMap(Object.keys),'bellwatch','duel','wild','versus','front','rift','vigil','blackwake']);
 let day=-1,counts={},concurrent=0,totalMs=0,loads=0,frames=0,perf=0;
 if(file&&existsSync(file)){
   try{
     const data=JSON.parse(readFileSync(file,'utf8'));
     if(data.version!==1||!/^[a-f0-9]{64}$/.test(data.key)||!Number.isSafeInteger(data.day)||
        !Object.entries(data.counts).every(([k,v])=>/^[a-zA-Z0-9_-]+$/.test(k)&&Number.isFinite(v)))throw Error();
     const rows=new Map(data.visits);
     for(const [id,r] of rows){
       if(!/^[a-f0-9]{64}$/.test(id)||!Number.isInteger(r.first)||!Number.isInteger(r.last))throw Error();
     }
     for(const [date,row] of data.archive)archive.set(date,row);
     for(const [id,r] of rows)visits.set(id,r);
     key=Buffer.from(data.key,'hex');
     ({day,counts,totalMs,loads,frames,perf}=data);
     status='saved';
   }catch{
     // Preserve bad snapshots for recovery without blocking game admission.
     writable=false;status='unreadable';console.warn('Alpha history unavailable, using memory only');
   }
 }
 function roll(){
   const today=Math.floor(clock()/86400000);
   if(day===today)return;
   if(day>=0)archive.set(day,{...counts,totalMs,loads,frames,perf});
   day=today;dirty=true;
   for(const date of archive.keys())if(date<day-31)archive.delete(date);
   counts={unique:0,newPlayers:0,returning:0,connections:0,failures:0,disconnects:0,closed:0,peak:concurrent};
   totalMs=loads=frames=perf=0;
   for(const [hash,row] of visits)if(row.last<day-30)visits.delete(hash);
 }
 function flush(){
   roll();
   if(!dirty||!writable)return;
   try{
     mkdirSync(dirname(file),{recursive:true,mode:0o700});
     const json=JSON.stringify({version:1,key:key.toString('hex'),day,counts,totalMs,loads,frames,perf,archive:[...archive],visits:[...visits]});
     writeFileSync(file+'.tmp',json,{mode:0o600});
     renameSync(file+'.tmp',file);dirty=false;status='saved';
   }catch{
     if(status!=='writeFailed')console.warn('Could not save alpha measurements');
     status='writeFailed';
   }
 }
 function add(k,n=1){dirty=true;counts[k]=(counts[k]??0)+n}
 function open(socket,owner){
   roll();if(sessions.has(socket))return;
   const id=createHmac('sha256',key).update(owner).digest('hex');
   const prior=visits.get(id);
   if(prior?.last!==day&&(prior||visits.size<25000)){
     add('unique');if(!prior)add('newPlayers');else if(prior.last>=day-7)add('returning');
     visits.set(id,{first:prior?.first??day,last:day});
   }
   sessions.set(socket,{at:clock(),last:-Infinity,feedback:-Infinity});
   add('connections');counts.peak=Math.max(counts.peak,++concurrent);
 }
 function end(socket,code,attempted){
   roll();const s=sessions.get(socket);
   if(!s){if(attempted)add('failures');return}
   sessions.delete(socket);concurrent--;add('closed');totalMs+=clock()-s.at;
   if(code===1006||code===1011)add('disconnects');
 }
 function receive(socket,m){
   roll();const s=sessions.get(socket);if(!s)return false;
   if(m.issue){
     if(!['good','confusing','lag','mic','stuck','visual','lostProgress','crash','other'].includes(m.issue)||clock()-s.feedback<15000)return false;
     s.feedback=clock();add('feedback_'+m.issue);return true;
   }
   if(m.event==='mobile'){
     if(s.mobile||typeof m.touch!=='boolean'||!['webgl','webgpu','unknown'].includes(m.renderer)||
       !mobileFields.every(k=>Number.isInteger(m[k])&&m[k]>=0&&m[k]<=120000))return false;
     s.mobile=true;add('mobileReports');add('renderer_'+m.renderer);if(m.touch)add('touchReports');
     for(const k of mobileFields)add('mobileTotal_'+k,m[k]);
     return true;
   }
   if(m.event==='tutorial'&&!s.tutorial){s.tutorial=true;add('tutorialCompletions');return true}
   if(m.event==='performance'){
     if(s.sampled||!Number.isInteger(m.fps)||m.fps<1||m.fps>300||!Number.isInteger(m.ms)||m.ms<0||m.ms>120000)return false;
     dirty=true;s.sampled=true;loads+=m.ms;frames+=m.fps;perf++;return true;
   }
   if(!['official','browser','community'].includes(m.host))return false;
   if(m.event==='start'&&clock()-s.last>=2000){
     s.last=clock();s.play=m.host;add(m.host+'_starts');
     if(characters.has(m.character))add('character_'+m.character);
     if(weapons.has(m.weapon))add('weapon_'+m.weapon);
     if(classes.has(m.weapon))add('class_'+m.weapon);
     if(maps.has(m.map))add('map_'+m.map);
     if(modes.has(m.mode))add('mode_'+m.mode);
     return true;
   }
   if(m.event==='finish'&&s.play===m.host){s.play=null;add(m.host+'_finishes');return true}
   return false;
 }
 function report(){
   roll();
   let weekly=0,monthly=0;
   const retention={};
   for(const r of visits.values()){
     if(day-r.last<7)weekly++;
     if(day-r.last<30)monthly++;
     const age=day-r.first;
     if([1,7,30].includes(age)&&r.last===day)retention[age]=(retention[age]??0)+1;
   }
   const pct=(n,d)=>d?Math.round(10000*n/d)/100:'n/a';
   const expense=7+Math.max(0,Number(process.env.ALPHA_EXTRA_MONTHLY_USD)||0);
   const results={};
   for(const d of [1,7,30])results['retentionDay'+d+'Pct']=pct(retention[d]??0,archive.get(day-d)?.newPlayers);
   for(const host of ['official','browser','community'])results[host+'CompletionPct']=pct(counts[host+'_finishes']??0,counts[host+'_starts']);
   const totals={...counts};
   if(counts.mobileReports)for(const k of mobileFields){
     results['mobileMean_'+k]=Math.round(counts['mobileTotal_'+k]/counts.mobileReports);
     delete totals['mobileTotal_'+k];
   }
   return {...totals,...results,storage:status,weekly,monthly,estimatedMonthlyUSD:expense,
     estimatedUSDPerMonthlyPlayer:monthly?Math.round(10000*expense/monthly)/10000:'n/a',
     disconnectPct:pct(counts.disconnects,counts.closed),concurrent,meanClosedSeconds:counts.closed?Math.round(totalMs/counts.closed/1000):0,
     samples:perf,meanFps:perf?Math.round(frames/perf):0,meanJoinMs:perf?Math.round(loads/perf):0};
 }
 return {open,end,receive,report,flush,history(){roll();return Object.fromEntries(archive)}};
}
