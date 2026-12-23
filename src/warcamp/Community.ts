import {CLASS_IDS} from '../config';
import {captainName,featureKeys,validAppearance} from '../core/Captain';
import {kitFor,kitSlots} from '../core/Kits';

export type Listing={id:string;name:string;endpoint:string;map:string;region:string;phase:string;players:number;capacity:number;
  mode?:string;rotation?:string[];tag?:string;color?:string;minPlayers?:number;ai?:string;openSeats?:number;version?:string;
  description:string;rules:string;locked:boolean;trust:'verified'|'unverified'};
export function rankHosts(servers:Listing[],latency:Map<string,number>,recent:string[]=[]){
  const open=(s:Listing)=>s.phase==='queue'&&(s.openSeats??s.capacity-s.players)>0;
  const ping=(s:Listing)=>latency.get(s.endpoint)??Infinity;
  return [...servers].sort((a,b)=>recent.length?recent.indexOf(a.id)-recent.indexOf(b.id):
    Number(open(b))-Number(open(a))||ping(a)-ping(b)||b.players-a.players||a.name.localeCompare(b.name));
}
export type Transfer={ticket:string;subject:string;endpoint:string;exp:number};
export type CommunityMessage={owner?:import('./ServerOwner').OwnerReply;t:'community';servers?:Listing[];enabled?:boolean;waiting?:string|null;join?:Transfer;server?:Listing;invited?:boolean;error?:string};
const safe=(test:unknown)=>{if(!test)throw Error('Invalid community frame');};
const subject=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
const number=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1e7;
export function address(raw:string){
  const url=new URL(raw);
  safe((url.protocol==='wss:'||location.hostname==='127.0.0.1'&&url.protocol==='ws:'&&url.hostname==='127.0.0.1')&&
    url.pathname==='/community'&&!url.hash&&!url.search&&!url.username&&!url.password);
  return url;
}

// The host is untrusted even when its listing has been reviewed. Build new
// records and never feed foreign JSON to the official account/social decoder.
export function communityDecoder(server:Listing,me:string){
  let seats='',room='',welcomed=false,arena=server.map;
  return (raw:unknown)=>{
    if(typeof raw!=='string'||raw.length>100000)throw Error('Unexpected packet');
    const m=JSON.parse(raw);
    if(!welcomed){
      safe(m.t==='welcome'&&m.id===me&&m.protocol===1);welcomed=true;if(m.textRadio===true)return {t:'radioReady' as const};return;
    }
    if(m.t==='radioText'){
      safe(subject(m.seat)&&['t','s','cmd','v'].includes(m.ch)&&typeof m.body==='string'&&m.body.length<=320&&!/[<>\p{C}]/u.test(m.body));
      return {t:'radioText' as const,seat:String(m.seat),ch:String(m.ch),body:String(m.body)};
    }
    if(m.t==='announcement'){safe(typeof m.message==='string'&&m.message.length<=160);return {t:'announcement',message:m.message};}
    if(m.t==='voice'){safe(typeof m.key==='string'&&/^[a-f0-9-]{36}$/.test(m.key));return {t:'voice',key:m.key,sfu:m.sfu===true,wire:2,heartbeat:true,aliases:true};}
    safe(Array.isArray(m.players)&&m.players.length<=server.capacity);
    if(m.t==='roster'){
      safe(typeof m.room==='string'&&/^[A-F0-9]{10}$/.test(m.room)&&(!room||room===m.room));room=m.room;
      const players=m.players.map((q:{id:string;captain:Record<string,string>})=>{
        safe(subject(q.id)&&typeof q.captain?.name==='string'&&captainName(q.captain.name)&&validAppearance(q.captain));
        const captain=Object.fromEntries(['name',...featureKeys].filter(k=>Object.hasOwn(q.captain,k)).map(k=>[k,q.captain[k]]));
        return {id:q.id,captain};
      });
      safe(players.some((p:{id:string})=>p.id===me));
      return {t:'roster',room,leader:'',code:'',players};
    }
    if(m.phase==='queue'&&server.rotation?.includes(m.arena))arena=m.arena;
    safe(room&&m.t==='state'&&m.mode==='duel'&&m.arena===arena&&['queue','play','end'].includes(m.phase)&&
      Number.isInteger(m.tick)&&m.tick>=0&&m.tick<=9000&&Array.isArray(m.score)&&m.score.length===2&&m.score.every(number));
    const playing=m.phase==='play';
    if(playing)safe(m.players.length>=2&&m.players.length%2===0);
    const players=m.players.map((r:any[],i:number)=>{
      safe(Array.isArray(r)&&(subject(r[0])||r[0]==='bot'+i)&&[0,1].includes(r[4])&&r.slice(1,4).every(number));
      if(!playing)return [r[0],r[1],r[2],r[3],r[4],0,0,0,null,''];
      safe(r.length>=30&&CLASS_IDS.includes(r[13])&&typeof r[15]==='string'&&r[15].length<=96&&
        ['alive','down','dead'].includes(r[10])&&r[4]===r[16]&&Number.isInteger(r[17])&&r[17]>=0&&
        r[17]<kitSlots(kitFor(r[13],r[15])).length);
      for(let j=5;j<30;j++)if(![9,10,13,15].includes(j))safe([20,21,26,27].includes(j)?typeof r[j]==='boolean':number(r[j]));
      // The local simulation derives gait. Do not allow arbitrary action
      // dictionaries to be assigned to a Soldier or its prototype.
      const copy=r.slice(0,30);copy[9]='';return copy;
    });
    safe(players.some((p:unknown[])=>p[0]===me)&&new Set(players.map((p:unknown[])=>p[0])).size===players.length);
    if(playing){
      const signature=JSON.stringify(players.map((p:unknown[])=>[p[0],p[4],p[13],p[15]]));
      safe(!seats||seats===signature);seats=signature;
    }else seats='';
    const effect=(rows:unknown,width:number)=>Array.isArray(rows)?rows.slice(0,32).filter(r=>Array.isArray(r)&&r.length===width&&
      r.every((x:unknown,i:number)=>number(x)||width===15&&i===3&&typeof x==='string'&&/^[a-z]+$/.test(x))):[];
    const fx=playing&&m.fx?{shots:effect(m.fx.shots,15),blasts:effect(m.fx.blasts,6).filter(r=>r[5]>0&&r[5]<32),
      smoke:effect(m.fx.smoke,6).filter(r=>r[4]>0&&r[4]<32),grenades:effect(m.fx.grenades,7).filter(r=>players[r[5]])}:undefined;
    return {t:'state',mode:'duel',phase:m.phase,tick:m.tick,score:m.score,players,fx,arena,target:[],shades:[],
      queueTicks:150,winner:[0,1,-1].includes(m.winner)?m.winner:undefined};
  };
}

