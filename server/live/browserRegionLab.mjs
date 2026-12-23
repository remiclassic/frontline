// Developer-only two-tab QA. No cloud, campaign, live-room or inventory writes.
// Same no-STUN RTCDataChannel pattern as DirectPractice. BroadcastChannel
// carries local discovery and SDP only. Only the Web Lock holder may commit.
import {environmentHost} from './environment.mjs';
import {createSurvey} from './regionGeometry.mjs';

async function load(){
 const res=await fetch('/server/live/warcampSurvey.json.gz');
 if(!res.ok)throw Error('No local terrain survey');
 const raw=new Uint8Array(await res.arrayBuffer());
 const bytes=raw[0]===31?new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))):new Response(raw);
 const {trails}=await import('/src/living/Trails.ts');
 return createSurvey(await bytes.json(),trails);
}

export class BrowserRegionLab{
 readyState=0;
 get bufferedAmount(){return this.link?.bufferedAmount??0;}
 constructor(room){
   if(location.origin!=='http://127.0.0.1:35183'||!import.meta.env.DEV||!/^[-a-zA-Z0-9]{8,48}$/.test(room))throw Error('Invalid regional QA session');
   this.key='frontline.gateQA.'+room;
   this.id=sessionStorage.getItem(this.key)??crypto.randomUUID();
   sessionStorage.setItem(this.key,this.id);
   this.events=new BroadcastChannel(this.key);
   this.abort=new AbortController();
   this.events.onmessage=({data:m})=>this.signal(m).catch(e=>this.fail(e));
   window.addEventListener('pagehide',()=>this.close(),{once:true,signal:this.abort.signal});
   this.open().catch(e=>this.fail(e));
 }
 async open(){
   this.surface=await load();
   if(this.readyState===3)return;
   this.readyState=1;
   this.onopen?.();
   const {signal}=this.abort;
   navigator.locks.request(this.key,{signal},async()=>{
     if(signal.aborted)return;
     this.lead();
     await new Promise(resolve=>this.release=resolve);
   }).catch(e=>{if(!signal.aborted)this.fail(e);});
   this.events.postMessage({type:'hello',id:this.id});
   this.hello=setInterval(()=>{if(!this.host&&this.link?.readyState!=='open')this.events.postMessage({type:'hello',id:this.id});},1200);
 }
 fail(e){console.error('Regional browser host',e);this.close();}
 lead(){
   this.disconnect();
   const {catalog}=this.surface;
   const prior=JSON.parse(localStorage.getItem(this.key)??'null');
   const state=prior??{epoch:0,version:0,grants:[],seats:[],objects:[...catalog].map(([id,{x,y,z}])=>({id,x,y,z,revision:0,state:'ready'}))};
   state.epoch++;state.version++;
   if(state.grants.length||state.seats.length>=4&&!state.seats.some(s=>s.id===this.id))throw Error('Invalid browser lab checkpoint');
   const seat=state.seats.find(s=>s.id===this.id);
   if(!seat)state.seats.push({id:this.id,next:0,seq:0});
   localStorage.setItem(this.key,JSON.stringify(state));
   this.db=state;

   this.at=new Map();
   const store={
     read:()=>structuredClone(this.db),
     commit:(version,epoch,next)=>{
       if(!this.host||next.grants.length||next.version!==version+1||epoch!==state.epoch||this.db.version!==version)return false;
       for(const s of next.seats)if(this.at.has(s.id))s.last={...this.at.get(s.id).p};
       try{localStorage.setItem(this.key,JSON.stringify(next));}catch{return false;}
       this.db=next;return true;
     }
   };
   this.store=store;
   this.host=environmentHost({policy:'exploration',registry:catalog,epoch:state.epoch,position:id=>this.at.get(id)?.p,store,tick:()=>Math.floor(Date.now()*.03)});
   this.admit(this.id);
   this.events.postMessage({type:'leader',id:this.id,epoch:state.epoch});
   let n=0;
   this.timer=setInterval(()=>{
     for(const q of this.at.values())if(q.until>performance.now())this.surface.advance(q.p,q.tx-q.p.x,q.tz-q.p.z);
     if(++n%3===0)this.frame();
   },1000/30);
 }
 admit(id){
   let seat=this.db.seats.find(s=>s.id===id);
   if(!seat){
     if(this.db.seats.length>=4)return;
     seat={id,next:0,seq:0};
     const next=structuredClone(this.db);
     next.seats.push(seat);next.version++;
     if(!this.store.commit(this.db.version,this.db.epoch,next))return;
   }
   this.at.set(id,{p:structuredClone(seat.last??{x:0,y:4,z:27}),until:0,version:-1});
   this.emit(id,{id,ticket:id,seq:seat.seq});this.frame();
 }
 emit(id,value){
   const data=JSON.stringify(value);
   if(id===this.id)this.onmessage?.({data});
   else if(this.link?.readyState==='open')this.link.send(data);
 }
 frame(){
   if(!this.host)return;
   const rows=Array.from(this.at,([id,{p}])=>[id,p.x,p.z]);
   for(const [id,q] of this.at){
     if(id!==this.id&&(this.link?.readyState!=='open'||this.bufferedAmount>8192))continue;
     const view=this.host.view(q.version);
     const nearby=rows.filter(([,x,z])=>Math.hypot(x-q.p.x,z-q.p.z)<48);
     const snapshot=JSON.stringify(nearby);
     if(!view&&snapshot===q.last)continue;
     this.emit(id,{rows:nearby,view});
     if(view)q.version=view.version;
     q.last=snapshot;
   }
 }
 input(id,raw){
   const q=this.at?.get(id);
   if(!q||typeof raw!=='string'||raw.length>1024)return;
   let m;try{m=JSON.parse(raw);}catch{return;}
   if(m?.t==='move'&&Number.isFinite(m.tx)&&Number.isFinite(m.tz))Object.assign(q,{tx:m.tx,tz:m.tz,until:performance.now()+400});
   else if(m?.t==='input'&&this.host.change(id,m.environment))this.frame();
 }
 send(data){
   if(this.host)this.input(this.id,data);
   else if(this.link?.readyState==='open')this.link.send(data);
 }
 disconnect(){
   const old=this.peer;
   this.peer=undefined;this.link=undefined;
   old?.close();
   if(this.host&&this.remote){this.at.delete(this.remote);this.frame();}
   this.remote=undefined;
 }
 async signal(m){
   if(this.readyState!==1||m.id===this.id||m.to&&m.to!==this.id)return;
   if(m.type==='leader'&&!this.host){
     if(this.remote!==m.id||this.epoch!==m.epoch)this.disconnect();
     this.events.postMessage({type:'hello',id:this.id});return;
   }
   if(m.type==='answer'&&this.host&&this.remote===m.id&&this.offer===m.offer&&this.peer?.signalingState==='have-local-offer'){
     await this.peer.setRemoteDescription(m.description);return;
   }
   const leader=!!this.host;
   if(leader?m.type!=='hello':m.type!=='offer')return;
   if(leader&&this.peer&&this.peer.connectionState!=='failed'&&this.peer.connectionState!=='closed')return;
   this.disconnect();
   const pc=this.peer=new RTCPeerConnection({iceServers:[]});
   this.remote=m.id;
   this.epoch=leader?this.db.epoch:m.epoch;
   this.offer=leader?crypto.randomUUID():m.offer;
   const bind=link=>{
     this.link=link;
     link.onopen=()=>{if(this.peer===pc&&leader)this.admit(m.id);};
     link.onmessage=e=>{
       if(this.peer!==pc)return;
       if(leader)this.input(m.id,e.data);
       else this.onmessage?.({data:e.data});
     };
     link.onclose=()=>{if(this.peer===pc)this.disconnect();};
   };
   pc.onconnectionstatechange=()=>{if(this.peer===pc&&['failed','disconnected'].includes(pc.connectionState))this.disconnect();};
   if(leader)bind(pc.createDataChannel('warcamp-region',{ordered:true}));
   else{pc.ondatachannel=e=>bind(e.channel);await pc.setRemoteDescription(m.description);}
   const gathered=new Promise(resolve=>{pc.onicecandidate=e=>{if(!e.candidate)resolve();};setTimeout(resolve,3500);});
   await pc.setLocalDescription();
   await gathered;
   if(this.peer!==pc||this.readyState!==1)return;
   this.events.postMessage({type:leader?'offer':'answer',id:this.id,to:m.id,offer:this.offer,epoch:this.epoch,description:pc.localDescription.toJSON()});
 }
 close(){
   if(this.readyState===3)return;
   this.readyState=3;clearInterval(this.timer);clearInterval(this.hello);
   this.abort.abort();this.events.close();this.host=undefined;this.disconnect();this.release?.();this.onclose?.();
 }
}
