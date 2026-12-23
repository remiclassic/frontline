import './GuildPanel.css';

type Send=(message:object)=>void;
type Listing={id:string;name:string;tag:string;emblem:string;banner:string;description:string;open:boolean;count:number;invited?:boolean;pending?:boolean};
type Named={id:string;name:string;locked?:boolean};
type Guild=Listing&{
  rank:string;access:string[];rights:Record<string,string[]>;
  members:{name:string;key:string;rank:string;online:boolean;self:boolean}[];
  targets:Named[];applications:{name:string;key:string}[];
  announcement:string;announcedAt?:number;announcedBy?:string;canClear?:boolean;
  history:{at:number;text:string}[];chat:{at:number;name:string;text:string}[];
  events:{at:number;id:string;title:string;count:number;attending:boolean}[];
  party:{here:boolean;count:number;joinable:boolean}|null;servers:Named[];server?:Named;
};
export type GuildMessage={t:'guild';persistent:boolean;permissions:string[];emblems:string[];banners:string[];listings?:Listing[];guild?:Guild};
export type CampsMessage={t:'camps';rooms:{visibility?:string;host?:string;id:string;current:boolean;count:number;capacity:number;available:number;friends:number;guild:number}[]};

function add<K extends keyof HTMLElementTagNameMap>(root:HTMLElement,tag:K,text=''){
  const element=document.createElement(tag);element.textContent=text;root.append(element);return element;
}
function button(parent:HTMLElement,title:string,action:()=>void,confirm=false){
  const b=add(parent,'button',title);b.type='button';
  b.onclick=()=>{if(!confirm||window.confirm(title+'?'))action()};
  return b;
}
const colors:Record<string,string>={Pine:'#285347',Cobalt:'#294971',Ember:'#823d2c',Gold:'#795925',Plum:'#644269'};
const icons:Record<string,string>={Bell:'🔔',Antler:'🦌',Lantern:'🏮',Shield:'🛡',Oak:'🌳',Star:'★'};
function crest(parent:HTMLElement,row:Listing){
  const card=add(parent,'div');card.className='guild-banner';card.style.backgroundColor=colors[row.banner];
  add(card,'strong',icons[row.emblem]+'  ['+row.tag+'] '+row.name);
  add(card,'small',row.banner+' · '+row.emblem+' · '+row.count+'/64 members');
  if(row.description)add(card,'p',row.description);
}
const date=(n:number)=>new Date(n).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});

