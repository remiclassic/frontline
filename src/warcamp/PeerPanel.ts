import {storyTable,type StudyMessage} from './StoryTable';
import {PeerWake,previousWake} from './PeerWake';
import type {Captain} from '../core/Captain';
import type {Deployment} from '../sim/LiveInfantry';
import {practiceLabels,practiceMenu} from './PeerChoices';
import {validStep,type PracticeStep} from './PeerProtocol';
import type {VoiceTicket} from './VoiceChat';

export type PeerListing={id:string;name:string;host:string;activity:string;mode:string;map:string;mapName:string;
  players:number;limit:number;privacy:'public'|'friends'|'guild';friend:boolean;guild:boolean;relayOnly:boolean;
  locked:boolean;playing:boolean;region:string;goal?:number;minutes?:number;late:boolean};
export type PeerRoster={t:'peer';event:'roster';room:string;epoch:number;host:string;me:string;limit:number;relayOnly:boolean;
  goal?:number;minutes?:number;late?:boolean;privacy?:string;locked?:boolean;sealed?:boolean;
  partySave?:boolean;wakeStart?:string;study?:StudyMessage['study'];saved?:boolean;
  journey?:{id:string;index:number;round:number;reserves:number;supplies:number};
  map:string;activity:string;playing:boolean;code:string;players:{id:string;name:string;connected:boolean;reserve?:boolean;captain:Captain;setup:Omit<Deployment,'squad'>}[]};

type Signal={t:'peer';event:'signal';room:string;epoch:number;from:string;description?:RTCSessionDescriptionInit;candidate?:RTCIceCandidateInit};
export type PeerMessage=PeerRoster|Signal|{t:'peer';event:'error'|'left'|'revoke';message:string}|
  {t:'peer';event:'list';listings:Omit<PeerListing,'mapName'|'mode'>[]}|
  {t:'peer';event:'ice';room:string;epoch:number;servers:RTCIceServer[];heavy:boolean}|
  {t:'peer';event:'retry';room:string;epoch:number;from:string}|{t:'peer';event:'voice';ticket:VoiceTicket};
type Link={pc:RTCPeerConnection;channel?:RTCDataChannel;relay:boolean;waiting:boolean;pending:RTCIceCandidateInit[];
  rewound?:boolean;catchup?:number;
  repaired?:number;
  task:Promise<void>;next?:number;timer:number;last:number;count:number};
