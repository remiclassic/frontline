import {appearanceOf,captainName,loadIdentity,type Captain} from '../core/Captain';
import {linked,cloud,history} from '../core/Cloud';
import {newId,selectedSlot,validId} from '../core/CaptainStorage';
import {CLASS_IDS,CLASSES,type ClassId} from '../config';
import {MAPS} from '../world/maps';
import {practiceChoices} from './PeerChoices';
import type {PeerRoster} from './PeerPanel';
import {equippedFinds,relics} from '../core/CampDiscoveries';
import {arsenalIds} from '../core/BlackArsenal';

const allowed=new Set<string>(['key','mouse','moth',...arsenalIds,...relics.map(r=>r.id)]);
function publicGear(ids:unknown){
  if(!Array.isArray(ids)||!ids.length||ids.length>10||new Set(ids).size!==ids.length||
    !ids.every(id=>allowed.has(id))||[['raven','moth'],['pauldron','kettle'],['sabre','casing']]
      .some(pair=>pair.every(id=>ids.includes(id))))return {};
  return {finds:[...ids]};
}

type Player=PeerRoster['players'][number];
type Code={v:1;room:string;expires:number;map:string;activity:string;player:Player;sdp:string;type:'offer'|'answer'};
const prefix='FA1.';
export function encodePracticeCode(data:Code){
  const {room,expires,map,activity,player,sdp,type}=data;
  const publicData={v:1,room,expires,map,activity,sdp,type,player:appearance(player.id,player.captain,player.setup.cls)};
  return prefix+btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(publicData))));
}
function appearance(id:string,c:Captain,cls:ClassId):Player{
  if(!validId(id)||!c||typeof c.name!=='string'||!captainName(c.name)||!CLASS_IDS.includes(cls))throw Error();
  const name=captainName(c.name);
  return {id,name,captain:{...appearanceOf(c),name,...publicGear(c.finds)},setup:{cls,kit:'default'},connected:true};
}
// Reconstruct the allowed public profile. Never import remote account state,
// custom kit definitions, URLs or foreign voice/media negotiation.
export function parsePracticeCode(raw:string,type:Code['type'],offer?:Code):Code{
  try{
    const code=raw.trim();
    if(!code.startsWith(prefix)||code.length>36000)throw Error();
    const obj=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(Uint8Array.from(atob(code.slice(prefix.length)),c=>c.charCodeAt(0))));
    const {v,expires,activity,map,room,sdp}=obj;
    if(v!==1||obj.type!==type||!validId(room)||!Number.isSafeInteger(expires)||expires<=Date.now()||expires>Date.now()+660000||
      typeof sdp!=='string'||sdp.length>18000||!sdp.startsWith('v=0\r\n')||/[^\r\n -~]/.test(sdp))throw Error();
    const lines=sdp.split('\r\n'),media=lines.filter((l:string)=>l.startsWith('m='));
    if(media.length!==1||!sdp.includes('\r\na=candidate:')||!/^m=application \d+ UDP\/DTLS\/SCTP webrtc-datachannel$/.test(media[0])||
      !lines.some((l:string)=>/^a=fingerprint:sha-256 ([A-F\d]{2}:){31}[A-F\d]{2}$/i.test(l))||
      lines.some((l:string)=>/[\r\n]/.test(l)||l.startsWith('a=candidate:')&&!/ typ (host|srflx)( |$)/.test(l)))throw Error();
    const player=appearance(obj.player.id,obj.player.captain,obj.player.setup.cls);
    if(type==='answer'&&(!offer||offer.type!=='offer'||offer.room!==room||offer.expires!==expires||
      offer.map!==map||offer.activity!==activity||offer.player.id===player.id))throw Error();
    if(!practiceChoices().some(q=>q.key===activity&&q.map===map&&q.max>=2&&q.key!=='story'&&!q.key.startsWith('campaign:')))throw Error();
    return {v,room,expires,activity,map,player,sdp,type};
  }catch{throw Error('Invalid or expired '+(type==='answer'?'reply':'invitation')+'. Copy the complete code and try again.');}
}