export function renderCamps(host:HTMLDetailsElement,m:CampsMessage,send:Send){
  host.replaceChildren();host.hidden=false;
  add(host,'summary','Warcamps · '+m.rooms.length);
  const rooms=[...m.rooms].sort((a,b)=>Number(b.current)-Number(a.current)||b.friends-a.friends||b.guild-a.guild);
  for(const r of rooms){
    const row=add(host,'div');row.className='guild-line';
    add(row,'span',(r.host?r.host+' · '+(r.visibility==='friends'?'Friends Only':'Open party'):'Camp '+r.id)+' · '+r.count+'/'+r.capacity);
    add(row,'small',r.friends+' friends · '+r.guild+' guildmates · '+Math.max(0,r.available)+' openings');
    if(r.current)add(row,'strong','You are here');
    else if(r.available>0)button(row,'Visit camp '+r.id,()=>send({t:'camp',id:r.id}));
    else add(row,'small','Full or reserved');
  }
}
export function renderGuild(host:HTMLDetailsElement,m:GuildMessage,send:Send){
  const g=m.guild,view=g?.id??'directory';
  // Keep open sections and the current draft while other members post.
  const same=host.dataset.view===view;
  const opened=new Set(same?[...host.querySelectorAll<HTMLDetailsElement>('details[open]')].map(d=>d.dataset.section):[]);
  const focused=document.activeElement;
  const draft=same&&focused instanceof HTMLInputElement&&host.contains(focused)&&focused.type!=='checkbox'
    ?{key:focused.dataset.key,value:focused.value,start:focused.selectionStart,end:focused.selectionEnd}:null;
  host.dataset.view=view;host.replaceChildren();host.hidden=false;
  add(host,'summary',g?'Guild · ['+g.tag+'] '+g.name:'Guild hall · '+(m.listings?.length??0)+' listings');
  add(host,'small',m.persistent?'Local guild records saved on this server.':'Local preview · guilds reset when this server restarts.');
  const command=(action:string,extra:object={})=>send({t:'guild',guild:g?.id,action,...extra});
  const section=(name:string)=>{
    const d=add(host,'details');d.dataset.section=name;d.open=opened.has(name);add(d,'summary',name);return d;
  };
  const input=(root:HTMLElement,name:string,max:number,value='',type='text')=>{
    const el=add(add(root,'label',name),'input');el.type=type;el.value=value;el.maxLength=max;el.dataset.key=name;return el;
  };
  const choice=(root:HTMLElement,name:string,list:string[],value?:string)=>{
    const el=add(add(root,'label',name),'select');
    for(const option of list)el.add(new Option(option,option,false,value===option));
    return el;
  };
  const editor=()=>{
    const d=section(g?'Edit guild':'Found a guild');
    const name=input(d,'Guild name',30,g?.name),tag=input(d,'Tag · 2–5 letters or numbers',5,g?.tag);
    const description=input(d,'Description',96,g?.description);
    const emblem=choice(d,'Emblem',m.emblems,g?.emblem),banner=choice(d,'Banner',m.banners,g?.banner);
    const open=input(d,'Recruiting publicly',1,'','checkbox');open.checked=g?.open??false;
    button(d,g?'Save listing':'Create guild',()=>{
      const fields={name:name.value,tag:tag.value,description:description.value,emblem:emblem.value,banner:banner.value,open:open.checked};
      if(new TextEncoder().encode(JSON.stringify(fields)).length>415){description.setCustomValidity('Shorten this description.');description.reportValidity();description.oninput=()=>description.setCustomValidity('');return}
      command(g?'edit':'create',fields);
    });
  };
  if(!g){
    add(host,'p','Accept an invitation or apply to a recruiting guild below. The guild reviews applications.');
    editor();
    for(const row of [...m.listings??[]].sort((a,b)=>Number(!!b.invited)-Number(!!a.invited))){
      const d=add(host,'div');crest(d,row);
      const act=(action:string)=>command(action,{guild:row.id});
      if(row.invited){
        button(d,'Accept invitation',()=>act('accept'));button(d,'Decline',()=>act('decline'));
      }else if(row.pending)button(d,'Withdraw application',()=>act('withdraw'));
      else if(row.open&&row.count<64)button(d,'Apply to '+row.name,()=>act('apply'));
    }
  }else{
    const can=(right:string)=>g.access.includes(right);
    const target=(action:string,id:string)=>command(action,{target:id});
    crest(host,g);
    add(host,'small','Your rank · '+g.rank+' · '+(g.open?'Recruiting':'Invitation only'));
    if(g.announcement){
      const notice=add(host,'aside');notice.className='guild-notice';
      add(notice,'strong','Guild announcement');
      add(notice,'p',g.announcement);
      if(g.announcedAt&&g.announcedBy)add(notice,'small',g.announcedBy+' · '+date(g.announcedAt));
    }
    if(g.party){
      add(host,'p',(g.party.here?'Your party':'Guild party')+' · '+g.party.count+' online');
      if(g.party.joinable)button(host,'Join guild party',()=>command('joinParty'));
    }else if(can('party'))button(host,'Form guild party',()=>command('party'));
    if(g.server){
      const password=g.server.locked?input(host,'Server password',80,'','password'):null;
      button(host,'Join '+g.server.name,()=>{
        send({t:'community',action:'join',id:g.server!.id,password:password?.value});
        if(password)password.value='';
      });
    }
    const chat=section('Guild chat');
    add(chat,'small','Online members only. Recent messages disappear on server restart.');
    const lines=add(chat,'div');lines.className='guild-lines';
    for(const line of g.chat)add(lines,'p',line.name+' · '+line.text);
    if(can('chat')){
      const message=input(chat,'Message',120);
      const post=()=>{if(message.value.trim()){command('chat',{text:message.value});message.value=''}};
      button(chat,'Send to guild',post);
      message.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();post()}};
    }
    lines.scrollTop=lines.scrollHeight;
    const events=section('Events');
    if(!g.events.length)add(events,'small','No upcoming events.');
    for(const e of g.events){
      add(events,'p',e.title+' · '+date(e.at)+' · '+e.count+' attending');
      button(events,e.attending?'Cancel RSVP':'Attend',()=>command('rsvp',{target:e.id,going:!e.attending}));
      if(can('events'))button(events,'Cancel '+e.title,()=>target('cancel',e.id),true);
    }
    if(can('events')){
      const title=input(events,'Event title',56),at=input(events,'Local date and time',30,'','datetime-local');
      button(events,'Schedule event',()=>command('schedule',{title:title.value,at:new Date(at.value).getTime()}));
    }
    if(can('invite')||can('review')){
      const d=section('Recruitment');
      for(const a of g.applications){
        add(d,'p',a.name+' applied');
        button(d,'Approve '+a.name,()=>target('approve',a.key));button(d,'Decline '+a.name,()=>target('reject',a.key));
      }
      for(const q of g.targets)button(d,'Invite '+q.name,()=>target('invite',q.id));
      if(!g.applications.length&&!g.targets.length)add(d,'p','No pending applications or nearby recruits.');
    }
    const members=section('Members');
    for(const q of g.members){
      const row=add(members,'div');row.className='guild-line';
      add(row,'strong',q.name+(q.self?' · you':''));add(row,'small',q.rank+' · '+(q.online?'online':'offline'));
      if(q.self)continue;
      if(g.rank==='leader'){
        const rank=q.rank==='member'?'officer':'member';
        button(row,'Make '+q.name+' '+rank,()=>command('rank',{target:q.key,rank}));
        button(row,'Transfer leadership to '+q.name,()=>target('transfer',q.key),true);
      }
      if(can('remove')&&(g.rank==='leader'||q.rank==='member'))
        button(row,'Remove '+q.name,()=>target('kick',q.key),true);
    }
    if(can('announce')){
      const d=section('Announcement'),text=input(d,'Guild announcement',120,g.announcement);
      const remaining=add(d,'small'),publish=button(d,'Publish announcement',()=>command('announce',{text:text.value}));
      text.oninput=()=>{remaining.textContent=(120-text.value.length)+' characters left';publish.disabled=!text.value.trim()};
      text.dispatchEvent(new Event('input'));
      if(g.canClear)button(d,'Clear announcement',()=>command('clearAnnouncement'),true);
    }
    if(can('edit'))editor();
    if(g.rank==='leader'){
      for(const rank of ['officer','member']){
        const d=section(rank==='officer'?'Officer permissions':'Member permissions');
        const toggles=m.permissions.filter(key=>rank==='officer'||key!=='announce').map(key=>{
          const el=input(d,key,1,'','checkbox');el.checked=g.rights[rank].includes(key);return {el,key};
        });
        button(d,'Save permissions',()=>command('permissions',{rank,rights:toggles.filter(r=>r.el.checked).map(r=>r.key)}));
      }
    }
    if(can('server')){
      const d=section('Guild server');add(d,'small','Give this guild ID to the server administrator for approval.');
      add(d,'code',g.id);
      for(const s of g.servers)button(d,'Associate '+s.name,()=>command('server',{server:s.id}));
      if(g.server)button(d,'Remove association',()=>command('server',{server:''}));
    }
    const log=section('Activity history');
    for(const h of g.history.slice().reverse())add(log,'p',date(h.at)+' · '+h.text);
    if(g.rank!=='leader'||g.count===1)button(host,g.count===1?'Disband guild':'Leave guild',()=>command('leave'),true);
  }
  button(host,'Refresh guild hall',()=>command('refresh'));
  if(draft)for(const el of host.querySelectorAll<HTMLInputElement>('input')){
    if(el.dataset.key!==draft.key)continue;
    el.value=draft.value;el.dispatchEvent(new Event('input'));el.focus({preventScroll:true});
    if(el.type==='text')el.setSelectionRange(draft.start,draft.end);
    break;
  }
}
