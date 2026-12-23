type Contact={id:string;name:string;here:boolean;muted:boolean;friend:boolean;incoming:boolean;
  sent:boolean;invited:boolean;canInvite:boolean;waiting:boolean;canLead?:boolean};
type Call={room:string;id:string;name:string;kind:string;scope:string};
export type SocialMessage={t:'social';rows:Contact[];persistent?:boolean;unavailable?:boolean;call?:Call;reports?:string[];
  party?:{saved:boolean;here:boolean;private:boolean;room?:string;resume?:string}};

export function renderSocial(host:HTMLDetailsElement,m:SocialMessage,send:(message:object)=>void){
  const notice=m.rows.filter(row=>row.incoming||row.invited).length;
  const heading=document.createElement('summary');
  heading.textContent='Company · '+m.rows.filter(row=>row.friend).length+' friends online'+
    (notice?' · '+notice+' pending':'');
  heading.style.cssText='cursor:pointer;color:#f4cf83;padding:12px 0';
  host.replaceChildren(heading);
  const hint=document.createElement('small');
  hint.textContent=m.unavailable?'Reconnecting to saved contacts. Private party joins are paused.':
    'Invite a friend to meet in a private Warcamp. Only online Captains appear. '+
    (m.persistent?'Friends and blocks are saved to your account. ':'Friends and blocks last until server restart or one hour offline. ')+
    'Blocks stop requests, invites and private party joins. Public play remains shared.';
  host.append(hint);
  if(m.party&&(m.party.saved||m.party.private)){
    const panel=document.createElement('section');
    panel.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:10px 0';
    const note=document.createElement('small');
    note.style.flexBasis='100%';
    note.textContent=m.party.here?'This party is saved to your account. Each member saves separately.':
      m.party.saved?'Rejoin from any device when your party is in camp. Forgetting only removes your link.':
      'Save this party to regroup later. Each member saves separately. A new camp gets a new share code.';
    panel.append(note);
    const button=(caption:string,action:string)=>{
      const b=document.createElement('button');
      b.type='button';b.textContent=caption;b.onclick=()=>send({t:'social',action});
      panel.append(b);
    };
    if(!m.party.saved)button('Save party','saveParty');
    else{
      if(!m.party.here)button('Rejoin saved party','restoreParty');
      button('Forget party','forgetParty');
    }
    host.append(panel);
  }
  function row(q:Contact){
    const card=document.createElement('section');
    card.style.cssText='border-top:1px solid #d4ba794d;padding:10px 0;margin-top:8px';
    const name=document.createElement('strong');
    name.textContent=q.name+' · '+q.id.slice(-4);
    const label=document.createElement('small');
    label.textContent=q.muted?'Blocked':q.invited?'Party invitation':q.incoming?'Friend request':
      q.sent?'Request sent':q.friend?(q.here?'Friend · Here':'Friend · Online'):'Here in camp';
    label.style.display='block';
    const bar=document.createElement('div');
    bar.style.cssText='display:flex;flex-wrap:wrap;gap:6px';
    const button=(caption:string,action:string)=>{
      const b=document.createElement('button');
      b.type='button';b.textContent=caption;b.style.cssText='width:auto;flex:1 1 auto;text-align:center';
      b.onclick=()=>send({t:'social',action,target:q.id});
      bar.append(b);
    };
    if(q.muted)button('Unblock','unblock');
    else{
      if(q.canLead)button('Make leader','transfer');
      if(q.invited){button('Join party','join');button('Dismiss invite','dismiss');}
      if(q.incoming){button('Accept friend','accept');button('Decline','decline');}
      else if(q.sent)button('Cancel request','cancel');
      else if(q.friend){
        if(q.waiting)label.textContent='Invitation sent';
        else if(q.canInvite)button('Invite to party','invite');
        button('Remove friend','remove');
      }else if(q.here)button('Add friend','request');
      button('Block','block');
    }
    card.append(name,label,bar);
    if(q.here&&m.reports){
      const details=document.createElement('details'),summary=document.createElement('summary');
      summary.textContent=m.reports.includes(q.id)?'Report submitted':'Report Captain';
      summary.style.cssText='cursor:pointer;padding:6px 0';
      details.append(summary);
      if(!m.reports.includes(q.id)){
        const notice=document.createElement('small');
        notice.textContent='Send the reason, time and coded account references to the server log. No audio is attached. Block separately to stop contact.';
        const reason=document.createElement('select');
        reason.setAttribute('aria-label','Report reason');
        for(const [value,text] of [['harassment','Harassment'],['spam','Spam'],['cheating','Suspected cheating'],['name','Offensive name']])
          reason.add(new Option(text,value));
        const submit=document.createElement('button');
        submit.type='button';submit.textContent='Send report';
        submit.onclick=()=>send({t:'social',action:'report',target:q.id,reason:reason.value});
        details.append(notice,reason,submit);
      }
      card.append(details);
    }
    host.append(card);
  }
  const priority=(q:Contact)=>q.invited?0:q.incoming?1:q.friend?2:q.muted?4:3;
  [...m.rows].sort((a,b)=>priority(a)-priority(b)).forEach(row);
}