export class CommunityPanel{
  private prompt=false;
  private waiting?:string|null;
  private servers:Listing[]=[];
  private region='';
  private latency=new Map<string,number>();
  private order='';
  private savedFavorites=this.read('favorites');
  private savedRecent=this.read('recent');
  constructor(private host:HTMLDetailsElement,private send:(m:object)=>void,private enter:(s:Listing,t:Transfer)=>void){
    host.ontoggle=()=>{if(host.open&&!this.prompt)this.send({t:'community',action:'list'});};
    this.render();
  }
  private read(key:string):string[]{
    try{const value=JSON.parse(localStorage.getItem('community.'+key)??'[]');if(Array.isArray(value))return value.slice(0,32);}catch{}
    return [];
  }
  private store(key:string,list:string[]){try{localStorage.setItem('community.'+key,JSON.stringify(list));}catch{}}
  private button(parent:HTMLElement,label:string,act:()=>void){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=act;parent.append(b);return b;
  }
  get favorites():readonly string[]{return this.savedFavorites;}
  get recent():readonly string[]{return this.savedRecent;}
  get pings():ReadonlyMap<string,number>{return this.latency;}
  private focusId='';
  showServer(id:string){
    if(this.prompt||!this.servers.some(s=>s.id===id))return false;
    this.region=this.order='';this.focusId=id;this.host.open=true;this.render();
    return true;
  }
  reset(){this.focusId='';this.latency.clear();this.waiting=null;this.host.open=false;this.servers=[];this.render();}
  receive(m:CommunityMessage){
    if(m.waiting!==undefined)this.waiting=m.waiting;
    if(m.servers){this.servers=m.servers;if(!this.prompt)this.render(m.enabled?'':'Community hosting is not enabled on this service.');return;}
    this.host.open=true;
    if(m.error){this.render(m.error);return;}
    const s=m.server,t=m.join;
    if(!s||!t||s.endpoint!==t.endpoint)return;
    const url=address(t.endpoint);
    this.render((m.invited?'Your party invited you to ':'Join ')+s.name+' ('+s.trust+') at '+url.host+
      '? The operator receives your IP address, appearance and public Captain name. The host relays optional voice. No global rewards or ranked progress.',true);
    this.button(this.host,'Decline',()=>this.render());
    this.button(this.host,'Connect to '+s.name,()=>{
      if(t.exp<Date.now()){this.render('Invitation expired. Request a fresh ticket.');return;}
      this.savedRecent=[s.id,...this.savedRecent.filter(id=>id!==s.id)].slice(0,10);this.store('recent',this.savedRecent);
      this.host.open=false;this.render();this.enter(s,t);
    });
  }
  private render(info='',prompt=false){
    this.prompt=prompt;
    const root=this.host;
    root.replaceChildren();
    const summary=document.createElement('summary');summary.textContent='Community battlefields';root.append(summary);
    if(this.waiting&&!prompt){
      const s=this.servers.find(row=>row.id===this.waiting);
      this.button(root,'Leave queue · '+(s?.name??'Community server'),()=>this.send({t:'community',action:'cancel'}));
    }
    const output=document.createElement('p');output.textContent=info||'Independent hosts · Unranked · No global rewards';root.append(output);
    if(prompt)return;
    this.button(root,'Refresh',()=>this.send({t:'community',action:'list'}));
    const hidden=document.createElement('details'),title=document.createElement('summary');
    title.textContent='Join a private server';
    const id=document.createElement('input'),code=document.createElement('input');
    id.placeholder='Private server ID';id.maxLength=48;id.autocomplete='off';
    code.placeholder='Server access code';code.type='password';code.maxLength=256;code.autocomplete='off';
    hidden.append(title,id,code);root.append(hidden);
    for(const party of [false,true])this.button(hidden,party?'Invite party privately':'Join privately',()=>{
      this.send({t:'community',action:'join',id:id.value.trim().toLowerCase(),password:code.value,party});code.value='';
    });
    for(const [title,options] of [['All regions',[...new Set(this.servers.map(s=>s.region))]],['All servers',['Favorites','Recent','Available now','Best connection']]] as const){
      const select=document.createElement('select');select.setAttribute('aria-label',title);
      select.add(new Option(title,''));for(const k of options)select.add(new Option(k,k));
      const regions=title==='All regions';select.value=regions?this.region:this.order;
      select.onchange=()=>{if(regions)this.region=select.value;else this.order=select.value;this.render();};
      root.append(select);
    }
    if(this.order==='Best connection'){
      const help=document.createElement('p');
      help.textContent='Open seats first. Check latency to rank hosts. Each check shares your IP address with that host.';
      root.append(help);
    }
    const sorted=this.order==='Best connection'||this.order==='Recent'?rankHosts(this.servers,this.latency,this.order==='Recent'?this.savedRecent:[]):this.servers;
    const cards=new Map<string,HTMLElement>();
    for(const s of sorted){
      if(this.order==='Available now'&&(s.phase!=='queue'||(s.openSeats??s.capacity-s.players)<=0))continue;
      if(this.region&&s.region!==this.region||this.order==='Favorites'&&!this.savedFavorites.includes(s.id)||this.order==='Recent'&&!this.savedRecent.includes(s.id))continue;
      const card=document.createElement('section'),label=document.createElement('p');
      if(s.color&&/^#[a-f0-9]{6}$/i.test(s.color))card.style.borderLeft='4px solid '+s.color;
      label.textContent=(s.tag?'['+s.tag+'] ':'')+s.name+' · '+s.trust+' · '+s.region+' · '+s.map+' · Team deathmatch · '+s.players+'/'+s.capacity+' · '+s.phase+' — '+s.description+' '+s.rules;
      if(s.version)label.textContent+=' · v'+s.version+' · '+(s.openSeats??0)+' public seats · Starts at '+s.minPlayers+
        (s.ai==='off'?' (even teams only)':' · AI balances uneven teams')+(s.rotation&&s.rotation.length>1?' · Rotation: '+s.rotation.join(' → '):'');
      card.append(label);root.append(card);cards.set(s.id,card);
      if(s.id===this.focusId){
        card.tabIndex=-1;card.focus({preventScroll:true});card.scrollIntoView({block:'nearest'});
        card.onblur=()=>{this.focusId='';};
      }
      const star=this.savedFavorites.includes(s.id);
      this.button(card,star?'Remove favorite':'Favorite',()=>{
        this.savedFavorites=star?this.savedFavorites.filter(id=>id!==s.id):[s.id,...this.savedFavorites].slice(0,32);this.store('favorites',this.savedFavorites);this.render();
      });
      const ms=this.latency.get(s.endpoint);
      const ping=this.button(card,ms===undefined?'Check latency':ms+' ms · Check again',async()=>{
        ping.disabled=true;
        const u=address(s.endpoint);u.protocol=u.protocol==='wss:'?'https:':'http:';u.pathname='/health';
        try{
          const at=performance.now();
          const response=await fetch(u,{credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(4000)});
          if(!response.ok)throw Error();
          if(!root.contains(ping))return;
          const elapsed=Math.round(performance.now()-at);
          this.latency.set(s.endpoint,elapsed);
          ping.textContent=elapsed+' ms · Check again';
          if(this.order==='Best connection')for(const host of rankHosts(this.servers,this.latency)){
            const entry=cards.get(host.id);if(entry)root.append(entry);
          }
        }catch{if(root.contains(ping))this.latency.delete(s.endpoint);ping.textContent='Unavailable';}
        finally{ping.disabled=false;}
      });
      if(!s.locked&&!this.waiting)this.button(card,'Wait for a seat · 10 min',()=>this.send({t:'community',action:'wait',id:s.id}));
      const secret=document.createElement('input');secret.type='password';secret.autocomplete='off';secret.placeholder='Server access code';
      if(s.locked)card.append(secret);
      for(const party of [false,true]){
        this.button(card,party?'Invite party':'Join',()=>this.send({t:'community',action:'join',id:s.id,party,password:secret.value})).disabled=s.phase!=='queue'||s.players>=s.capacity;
      }
    }
  }
}
