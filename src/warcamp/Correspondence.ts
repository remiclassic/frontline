import { gameDialog } from '../ui/ScreenExit';
import './correspondence.css';
import {progressStore} from '../core/CaptainStorage';
const displayKey='frontline.warcamp.chat';
const labels:Record<string,string>={s:'Squad',t:'Team',cmd:'Command',v:'Vehicle',camp:'Warcamp',p:'Party',say:'Nearby · 20 m',shout:'Shout · 60 m',world:'World',lfg:'Find a group',g:'Guild',o:'Officers',w:'Whisper',all:'Browser match',me:'Action',system:'System'};
const aliases:Record<string,string>={squad:'s',team:'t',command:'cmd',vehicle:'v',party:'p',local:'say',warcamp:'camp',guild:'g',officer:'o',officers:'o',whisper:'w',reply:'r',match:'all'};
const colors:Record<string,string>={camp:'#edd2a3',p:'#89caff',g:'#ceacff',o:'#f4c4ff',shout:'#ffae68',w:'#ffaaca',all:'#8deae3',lfg:'#ffe58d',system:'#ffcf77'};
type Letter={id:string;at:number;ch:string;name:string;body:string;seat?:string;handle?:string;to?:string;mine?:boolean;history?:boolean;ref?:{kind:string;cls?:string;kit?:string;x?:number;z?:number}};
type Prefs={group?:string;world:boolean;dm:string;guild:boolean;officer:boolean;handle:string;muted:{name:string;handle:string}[]};
export type Postal=Partial<Letter>&{t:'text';prefs?:Prefs;note?:string;more?:number};
type Seat={id:string;captain:{name:string}};
const local=new Set(['camp','p','say','shout','me','all']);
const quick=['Ready!','Follow me!','Regroup!','Need a medic!','Need ammunition!','Defend here!','Attack the objective!','Hold position!','Need transport!','Enemy spotted!','Thanks!','Good game!'];
function button(text:string,fn:()=>void){
 const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;return b;
}
export class Correspondence {
 private dialog=gameDialog('fa-letters', true);
 private hud=document.createElement('div');
 private list:Letter[]=[];
 private sent:string[]=[];
 private cursor=0;
 private unread=0;
 private timer=0;
 private prefs?:Prefs;
 private room='';
 private party=false;
 private match=false;
 private radio=false;
 private community=false;
 tactical(active:boolean,community=false){
   if(active!==this.radio)this.holdDraft();
   this.radio=active;this.community=community;
   this.list=this.list.filter(x=>!['s','t','cmd','v'].includes(x.ch));
   this.choices(true);this.updateStatus();
   if(active)this.note(community?'Team, squad, command and vehicle messages go to this community host.':'Team radio · Active combatants only');
 }
 battleLine(ch:string,name:string,body:string){
   if(this.radio&&['s','t','cmd','v'].includes(ch))this.add({id:crypto.randomUUID(),name,ch,body,at:Date.now()});
 }
 private self='';
 private seats:Seat[]=[];
 private reply?:Letter;
 private dest?:Letter;
 private seen=new Set<string>();
 private bubbles=new Map<string,{until:number;text:string}>();
 private locked=false;
 private tab='All';
 private limit=40;
 private root=<T extends HTMLElement=HTMLElement>(q:string)=>this.dialog.querySelector<T>(q)!;
 private input=()=>this.root<HTMLInputElement>('input[data-compose]');
 private channel=()=>this.root<HTMLSelectElement>('select[data-channel]');
 private send=(m:object)=>this.transmit({t:'text',...m});
 private setting={size:15,fade:9,opacity:94,time:true,filter:true,quiet:false};
 constructor(private transmit:(m:object)=>void,private gesture:(v:'wave'|'sit'|'dance')=>void,private control:(restore:boolean)=>void,signal:AbortSignal){
   try{
     const saved=JSON.parse(progressStore().getItem(displayKey)??localStorage.getItem('fa.chat.ui')??'{}');
     for(const k of ['quiet','time','filter'] as const)if(typeof saved?.[k]==='boolean')this.setting[k]=saved[k];
     for(const [k,min,max] of [['size',13,22],['fade',3,30],['opacity',65,100]] as const){
       if(Number.isInteger(saved?.[k]))this.setting[k]=Math.max(min,Math.min(max,saved[k]));
     }
   }catch{}
   const d=this.dialog,h=this.hud;
   h.id='fa-chat';h.hidden=false;
   h.append(document.createElement('div'),button('Enter to chat',()=>this.open()),button('⚑ Quick',()=>this.open('quick')));
   h.querySelector('button')!.setAttribute('aria-label','Chat');
   d.innerHTML=`<header><b>✦ &nbsp; Messages</b><button data-expand aria-expanded="false">More</button><button data-latest>Latest ↓</button><button data-close aria-label="Close chat">×</button></header>
   <div data-status role="status"></div><nav></nav><input data-search type="search" placeholder="Search loaded messages" aria-label="Search messages">
   <section data-lines role="log"></section><aside></aside>
   <form><select data-channel aria-label="Send to"></select><input data-compose autocomplete="off" maxlength="160" placeholder="Message or /help" aria-label="Write message"><button>Send</button></form>
   <div data-hint></div><footer><button data-quick>⚑ Quick calls</button><button data-prefs>Settings</button><button data-more disabled>Older</button></footer>
   <section data-wheel hidden></section>
   <section data-options hidden>
   <label>Whispers <select data-dm><option value="friends">Friends only</option><option value="open">Friends + camp</option><option value="off">Off</option></select></label>
   <label><input type="checkbox" data-world> Join World chat</label>
   <label><input type="checkbox" data-check="quiet"> Hide message previews</label>
   <label><input type="checkbox" data-check="time"> Timestamps</label>
   <label><input type="checkbox" data-check="filter"> Filter strong language</label>
   <label>Text size <input type="range" min="13" max="22" data-range="size"></label>
   <label>Fade (s) <input type="range" min="3" max="30" data-range="fade"></label>
   <label>Opacity <input type="range" min="65" max="100" data-range="opacity"></label>
   <small>Whispers and guild messages are kept for up to 14 days. Reports include the selected text for up to 30 days. Other chat lasts this session.</small>
   <div data-muted></div></section>`;
   document.body.append(h,d);
   this.choices(true);this.updateStatus();
   const bar=this.root('header b');
   const fitKeyboard=()=>{
     if(!visualViewport||!document.body.classList.contains('touch'))return;
     d.style.setProperty('--chat-height',visualViewport.height+'px');
     d.style.setProperty('--chat-offset',visualViewport.offsetTop+'px');
   };
   visualViewport?.addEventListener('resize',fitKeyboard,{signal});
   visualViewport?.addEventListener('scroll',fitKeyboard,{signal});
   fitKeyboard();
   bar.style.cssText='cursor:move;touch-action:none';
   const position=(x:number,y:number)=>{
     d.style.left=Math.max(0,Math.min(innerWidth-d.offsetWidth,x))+'px';
     d.style.top=Math.max(0,Math.min(innerHeight-d.offsetHeight,y))+'px';d.style.bottom='auto';
   };
   let ox=0,oy=0;
   bar.onpointerdown=e=>{ox=e.clientX-d.offsetLeft;oy=e.clientY-d.offsetTop;bar.setPointerCapture(e.pointerId)};
   bar.onpointermove=e=>{if(bar.hasPointerCapture(e.pointerId))position(e.clientX-ox,e.clientY-oy)};
   window.addEventListener('resize',()=>{if(d.open&&d.style.left)position(d.offsetLeft,d.offsetTop)},{signal});
   this.root('[data-options]').append(button('Reset position',()=>{for(const k of ['left','top','bottom','width','height'])d.style.removeProperty(k)}));
   this.root('[data-close]').onclick=()=>d.close();
   const expand=this.root('[data-expand]');
   expand.onclick=()=>{
     const full=d.classList.toggle('expanded');
     expand.setAttribute('aria-expanded',String(full));expand.textContent=full?'Less':'More';
     if(!full){
       this.tab='All';this.root<HTMLInputElement>('[data-search]').value='';
       this.root('[data-options]').hidden=true;this.root('[data-wheel]').hidden=true;
       this.paint();this.input().focus();
     }
     if(d.style.left)position(d.offsetLeft,d.offsetTop);
   };
   this.root('[data-latest]').onclick=()=>{this.root('[data-lines]').scrollTop=1e7};
   this.root('[data-quick]').onclick=()=>this.root('[data-wheel]').toggleAttribute('hidden');
   this.root('[data-prefs]').onclick=()=>this.root('[data-options]').toggleAttribute('hidden');
   this.root('[data-search]').oninput=()=>this.paint();
   this.root('form').onsubmit=e=>{e.preventDefault();this.submit()};
   this.channel().onchange=()=>{this.review=false;this.updateStatus();this.channel().querySelector('option[value=w]')?.remove();this.dest=undefined;this.input().placeholder='Message or /help';this.input().focus()};
   for(const tab of ['All','Nearby','Party','Social','Whispers','System']){
     this.root('nav').append(button(tab,()=>{this.tab=tab;this.paint()}));
   }
   for(const line of quick)this.root('[data-wheel]').append(button(line,()=>{this.submit(line);this.root('[data-wheel]').hidden=true}));
   for(const el of d.querySelectorAll<HTMLInputElement>('[data-check],[data-range]')){
     const k=(el.dataset.check||el.dataset.range)! as keyof typeof this.setting;
     if(el.dataset.check)el.checked=!!this.setting[k];else el.value=String(this.setting[k]);
     el.oninput=()=>{
       Object.assign(this.setting,{[k]:el.dataset.check?el.checked:+el.value});
       try{progressStore().setItem(displayKey,JSON.stringify(this.setting))}catch{}
       this.paint();
     };
   }
   for(const q of ['[data-dm]','[data-world]'])this.root(q).onchange=()=>this.send({action:'prefs',dm:this.root<HTMLSelectElement>('[data-dm]').value,world:this.root<HTMLInputElement>('[data-world]').checked});
   d.onclose=()=>{this.review=false;this.updateStatus();if(this.locked)this.control(true);this.locked=false;this.root('aside').replaceChildren();this.dest=undefined;this.choices(true);this.input().placeholder='Message or /help';this.input().value=''};
   this.input().oninput=()=>this.suggest();
   window.addEventListener('keydown',e=>{
     if(!d.open&&(e.ctrlKey||e.metaKey||e.altKey))return;
     if(!d.open){
       if(e.isComposing||e.repeat||document.querySelector('dialog:modal')||(!document.pointerLockElement&&(e.target as HTMLElement)?.closest?.('input,select,textarea,[contenteditable],button:focus-visible')))return;
       if(!['Enter','/'].includes(e.key))return;
       e.preventDefault();e.stopImmediatePropagation();this.open(e.key==='/'?'/':e.shiftKey?'quick':'');return;
     }
     e.stopImmediatePropagation();
     if(e.isComposing)return;
     if(e.key==='Escape'){e.preventDefault();d.close();return}
     if(e.target===this.input()&&e.key==='Enter'){e.preventDefault();if(!e.repeat)this.submit();return}
     if(e.target!==this.input())return;
     if(e.key==='Tab'){
       e.preventDefault();const c=this.channel();c.selectedIndex=(c.selectedIndex+(e.shiftKey?-1:1)+c.length)%c.length;c.dispatchEvent(new Event('change'));
     }else if(['ArrowUp','ArrowDown'].includes(e.key)){
       e.preventDefault();this.cursor=Math.max(0,Math.min(this.sent.length,this.cursor+(e.key==='ArrowUp'?-1:1)));this.input().value=this.sent[this.cursor]??'';
     }else if(e.key==='PageUp'||e.key==='PageDown'){
       e.preventDefault();this.root('[data-lines]').scrollBy(0,e.key==='PageUp'?-170:170);
     }
   },{capture:true,signal});
   signal.addEventListener('abort',()=>{clearTimeout(this.timer);d.remove();h.remove()});
 }
 private offline='Connecting…';
 private review=false;
 // Never silently redirect an unfinished whisper or party message to a new audience.
 private holdDraft(){
   if(this.dialog.open&&this.input().value.trim())this.review=true;
 }
 get ready(){return this.radio||!!(this.room&&this.prefs)}
 status(text:string){this.offline=text;this.updateStatus()}
 private updateStatus(){
   const line=this.root('[data-status]');
   line.hidden=this.ready&&!this.review;
   line.textContent=!this.ready?this.offline:this.review?'Draft saved. Choose a channel or press Tab to confirm who will receive it.':'';
   this.root<HTMLButtonElement>('form button').disabled=!this.ready||this.review;
 }
 get typing(){return this.dialog.open}
 open(mode=''){
   if(this.dialog.open)return;
   this.locked=!!document.pointerLockElement;this.tab='All';this.root<HTMLInputElement>('[data-search]').value='';
   this.control(false);this.dialog.showModal();this.unread=0;
   this.root('[data-wheel]').hidden=mode!=='quick';
   this.root('[data-options]').hidden=true;
   if(mode==='/')this.input().value='/';
   this.paint();this.input().focus({preventScroll:true});this.suggest();
 }
 compose(text:string){this.open();this.input().value=text;this.suggest()}
 private suggest(){
   const hint=this.root('[data-hint]'),s=this.input().value.toLowerCase();
   hint.replaceChildren();
   if(!/^\/[a-z]*$/.test(s))return;
   for(const cmd of [...Array.from(this.channel().options,o=>o.value),'help','roll','ready','me','wave','dance','sit','kit','where','clear',...(this.reply?['r']:[])].filter(c=>('/'+c).startsWith(s)).slice(0,7))
     hint.append(button('/'+cmd,()=>{this.input().value='/'+cmd+' ';hint.replaceChildren();this.input().focus()}));
 }
 private choices(reset=false){
   const c=this.channel(),old=c.value,p=this.prefs;
   const choices=[...(this.radio?['t','s','cmd','v']:[]),...(this.match?['all']:[]),...(this.party?['p']:this.match||this.radio?[]:['camp']),...(!this.match&&!this.radio?['say','shout']:[]),...(p?.guild?['g']:[]),...(p?.officer?['o']:[]),...(p?.world?['world']:[]),'lfg'];
   c.replaceChildren(...(this.radio&&!this.community?choices.slice(0,4):choices).map(k=>new Option(labels[k],k)));
   if(!reset&&this.dest){c.add(new Option('Whisper','w'));c.value='w'}
   else if(!reset&&choices.includes(old))c.value=old;
 }
 context(room:string,party:boolean,players:Seat[],self:string,match:boolean){
   const moved=room!==this.room||match!==this.match;
   if(moved&&this.room)this.holdDraft();
   this.self=self;this.seats=players;this.party=party;this.room=room;this.match=match;
   if(moved){
     this.list=this.list.filter(x=>!local.has(x.ch));this.sent=[];this.cursor=0;this.bubbles.clear();this.dest=undefined;
     this.root('aside').replaceChildren();this.choices(true);
     this.note(match?'Browser match · Practice':party?'Private Warcamp · Party chat':'Public Warcamp · Camp chat');
   }
   this.updateStatus();
 }
 reset(){
   this.holdDraft();this.radio=this.party=this.match=this.community=false;this.list=[];this.room='';this.seats=[];this.root<HTMLInputElement>('[data-search]').value='';this.sent=[];this.bubbles.clear();this.seen.clear();
   this.dest=this.reply=this.prefs=undefined;this.input().placeholder='Message or /help';this.unread=0;this.choices(true);this.updateStatus();this.paint();
 }
 bubble(id:string){const b=this.bubbles.get(id);return b&&b.until>performance.now()?b.text:''}
 receive(m:Postal){
   if(m.prefs){
     const p=m.prefs;
     if(this.prefs?.handle!==p.handle)this.list=[];
     if(!p.officer||p.group!==this.prefs?.group)this.list=this.list.filter(x=>x.ch!=='o');
     if(!p.guild||p.group!==this.prefs?.group)this.list=this.list.filter(x=>x.ch!=='g');
     if(!p.world)this.list=this.list.filter(x=>x.ch!=='world');
     this.list=this.list.filter(x=>!p.muted.some(q=>q.handle===x.handle));
     const previous=this.channel().value;
     this.prefs=p;this.choices();
     if(previous!==this.channel().value)this.holdDraft();
     this.updateStatus();
     this.root<HTMLSelectElement>('[data-dm]').value=p.dm;this.root<HTMLInputElement>('[data-world]').checked=p.world;
     this.root('[data-muted]').replaceChildren(...p.muted.map(q=>button('Unmute '+q.name,()=>this.send({action:'unmute',target:q.handle}))));
     this.paint();
   }else if(m.note)this.note(m.note);
   else if(m.more!==undefined){
     const b=this.root<HTMLButtonElement>('[data-more]');b.disabled=!m.more;b.onclick=()=>{this.limit+=40;this.send({action:'history',before:m.more})};
   }else if(m.id&&m.ch&&m.name&&m.body&&m.at)this.add(m as Letter);
 }
 private note(body:string){this.add({id:crypto.randomUUID(),at:Date.now(),name:'Frontline',ch:'system',body})}
 private add(m:Letter){
   if(this.seen.has(m.id))return;
   this.seen.add(m.id);if(this.seen.size>500)this.seen.delete(this.seen.values().next().value!);
   this.list.push(m);this.list.sort((a,b)=>a.at-b.at);if(this.list.length>240)this.list.shift();
   if(m.ch==='w'&&!m.mine&&(!this.reply||this.reply.at<m.at))this.reply=m;
   if(m.seat&&!m.history&&['say','shout'].includes(m.ch))this.bubbles.set(m.seat,{until:performance.now()+5500,text:this.clean(m.body).slice(0,65)});
   if(!m.history&&!this.typing){
     if(!m.mine&&m.ch!=='system')this.unread++;
     this.hud.classList.add('recent');clearTimeout(this.timer);
     this.timer=window.setTimeout(()=>this.hud.classList.remove('recent'),this.setting.fade*1000);
   }
   this.paint();
 }
 private clean(s:string){return this.setting.filter?s.replace(/\b(fuck|shit|puta|mierda|merde|putain)\b/giu,'••••'):s}
 private paint(){
   const d=this.dialog,h=this.hud;
   d.style.fontSize=h.style.fontSize=this.setting.size+'px';d.style.setProperty('--alpha',String(this.setting.opacity/100));
   const render=(m:Letter)=>{
     const line=document.createElement('div');
     line.style.color=colors[m.ch]??'#fff';
     const at=this.setting.time?new Date(m.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+' ':'';
     line.textContent=at+'['+labels[m.ch]+'] ';
     const sender=m.ch==='w'&&m.mine?'To '+m.to:m.name;
     if(m.handle&&(!m.mine||m.ch==='w'))line.append(button(sender,()=>this.person(m)));else line.append(sender);
     line.append(' · '+this.clean(m.body));
     if(m.ref){const r=m.ref;line.append(button(r.kind==='kit'?'Inspect kit':'Location',()=>this.note(r.kind==='kit'?r.cls+' · '+r.kit:'Warcamp · X '+r.x+'  Z '+r.z)))}
     const me=this.seats.find(p=>p.id===this.self)?.captain.name;
     if(me&&m.body.toLowerCase().includes('@'+me.toLowerCase()))line.className='mention';
     return line;
   };
   h.querySelector(':scope > button')!.textContent=document.body.classList.contains('touch')?(this.unread?String(Math.min(99,this.unread)):''):'Enter to chat'+(this.unread?' · '+Math.min(99,this.unread):'');
   h.firstElementChild!.replaceChildren(...(this.setting.quiet||document.body.classList.contains('touch')?[]:this.list.filter(x=>!x.history).slice(-4).map(render)));
   if(!d.open)return;
   for(const b of d.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(b.textContent===this.tab));
   const tabs:Record<string,string[]>={Nearby:['say','shout','camp','me'],Party:['p','all','t','s','cmd','v'],Social:['g','o','world','lfg'],Whispers:['w'],System:['system']};
   const query=this.root<HTMLInputElement>('[data-search]').value.toLowerCase();
   const box=this.root('[data-lines]'),follow=box.scrollHeight-box.scrollTop-box.clientHeight<32;
   box.replaceChildren(...this.list.filter(x=>(!tabs[this.tab]||tabs[this.tab].includes(x.ch))&&(x.name+' '+x.body).toLowerCase().includes(query)).slice(-Math.min(this.limit,240)).map(render));
   if(follow)box.scrollTop=1e7;
 }
 private person(m:Letter){
   this.open();
   const a=this.root('aside'),send=(action:string)=>this.send({action,target:m.handle});
   a.replaceChildren(button('Whisper '+(m.to??m.name),()=>{this.dest=m;this.channel().querySelector('option[value=w]')?.remove();this.channel().add(new Option('Whisper → '+(m.to??m.name),'w'));this.channel().value='w';this.input().placeholder='Private to '+(m.to??m.name);this.input().focus();a.replaceChildren()}),
     button('Mute text',()=>{send('mute');a.replaceChildren()}),
     button('Report',()=>{if(confirm('Send this message to moderators for review?'))this.send({action:'report',id:m.id,reason:'other'})}));
   if(m.seat&&!m.mine)for(const [text,action] of [['Invite','invite'],['Block','block']])a.append(button(text,()=>{if(action==='invite'||confirm('Block this account?'))this.transmit({t:'social',action,target:m.seat})}));
   if(m.ch==='w')a.append(button('Clear conversation',()=>{if(confirm('Clear your copy of this conversation?')){send('clear');this.list=this.list.filter(x=>x.ch!=='w'||x.handle!==m.handle);this.paint()}}));
 }
 private submit(phrase?:string){
   const i=this.input(),raw=(phrase??i.value).trim();if(!raw)return;
   if(!this.ready||this.review){this.input().focus();return}
   const match=/^\/(\S+)\s*(.*)$/u.exec(raw),cmd=match?.[1].toLowerCase()??'';
   let ch=cmd?(Object.hasOwn(aliases,cmd)?aliases[cmd]:cmd):this.dest?'w':this.channel().value;
   let body=match?match[2]:raw,target=this.dest?.handle,seat:string|undefined,ref:string|undefined;
   const finish=()=>{if(!phrase){this.sent.push(raw);if(this.sent.length>25)this.sent.shift();this.cursor=this.sent.length;i.value=''}this.dest=undefined;this.choices(true);i.placeholder='Message or /help';this.dialog.close()};
   if(ch==='help'){i.value='';this.tab='All';return this.note('Choose a channel or type / and select a command. /w "Captain name" message · /r reply · /roll · /where · /kit · /ready · /clear. Select any name to whisper, invite, mute or report.')}
   if(['block','invite','mute','unmute','report'].includes(ch)){
     const key=body.toLowerCase();
     const seats=this.seats.filter(q=>q.id!==this.self&&q.captain.name.toLowerCase()===key);
     const hits=this.list.filter(q=>q.handle&&!q.mine&&q.name.toLowerCase()===key);
     const hit=hits.at(-1);
     if(ch==='block'||ch==='invite'){
       if(seats.length!==1)return this.note('Choose one Captain in this camp.');
       if(ch==='invite'||confirm('Block '+seats[0].captain.name+'?'))this.transmit({t:'social',action:ch,target:seats[0].id});
     }else if(ch==='unmute'){
       const names=this.prefs?.muted.filter(q=>q.name.toLowerCase()===key);
       if(names?.length!==1)return this.note('Choose a muted Captain in Settings.');
       this.send({action:'unmute',target:names[0].handle});
     }else{
       if(!hit||new Set(hits.map(x=>x.handle)).size!==1)return this.note('Select a message from one Captain.');
       if(ch==='report'){this.person(hit);return}
       this.send({action:'mute',target:hit.handle});
     }
     finish();return;
   }
   if(ch==='leave'&&this.party&&!this.match){if(confirm('Leave this party and return to public Warcamp?'))this.transmit({t:'hub'});finish();return}
   if(ch==='clear'){this.list=[];finish();this.paint();return}
   if(ch==='wave'||ch==='dance'||ch==='sit'){if(!this.match)this.gesture(ch);finish();return}
   if(ch==='r'){if(!this.reply)return this.note('No whisper to reply to.');ch='w';target=this.reply.handle}
   else if(cmd&&ch==='w'){
     const parts=/^(?:"([^"]+)"|(\S+))\s+(.+)$/u.exec(body);
     const choices=this.seats.filter(q=>q.id!==this.self&&q.captain.name.toLowerCase()===(parts?.[1]??parts?.[2])?.toLowerCase());
     if(!parts||choices.length!==1)return this.note('Use /w "Captain name" message or select a name in chat.');
     seat=choices[0].id;target=undefined;body=parts[3];
   }
   if(['ready','roll','where','kit'].includes(ch)){
     if(ch==='where'||ch==='kit')ref=ch==='where'?'location':'kit';
     body=ch==='ready'?'Ready!':body||(ch==='kit'?'My loadout':'Meet here');ch=this.channel().value;
   }
   if(ch==='me'&&(!body||this.match||this.radio))return this.note('Use /me followed by an action in Warcamp.');
   if(!['w','me'].includes(ch)&&!Array.from(this.channel().options).some(o=>o.value===ch))return this.note('Unavailable here. Try /help.');
   if(!body&&ch!=='w'){this.dest=undefined;this.channel().value=ch;i.value='';return}
   if(['t','s','cmd','v'].includes(ch))this.transmit({t:'radioText',ch,body});
   else this.send({ch,body,seat,target,ref,roll:cmd==='roll'});finish();
 }
}