async function verifiedPlayer(cls:ClassId){
  const link=linked(selectedSlot),captain=loadIdentity()?.captain;
  if(!link||!captain)throw Error('Link this Captain to your account first.');
  const {data:{session}}=await cloud.auth.getSession();
  if(!session||session.user.id!==link.owner)throw Error('Sign in to the account linked to this Captain.');
  // Row-level security checks the authenticated owner on the read. Nothing
  // from the account, save snapshot, session or credentials is shared.
  const versions=await history(link.owner);
  if(!versions.some(v=>v.captain===link.source)||linked(selectedSlot)?.source!==link.source)
    throw Error('The linked Captain could not be verified. Check Cloud saves and try again.');
  return appearance(newId(),{...captain,finds:equippedFinds()},cls);
}

export class DirectPractice{
  private pc?:RTCPeerConnection;
  private invite?:Code;
  private timer=0;
  private generation=0;
  private note:HTMLOutputElement;
  private input:HTMLTextAreaElement;
  private output:HTMLTextAreaElement;
  private consent:HTMLInputElement;
  private stun:HTMLInputElement;
  private host:HTMLButtonElement;
  private join:HTMLButtonElement;
  private apply:HTMLButtonElement;
  private copy:HTMLButtonElement;
  private slots:HTMLFieldSetElement;
  private playerClass:HTMLSelectElement;
  private options=practiceChoices().filter(q=>q.max>=2&&q.key!=='story'&&!q.key.startsWith('campaign:'));
  constructor(private root:HTMLDetailsElement,private start:(room:PeerRoster,pc:RTCPeerConnection,channel:RTCDataChannel)=>void){
    root.hidden=typeof RTCPeerConnection==='undefined';
    root.innerHTML=`<summary>Direct practice · 2 players</summary>
    <p>Play without starting Warcamp. Both players sign in with linked Captains. No voice, rewards or saved progression. Play only with someone you trust. The game cannot verify who sent a code.</p>
    <fieldset><label>Host activity<select aria-label="Direct activity"></select></label>
    <label>Host map<select aria-label="Direct map"></select></label>
    <label>Your class<select aria-label="Direct class"></select></label>
    <label><input type="checkbox"> I agree to share my Captain’s name, appearance and network address with this player.</label>
    <label><input type="checkbox"> Use Cloudflare STUN for internet play. Cloudflare also sees my IP address. Leave off for a local network.</label></fieldset>
    <button data-direct="offer">Host · Create invitation</button>
    <label>Paste the other player’s code<textarea rows="2" maxlength="36000" spellcheck="false" autocomplete="off"></textarea></label>
    <button data-direct="answer">Join · Create reply</button>
    <button data-direct="apply" hidden>Accept reply and play</button>
    <label hidden>Share privately<textarea readonly rows="2" spellcheck="false"></textarea></label>
    <button data-direct="copy" hidden>Copy code</button>
    <output aria-live="polite"></output><button data-direct="reset">Clear and start over</button>`;
    const get=(name:string)=>root.querySelector<HTMLButtonElement>('[data-direct="'+name+'"]')!;
    this.host=get('offer');this.join=get('answer');this.apply=get('apply');this.copy=get('copy');
    this.note=root.querySelector('output')!;this.slots=root.querySelector('fieldset')!;
    [this.input,this.output]=root.querySelectorAll('textarea');
    [this.consent,this.stun]=root.querySelectorAll('input');
    const [activity,map,cls]=root.querySelectorAll('select');this.playerClass=cls;
    const seen=new Set<string>();
    for(const q of this.options)if(!seen.has(q.key)){seen.add(q.key);activity.add(new Option(q.label,q.key));}
    const maps=()=>map.replaceChildren(...this.options.filter(q=>q.key===activity.value).map(q=>new Option(MAPS[q.map]?.name??'Blackwake',q.map)));
    activity.onchange=maps;maps();
    for(const id of CLASS_IDS)cls.add(new Option(CLASSES[id].name,id,false,id==='rifleman'));
    this.host.onclick=()=>void this.open(activity.value,map.value);
    this.join.onclick=()=>void this.open();
    this.input.onchange=()=>{
      if(!this.input.value.trim())return;
      try{
        const remote=parsePracticeCode(this.input.value,this.invite?'answer':'offer',this.invite);
        const entry=this.options.find(q=>q.map===remote.map&&q.key===remote.activity)!;
        this.note.textContent=remote.player.name+' · '+entry.label+' · '+(MAPS[entry.map]?.name??'Blackwake');
      }catch{this.note.textContent='Check the code and try again.';}
    };
    this.apply.onclick=()=>void this.reply();
    get('reset').onclick=()=>this.reset();
    this.copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(this.output.value);this.note.textContent='Copied. Share only with the other player.';}
      catch{this.output.select();this.note.textContent='Select and copy the code manually.';}
    };
  }
  reset(message=''){
    this.generation++;clearTimeout(this.timer);
    const pc=this.pc;this.pc=undefined;pc?.close();this.invite=undefined;
    this.slots.disabled=this.host.disabled=this.join.disabled=this.apply.disabled=false;
    this.host.hidden=this.join.hidden=this.input.parentElement!.hidden=false;
    this.copy.hidden=this.apply.hidden=this.output.parentElement!.hidden=true;
    this.input.value=this.output.value='';this.note.textContent=message;
    this.consent.checked=this.stun.checked=false;
  }
  private async open(activity?:string,map?:string){
    if(!this.consent.checked){this.note.textContent='Both players must agree to direct address sharing.';return;}
    const id=++this.generation;
    this.host.disabled=this.join.disabled=this.slots.disabled=true;
    this.note.textContent='Checking your Captain…';
    try{
      const remote=activity?undefined:parsePracticeCode(this.input.value,'offer');
      const player=await verifiedPlayer(this.playerClass.value as ClassId);
      if(id!==this.generation)return;
      const pc=this.pc=new RTCPeerConnection({iceServers:this.stun.checked?[{urls:'stun:stun.cloudflare.com:3478'}]:[]});
      const expires=remote?.expires??Date.now()+600000;
      this.timer=window.setTimeout(()=>this.reset('Invitation expired. Exchange fresh codes.'),Math.max(0,expires-Date.now()));
      this.note.textContent='Preparing a direct connection…';
      pc.onconnectionstatechange=()=>{
        if(pc===this.pc&&pc.connectionState==='failed')this.reset('Direct connection failed. Try STUN on both devices or join Warcamp.');
      };
      const bind=(c:RTCDataChannel)=>{
        if(pc!==this.pc||c.label!=='practice'||!c.ordered||c.maxRetransmits!==null||c.maxPacketLifeTime!==null){c.close();return;}
        const ready=()=>{
          if(pc!==this.pc||!this.invite)return;
          const invite=this.invite,players=remote?[remote.player,player]:[player,invite.player];
          this.pc=undefined;this.reset();
          this.start({t:'peer',event:'roster',map:invite.map,activity:invite.activity,playing:true,limit:2,relayOnly:false,
            host:players[0].id,me:player.id,players,room:invite.room,code:'',epoch:1},pc,c);
        };
        if(c.readyState==='open')ready();else c.onopen=ready;
      };
      if(remote){
        this.invite=remote;pc.ondatachannel=e=>bind(e.channel);
        await pc.setRemoteDescription({type:'offer',sdp:remote.sdp});
      }else bind(pc.createDataChannel('practice'));
      await pc.setLocalDescription();
      if(pc.iceGatheringState!=='complete')await new Promise<void>(resolve=>{
        const timer=setTimeout(resolve,8500);
        pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(timer);resolve();}};
      });
      if(pc!==this.pc)return;
      const sdp=pc.localDescription?.sdp??'';
      if(!sdp.includes('a=candidate:'))throw Error('No direct network route found. Try another network or join Warcamp.');
      const code:Code={v:1,room:remote?.room??newId(),expires,activity:remote?.activity??activity!,map:remote?.map??map!,
        player,sdp,type:remote?'answer':'offer'};
      if(!remote)this.invite=code;
      this.output.value=encodePracticeCode(code);
      this.input.value='';this.input.parentElement!.hidden=!!remote;
      this.host.hidden=this.join.hidden=true;this.apply.hidden=!!remote;
      this.output.parentElement!.hidden=this.copy.hidden=false;
      this.note.textContent=remote?'Send your reply to the host. Play starts when they accept.':'Send the invitation privately, then paste the reply above. Codes expire in 10 minutes.';
    }catch(e){if(id===this.generation)this.reset(e instanceof Error?e.message:'Cannot start direct practice.');}
  }
  private async reply(){
    const pc=this.pc;if(!pc||!this.invite)return;
    this.apply.disabled=true;
    try{
      const answer=parsePracticeCode(this.input.value,'answer',this.invite);
      await pc.setRemoteDescription({type:'answer',sdp:answer.sdp});
      this.invite=answer;
      if(pc===this.pc)this.note.textContent='Connecting to '+answer.player.name+'…';
    }catch(e){if(pc===this.pc){this.apply.disabled=false;this.note.textContent=e instanceof Error?e.message:'Invalid reply.';}}
  }
}