const calls=new Map([['rally','Regroup'],['defend','Hold here'],['medic','Need a medic'],['ammo','Need ammo'],
  ['advance','Advance'],['retreat','Fall back'],['ready','Ready'],['thanks','Thank you']]);

export class TacticalCalls{
  private room='';
  private host=document.createElement('aside');
  private display=document.createElement('output');
  private menu=document.createElement('div');
  private timer?:number;
  private abort?:AbortController;
  private muted=new Set<string>();
  private sender='';
  private mute=document.createElement('button');
  private audience='team';
  private until=0;
  private handled=new Set<string>();
  constructor(private send:(m:object)=>void){}
  handles(e:KeyboardEvent){
    if(this.handled.has(e.code))return true;
    if(!this.host.isConnected||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||
       e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||
       e.target instanceof HTMLTextAreaElement||document.querySelector('dialog[open]'))return false;
    return e.code==='F7'||!this.menu.hidden&&/^Digit[0-8]$/.test(e.code);
  }
  private clear=()=>{
    this.display.textContent='';this.mute.hidden=true;this.sender='';
    clearTimeout(this.timer);
  };
  private show(text:string){
    this.clear();this.display.textContent=text;
    this.timer=window.setTimeout(this.clear,3800);
  }
  stop(){
    this.abort?.abort();this.clear();this.host.remove();this.host.replaceChildren();
    this.menu.replaceChildren();this.muted.clear();this.handled.clear();this.room='';this.audience='team';this.until=0;
  }
  mount(room:string){
    if(this.room!==room){this.clear();this.menu.hidden=true;this.room=room;}
    if(this.host.isConnected)return;
    this.host.style.cssText='position:fixed;right:10px;top:26%;z-index:1000;max-width:min(310px,50vw);color:#fff3d9;font:14px system-ui;text-align:right;pointer-events:none';
    this.display.style.cssText='background:#171819dc;display:block;overflow-wrap:anywhere;text-shadow:0 1px #111';
    const button=(name:string,fn:()=>void)=>{
      const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;
      b.style.cssText='pointer-events:auto;min-height:40px;padding:6px 10px;background:#191c21ea;color:#f3cf88;border:1px solid #8a704c;border-radius:5px';
      return b;
    };
    this.mute=button('Mute calls',()=>{if(this.sender)this.muted.add(this.sender);this.clear();});
    this.mute.hidden=true;
    this.menu.style.cssText='max-height:48vh;overflow-y:auto;pointer-events:auto;background:#141619ed;padding:6px';
    const toggle=()=>{this.menu.hidden=!this.menu.hidden;};
    const fire=(kind:string)=>{
      this.menu.hidden=true;
      if(performance.now()<this.until){this.show('Wait two seconds between calls.');return;}
      this.until=performance.now()+2000;
      this.send({t:'social',action:'signal',room:this.room,kind,scope:this.audience});
    };
    const cycle=button('0 · Team',()=>{
      this.audience=this.audience==='team'?'squad':this.audience==='squad'?'party':'team';
      cycle.textContent='0 · '+this.audience;
    });
    this.menu.append(cycle,button('Unmute all calls',()=>this.muted.clear()));
    let i=0;
    for(const [kind,text] of calls)this.menu.append(button(++i+' · '+text,()=>fire(kind)));
    this.host.id='camp-calls';
    const launch=button(document.body.classList.contains('touch')?'Calls':'Calls · F7',toggle);
    launch.dataset.callOpen='';
    this.host.append(this.display,this.mute,launch,this.menu);
    document.body.append(this.host);
    const signal=(this.abort=new AbortController()).signal;
    window.addEventListener('blur',()=>{this.menu.hidden=true;this.handled.clear();},{signal});
    window.addEventListener('keyup',e=>{
      if(this.handled.delete(e.code)){e.preventDefault();e.stopImmediatePropagation();}
    },{capture:true,signal});
    window.addEventListener('keydown',e=>{
      if(!this.handles(e))return;
      e.preventDefault();e.stopImmediatePropagation();
      if(e.repeat)return;
      this.handled.add(e.code);
      const n=Number(e.code.replace('Digit',''));
      if(e.code==='F7')toggle();
      else if(!n)cycle.click();
      else fire([...calls.keys()][n-1]);
    },{capture:true,signal});
  }
  receive(call:Call){
    if(this.room!==call.room||this.muted.has(call.id)||!calls.has(call.kind))return;
    this.show(call.scope+' · '+call.name+' — '+calls.get(call.kind));
    this.sender=call.id;this.mute.hidden=false;
  }
}
