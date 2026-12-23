type Owned={disabled?:boolean;access:string;id:string;name?:string;endpoint:string;online:boolean;guild:boolean;expires:number};
export type OwnerReply={leader?:boolean;servers?:Owned[];error?:string;
 challenge?:{name:string;value:string;until:number};issued?:{config:Record<string,unknown>;code?:string;secret:string}};

function add<K extends keyof HTMLElementTagNameMap>(parent:HTMLElement,key:K,text=''){
 const el=document.createElement(key);el.textContent=text;parent.append(el);return el;
}
function button(parent:HTMLElement,text:string,run:()=>void){
 const b=add(parent,'button',text);b.type='button';b.onclick=run;return b;
}
function save(name:string,data:string){
 const url=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();
 window.setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export class ServerOwner{
 private readonly status:HTMLElement;
 private readonly proof:HTMLElement;
 private readonly list:HTMLElement;
 private readonly keys:HTMLElement;
 private readonly claim:HTMLInputElement;
 private readonly guild:HTMLInputElement;
 private readonly guildLabel:HTMLElement;
 private expiry=0;
 private ask(operation:string,data:object={}){
  this.status.textContent='Checking…';
  this.send({t:'community',action:'owner',operation,...data});
 }
 constructor(private root:HTMLDetailsElement,private send:(m:object)=>void){
  const panel=add(root,'section');panel.className='server-owner';
  add(panel,'h4','My dedicated servers');
  add(panel,'p','Run the game on your own computer with a public HTTPS hostname. You control the battles. Community games do not grant permanent rewards.');
  this.list=add(panel,'div');
  button(panel,'Refresh my servers',()=>this.ask('mine'));
  const label=add(panel,'label','Server hostname');
  this.claim=add(label,'input');this.claim.placeholder='games.example.org';this.claim.maxLength=220;this.claim.autocomplete='off';
  this.guildLabel=add(panel,'label','Owned by my guild');
  this.guild=add(this.guildLabel,'input');this.guild.type='checkbox';this.guildLabel.hidden=true;
  const audience=add(panel,'label','Who can join');
  this.access=add(audience,'select');
  for(const [id,text] of [['public','Anyone'],['locked','Listed with access code'],['private','Hidden with access code'],['guild','Guild members only']])this.access.add(new Option(text,id));
  button(panel,'Register server',()=>this.start());
  this.status=add(panel,'output');this.status.setAttribute('aria-live','polite');
  this.proof=add(panel,'div');this.keys=add(panel,'div');
  root.ontoggle=()=>{if(root.open)this.ask('mine');else this.keys.replaceChildren()};
 }
 private access:HTMLSelectElement;
 private start(){
  this.proof.replaceChildren();
  this.ask('claim',{hostname:this.claim.value,guild:this.guild.checked,access:this.access.value});
 }
 reset(){
  window.clearTimeout(this.expiry);this.root.open=false;this.status.textContent='';
  this.access.value='public';this.claim.value='';this.guild.checked=false;this.guildLabel.hidden=true;
  for(const box of [this.keys,this.proof,this.list])box.replaceChildren();
 }
 receive(m:OwnerReply){
  this.status.textContent=m.error??'';
  if(m.error)return;
  this.guildLabel.hidden=!m.leader;
  if(!m.leader)this.guild.checked=false;
  this.list.replaceChildren();
  for(const row of m.servers??[]){
    const el=add(this.list,'article'),name=new URL(row.endpoint).hostname;
    add(el,'strong',row.name||name);
    add(el,'small',[row.id,row.disabled?'Leadership changed. Renew key':row.online?'Online':'Offline',row.access,row.guild?'Guild':'Personal','Unverified','Key expires '+new Date(row.expires).toLocaleDateString()].join(' · '));
    add(el,'code',row.endpoint);
    button(el,'Renew or replace key',()=>{
      if(!confirm('Verifying a new key disables the current one. Continue?'))return;
      this.access.value=row.access;this.claim.value=name;this.guild.checked=row.guild;this.start();
    });
    button(el,'Remove server',()=>{
      if(confirm('Remove '+name+' from discovery and revoke its key? Existing battles may continue on the host.')){
        this.keys.replaceChildren();this.proof.replaceChildren();this.ask('revoke',{id:row.id});
      }
    });
  }
  if(m.challenge){
    const c=m.challenge;
    this.proof.replaceChildren();
    add(this.proof,'p','Add a TXT record at your DNS provider, then verify within 15 minutes. You can remove the record after verification.');
    for(const [key,value] of [['Record name',c.name],['TXT value',c.value]]){
      const label=add(this.proof,'label',key),input=add(label,'input');input.readOnly=true;input.value=value;input.onclick=()=>input.select();
    }
    button(this.proof,'Verify ownership',()=>this.ask('verify',{value:c.value}));
  }
  if(m.issued){
    this.proof.replaceChildren();this.keys.replaceChildren();window.clearTimeout(this.expiry);
    const {config,secret,code}=m.issued;
    if(code){add(this.keys,'p','Share only this server ID and access code with players. A new key also replaces the code.');add(this.keys,'code',String(config.id)+' / '+code);}
    add(this.keys,'strong','Verified hostname · Unverified community server');
    add(this.keys,'p','Save both files within two minutes. Keep operator.key private. Put the files on your server, follow the package guide and start the host. Your listing appears when the host connects.');
    button(this.keys,'Download host.json',()=>save('host.json',JSON.stringify(config,null,2)));
    button(this.keys,'Download operator.key',()=>save('operator.key',secret));
    const clear=()=>{this.keys.replaceChildren()};
    button(this.keys,'Clear downloads',clear);
    this.expiry=window.setTimeout(clear,120000);
    this.keys.scrollIntoView({block:'nearest'});
  }
 }
}