export class PeerPanel{
  enabled=false;
  listings:PeerListing[]=[];
  onListings?:()=>void;
  private available=false;
  private selected='';
  private direct=false;
  room?:PeerRoster;
  private links=new Map<string,Link>();
  private worker?:Worker|PeerWake;
  private ice?:RTCIceServer[];
  private pending:Signal[]=[];
  private history:{raw:string;check:number}[]=[];
  private bytes=0;
  private promoted=false;
  private reported?:boolean;
  private closing=0;
  private conclusion?:{win:boolean;reserves:number}|null;
  constructor(private root:HTMLDetailsElement,private send:(m:object)=>void,private play:(r:PeerRoster)=>void,
    private frame:(m:object)=>void,private leave:(reason:string)=>void,private network:(status:string)=>void){
    root.innerHTML=`<summary>Create server · browser practice</summary>
      <small>Unranked practice · No XP or loot. The host controls the match. Keep the host tab active.
      Direct connections may reveal your IP address to other players. Relay only hides it and requires available relay capacity.</small>
      <section><label><input type="checkbox" data-peer="relay"> Relay only</label>
      <div data-peer="advanced" hidden>
        <label>Host visibility <select aria-label="Room visibility"><option value="private">Private · code only</option><option value="friends">Friends only</option><option value="guild">Guild only</option><option value="public">Public listing</option></select></label>
        <label>Room password <input type="password" autocomplete="off" aria-label="Room password" placeholder="Optional · 4–64 characters" maxlength="64"></label>
        <label><input type="checkbox" data-peer="direct"> Allow direct connections in listed rooms and share my IP with peers</label>
        <label><input type="checkbox" data-peer="late"> Allow late arrivals in reserved rifleman seats</label>
        <div data-peer="rules"><label>Score limit <select aria-label="Score limit"><option>10</option><option selected>20</option><option>40</option></select></label>
          <label>Minutes <select aria-label="Practice minutes"><option>3</option><option selected>5</option><option>10</option></select></label></div>
      </div>
      <div><select aria-label="Practice activity"></select><select aria-label="Practice map"></select>
      <small data-peer="capacity"></small><label hidden data-resume><input type="checkbox" data-peer="fresh"> Start over instead of resuming practice</label><label hidden data-party-save><input type="checkbox" data-peer="partySave"> Resume my last guest checkpoint separately</label><small data-save-info></small>
      <select aria-label="Player limit"><option>2</option><option selected>4</option><option>6</option><option>8</option></select>
      <button data-peer="host">Create server</button></div>
      <input maxlength="10" aria-label="Practice code" placeholder="Practice code"><button data-peer="join">Join server</button>
      <div data-peer="browser" hidden><button data-peer="list">Find browser games</button><div data-peer="results"></div></div></section>
      <section hidden><strong></strong> <button data-peer="copy">Copy code</button><button data-peer="link">Copy invite link</button><p></p>
      <button data-peer="start">Start match</button><button data-peer="leave">Leave server</button><div class="lc-study peer-story" hidden></div></section><output></output>`;
    const options=practiceMenu(root),relay=this.fieldInput('relay'),code=this.fieldInput('code');
    const password=this.fieldInput('password'),late=this.fieldInput('late'),direct=this.fieldInput('direct');
    const select=(label:string)=>root.querySelector<HTMLSelectElement>('[aria-label="'+label+'"]')!;
    const rules=root.querySelector<HTMLElement>('[data-peer=rules]')!;
    const refresh=()=>{
      const activity=options().activity;
      const run=activity==='story'||activity==='blackwake'||activity.startsWith('campaign:');
      root.querySelector<HTMLElement>('[data-resume]')!.hidden=!run;
      root.querySelector<HTMLElement>('[data-save-info]')!.textContent=!run?'':activity==='blackwake'?
        'Resume your Captain’s practice checkpoint across devices. Two players share the expedition.':
        'Resume the host practice checkpoint. Your solo campaign and official rewards stay separate.';
      this.fieldInput('fresh').checked=false;
      root.querySelector<HTMLElement>('[data-party-save]')!.hidden=!run;
      root.querySelector<HTMLInputElement>('[data-peer=partySave]')!.checked=false;
      rules.hidden=!['duel','wild'].includes(activity);
    };
    const partySave=root.querySelector<HTMLInputElement>('[data-peer=partySave]')!;
    partySave.onchange=()=>{if(partySave.checked)this.fieldInput('fresh').checked=false;};
    this.fieldInput('fresh').onchange=()=>{if(this.fieldInput('fresh').checked)partySave.checked=false;};
    refresh();select('Practice activity').addEventListener('change',refresh);
    code.oninput=()=>{this.selected='';this.note('');};
    const button=(id:string)=>root.querySelector<HTMLButtonElement>('[data-peer="'+id+'"]')!;
    const invite=/^#practice=([0-9a-f]{10})$/i.exec(location.hash);
    if(invite){code.value=invite[1].toUpperCase();root.open=true;}
    button('list').onclick=()=>this.refresh();
    button('host').onclick=()=>{
      const privacy=select('Room visibility').value;
      if(privacy==='public'&&options().limit>8)return this.note('Public games support up to 8 players. Choose a smaller player limit.');
      if(password.value&&password.value.length<4)return this.note('Use at least four password characters.');
      if(this.available&&privacy!=='private'&&!relay.checked&&!direct.checked)return this.note('Choose Relay only or explicitly allow direct connections.');
      const fresh=this.fieldInput('fresh').checked;
      if(fresh&&!confirm('Replace the host practice checkpoint when the story advances?'))return;
      const wakeStart=!fresh&&options().activity==='blackwake'?previousWake():undefined;
      const resumeGuest=partySave.checked;
      this.command('host',{...options(),fresh,partySave:resumeGuest,wakeStart:resumeGuest?undefined:wakeStart,relayOnly:relay.checked,...this.available&&{
        privacy,late:late.checked&&options().activity!=='story',password:password.value,allowDirect:direct.checked,
        ...!rules.hidden&&(+select('Score limit').value!==20||+select('Practice minutes').value!==5)&&
          {goal:+select('Score limit').value,minutes:+select('Practice minutes').value}
      }});
    };
    button('join').onclick=()=>{
      const listing=this.listings.find(q=>q.id===this.selected);
      if(this.selected&&(!listing||!this.available))return this.note('Listing expired. Refresh browser games.');
      if(listing&&!listing.relayOnly&&(relay.checked||!direct.checked))return this.note('This game uses direct connections. Review the IP sharing option first.');
      if(listing?.locked&&!password.value)return this.note('Enter the room password.');
      const invite=code.value.trim().toUpperCase();
      if(!listing&&!/^[A-F0-9]{10}$/.test(invite))return this.note('Enter a ten-character practice code.');
      this.command('join',{...(listing?{listing:listing.id}:{code:invite}),relayOnly:relay.checked,
        ...(this.available&&{password:password.value,allowDirect:direct.checked})});
    };
    button('leave').onclick=()=>this.reset();
    button('start').onclick=()=>this.command('start');
    const copy=async(link:boolean)=>{
      if(!this.room)return;
      const prefix=link?location.origin+location.pathname+'#practice=':'';
      try{await navigator.clipboard.writeText(prefix+this.room.code);this.note(link?'Invite link copied.':'Code copied.');}
      catch{this.note('Select the code to copy it.');}
    };
    button('copy').onclick=()=>void copy(false);
    button('link').onclick=()=>void copy(true);
  }
  private fieldInput(key:string){
    const selector=key==='password'?'[type=password]':key==='code'?'[aria-label="Practice code"]':'[data-peer="'+key+'"]';
    return this.root.querySelector<HTMLInputElement>(selector)!;
  }
  directory(enabled:boolean){
    this.available=enabled;
    for(const key of ['advanced','browser'])this.root.querySelector<HTMLElement>('[data-peer='+key+']')!.hidden=!enabled;
    this.selected='';this.fieldInput('password').value='';this.fieldInput('direct').checked=false;
    this.show([]);
  }
  invite(){
    this.root.open=true;this.root.scrollIntoView({block:'center'});
    this.root.querySelector<HTMLButtonElement>('[data-peer=link]')!.click();
  }
  refresh(){if(this.enabled&&this.available&&!this.room)this.command('list');}
  openBrowser(intent:'host'|'browse'|'join',code=''){
    this.root.open=true;
    this.selected='';
    if(intent==='browse')this.refresh();
    const listing=this.listings.find(q=>q.id===code);
    if(intent==='join'){
      if(code)this.fieldInput('code').value='';
      if(listing){
        this.selected=listing.id;
        this.note('Selected '+listing.name+' · '+listing.mode+' · '+(listing.relayOnly?'Relay only':'Direct IP sharing')+(listing.locked?' · Password required':'')+'. Press Join server to confirm.');
      }else if(code&&/^[A-Fa-f0-9]{10}$/.test(code))this.fieldInput('code').value=code.toUpperCase();
      else if(code)this.note('This listing is no longer available.');
    }
    this.root.scrollIntoView({block:'nearest'});
    if(intent==='join')(listing?.locked?this.fieldInput('password'):this.fieldInput('code')).focus();
  }
  private show(rows:PeerListing[]){
    this.listings=rows;
    const results=this.root.querySelector<HTMLElement>('[data-peer=results]')!;
    results.replaceChildren();
    for(const q of rows){
      const b=document.createElement('button');b.type='button';
      b.textContent=q.name+' · '+q.mode+' · '+q.mapName+' · '+q.players+'/'+q.limit+
        (q.locked?' · Password':'')+(q.playing?' · In progress':'')+(q.relayOnly?' · Relay only':' · Direct');
      b.onclick=()=>this.openBrowser('join',q.id);results.append(b);
    }
    if(!rows.length)results.textContent='No open games listed.';
    this.onListings?.();
  }
  command(action:string,data:object={}){
    if(this.direct)return;
    this.send({t:'peer',action,room:this.room?.room,epoch:this.room?.epoch,...data});
  }
  startDirect(room:PeerRoster,pc:RTCPeerConnection,channel:RTCDataChannel){
    this.reset(false);this.direct=true;this.room=room;
    this.play(room);
    if(this.room!==room){pc.close();return;}
    this.run(room);
    this.link(room.players.find(p=>p.id!==room.me)!.id,[],false,{pc,channel});
  }
  private note(s:string){this.root.querySelector('output')!.textContent=s;if(this.room?.playing)this.network(s);}
  private render(){
    const r=this.room,[form,lobby]=this.root.querySelectorAll('section');
    form.hidden=!!r;lobby.hidden=!r;
    if(!r)return;
    const links=[...this.links.values()],open=links.filter(l=>l.channel?.readyState==='open');
    const host=r.host===r.me;
    const status=(host?'Hosting':'Guest')+' · '+(open.some(l=>l.relay)?'Relay':open.length?'Direct':'Waiting')+' · '+open.length+' connected';
    this.root.querySelector('strong')!.textContent=r.code;
    this.root.querySelector('p')!.textContent=r.players.filter(p=>p.connected).map(p=>p.name).join(', ')+' · '+status+
      (r.sealed?' · Closed to new arrivals':r.privacy?' · '+r.privacy:'')+(r.locked?' · Password protected':'')+
      (r.journey?' · Campaign practice · '+r.journey.id+' | Mission '+(r.journey.index+1)+(r.saved?' | Checkpoint saved':''):'');
    const start=this.root.querySelector<HTMLButtonElement>('[data-peer=start]')!;
    const panel=this.root.querySelector<HTMLElement>('.peer-story')!;
    panel.hidden=!r.study||r.playing;
    if(!panel.hidden&&r.study?.run){
      const d=r.study;
      storyTable(panel,{t:'study',study:d,room:r.room,book:r.study.run.book,practice:true,stored:r.saved},
        host,r.me,r.players,(a)=>this.command('study',{a,rev:d.rev}));
    }
    start.hidden=!host||r.playing||!!r.study;start.disabled=!open.length||open.length!==r.players.length-1;
    if(r.playing){
      this.network(status+(r.epoch>1?' · Connected to the current host':''));
      if(host&&!this.promoted&&open.length===r.players.filter(p=>p.connected).length-1){
        this.promoted=true;
        if(this.conclusion!==undefined)this.schedule();
        else this.worker?.postMessage({host:true});
      }
    }
  }
  private drop(id:string){
    const l=this.links.get(id);if(!l)return;
    clearTimeout(l.timer);this.links.delete(id);l.pc.close();
  }
  private clear(migrate=false){
    for(const id of this.links.keys())this.drop(id);
    this.ice=undefined;this.pending=[];this.reported=undefined;clearTimeout(this.closing);
    if(!migrate){
      this.worker?.terminate();this.worker=undefined;this.history=[];this.bytes=0;this.promoted=false;this.conclusion=undefined;
    }
  }
  reset(send=true){
    if(send&&this.room)this.command('leave');
    this.clear();this.room=undefined;this.direct=false;this.note('');this.render();
    this.fieldInput('password').value='';this.fieldInput('direct').checked=false;this.selected='';this.show([]);
  }
  receive(m:PeerMessage){
    if(m.event==='list'){
      if(this.available&&!this.room&&Array.isArray(m.listings))this.show(m.listings.slice(0,32).flatMap(q=>{
        const labels=practiceLabels(q.map,q.activity);
        return labels&&/^[a-f0-9]{32}$/.test(q.id)?[{...q,...labels}]:[];
      }));
      return;
    }
    if(m.event==='left'||m.event==='revoke'){
      const reason=m.message||'Relay disabled. Practice room closed.';
      this.reset(false);this.note(reason);this.leave(reason);return;
    }
    if(m.event==='error'){this.note(m.message);return;}
    if(m.event==='roster'){
      this.fieldInput('password').value='';
      const fresh=this.room?.room!==m.room||this.room.epoch!==m.epoch;
      if(fresh){
        this.clear(this.room?.room===m.room&&this.room.journey?.round===m.journey?.round&&m.playing);
        this.commandFor(m);
      }
      const debrief=this.room?.playing&&m.study&&!m.playing;
      this.room=m;this.note('');
      if(debrief)this.frame({backToStory:true});
      if(m.playing){
        this.play(m);
        if(this.room!==m)return;
        if(!this.worker)this.run(m);
        this.worker?.postMessage({roster:m.players});
        if(m.host!==m.me)this.resume();
        else for(const l of this.links.values())if(l.next===undefined&&l.channel?.readyState==='open')
          l.channel.send('{"t":"sync"}');
      }
      this.connect();this.render();return;
    }
    const r=this.room;
    if(!r||!('room' in m)||r.epoch!==m.epoch||r.room!==m.room)return;
    if(m.event==='signal'){
      if(!this.ice){if(this.pending.length<80)this.pending.push(m);return;}
      this.signal(m);
    }else if(m.event==='retry')this.retry(m.from,false);
    else if(m.event==='ice'){
      if(!this.ice){this.ice=m.servers;this.connect();for(const s of this.pending)this.signal(s);this.pending=[];}
      else if(m.heavy)for(const [id,l] of this.links)if(l.waiting){
        this.drop(id);this.link(id,m.servers,true);
        for(const s of this.pending.filter(s=>s.from===id))this.signal(s);
        this.pending=this.pending.filter(s=>s.from!==id);
      }
    }
  }
  private commandFor(m:PeerRoster){this.send({t:'peer',action:'ice',room:m.room,epoch:m.epoch,heavy:m.relayOnly});}
  private connect(){
    const r=this.room!;
    for(const id of this.links.keys())if(!r.players.some(q=>q.id===id&&q.connected))this.drop(id);
    if(this.ice)for(const q of r.players)if(q.connected&&q.id!==r.me&&(r.me===r.host||q.id===r.host)&&!this.links.has(q.id))
      this.link(q.id,this.ice,r.relayOnly);
  }
  private retry(id:string,notify:boolean){
    if(this.direct){this.abort('Direct connection ended. Exchange new codes to play again.');return;}
    const l=this.links.get(id);if(!l||l.waiting)return;
    if(l.relay){this.note('Relay failed. Leave and rejoin to reconnect.');return;}
    l.waiting=true;this.note('Connecting through a relay…');
    this.command('ice',{heavy:true,to:notify?id:undefined});
  }
  private link(id:string,iceServers:RTCIceServer[],relay:boolean,existing?:{pc:RTCPeerConnection;channel:RTCDataChannel}){
    const pc=existing?.pc??new RTCPeerConnection({iceServers,iceTransportPolicy:relay?'relay':'all'});
    const r=this.room!,host=r.me===r.host;
    const l:Link={pc,relay,waiting:false,pending:[],task:Promise.resolve(),last:0,count:0,
      timer:window.setTimeout(()=>this.retry(id,true),12000)};
    this.links.set(id,l);
    const live=()=>this.links.get(id)===l;
    pc.onicecandidate=existing?null:e=>{if(live()&&e.candidate&&(!relay||e.candidate.type==='relay'))this.command('signal',{to:id,candidate:e.candidate.toJSON()});};
    pc.onconnectionstatechange=()=>{if(live()&&pc.connectionState==='failed')this.retry(id,true);};
    const accept=(c:RTCDataChannel)=>{
      if(!live()||l.channel&&l.channel.readyState!=='closed'||c.label!=='practice'){c.close();return;}
      l.channel=c;
      c.bufferedAmountLowThreshold=16000;
      c.onbufferedamountlow=()=>{if(live()&&host)this.flush(l);};
      const opened=()=>{
        if(!live())return;
        clearTimeout(l.timer);
        // Telemetry is per account. A sixteen-seat host must still have
        // signaling credit for all simultaneous offers during promotion.
        const relayed=[...this.links.values()].some(q=>q.relay&&q.channel?.readyState==='open');
        if(this.reported!==relayed){this.command('connected',{relay:relayed});this.reported=relayed;}
        this.note('');this.render();if(!host)this.resume();
      };
      if(c.readyState==='open')opened();else c.onopen=opened;
      c.onclose=()=>{
        if(!live()||l.channel!==c)return;
        // A channel can close while the underlying ICE/DTLS pair is still
        // healthy. Only the host reopens it; the guest requests its tail.
        if(pc.connectionState==='connected'&&(!l.repaired||performance.now()-l.repaired>3000)){
          l.repaired=performance.now();l.next=undefined;l.catchup=undefined;l.rewound=false;
          l.channel=undefined;clearTimeout(l.timer);l.timer=window.setTimeout(()=>this.retry(id,true),7000);
          if(host)accept(pc.createDataChannel('practice',{ordered:true}));
        }else this.retry(id,true);
      };
      c.onmessage=e=>{
        if(!live()||!this.room?.playing||typeof e.data!=='string'||e.data.length>(host?256:64000))return;
        if(performance.now()-l.last>=1000){l.last=performance.now();l.count=0;}
        if(!host){
          // Either the signaling roster or RTC data can arrive first.
          if(e.data==='{"t":"sync"}'){this.resume();return;}
          this.receiveTurn(e.data,l);return;
        }
        if(++l.count>90)return;
        try{
          const msg=JSON.parse(e.data);
          if(Array.isArray(msg)&&msg.length<=9&&msg.every(Number.isFinite))this.worker?.postMessage({id,controls:msg});
          else if(msg?.t==='resume'&&l.next===undefined&&Number.isInteger(msg.n)&&msg.n>=0){
            if(msg.n>this.history.length||msg.n&&this.history[msg.n-1].check!==msg.check){
              c.send('{"t":"rewind"}');l.next=0;
            }else l.next=Number(msg.n);
            if(l.next<this.history.length)c.send(JSON.stringify({t:'catchup',until:this.history.length}));
            this.flush(l);
          }
        }catch{}
      };
    };
    if(existing){
      if(!host)pc.ondatachannel=e=>accept(e.channel);
      else pc.ondatachannel=e=>e.channel.close();
      accept(existing.channel);
    }else if(host){
      accept(pc.createDataChannel('practice',{ordered:true}));
      l.task=pc.setLocalDescription().then(()=>{if(live())this.command('signal',{to:id,description:pc.localDescription});}).catch(()=>{if(live())this.retry(id,true);});
    }else pc.ondatachannel=e=>accept(e.channel);
  }
  private signal(s:Signal){
    const l=this.links.get(s.from);if(!l)return;
    if(l.waiting){if(this.pending.length<80)this.pending.push(s);return;}
    const pc=l.pc;
    l.task=l.task.then(async()=>{
      if(s.candidate){
        if(pc.remoteDescription)await pc.addIceCandidate(s.candidate);
        else if(l.pending.length<32)l.pending.push(s.candidate);
      }else if(s.description){
        await pc.setRemoteDescription(s.description);
        if(s.description.type==='offer'){
          await pc.setLocalDescription();
          if(this.links.get(s.from)===l)this.command('signal',{to:s.from,description:pc.localDescription});
        }
        for(const c of l.pending)await pc.addIceCandidate(c);l.pending=[];
      }
    }).catch(()=>{if(this.links.get(s.from)===l)this.retry(s.from,true);});
  }
  private run(r:PeerRoster){
    const w=this.worker=r.activity==='blackwake'?new PeerWake():new Worker(new URL('./PeerWorker.ts',import.meta.url),{type:'module'});
    if(w instanceof PeerWake)w.checkpoint=value=>{if(this.worker===w)this.command("wakeSave",{value});};
    w.onerror=()=>{if(w===this.worker)this.abort('Practice simulation stopped. Rejoin with the code to recover.');};
    w.onmessage=(e:{data:{packet?:PracticeStep;frame:{phase:string;proceed?:{win:boolean;reserves:number}}}})=>{
      if(w!==this.worker)return;
      const {packet,frame}=e.data;
      if(packet){
        if(!this.append(JSON.stringify(packet),packet.check))return;
        for(const l of this.links.values())this.flush(l);
      }
      this.frame(frame);
      if(frame.phase==='end'){
        this.conclusion=frame.proceed??null;
        if(this.room?.host===this.room?.me)this.schedule();
      }
    };
    w.postMessage({room:r,roster:r.players});
  }
  private schedule(){
    clearTimeout(this.closing);
    this.closing=window.setTimeout(()=>{
      if(!this.room||this.room.host!==this.room.me)return;
      if(this.direct)this.abort('Direct practice complete.');
      else if(this.conclusion)this.command('advance',this.conclusion);
      else this.command('end');
    },7000);
  }
  private abort(reason:string){this.reset();this.leave(reason);}
  private append(raw:string,check:number){
    this.bytes+=raw.length;
    if(this.bytes>48*1024*1024||this.history.length>=54000){
      this.abort('Practice session reached its recovery limit.');return false;
    }
    this.history.push({raw,check});return true;
  }
  private resume(){
    const r=this.room;if(!r?.playing)return;
    const c=this.links.get(r.host)?.channel;
    if(c?.readyState==='open')c.send(JSON.stringify({t:'resume',n:this.history.length,check:this.history.at(-1)?.check??0}));
  }
  private flush(l:Link){
    const c=l.channel;
    if(!c||c.readyState!=='open'||l.next===undefined)return;
    while(l.next<this.history.length&&c.bufferedAmount<48000)c.send(this.history[l.next++].raw);
  }
  input(controls:number[]){
    const r=this.room;if(!r)return;
    if(r.host===r.me)this.worker?.postMessage({id:r.me,controls});
    else{
      const c=this.links.get(r.host)?.channel;
      if(c?.readyState==='open'&&c.bufferedAmount<8192)c.send(JSON.stringify(controls));
    }
  }
  private receiveTurn(raw:string,l:Link){
    const r=this.room;if(!r)return;
    try{
      if(raw==='{"t":"rewind"}'&&this.history.length&&!l.rewound){
        l.rewound=true;this.worker?.terminate();this.history=[];this.bytes=0;this.run(r);return;
      }
      if(raw.length>10000)throw Error();
      const packet=JSON.parse(raw);
      if(packet?.t==='catchup'&&!l.catchup&&Number.isInteger(packet.until)&&packet.until>0&&packet.until<=54000){
        l.catchup=packet.until;return;
      }
      if(!validStep(packet,r.players.length,this.history.at(-1)&&{tick:this.history.length*2,check:this.history.at(-1)!.check}))throw Error();
      if(this.append(raw,packet.check))this.worker?.postMessage({replay:packet,skip:this.history.length<(l.catchup??0)});
    }catch{this.abort('Invalid practice input stream.');}
  }
}
