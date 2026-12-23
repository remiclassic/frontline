import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs';

const levels=[500,700,800,900,950];
export function budget(env,clock=Date.now,notify=console.warn){
 const file=env.CF_USAGE_FILE,control=env.CF_CONTROL_FILE;
 let fault=false,settings={},month='',data={},last=clock(),lastRead=-Infinity,lastWrite=last;
 const links=new Map(),sources=new Map();
 function flush(){
   if(!file||fault)return;
   try{writeFileSync(file+'.next',JSON.stringify(data),{mode:0o600});renameSync(file+'.next',file);lastWrite=clock()}
   catch{fault=true}
 }
 function refresh(){
   const now=clock(),key=new Date(now).toISOString().slice(0,7);
   if(key!==month){
     month=key;
     let stored;
     try{if(file&&existsSync(file))stored=JSON.parse(readFileSync(file,'utf8'))}catch{fault=true}
     data=stored?.month===key?stored:{month,start:now,media:0,relay:0,level:0,reported:0,offset:0,leases:Array.isArray(stored?.leases)?stored.leases.filter(t=>t>now):[]};
     if(![data.start,data.media,data.relay,data.reported,data.offset,data.level].every(n=>Number.isFinite(n)&&n>=0)||!Array.isArray(data.leases)){
       fault=true;data={month,start:now,media:0,relay:0,reported:0,offset:0,level:950,leases:[]};
     }
     last=now;lastRead=-Infinity;
   }
   if(now-lastRead>=1000){
     lastRead=now;
     try{
       settings=control?JSON.parse(readFileSync(control,'utf8')):{};
       if(!settings||typeof settings!=='object'||Array.isArray(settings))throw Error();
       if(settings.month===month&&Number.isFinite(settings.reportedGB)&&settings.reportedGB>data.reported){
         data.reported=settings.reportedGB;
         // Treat local consumption since the previous report as possibly unreported.
         data.offset=data.previousSample??0;
         data.previousSample=data.media+data.relay;
         flush();
       }
     }catch{settings={off:true}}
   }
   if(data.leases.some(t=>t<=now))data.leases=data.leases.filter(t=>t>now);
   for(const [p,item] of links)if(!p.ws||item.until<now)links.delete(p);
   const estimated=data.media+data.relay;
   const gb=Math.max(estimated,data.reported+estimated-data.offset,(data.turnReported??0)+data.media)+data.leases.length*.075;
   for(const n of levels)if(gb>=n&&data.level<n){
     data.level=n;notify('Cloudflare Realtime usage threshold',n,['review usage','investigate traffic','limit heavy TURN','stop new TURN','stop SFU and TURN'][levels.indexOf(n)]);flush();
   }
   const off=!!(fault||settings.off||env.CF_EMERGENCY==='1'||data.level>=950);
   return {off,stopTURN:!!settings.stopTURN,level:data.level,gb,media:data.media,relay:data.relay,reported:data.reported,active:data.leases.length,
     sfu:!off&&!settings.stopSFU,turn:!off&&!settings.stopTURN&&data.level<900};
 }
 return {refresh,flush,
   provider({month:key,gb}){
     refresh();if(key!==month||!Number.isFinite(gb)||gb<0)return;
     data.turnReported=Math.max(gb,data.turnReported??0);data.turnAt=clock();flush();refresh();
   },
   connection(p,relay){links.set(p,{relay,until:clock()+300000})},
   reserve(heavy){
     const s=refresh();
     if(!s.turn||heavy&&s.level>=800||s.gb+.15>=900)return false;
     data.relay+=.075;data.leases.push(clock()+300000);flush();return !fault;
   },
   sample(sessions,tracks,source='main'){
     const now=clock();refresh();
     sources.set(source,{sessions,tracks,now});
     sessions=0;tracks=0;
     for(const [id,s] of sources){
       if(now-s.now>3000){sources.delete(id);continue}
       sessions+=s.sessions;tracks+=s.tracks;
     }
     data.media+=Math.max(0,now-last)*tracks*96000/8e12;last=now;
     if(now-lastWrite>=5000)flush();
     const s=refresh(),elapsed=Math.max(1,now-data.start),daily=(s.media+s.relay)*86400000/elapsed;
     const direct=[...links.values()].filter(x=>!x.relay).length;
     return {rtcOff:s.off,rtcTurnEnabled:s.turn,rtcSfuEnabled:s.sfu,rtcLevel:s.level,rtcSessions:sessions,rtcStreams:tracks,rtcTurnLeases:s.active,
       rtcDirectPercent:links.size?100*direct/links.size:null,rtcRelayedPercent:links.size?100*(links.size-direct)/links.size:null,
       rtcVoiceGB:s.media,rtcRelayEstimateGB:s.relay,rtcReportedGB:s.reported,rtcProviderTurnGB:data.turnReported??null,rtcTurnReportAgeSeconds:data.turnAt?(now-data.turnAt)/1000:null,rtcConservativeGB:s.gb,
       rtcDailyGB:daily,rtcProjected30dGB:daily*30,rtcRemainingGB:Math.max(0,1000-s.gb)};
   }
 };
}
