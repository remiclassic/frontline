import {accountSeat} from '../living/Traits';
import { gameDialog } from '../ui/ScreenExit';
import {tagged} from './CampBadges';
import {allocate,retrySeat,waitLimit,type FleetSeat} from './OfficialSession';
import {campPose,readPose} from '../sim/LiveAction';
import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import { captainName,validAppearance,type Captain } from '../core/Captain';
import { equippedFinds } from '../core/CampDiscoveries';
import { selectedSlot } from '../core/CaptainStorage';
import {awards,type Entry} from '../loot/Coop';
import { campSync,cloud,linked,sync,journal } from '../core/Cloud';
import { CampActor } from './CampActor';
import { isSocialEmote } from './Emotes';
import type { Walker } from './Walker';
import './liveCamp.css';
import {SquadField,type FieldPose} from './SquadField';
import {FirstBattle,type InfantryPose} from './FirstBattle';
import {CLASS_IDS,CLASSES,SQUAD_NAMES,type ClassId} from '../config';
import {classKits,savedKit,kitFor} from '../core/Kits';
import {MAPS} from '../world/maps';
import {MODES} from '../config';
import {createDecoder} from '../../server/live/delta.mjs';
import {versusModes,arenaMaps,liveMaps,capacity,modesFor,liveModes,type BattleState,type Deployment} from '../sim/LiveInfantry';

type Pose=[id:string,x:number,z:number,yaw:number,team:number,cool:number,pulse:number,stun:number,y:number|null,emote:string,work?:number[]];
import {atlasActivity,expeditions} from '../world/atlas/Activities';
import {campaignRoutes} from '../sim/LiveCampaign';
import {drawResults} from './MatchHistory';
type Stable={campId:string;revision:number;x:number;z:number;yaw:number;phase:'broken'|'ready'|'ridden';owner?:string};
type Frame={expedition?:import('../living/ThornHunt').Hunt;stable?:Stable;round?:string;arena?:string;mission?:string;next?:string;brief?:string;world?:BattleState;winner?:number;reason?:string;queueTicks?:number;t:'state';phase:'camp'|'queue'|'play'|'end';mode:string;tick:number;score:number[];target:number[];players:Pose[];shades:{x:number;z:number}[]};
import {ambientCount} from './CampPopulation';
type Roster={visibility?:'party'|'public'|'friends';t:'roster';room:string;leader:string;code:string;players:{id:string;badge?:string;captain:Captain;setup?:Deployment}[]};
import {storyTable,type StudyMessage} from './StoryTable';
import {TacticalCalls,renderSocial,type SocialMessage} from './SocialPanel';
import {VoiceChat,type VoiceTicket} from './VoiceChat';
import {renderGuild,renderCamps,type GuildMessage,type CampsMessage} from './GuildPanel';
import {mountOfficialLocker} from './OfficialLocker';
import {CommunityPanel,communityDecoder,type CommunityMessage,type Listing,type Transfer} from './Community';
import {PeerWakeView} from './PeerWakeView';
import {PeerWake} from './PeerWake';
import {PeerPanel,type PeerMessage} from './PeerPanel';
import {socialURL} from './SocialEndpoint';
import {ServerBrowser} from './ServerBrowser';
import {needsRefresh} from '../core/Release';
import {DirectPractice} from './DirectPractice';
import {Correspondence,type Postal} from './Correspondence';
type Message={t:'radioText';ch:string;body:string;seat:string}|Postal|{t:'alphaFeedback';accepted:boolean}|{t:'chat';name:string;text:string}|{t:'rally';code:string}|PeerMessage|CommunityMessage|GuildMessage|CampsMessage|VoiceTicket|SocialMessage|StudyMessage|{t:"journal"}|Frame|Roster|{t:'welcome';textRadio?:boolean;warcampOnly?:boolean;peerDirectory?:number;peer?:boolean;id:string;region?:string;largeCap?:number}|{t:'latency';stamp:number}|{t:'error';message:string};
type Avatar={yaw:number;speed:number;label:string;actor:CampActor;tag:HTMLElement;x:number;z:number;pulse:number;flash:number;emote:string};
const modes:Record<string,string>={bellwatch:'Bellwatch',vigil:'Lantern Vigil',rift:'Rift Watch'};

// Start TLS during map construction. Send no ticket or Captain data until
// the ordinary sign-in and revision checks have completed.
let waiting:{ws:WebSocket;slot:string;owner:string;source:string;expires:number;timeout:number}|undefined;
export async function prepareWarcamp(){
  if(accountSeat()!==undefined)return;
  const url=socialURL(),slot=selectedSlot,link=linked(slot);
  if(!url||!link||waiting||!navigator.onLine)return;
  const {data:{session}}=await cloud.auth.getSession();
  if(!session||session.user.id!==link.owner||selectedSlot!==slot||waiting)return;
  const ws=new WebSocket(url);
  const timeout=window.setTimeout(()=>{
    if(waiting?.ws===ws){waiting=undefined;ws.close();}
  },8000);
  waiting={ws,slot,owner:link.owner,source:link.source,timeout,expires:performance.now()+8000};
}
function openCampSocket(url:string,slot:string,owner:string,source:string){
  const pre=waiting;
  if(pre){
    waiting=undefined;clearTimeout(pre.timeout);
    if(pre.ws.url===url&&slot===pre.slot&&owner===pre.owner&&source===pre.source&&
       pre.expires>performance.now()&&pre.ws.readyState<=WebSocket.OPEN)return pre.ws;
    pre.ws.close();
  }
  return new WebSocket(url);
}
import {Playtest} from './Playtest';
export class LiveCamp{
  private playtest=new Playtest();
  private community:CommunityPanel;
  wake?:PeerWakeView;
  private peers:PeerPanel;
  private direct:DirectPractice;
  private away?:{ws?:WebSocket;peer?:boolean;practiceRound?:number;voice:VoiceChat;server:{name:string}}&
    ({direct:true}|{direct?:false;me:string;roster:Roster;frame:Frame});
  private networkTimer=0;
  private region='';
  private largeCap=0;
  private calls=new TacticalCalls(a=>this.send(a));
  private voice=new VoiceChat(a=>this.send(a));
  first?:FirstBattle;
  field?:SquadField;
  private firing=false;
  private mark=false;
  private entries:Entry[]=[];
  private async refreshJournal(){
    const report=this.el('.lc-journal');
    try{
      const link=linked(selectedSlot)!;
      this.entries=await journal(this.game.career);
      const rewards=awards(this.entries);
      report.textContent=rewards.length?'Co-op journal · '+this.entries.filter(e=>e.won).length+' victories · '+rewards.reduce((n,a)=>n+a.xp,0)+' XP · '+rewards.reduce((n,a)=>n+a.scrap,0)+' scrap · '+rewards.filter(a=>a.gear).length+' gear drops':'Co-op journal · No results yet';
      this.el<HTMLSelectElement>('#lc-operation').dispatchEvent(new Event('change'));
      if(rewards.length)await sync(selectedSlot,link.owner);
    }catch{report.textContent='Journal sync pending · Check cloud saves and reconnect to retry.';}
  }
  private socket?:WebSocket;
  private admitted=false;
  private wanted=false;
  private retry=0;
  private renewed=false;
  private waitingForNetwork=false;
  private attempts=0;
  private fleetSeat?:FleetSeat;
  private allocation?:AbortController;
  private matchmaking=false;
  private reallocated=false;
  private waitTimer=0;
  private dialTimer=0;
  private resumeParty?:{room:string;hint:string};
  private me='';
  private roster?:Roster;
  private frame?:Frame;
  get socialTrails(){return this.socialMode&&this.admitted&&!this.away&&this.frame?.phase==='camp'&&this.socket?.readyState===1;}
  get stable(){return this.socialTrails?this.frame?.stable:undefined;}
  get expedition(){return this.stable?this.frame?.expedition:undefined;}
  issueHunt(hunt:string,yaw:number){
    const s=this.stable,w=this.walker;
    if(s&&this.expedition)this.send({t:'input',x:w.x,y:w.y,z:w.z,yaw,hunt,stage:this.expedition.stage,campId:s.campId});
  }
  get huntId(){return this.me;}
  issueTrail(trail:'repair'|'ride'|'park'){
    const s=this.stable,w=this.walker;
    if(s)this.send({t:'input',x:w.x,y:w.y,z:w.z,yaw:w.yaw,trail,revision:s.revision,campId:s.campId});
  }
  get connectedToRoom(){return !!this.roster||this.wanted;}
  get ambient(){
    const party=this.roster?.code;
    return party?0:this.roster?ambientCount(this.roster.players.length):8;
  }
  private avatars=new Map<string,Avatar>();
  private next=0;
  private status='Offline';
  private board=document.createElement('div');
  private panel=gameDialog('live-party', true);
  private canvas=document.createElement('canvas');
  private ctx=this.canvas.getContext('2d')!;
  private vector=new THREE.Vector3();
  private keys=new Set<string>();
  private touch=[0,0];
  private pulse=false;
  private events=new AbortController();
  private letters:Correspondence;
  private savedFov=0;
  private unsubscribe:()=>void;
  get battle(){return this.frame?.phase==='play'||this.frame?.phase==='end';}
  get busy(){return this.panel.open||this.letters.typing||this.battle;}
  private socialMode=false;
  private relay?:WebSocket;
  private rallyCode='';
  private invited='';
  private directory:ServerBrowser;
  private preparing=false;
  private localStatus='Connecting…';
  private notice=0;
  constructor(private game:Game,private walker:Walker,private prepare:(station:string)=>void){
    this.letters=new Correspondence(m=>{
      const radio=(m as {t:string}).t==='radioText';
      const ws=radio?(this.away?.ws??(!this.socialMode?this.socket:undefined)):this.socket;
      if((radio||this.socialMode)&&this.admitted&&ws?.readyState===1&&ws.bufferedAmount<16384)ws.send(JSON.stringify(m));
    },name=>this.walker.actor.emote(name),restore=>{
      if(restore)this.game.input.lock();else {this.keys.clear();this.game.input.keys.clear();this.game.input.buttons.fill(false);this.game.input.unlock();this.firing=this.pulse=false;}
    },this.events.signal);
    this.board.id='live-camp';

    this.board.innerHTML='<button class="lc-toggle">Live</button><div class="lc-round"><strong></strong><span></span><button class="lc-pulse">Pulse</button><div class="lc-pad"><i></i></div></div>';
    this.board.append(this.canvas);
    const focus=document.createElement('button');
    focus.className='lc-mark';focus.textContent='Mark';
    focus.title='Mark the nearest visible enemy for your squad · Q';
    focus.onclick=()=>{this.mark=true;};
    this.el('.lc-round').append(focus);
    const squad=document.createElement('div');
    squad.className='lc-squad';
    this.el('.lc-round').append(squad);
    this.panel.innerHTML=`<header><small>WESTERN FRONT · ONLINE</small><button data-go="close" aria-label="Close live menu">×</button></header>
      <h2>Shared Warcamp</h2><p role="status"></p><div class="lc-names"></div><small class="lc-network"></small>
      <div class="lc-connect"><p>Players see your name, appearance, movement and gestures.</p>
      <details class="lc-direct"></details>
      <button data-go="connect" hidden>Retry</button>${socialURL()?'<button data-go="official-only">Join official server directly</button>':''}${import.meta.env.VITE_FLEET_ALLOCATOR&&import.meta.env.VITE_FLEXMATCH==='1'?'<button data-go="flex">Find a fleet battle</button>':''}<button data-go="account">Captain register</button></div>
      <section class="lc-wait" hidden>
        <progress aria-label="Connecting to the online service"></progress><small></small>
        <button data-go="retry" hidden>Retry</button>
        <div class="lc-prep">
          <button data-go="prep-tailor">Customize Captain</button>
          <button data-go="prep-armory">Loadout</button>
          <button data-go="prep-inventory">Inventory</button>
          <button data-go="prep-training">Training range</button>
          <button data-go="close">Explore camp</button>
        </div>
      </section>
      <div class="lc-joined"><button data-go="close">Explore together</button>
      <label hidden class="lc-access">Warcamp access
        <select id="lc-visibility"><option value="party">Party Only</option><option value="friends">Friends Only</option><option value="public">Public</option></select>
      </label>
      <section class="lc-directory" hidden></section>
      <section class="lc-talk" hidden>
        <details><summary>Camp chat</summary><ol role="log"></ol>
        <form><input aria-label="Message to camp" maxlength="160" placeholder="Message this camp" required><button>Send</button></form></details>
        <button data-go="rally" hidden>Join leader’s official party</button>
      </section>
      <button data-go="return-social" hidden>Leave official server · Return to Warcamp</button>
      <div class="lc-voice"></div><details class="lc-social"></details><details class="lc-guild" hidden></details><details class="lc-camps" hidden></details><details class="lc-peer" hidden></details><details class="lc-community" hidden></details><div class="lc-locker"></div><details class="lc-history" hidden></details><section class="lc-study" hidden></section><p class="lc-journal"></p><section class="lc-next" hidden><p></p><button data-go="continue">Continue campaign</button></section>
      <section class="lc-deploy">
        <h3>First-person deployment</h3>
        <div class="lc-choices">
          <label>Class<select aria-label="Class" id="lc-class"></select></label>
          <label>Loadout<select aria-label="Loadout" id="lc-kit"></select></label>
          <label>Squad<select aria-label="Squad" id="lc-unit"></select></label>
        </div>
        <small class="lc-details"></small>
        <small class="lc-lineup"></small>
        <div class="lc-choices">
          <label>Battlefield<select id="lc-map">${liveMaps.map(id=>'<option value="'+id+'">'+MAPS[id].name+'</option>').join('')}</select></label>
          <label>Battle mode<select id="lc-mode"></select></label>
        </div>
        <small id="lc-brief"></small>
        <button data-go="versus">Opposing teams<small>Fight other Captains on this battlefield</small></button>
        <button data-go="front">Deploy · Full battle<small>2–8 Captains · Solo battlefield rules</small></button>
        <section class="lc-story">
          <h3>Co-op adventures</h3>
          <label>Operation<select id="lc-operation"></select></label>
          <p class="lc-synopsis"></p>
          <button data-go="resume" hidden>Resume</button>
          <button data-go="campaign">Start campaign<small>2–8 Captains · Cloud journal</small></button>
          <small>First result per mission earns 25 XP and 2 scrap. First win adds 100 XP, 4 scrap and gear. Different mission? You keep your own checkpoint and still earn battle rewards. Replays preserve later checkpoints. Solo story choices stay separate.</small>
        </section>
        <button data-go="match">Quick Play<small>Join an open public battlefield · Any map · Unranked PvP</small></button>
        <button data-go="quick">Green Valley · Quick battle<small>First-person infantry · 5 min</small></button>
      </section>
      <div class="lc-modes"><h3>Live activities</h3>
      <label>Competitive map<select id="lc-arena">${arenaMaps.map(id=>'<option value="'+id+'"'+(id==='valley'?' selected':'')+'>'+MAPS[id].name+'</option>').join('')}</select></label>
      <button data-go="wild">Wild Hunt<small>2–8 Captains · Score for beasts and enemy downs · 20 points or 5 minutes</small></button>
      <button data-go="large" hidden>Large team deathmatch<small></small></button>
      <button data-go="duel">Team deathmatch<small>2–8 Captains · First to 20 downs or 5 minutes</small></button>
      <button data-go="squad">Green Valley · Squad battle<small>2–8 Captains against AI. Hold Fire to target the nearest exposed enemy or revive a nearby ally. First to 20 downs in 90s.</small></button>
      <button data-go="bellwatch">Bellwatch · PvP<small>Hold the moving circle. Up to 4 vs 4.</small></button>
      <button data-go="vigil">Lantern Vigil · Co-op<small>Guard the circle together. Pulse to clear shades.</small></button>
      <button data-go="rift">Rift Watch · PvPvE<small>Outscore the rival team while repelling shades.</small></button>
      <p>Ring activities play to 30 points or 90 seconds. Ring activities are unranked with no item or XP rewards.</p></div>
      <div class="lc-private"><h3>Private party</h3><p>Create or join a party to meet witnesses, solve puzzles and vote at the story table.</p><button data-go="create">Create party</button>
      <div><input maxlength="10" aria-label="Party code" placeholder="Party code" autocomplete="off"><button data-go="join">Join</button></div></div>
      <button data-go="cancel" hidden>Cancel queue</button>
      <button data-go="hub">Return to public Warcamp</button></div>
      <button data-go="leave">Disconnect</button>`;
    this.board.append(this.panel);
    if(this.game.touch){
      const nav=document.createElement('nav');
      nav.className='lc-mobile';nav.ariaLabel='Shared Warcamp';
      for(const label of ['Party','Servers','Social','Records']){
        const button=document.createElement('button');
        button.textContent=label;
        button.onclick=()=>{
          this.panel.dataset.section=label;
          for(const tab of nav.children)tab.ariaPressed=String(tab===button);
          this.panel.scrollTop=0;
        };
        nav.append(button);
      }
      this.el('header').prepend(nav);
      this.el('header').after(this.el('[data-go=rally]'));
      nav.querySelector('button')!.click();
    }
    const access=this.el<HTMLSelectElement>('#lc-visibility');
    access.onchange=()=>{
      if(this.roster?.leader===this.me&&this.roster.code)this.send({t:'visibility',visibility:access.value});
      access.value=this.roster?.visibility??'party';
    };
    this.playtest.mount(this.panel,m=>{
      const ws=this.socket;
      if(!this.socialMode||!this.admitted||ws?.readyState!==1||ws.bufferedAmount>16384)return false;
      ws.send(JSON.stringify({t:'alpha',...m}));return true;
    },()=>(this.away?.voice??this.voice).micState());
    const campaign=this.el<HTMLSelectElement>('#lc-operation');
    for(const route of campaignRoutes)campaign.add(new Option(route.name,route.id));
    for(const id of ['reedlight',...Object.keys(expeditions)])campaign.add(new Option(atlasActivity(id,'survival')!,id));
    const preview=()=>{
      const id=campaign.value;
      const route=campaignRoutes.find(c=>c.id===id);
      this.el('[data-go=campaign]').innerHTML=route?(id==='bell-fields'?'Start story battles':'Start campaign')+'<small>2–8 Captains · Cloud journal</small>':'Start expedition<small>2–'+capacity(id,'survival')+' Captains · Session only</small>';
      this.el('.lc-story > small').hidden=!route;
      const saved=this.entries.find(e=>e.route===id)?.checkpoint;
      const next=saved&&route?.missions[saved.index];
      const resume=this.el('[data-go=resume]');
      resume.hidden=!next;
      if(next)resume.textContent='Resume · '+next.title;
      if(!route){this.el('.lc-synopsis').textContent=MAPS[id].name+' · '+atlasActivity(id,'survival');return;}
      const step=campaignRoutes[campaign.selectedIndex].missions[0];
      this.el('.lc-synopsis').textContent=(id==='bell-fields'?'10 shared battlefield quests · ':'')+step.title+' · '+step.brief;
    };
    campaign.onchange=preview;preview();
    const cls=this.el<HTMLSelectElement>('#lc-class'),kit=this.el<HTMLSelectElement>('#lc-kit'),unit=this.el<HTMLSelectElement>('#lc-unit');
    for(const id of CLASS_IDS)cls.add(new Option(CLASSES[id].name,id));
    SQUAD_NAMES.slice(0,2).forEach((name,i)=>unit.add(new Option(name,String(i))));
    cls.value=game.choice.cls;
    const details=()=>{
      const k=kitFor(cls.value as ClassId,kit.value);
      this.el('.lc-details').textContent=k?.description??'';
    };
    const kits=()=>{
      const id=cls.value as ClassId,active=savedKit(id);
      const options=classKits(id);
      kit.replaceChildren(...(active.baseId?[active,...options]:options).map(k=>new Option((k.baseId?'Saved · ':'')+k.title,k.id,false,k.id===active.id)));
      details();
    };
    kits();
    const map=this.el<HTMLSelectElement>('#lc-map'),mode=this.el<HTMLSelectElement>('#lc-mode');
    const brief=()=>{
      const limit=capacity(map.value,mode.value);
      const versus=this.el<HTMLButtonElement>('[data-go=versus]');
      versus.disabled=!versusModes.includes(mode.value);
      versus.querySelector('small')!.textContent=versus.disabled?'This mode supports co-op only':'2–'+limit+' Captains · Party members split across teams';
      this.el('#lc-brief').textContent=MODES[mode.value as typeof liveModes[number]].desc;
      this.el('[data-go=front] small').textContent='2–'+limit+' Captains · '+map.selectedOptions[0].text+' · '+mode.selectedOptions[0].text;
    };
    const choices=()=>{
      const before=mode.value;
      mode.replaceChildren(...modesFor(map.value).map(k=>new Option(MODES[k].name,k,false,k===before)));
      brief();
    };
    map.onchange=choices;mode.onchange=brief;choices();
    cls.onchange=()=>{kits();this.setup();};
    kit.onchange=()=>{details();this.setup();};
    unit.onchange=()=>this.setup();
    document.body.append(this.board);
    this.peers=new PeerPanel(this.el('.lc-peer'),m=>{
      if(this.admitted&&this.socket?.readyState===1)this.socket.send(JSON.stringify(m));
    },r=>{
      if(!this.away){
        if(!this.roster||this.frame?.phase!=='camp'){this.peers.reset();return;}
        const voice=new VoiceChat(()=>this.peers.command('voice'),new URL('/peer-voice',this.socket!.url).href);
        if(this.roster)this.letters.context(this.roster.room,!!this.roster.code,this.roster.players,this.me,true);
      this.away={peer:true,voice,server:{name:'Browser practice'},me:this.me,roster:this.roster,frame:this.frame};
        this.voice.stop();this.calls.stop();this.me=r.me;this.frame=undefined;
      }
      if(this.away.peer){
        // A slow guest can receive the next lobby before the previous
        // worker's final frame. Never apply a new map to the old replica.
        if(this.away.practiceRound!==r.journey?.round){
          this.away.practiceRound=r.journey?.round;
          this.resetRound();this.frame=undefined;
        }
        this.receive({t:'roster',room:r.room,code:'',leader:r.host,players:r.players.map(({id,captain})=>({id,captain}))},true);
      }
    },m=>{
      if(!this.away?.peer)return;
      if('backToStory' in m){this.returnToCamp('Back at the story table',true);this.el<HTMLDetailsElement>('.lc-peer').open=true;return;}
      if('wake' in m&&m.wake instanceof PeerWake){
        if(!this.wake){
          this.panel.close();
          this.playtest.phase('start','browser','blackwake','blackwake');
          this.wake=new PeerWakeView(this.game,m.wake,c=>this.peers.input(c),()=>this.returnToCamp());
        }else this.wake.wake=m.wake;
        if(m.wake.run.finished)this.playtest.phase('finish','browser','blackwake','blackwake');
      }else this.receive(m as Message,true);
    },
    reason=>{if(this.away?.peer)this.returnToCamp(reason);},s=>this.el('.lc-network').textContent=s);
    this.direct=new DirectPractice(this.el('.lc-direct'),(room,pc,channel)=>{
      if(this.wanted||this.socket||this.away){pc.close();return;}
      this.wanted=true;this.me=room.me;
      this.away={peer:true,direct:true,voice:new VoiceChat(()=>{}),server:{name:'Direct practice'}};
      this.peers.startDirect(room,pc,channel);
    });
    this.community=new CommunityPanel(this.el('.lc-community'),m=>this.send(m),(s,t)=>this.visit(s,t));
    this.directory=new ServerBrowser(this.el('.lc-directory'),this.community,this.peers,
      ()=>this.switchServer(false),()=>this.send({t:'community',action:'list'}),
      ()=>{const host=this.el<HTMLDetailsElement>('.lc-social');host.open=true;host.scrollIntoView({block:'center'});},m=>this.send(m),()=>{
        const guild=this.el<HTMLDetailsElement>('.lc-guild');
        if(guild.hidden){this.el('.lc-directory p[aria-live]').textContent='Guild listings are unavailable. Try again when connected.';return;}
        guild.open=true;guild.scrollIntoView({block:'center'});guild.querySelector('summary')?.focus();
      });
    const messages=document.createElement('button');messages.textContent='All messages · Channels';messages.type='button';
    messages.onclick=()=>this.letters.open();this.el('.lc-talk').prepend(messages);
    this.el<HTMLFormElement>('.lc-talk form').onsubmit=e=>{
      e.preventDefault();const input=this.el<HTMLInputElement>('.lc-talk input');
      if(input.value.trim()&&this.socialMode&&this.admitted&&!this.away){
        if(input.value.trim().startsWith('/'))this.letters.compose(input.value.trim());
        else this.send({t:'text',ch:this.roster?.code?'p':'camp',body:input.value.trim()});
        input.value='';
      }
    };
    const {signal}=this.events;
    const toggle=this.el<HTMLButtonElement>('.lc-toggle');
    toggle.onclick=()=>this.open();
    toggle.setAttribute('aria-live','polite');
    this.panel.onclick=e=>{
      const action=(e.target as HTMLElement).closest('button')?.dataset.go;
      if(action)this.act(action);
    };
    this.panel.oncancel=e=>{if(this.locked)e.preventDefault();};
    const reset=()=>{this.keys.clear();this.touch=[0,0];this.pulse=false;this.firing=false;};
    window.addEventListener('blur',reset,{signal});
    window.addEventListener('online',()=>{
      if(!this.waitingForNetwork||!this.socialMode||!this.wanted||this.socket)return;
      this.waitingForNetwork=false;clearTimeout(this.retry);
      this.retry=window.setTimeout(()=>void this.connect(),100+Math.random()*250);
    },{signal});
    window.addEventListener('keydown',e=>{
      if(!this.battle||this.panel.open)return;
      if(e.code==='F9'||this.calls.handles(e))return;
      if(this.first&&e.code!=='Escape')return;
      e.stopImmediatePropagation();
      if(e.code==='Escape'){e.preventDefault();this.open();return;}
      if(e.code==='Space'&&!e.repeat)this.pulse=true;
      if(e.code==='KeyQ'&&!e.repeat&&this.field)this.mark=true;
      this.keys.add(e.code);
      if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
    },{capture:true,signal});
    window.addEventListener('keyup',e=>this.keys.delete(e.code),{signal});
    const pad=this.el<HTMLElement>('.lc-pad');
    const steer=(e:PointerEvent)=>{
      const r=pad.getBoundingClientRect();
      this.touch=[(e.clientX-r.left-r.width/2)*2/r.width,(e.clientY-r.top-r.height/2)*2/r.height];
      const n=Math.max(1,Math.hypot(...this.touch));
      pad.firstElementChild!.setAttribute('style','transform:translate('+this.touch[0]*30/n+'px,'+this.touch[1]*30/n+'px)');
    };
    pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);steer(e);};
    pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))steer(e);};
    pad.onlostpointercapture=()=>{reset();pad.firstElementChild!.removeAttribute('style');};
    const trigger=this.el<HTMLElement>('.lc-pulse');
    trigger.onpointerdown=e=>{trigger.setPointerCapture(e.pointerId);this.pulse=true;this.firing=true;};
    trigger.onlostpointercapture=()=>{this.firing=false;};
    window.addEventListener('frontline:sync-state',()=>{if(!this.admitted)this.paint()},{signal});
    window.addEventListener('offline',()=>this.paint(),{signal});
    if(!linked(selectedSlot))window.addEventListener('frontline:linked',()=>{
      if(linked(selectedSlot))this.enterSocial();
    },{signal:this.events.signal,once:true});
    const sub=cloud.auth.onAuthStateChange((_event,session)=>{
      if(!session||session.user.id!==linked(selectedSlot)?.owner)this.direct.reset();
      if(this.wanted&&session?.user.id!==linked(selectedSlot)?.owner)this.stop('Account changed');
    });
    this.unsubscribe=()=>sub.data.subscription.unsubscribe();
    this.paint();
  }
  private el<T extends HTMLElement=HTMLElement>(selector:string){return this.board.querySelector<T>(selector)!;}
  private gearCheck=0;
  private sentGear='';
  private setup(finds=equippedFinds()){
    const val=(id:string)=>this.el<HTMLSelectElement>('#lc-'+id).value;
    this.send({t:'setup',cls:val('class'),kit:val('kit'),squad:Number(val('unit')),finds});
    this.sentGear=finds.join(',');
  }
  enterSocial(){
    if(accountSeat()!==undefined)return;
    if(!socialURL()||this.wanted||this.away||this.socket||!linked(selectedSlot))return;
    this.socialMode=true;this.act('connect');
  }
  private switchServer(social:boolean,code=''){
    if(!socialURL()||this.away||!this.admitted||(!social&&this.frame?.phase!=='camp'))return;
    const relay=!social&&!code&&this.roster?.code&&this.roster.leader===this.me?this.socket:undefined;
    if(relay)this.socket=undefined;
    this.stop('');
    this.relay=relay;this.rallyCode=code;this.socialMode=social;
    this.act('connect');
  }
  open(){
    if(accountSeat()!==undefined)return;
    if(!this.wanted)this.socialMode=!!socialURL();
    this.keys.clear();this.touch=[0,0];this.firing=this.pulse=false;this.game.input.unlock();
    this.paint();
    if(!this.panel.open){this.panel.showModal();this.directory.onOpen();}
  }
  private send(m:object){
    if(this.away){
      const data=m as {t?:string;controls?:number[]};
      if(this.away.peer){if(data.controls)this.peers.input(data.controls);return;}
      const ws=this.away.ws!;
      if(data.t==='input'&&data.controls&&ws.readyState===1&&ws.bufferedAmount<16384)
        ws.send(JSON.stringify({t:'input',controls:data.controls}));
      return;
    }
    const action=m as {t?:string;action?:string};
    if(action.t==='hub'||action.t==='social'&&action.action==='forgetParty')this.resumeParty=undefined;
    if(this.admitted&&this.socket?.readyState===WebSocket.OPEN&&this.socket.bufferedAmount<16384)this.socket.send(JSON.stringify(m));
  }
  private get locked(){return this.frame?.phase==='queue'||this.frame?.phase==='end';}
  private act(go:string){
    if(go==='official-only'&&socialURL()&&!this.wanted){this.socialMode=false;this.act('connect');return;}
    if(go==='return-social'){this.switchServer(true);return;}
    if(go==='rally'&&this.invited){this.switchServer(false,this.invited);return;}
    if(go==='account'){location.assign('./play.html?captain');return;}
    if(go==='close'){if(!this.locked){this.panel.close();if(this.first)this.game.input.lock();}return;}
    if(this.away){this.returnToCamp();return;}
    if(go.startsWith('prep-')&&this.preparing&&!this.admitted){
      this.panel.close();this.prepare(go.slice(5));return;
    }
    if(go==='retry'&&this.socialMode&&this.wanted&&!this.admitted&&!this.socket){
      clearTimeout(this.retry);void this.connect();return;
    }
    if(go==='connect'&&socialURL()&&!linked(selectedSlot)){
      window.dispatchEvent(new Event('frontline:retry'));return;
    }
    if(go==='connect'||go==='flex'){
      if(this.wanted)return;
      if(go==='flex')this.socialMode=false;
      this.direct.reset();this.wanted=true;this.matchmaking=go==='flex';
      this.preparing=!this.matchmaking;
      this.localStatus='Connecting…';
      clearTimeout(this.notice);
      if(this.preparing&&linked(selectedSlot))this.panel.close();
      void this.connect();return;
    }
    if(go==='leave'){this.stop('Disconnected');this.panel.close();return;}
    if(go==='campaign'||go==='resume'){
      const id=this.el<HTMLSelectElement>('#lc-operation').value;
      this.send(campaignRoutes.some(c=>c.id===id)?{t:'campaign',id,saved:go==='resume'}:{t:'queue',mode:'front',op:{map:id,mode:'survival'}});
      return;
    }
    if(go==='join')this.send({t:'join',code:this.el<HTMLInputElement>('input[aria-label="Party code"]').value.trim().toUpperCase()});
    else if(go==='front'||go==='versus')this.send({t:'queue',mode:go,op:{map:this.el<HTMLSelectElement>('#lc-map').value,mode:this.el<HTMLSelectElement>('#lc-mode').value}});
    else if(go==='quick')this.send({t:'queue',mode:'front'});
    else if(go==='large'&&this.largeCap)this.send({t:'queue',mode:'duel',large:true,map:this.el<HTMLSelectElement>('#lc-arena').value});
    else if(go==='wild'||go==='duel')this.send({t:'queue',mode:go,map:this.el<HTMLSelectElement>('#lc-arena').value});
    else if(go==='squad'||Object.hasOwn(modes,go))this.send({t:'queue',mode:go});
    else this.send({t:go});
  }
  private async connect(){
    if(accountSeat()!==undefined)return;
    if(needsRefresh())return this.stop('Refresh Frontline to join the updated server.');
    if(this.socialMode&&this.wanted&&!navigator.onLine){
      this.waitingForNetwork=true;
      this.localStatus=this.status='Offline · Warcamp will reconnect automatically';this.paint();return;
    }
    this.waitingForNetwork=false;
    this.playtest.begin();
    const slot=selectedSlot,link=linked(slot);
    if(!link)return this.stop('Connecting…');
    const match=this.matchmaking,started=Date.now();
    this.allocation?.abort();
    const controller=this.allocation=new AbortController();
    const current=()=>this.wanted&&this.allocation===controller;
    clearInterval(this.waitTimer);
    this.el('.lc-wait small').textContent='';
    this.status=this.attempts?'Reconnecting to your session…':match?'Finding a battle…':'Checking your Captain…';
    this.paint();
    try{
      let session=(await cloud.auth.getSession()).data.session;
      if(!current())return;
      if(!session||session.user.id!==link.owner)return this.stop('Sign in to the account linked to this Captain.');
      // Only the official allocator needs a sync before allocation. Direct
      // Warcamp admission already checks the remote revision below.
      if(!this.attempts&&!(this.socialMode&&this.preparing))await sync(slot,link.owner);
      if(!current())return;
      const build=import.meta.env.VITE_FLEET_BUILD;
      const camp=this.socialMode?socialURL():undefined;
      if(this.socialMode&&!camp)return this.stop('Shared Warcamp unavailable. Continue locally.');
      if(!camp&&!retrySeat(this.fleetSeat,this.attempts,link.source,link.owner,build)){
        if(this.attempts&&match)return this.stop('That battle is no longer available. Find a new match to continue.');
        const deadline=setTimeout(()=>controller.abort(),waitLimit);
        try{
          this.status=match?'Searching for a match…':'Reserving your place in Warcamp…';this.paint();
          const next=await allocate(import.meta.env.VITE_FLEET_ALLOCATOR,session.access_token,link.source,link.owner,
            build,controller.signal,match,({phase,retryMs})=>{
              if(!current())return;
              this.localStatus=phase==='starting'?'Server starting…':phase==='busy'?'Retrying…':'Searching…';
              this.status=phase==='starting'?'Starting Warcamp. This can take a few minutes.':
                phase==='busy'?'Warcamp is busy or unavailable. Retrying automatically…':'Finding other Captains…';
              const nextPoll=Date.now()+retryMs;
              clearInterval(this.waitTimer);
              const paintTime=()=>{
                const elapsed=Math.floor((Date.now()-started)/1000),left=Math.ceil((nextPoll-Date.now())/1000);
                this.el('.lc-wait small').textContent=Math.floor(elapsed/60)+'m '+elapsed%60+'s elapsed · '+
                  (left>0?'Checking again in '+left+'s':'Checking availability…');
              };
              paintTime();this.waitTimer=window.setInterval(paintTime,1000);
              this.paint();
            });
          if(!current())return;
          this.fleetSeat=next;
        }finally{clearTimeout(deadline)}
      }
      const seat=this.fleetSeat,url=camp??seat?.url;
      if(!url||!this.voice.officialEndpoint(url))return this.stop('Couldn’t verify the official server. Please reconnect.');
      const sameCaptain=()=>selectedSlot===slot&&linked(slot)?.source===link.source&&linked(slot)?.owner===link.owner;
      if(!sameCaptain())
        return this.stop('Captain changed. Rejoin with the selected Captain.');
      // Reuse the original slot. A long allocation may outlive the access
      // token or include local edits. Never resolve a remote conflict here.
      if(this.preparing){
        this.localStatus='Syncing Captain…';this.status='Syncing your Captain…';
        clearInterval(this.waitTimer);this.el('.lc-wait small').textContent='';this.paint();
        session=(await cloud.auth.getSession()).data.session;
        if(!current())return;
        if(!session||session.user.id!==link.owner||!sameCaptain())return this.stop('Captain changed. Please rejoin.');
        await sync(slot,link.owner,false,undefined,true);
        if(!current())return;
        if(!sameCaptain())return this.stop('Captain changed. Please rejoin.');
      }
      clearInterval(this.waitTimer);
      this.el('.lc-wait small').textContent='';
      this.localStatus='Joining…';
      this.status=this.attempts?'Restoring your connection…':'Joining Warcamp…';this.paint();
      const ws=this.socket=camp?openCampSocket(camp,slot,link.owner,link.source):new WebSocket(url);
      this.dialTimer=window.setTimeout(()=>{
        if(this.socket===ws&&(!this.admitted||camp&&!this.letters.ready))ws.close(4003,'Connection timed out');
      },camp?10000:20000);
      this.admitted=false;
      const resumeParty=this.attempts?this.resumeParty?.hint:undefined;
      const hello=()=>{if(this.socket===ws)ws.send(JSON.stringify({t:'hello',finds:equippedFinds(),alphaClient:!!camp,protocol:1,peerDirectory:1,chat2:!!camp,textRadio:!camp,chat:!!camp,playerSessionId:seat?.playerSessionId,build:seat?.build,resumeParty,guild:true,camps:true,community:true,peer:true,motion:true,large:true,reach:true,signals:true,versus:true,arenas:true,delta:true,nested:true,mountain:true,wild:true,gzip:typeof DecompressionStream==='function',dispatch:true,duel:true,social:true,bell:true,studies:true,coop:true,first:true,operations:true,expanded:true,source:link.source,token:session.access_token}));};
      if(ws.readyState===WebSocket.OPEN)hello();else ws.onopen=hello;
      // Keep compressed snapshots in wire order with roster and campaign messages.
      const decode=createDecoder();
      let sequence=Promise.resolve(),pending=0;
      ws.onmessage=({data})=>{
        if(this.socket!==ws||ws.readyState!==WebSocket.OPEN)return;
        if(++pending>48){ws.close(4003,'Snapshot backlog');return;}
        sequence=sequence.then(async()=>{
          if(this.socket!==ws)return;
          const raw=typeof data==='string'?data:await new Response((data as Blob).stream().pipeThrough(new DecompressionStream('gzip'))).text();
          if(this.socket===ws)this.receive(decode(JSON.parse(raw)));
        }).catch(()=>ws.close(4003,'Snapshot rejected')).finally(()=>{pending--;});
      };
      ws.onclose=e=>{
        if(this.socket!==ws)return;
        if(!this.admitted)this.playtest.failed();
        clearTimeout(this.dialTimer);
        this.peers.reset(false);this.returnToCamp();this.el('.lc-locker').replaceChildren();
        clearInterval(this.networkTimer);this.el('.lc-network').textContent='';
        this.calls.stop();this.voice.stop();
        this.letters.reset();this.letters.status('Reconnecting to chat…');this.socket=undefined;this.admitted=false;
        if(e.code===4002){
          if(!camp)return this.stop('This account is already online on another device.');
          this.status=this.localStatus='Close the other device to play online. Retrying…';this.attempts++;
          this.paint();this.retry=window.setTimeout(()=>void this.connect(),Math.min(30000,2500*2**Math.min(4,this.attempts-1)));return;
        }
        if(camp&&e.code===4001&&!this.renewed){
          this.renewed=true;this.attempts++;this.status='Reconnecting…';this.paint();
          void cloud.auth.refreshSession().then(({data})=>{
            if(!current()||this.socket)return;
            if(data.session?.user.id===link.owner)void this.connect();
            else this.stop('Sign in again from Account.');
          }).catch(()=>{if(current())this.stop('Sign in again from Account.')});
          return;
        }
        if(e.code===4004)return this.stop('Online access is suspended.');
        // Preserve active reservations and matchmaking tickets on brief
        // disconnects. Only request another camp seat after a stale
        // reservation or repeated transport failures, never on auth failure.
        const stale=e.code===4001&&e.reason==='Fleet admission denied';
        if(!match&&!this.reallocated&&(stale||this.attempts>=3&&[1006,1012,1013,4003].includes(e.code))){
          this.reallocated=true;this.fleetSeat=undefined;
        }else if(e.code===4001)return this.stop(stale?'This reservation ended. Rejoin to continue.':'Captain verification failed. Check your cloud save and sign in again.');
        if(!this.wanted||(++this.attempts>12&&!this.socialMode))return this.stop('Connection lost. Rejoin to try again.');
        this.localStatus='Reconnecting…';this.status='Reconnecting…';this.paint();
        this.retry=window.setTimeout(()=>void this.connect(),this.socialMode?Math.min(30000,600*2**Math.min(6,this.attempts-1)):Math.min(4000,450*this.attempts)+Math.random()*200);
      };
    }catch(e){
      if(current()&&this.socialMode&&(!navigator.onLine||e instanceof TypeError||/connection|network|timeout|timed out|fetch|history|checkpoint|upload failed/i.test(String(e)))){
        this.localStatus=this.status='Reconnecting…';this.paint();
        this.retry=window.setTimeout(()=>void this.connect(),Math.min(30000,750*2**Math.min(6,++this.attempts)));
        return;
      }
      if(current())this.stop(controller.signal.aborted?'The server did not become available in time. Try again or continue solo.':
        e instanceof Error?e.message:'Unable to connect.');
    }
  }
  private study?:StudyMessage;
  private visit(server:Listing,transfer:Transfer){
    if(this.peers.room||this.away||!this.admitted||!this.roster||this.frame?.phase!=='camp'||this.study?.study)return;
    const ws=new WebSocket(transfer.endpoint),decode=communityDecoder(server,transfer.subject);
    const voice=new VoiceChat(()=>{if(ws.readyState===1)ws.send('{"t":"voice"}');},new URL('/voice',transfer.endpoint).href);
    this.away={ws,voice,server,me:this.me,roster:this.roster,frame:this.frame};
    this.voice.stop();this.calls.stop();this.me=transfer.subject;this.frame=undefined;
    this.el('.lc-network').textContent='Community · '+server.name+' · No global rewards';
    this.status='Connecting to '+server.name+'…';this.paint();
    const timeout=window.setTimeout(()=>{if(this.away?.ws===ws)this.returnToCamp('Community server timed out.');},10000);
    ws.onopen=()=>{
      if(this.away?.ws!==ws)return;
      const val=(id:string)=>this.el<HTMLSelectElement>('#lc-'+id).value;
      ws.send(JSON.stringify({t:'hello',protocol:1,textRadio:true,ticket:transfer.ticket,setup:{cls:val('class'),kit:val('kit')}}));
    };
    ws.onclose=()=>{clearTimeout(timeout);if(this.away?.ws===ws)this.returnToCamp('Community connection ended.');};
    ws.onmessage=e=>{
      if(this.away?.ws!==ws)return;
      try{
        const event=decode(e.data);
        if(!event)return;
        if(event.t==='radioReady'){this.letters.tactical(true,true);return;}
        if(event.t==='voice'){voice.connect(event as VoiceTicket);return;}
        if(event.t==='announcement'){this.el('.lc-network').textContent=server.name+' · '+event.message;return;}
        if(event.t==='state')clearTimeout(timeout);
        this.receive(event as Message,true);
      }catch{this.returnToCamp('Incompatible community server.');}
    };
  }
  private returnToCamp(reason='Back in Warcamp',keepParty=false){
    const away=this.away;if(!away)return;
    if(away.direct){this.stop(reason);this.open();return;}
    this.letters.tactical(false);this.away=undefined;away.voice.stop();away.ws?.close();if(away.peer&&!keepParty)this.peers.reset();
    this.me=away.me;this.resetRound();this.roster=undefined;this.frame=undefined;
    this.el('.lc-network').textContent=this.region;this.receive(away.roster);this.receive(away.frame);
    this.status=reason;this.open();
  }
  private receive(m:Message,community=false){
    if(m.t==='radioText'){
      const sender=this.roster?.players.find(q=>q.id===m.seat);
      if(sender)this.letters.battleLine(m.ch,sender.captain.name,m.body);
      return;
    }
    if(m.t==='text'){
      if(community||!this.socialMode)return;
      this.letters.receive(m);
      if(m.prefs&&this.letters.ready)this.paint();
      if(this.letters.ready){clearTimeout(this.dialTimer);this.attempts=0;this.renewed=false;}
      if(!m.history&&m.name&&m.body&&(m.ch==='camp'||m.ch==='p')){
        const log=this.el('.lc-talk ol'),li=document.createElement('li');
        li.textContent=m.name+' · '+m.body;log.append(li);
        if(log.childElementCount>40)log.firstElementChild?.remove();
        log.scrollTop=log.scrollHeight;
      }
      return;
    }
    if(!community&&this.socialMode&&m.t==='roster'){
      this.letters.context(m.room,!!m.code,m.players,this.away&&!this.away.direct?this.away.me:this.me,!!this.away?.peer);
      if(this.letters.ready){clearTimeout(this.dialTimer);this.attempts=0;this.renewed=false;}
    }
    if(m.t==='alphaFeedback'){if(!community)this.playtest.acknowledge(m.accepted);return;}
    if(m.t==='peer'){
      if(m.event==='voice'){if(this.away?.peer)this.away.voice.connect(m.ticket);}
      else this.peers.receive(m);
      return;
    }
    if(this.away&&!community){
      if(this.away.direct)return;
      if(m.t==='roster')this.away.roster=m;
      if(m.t==='state'){
        if(m.phase==='camp')this.away.frame=m;
        else {this.returnToCamp();this.receive(m);}
      }
      return;
    }
    if(m.t==='guild'){renderGuild(this.el<HTMLDetailsElement>('.lc-guild'),m,a=>this.send(a));this.paint();return;}
    if(m.t==='camps'){renderCamps(this.el<HTMLDetailsElement>('.lc-camps'),m,a=>this.send(a));this.paint();return;}
    if(m.t==='rally'||m.t==='chat'){
      if(community||!this.socialMode||!this.admitted)return;
      if(m.t==='rally'){
        if(/^[0-9A-F]{10}$/.test(m.code)){
          this.game.touch?.surface.notify('Party invitation','Open Live to join your party leader',1);
          this.invited=m.code;this.el('[data-go=rally]').hidden=false;
          this.status='Your party leader is ready · Open Live to join';this.paint();
        }
      }else{
        const log=this.el('.lc-talk ol'),li=document.createElement('li');
        li.textContent=m.name+' · '+m.text;log.append(li);if(log.childElementCount>40)log.firstElementChild?.remove();
        log.scrollTop=log.scrollHeight;
      }
      return;
    }
    if(m.t==='community'){if(m.owner){if(this.socialMode&&!this.away)this.directory.owner.receive(m.owner);return;}this.community.receive(m);if(m.servers)this.directory.update(m.servers);if(m.join)this.open();return;}
    if(m.t==='voice'){this.voice.connect(m);return;}
    if(m.t==='social'){
      if(m.call){this.calls.receive(m.call);return;}
      if(!community&&m.party){
        const {here,room,resume}=m.party;
        this.resumeParty=here&&room&&room===this.roster?.room&&resume?{room,hint:resume}:undefined;
      }
      renderSocial(this.el<HTMLDetailsElement>('.lc-social'),m,a=>this.send(a));return;
    }
    if(m.t==='study'){
      const r=this.roster;
      if(!r||r.room!==m.room)return;
      const opening=m.study&&!this.study?.study;
      this.study=m;
      const host=this.el('section.lc-study');
      storyTable(host,m,r.leader===this.me,this.me,r.players,(a,id)=>this.send({t:'study',a,id,rev:m.study?.rev}));
      if(opening){this.open();host.scrollIntoView({block:'nearest'});}
      this.paint();return;
    }
    if(m.t==='journal'){void this.refreshJournal();return;}
    if(m.t==='latency'){
      const ms=Math.max(0,Math.round(performance.now())-m.stamp);
      if(this.first&&!this.away)this.first.pingMs=ms;
      this.el('.lc-network').textContent=this.region+' · '+ms+' ms'+(ms>240?' · High latency':'');
      return;
    }
    if(m.t==='welcome'){
      if(m.textRadio&&!this.socialMode)this.letters.tactical(true);
      if(this.socialMode!==!!m.warcampOnly)return this.stop('Couldn’t enter the selected camp. Keep playing locally or try again.');
      if(!this.socialMode)clearTimeout(this.dialTimer);this.reallocated=false;
      this.peers.directory(m.peerDirectory===1);
      drawResults(this.el('.lc-history'),linked(selectedSlot));
      mountOfficialLocker(this.el('.lc-locker'));
      this.peers.enabled=!!m.peer&&typeof RTCPeerConnection!=='undefined';
      this.largeCap=m.largeCap??0;
      this.region=m.region==='iad'?'US East':(m.region??'Server').toUpperCase();
      const ping=()=>this.send({t:'latency',stamp:Math.round(performance.now())});
      clearInterval(this.networkTimer);this.networkTimer=window.setInterval(ping,8000);
      queueMicrotask(ping);
      this.preparing=false;
      void this.refreshJournal();this.admitted=true;this.playtest.welcome();this.me=m.id;if(!this.socialMode)this.attempts=0;this.status='';this.setup();return;}
    if(m.t==='error'){this.status=m.message;this.paint();return;}
    if(m.t==='roster'){
      if(!community&&m.room!==this.resumeParty?.room)this.resumeParty=undefined;
      if(m.room!==this.roster?.room){this.study=undefined;this.resetRound();this.frame=undefined;}
      if(m.room!==this.roster?.room)this.el('.lc-talk ol').replaceChildren();
      const arrived=!community&&this.socialMode&&m.code&&m.room!==this.roster?.room;
      if(arrived){
        const seat=Math.max(0,m.players.findIndex(p=>p.id===this.me));
        this.walker.teleport((seat%4-1.5)*1.45,25+Math.floor(seat/4)*1.65,0);
      }
      this.roster=m;this.status='';
      for(const p of m.players)this.avatars.get(p.id)?.actor.setFinds(p.captain.finds);
      if(!community&&!this.socialMode&&this.admitted){
        if(this.rallyCode){const code=this.rallyCode;this.rallyCode='';this.send({t:'join',code});}
        else if(this.relay){
          if(!m.code)this.send({t:'create'});
          else if(m.leader===this.me){
            if(this.relay.readyState===1){
              this.relay.send(JSON.stringify({t:'rally',code:m.code}));
              this.relay.send(JSON.stringify({t:'leave'}));
            }
            this.relay.close();this.relay=undefined;
          }
        }
      }
      if(!this.away?.direct)(this.away?.voice??this.voice).mount(this.el('.lc-voice'),m,this.me,this.away?undefined:linked(selectedSlot)?.owner);
      if(!this.away)this.calls.mount(m.room);
      if(this.first&&this.frame?.phase==='play')this.first.refreshCaptains(
        this.frame.players as unknown as InfantryPose[],new Map(m.players.map(p=>[p.id,p.captain])));
      for(const [id,a] of this.avatars)if(!m.players.some(p=>p.id===id)){
        a.actor.dispose();a.tag.remove();this.avatars.delete(id);
      }
      this.paint();return;
    }
    const changed=this.frame?.phase!==m.phase;
    if(changed&&(m.phase==='play'||m.phase==='end'))this.playtest.phase(m.phase==='play'?'start':'finish',
      this.away?.peer?'browser':this.away?'community':'official',m.arena??m.world?.op?.map,m.mode,this.roster?.players.find(p=>p.id===this.me)?.captain.species,this.roster?.players.find(p=>p.id===this.me)?.setup?.cls);
    if(changed&&!this.away&&m.phase==='end'&&m.round&&m.winner!==undefined&&['duel','versus','wild'].includes(m.mode)){
      const team=m.players.find(r=>r[0]===this.me)?.[4];
      const map=m.arena??this.frame?.world?.op?.map??'valley';
      if(team!==undefined)drawResults(this.el('.lc-history'),linked(selectedSlot),{
        round:m.round,mode:m.mode==='duel'?'Team deathmatch':m.mode==='wild'?'Wild Hunt':'Opposing teams',
        map:MAPS[map]?.name??map,result:m.winner<0?'Draw':m.winner===team?'Win':'Loss',at:Date.now()});
    }
    const countdownChanged=Math.floor((this.frame?.tick??0)/30)!==Math.floor(m.tick/30);
    this.frame=m;
    if(changed){
      if(m.phase==='play'){
        this.panel.close();this.game.input.unlock();this.keys.clear();
        this.savedFov=this.game.gr.camera.fov;
        if(m.mode==='versus'||m.mode==='front'||m.mode==='duel'||m.mode==='wild'){
          for(const a of this.avatars.values()){a.actor.root.visible=false;a.tag.hidden=true;}
          const people=new Map(this.roster?.players.filter(q=>validAppearance(q.captain)&&captainName(q.captain.name)).map(q=>[q.id,q.captain]));
          try{this.first=new FirstBattle(this.game,m.players as unknown as InfantryPose[],this.me,people,this.board,m.world,m.arena);}
          catch(e){console.error(e);if(this.away)return this.returnToCamp('Unable to load battlefield.');this.stop('Unable to load battlefield.');this.open();return;}
          if(!this.away)this.send({t:'latency',stamp:Math.round(performance.now())});
        }
        if(m.mode==='squad'){
          for(const a of this.avatars.values()){a.actor.root.visible=false;a.tag.hidden=true;}
          try{this.field=new SquadField();}
          catch(e){console.error(e);this.stop('Unable to load Green Valley.');this.open();return;}
        }
      }else{
        this.resetRound();
        if(this.locked||m.phase==='camp'&&this.study?.study?.run)this.open();
      }
    }
    if(changed||m.phase==='queue'&&countdownChanged)this.paint();
  }
  private paint(){
    this.letters.status(!navigator.onLine?'Offline · Reconnecting…':
      !linked(selectedSlot)?campSync:
      !this.wanted?this.status||'Disconnected · Open Live to reconnect.':
      !this.admitted?this.status||'Connecting…':
      this.socialMode?'Joining Warcamp chat…':'Official server · Tactical chat unavailable on this build.');
    const r=this.roster,f=this.frame,phase=f?.phase;
    const access=this.el<HTMLSelectElement>('#lc-visibility');
    this.panel.dataset.warcamp=r?.code?r.visibility??'party':'public';
    this.panel.dataset.ambient=String(this.ambient);
    access.value=r?.visibility??'party';
    this.el('.lc-access').hidden=!this.socialMode||!!this.away||phase!=='camp'||!r?.code||r.leader!==this.me;
    const roomLabel=r?.visibility==='friends'?'Friends Only':r?.visibility==='public'?'Open party':'Private party';
    const text=this.status||(phase==='queue'?(f!.tick?'Round starts in '+Math.ceil(((f!.queueTicks??150)-f!.tick)/30):'Waiting for another Captain…'):
      phase==='end'?this.result():this.away?'Community · '+this.away.server.name:r?.code?roomLabel+' · '+r.code+(r.leader===this.me?' · Leader':''):'Public Warcamp');
    this.el('[role=status]').textContent=this.admitted&&phase==='queue'&&(f?.mode==='versus'||f?.mode==='wild'||f?.mode==='duel'||f?.mode==='squad'||f?.mode==='front')&&r&&r.players.length>=2
      ?(f.tick>=(f.queueTicks??150)?'Loading battlefield…':f.tick?text:r.code?'Battlefields are busy. Your party is queued together.':'Waiting for an open battlefield…'):text;
    this.board.classList.toggle('lc-field',!!this.field);
    this.board.classList.toggle('lc-first',!!this.first);
    if(this.first)this.el('.lc-pulse').textContent='Fire';
    this.el('.lc-story').hidden=!!r?.code&&r.leader!==this.me;
    const next=this.el('.lc-next');
    next.hidden=!f?.mission||phase==='play';
    next.querySelector('p')!.textContent=f?.mission?
      (phase==='queue'?f.mission:f.next?'Next · '+f.next:f.mission+' · Campaign ended')+
      (phase==='queue'||f.next?' — '+(f.brief??''):''):'';
    next.querySelector('button')!.hidden=!f?.next||r?.leader!==this.me;
    const inSocial=this.socialMode&&!this.away&&phase==='camp'&&this.admitted;
    this.el('.lc-talk').hidden=!inSocial;
    if(this.game.touch)this.panel.toggleAttribute('data-social',inSocial);
    this.el('.lc-talk summary').textContent=r?.code?'Party chat':'Camp chat';
    this.directory.show(inSocial,!!r?.code&&r.leader!==this.me);
    this.el('[data-go=return-social]').hidden=!socialURL()||this.socialMode||!!this.away||!this.admitted;
    this.el('.lc-deploy').hidden=inSocial||phase==='play'||phase==='queue';
    this.el('[data-go=match]').hidden=!!r?.code;
    this.el('#lc-map').closest<HTMLElement>('.lc-choices')!.hidden=this.el('#lc-brief').hidden=this.el('[data-go=quick]').hidden=this.el('[data-go=versus]').hidden=this.el('[data-go=front]').hidden=!!r?.code&&r.leader!==this.me;
    this.el('.lc-lineup').textContent=r?.players.filter(p=>p.setup).map(p=>
      p.captain.name+' · '+SQUAD_NAMES[p.setup!.squad]+' · '+CLASSES[p.setup!.cls].name).join('\n')??'';
    const chip=this.el('.lc-toggle');
    chip.classList.toggle('lc-local',this.preparing);
    chip.title=this.status||'Open shared Warcamp';
    chip.textContent=this.preparing?'Local camp · '+this.localStatus:
      this.status|| (phase==='queue'?text:'● '+(r?.code?'Party '+r.code:'Online')+' · '+r?.players.length);
    this.el('.lc-prep').hidden=!this.preparing;
    this.el('.lc-names').textContent=r?.players.map(p=>(r.code&&p.id===r.leader?'★ ':'')+tagged(p.captain.name,p.badge)+(p.id===this.me?' (you)':'')).join(' · ')??'';
    this.el('.lc-connect').hidden=this.wanted;
    this.el('[data-go=retry]').hidden=!this.socialMode||!this.attempts||!!this.socket;
    const pending=!!socialURL()&&!this.wanted&&!this.admitted&&!this.away;
    const info=linked(selectedSlot)?this.status||'Offline':campSync;
    this.el('[data-go=connect]').hidden=!!socialURL()&&!/offline|retry|action required|disconnected|failed|sign in|unavailable|account changed|couldn/i.test(info);
    if(pending)this.el('[role=status]').textContent=info;
    this.el('.lc-joined').hidden=!r||!this.admitted&&!this.away?.direct;
    this.el('.lc-wait').hidden=!this.wanted||this.admitted||!!this.away?.direct;
    this.el('.lc-social').hidden=!!this.away||phase!=='camp'||!!this.study?.study;
    this.el('.lc-guild').hidden=this.el('.lc-social').hidden||!this.el('.lc-guild').childElementCount;
    this.el('.lc-camps').hidden=this.el('.lc-social').hidden||!!r?.code||!this.el('.lc-camps').childElementCount;
    this.el('.lc-history').hidden=!!this.away||this.el('.lc-social').hidden||!this.el('.lc-history').childElementCount;
    this.el('.lc-locker').hidden=this.el('.lc-social').hidden;
    this.el('.lc-peer').hidden=!this.peers.enabled||this.el('.lc-social').hidden;
    this.el('.lc-community').hidden=this.el('.lc-social').hidden;
    this.el('.lc-modes').hidden=inSocial||phase==='queue'||phase==='play'||!!r?.code&&r.leader!==this.me;
    const large=this.el<HTMLButtonElement>('[data-go=large]');
    const arena=this.el<HTMLSelectElement>('#lc-arena');
    large.hidden=!this.largeCap||!!r?.code;
    if(!large.hidden){
      const update=()=>{
        large.disabled=!['valley','dust'].includes(arena.value);
        large.querySelector('small')!.textContent=large.disabled?'Select '+MAPS.valley.name+' or '+MAPS.dust.name:
          'Up to '+this.largeCap+' Captains · 150 downs or 5 minutes · Public queue';
      };
      arena.onchange=update;update();
    }
    this.el('.lc-private').hidden=!!r?.code||phase!=='camp';
    this.el('[data-go=cancel]').hidden=phase!=='queue'||!!r?.code&&r.leader!==this.me;
    this.el('[data-go=cancel]').textContent=r?.code?'Cancel queue for party':'Cancel queue';
    this.el('[data-go=hub]').hidden=(phase==='camp'||phase==='queue')&&!r?.code;
    this.el('[data-go=leave]').hidden=!this.wanted;
    const active=!!(r?.code&&phase==='camp'&&this.study?.room===r.room);
    this.el('section.lc-study').hidden=!active;
    this.panel.classList.toggle('studying',active&&!!this.study?.study);
    this.panel.classList.toggle('bell-briefing',active&&this.study?.study?.stage==='battle');
    this.el('.lc-round').hidden=phase!=='play';
    chip.hidden=!pending&&!this.wanted&&!this.roster;
    if(pending||this.socialMode&&this.wanted&&(!this.admitted||!this.letters.ready||!navigator.onLine)){
      const status=!navigator.onLine?'Offline':pending?info:this.status;
      chip.classList.remove('lc-local');
      chip.textContent=/action required|sign in|another device|account changed/i.test(status)?'● Action required':
        /offline|failed|disconnected/i.test(status)?'● Offline':this.attempts?'● Reconnecting':'● '+(pending?info:'Connecting…');
      chip.title=status;
    }
    const previous=chip.dataset.connection;
    chip.dataset.connection=!navigator.onLine||/Offline|Action required/.test(chip.textContent??'')?'Off!':this.admitted?'Live':'Sync';
    if(previous&&previous!==chip.dataset.connection){
      this.game.touch?.surface.dismiss('Connection');
      if(chip.dataset.connection!=='Live')this.game.touch?.surface.notify('Connection',chip.title||chip.textContent||'Check Live',1);
    }
    chip.style.color=chip.dataset.connection==='Live'?'#aaf4ce':chip.dataset.connection==='Off!'?'#ffaea3':'#ffdb90';
    this.panel.querySelectorAll<HTMLElement>('[data-go=close]').forEach(el=>el.hidden=this.locked);
    this.el('.lc-joined [data-go=close]').textContent=phase==='play'?'Resume round':'Explore together';
    this.el('[data-go=leave]').textContent=this.away?.direct?'Leave direct practice':this.away?'Return to Warcamp':!this.admitted?'Cancel connection':'Disconnect';
    if(this.away){
      for(const selector of ['.lc-modes','.lc-deploy','.lc-journal','[data-go=hub]','[data-go=cancel]'])this.el(selector).hidden=true;
    }else this.el('.lc-journal').hidden=false;
  }
  private result(){
    const f=this.frame!,team=f.players.find(p=>p[0]===this.me)?.[4]??0;
    if(f.winner!==undefined){
      const reason=f.mission&&f.winner===1&&f.reason==='Mission goals complete'?'The opposing force completed its objectives':f.reason;
      return (f.winner<0?'Draw':f.winner===(f.mode==='versus'||f.mode==='duel'||f.mode==='wild'?team:0)?'Victory':'Defeat')+' · '+(f.mode==='duel'||f.mode==='wild'?f.score[team]+' – '+f.score[1-team]:reason||f.score.join(' – ')+' tickets');
    }
    const diff=f.score[team]-f.score[1-team];
    return (diff===0?'Draw':diff>0?'Victory':'Defeat')+' · '+f.score.join(' – ');
  }
  private resetRound(){
    this.wake?.dispose();this.wake=undefined;
    this.first?.dispose();this.first=undefined;
    this.field?.dispose();this.field=undefined;this.firing=this.pulse=this.mark=false;
    if(this.savedFov){
      const c=this.game.gr.camera;
      c.fov=this.savedFov;c.updateProjectionMatrix();this.savedFov=0;
      this.walker.teleport(this.walker.x,this.walker.z,this.walker.yaw);
      this.walker.tick(0,0,0,0,0,false,false);
    }
    this.canvas.hidden=true;
    this.keys.clear();this.touch=[0,0];
  }
  private stop(reason:string){
    if(this.relay?.readyState===1)this.relay.send(JSON.stringify({t:'leave'}));
    this.relay?.close();this.relay=undefined;this.rallyCode='';this.invited='';
    this.el('[data-go=rally]').hidden=true;
    this.el('.lc-talk ol').replaceChildren();
    this.directory.reset();
    const notify=this.preparing&&!this.panel.open&&!!reason;
    this.preparing=false;clearTimeout(this.notice);
    this.allocation?.abort();this.allocation=undefined;this.fleetSeat=undefined;this.reallocated=false;this.matchmaking=false;
    clearInterval(this.waitTimer);clearTimeout(this.dialTimer);
    this.resumeParty=undefined;
    if(this.away){this.away.voice.stop();this.away.ws?.close();this.away=undefined;}
    this.peers.reset();this.direct.reset();this.community.reset();
    for(const selector of ['.lc-guild','.lc-camps','.lc-history','.lc-locker'])this.el(selector).replaceChildren();
    clearInterval(this.networkTimer);this.el('.lc-network').textContent='';
    this.calls.stop();this.voice.stop();
    this.wanted=false;this.waitingForNetwork=false;clearTimeout(this.retry);this.attempts=0;
    this.letters.reset();this.send({t:'leave'});this.socket?.close();this.socket=undefined;this.admitted=false;
    this.resetRound();this.frame=undefined;this.roster=undefined;this.status=reason;
    for(const a of this.avatars.values()){a.actor.dispose();a.tag.remove();}
    this.avatars.clear();this.paint();
    if(notify&&!this.socialMode){
      const chip=this.el('.lc-toggle');
      chip.hidden=false;chip.textContent='Local camp · Join failed · Details';
      this.notice=window.setTimeout(()=>{if(!this.wanted)chip.hidden=true;},15000);
    }
  }
  dispose(){this.stop('');this.unsubscribe();this.events.abort();this.board.remove();}
  tick(dt:number,visible:boolean){
    this.playtest.tick(dt);
    const f=this.frame,w=this.walker;
    if(!f||!this.roster)return;
    const camera=this.game.gr.camera;
    const playing=f.phase==='play';
    if(playing&&this.first){
      this.first.rivetVoice=this.away?.voice??this.voice;
      this.first.tick(dt,f as unknown as {tick:number,players:InfantryPose[],score:number[]},this.panel.open||this.letters.typing,this.touch,
        this.firing||this.pulse,controls=>this.send({t:'input',controls}),this.board);
      this.pulse=false;
      return;
    }
    const now=performance.now();
    if(!this.away&&f.phase==='camp'&&now>=this.gearCheck){
      this.gearCheck=now+500;
      const finds=equippedFinds();
      if(finds.join(',')!==this.sentGear&&this.socket?.readyState===1&&this.socket.bufferedAmount<16384)this.setup(finds);
    }
    if(now>=this.next){
      this.next=now+(this.socialMode&&!this.away&&!playing?1000/15:50);
      if(playing){
        const down=(a:string,b:string)=>Number(this.keys.has(a)||this.keys.has(b));
        const x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+this.touch[0];
        const z=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+this.touch[1];
        this.send(this.field?{t:'input',x:-z,z:x,yaw:0,mark:this.mark,action:this.pulse||this.firing||this.keys.has('Space')}:
          {t:'input',x,z,yaw:Math.atan2(-x,-z),action:this.pulse});
        this.pulse=this.mark=false;
      }else if(visible&&f.phase!=='end'){
        this.send({t:'input',x:w.x,z:w.z,y:w.y,yaw:w.actor.soldier.yaw,work:campPose(w.actor.soldier.duty),emote:w.actor.emoteName});
      }
    }
    if(playing&&this.field){
      const rows=f.players as unknown as FieldPose[],p=rows.find(q=>q[0]===this.me);
      if(!p)return;
      const el=this.canvas;el.hidden=false;
      if(el.width!==innerWidth||el.height!==innerHeight){el.width=innerWidth;el.height=innerHeight;}
      this.ctx.clearRect(0,0,innerWidth,innerHeight);
      const people=new Map(this.roster.players.filter(q=>validAppearance(q.captain)&&captainName(q.captain.name)).map(q=>[q.id,q.captain]));
      this.field.draw(dt,rows,this.me,people,this.ctx);
      this.el('.lc-squad').textContent=rows.filter(q=>q[0]!==this.me&&people.has(q[0]))
        .map(q=>people.get(q[0])!.name+' · '+(q[10]==='alive'?q[11]+' HP':q[10])).join('\n');
      this.el('.lc-round strong').textContent='Squad '+f.score[0]+' / '+f.score[1]+' Raiders · '+Math.ceil(90-f.tick/30)+'s';
      this.el('.lc-round span').textContent=p[13]+' · '+(p[10]==='alive'?p[11]+' HP · '+p[12]+' rounds':p[10]==='down'?'Down · awaiting aid':'Respawning…');
      this.el('.lc-pulse').textContent=p[14]?'Aid '+Math.ceil(p[14]*100/45)+'%':p[5]>0?'Reload':'Fire';
      return;
    }
    if(playing){
      camera.clearViewOffset();
      camera.fov=54;
      const height=Math.max(24,13/camera.aspect);
      camera.position.set(0,this.game.terrain.heightAt(0,17)+height,17+height*.28);
      camera.lookAt(0,this.game.terrain.heightAt(0,17),17);
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      w.actor.root.visible=false;
      this.draw(f);
    }
    // Queue replicas have no gameplay interaction. Limit camp models while gathering a large roster.
    const visiblePoses=f.phase==='queue'&&f.players.length>8?f.players.slice(0,8):f.players;
    if(f.phase==='camp'||visiblePoses!==f.players){
      const ids=new Set(visiblePoses.map(p=>p[0]));
      for(const [id,a] of this.avatars)if(!ids.has(id)){a.actor.dispose();a.tag.remove();this.avatars.delete(id);}
    }
    const labels:{x:number;y:number}[]=[];
    const hit={t:0,nx:0,ny:0,nz:0,mat:0};
    for(const p of visiblePoses){
      const [id,x,z,yaw,team,cool,pulse,stun,y,emote]=p;
      const self=id===this.me;
      let a=this.avatars.get(id);
      if(!a){
        if(self&&!playing)continue;
        const captain=this.roster.players.find(q=>q.id===id)?.captain;
        if(!captain||!validAppearance(captain)||!captainName(captain.name))continue;
        const actor=new CampActor(this.game,1400+this.avatars.size,'leader',null,false,undefined,captain);
        const tag=document.createElement('span');tag.className='lc-tag';
        tag.textContent=self?'YOU':tagged(captain.name,this.roster.players.find(q=>q.id===id)?.badge);
        this.board.append(tag);
        a={actor,tag,x,z,yaw,speed:0,label:tag.textContent??'',pulse,flash:0,emote:''};
        this.avatars.set(id,a);
      }
      if(!visible||self&&!playing||f.phase==='end'){
        a.actor.root.visible=false;a.tag.hidden=true;continue;
      }
      const dist=Math.hypot(x-a.x,z-a.z),lerp=dist>3?1:1-Math.exp(-dt*19);
      a.x+=(x-a.x)*lerp;a.z+=(z-a.z)*lerp;
      if(emote!==a.emote&&isSocialEmote(emote))a.actor.emote(emote,false);
      a.emote=emote;
      a.actor.soldier.duty=readPose(p[10]);
      const blend=1-Math.exp(-dt*16);
      a.yaw+=Math.atan2(Math.sin(yaw-a.yaw),Math.cos(yaw-a.yaw))*blend;
      a.speed+=((dist>3||dist<.025?0:Math.min(7,dist*15))-a.speed)*blend;
      const speaking=(this.away?.voice??this.voice).speaking(id);
      a.actor.voiceActive=speaking;
      const seat=this.stable?.owner===id?this.game.camp?.expeditionSaddle:undefined;
      a.actor.mounted=!!seat;
      a.actor.tick(dt,seat?.position.x??a.x,seat?.position.z??a.z,seat?.rotation.y??a.yaw,a.speed,seat?seat.position.y+1.32:y??undefined);
      const bubble=this.letters.bubble(id);
      const label=(bubble?'“'+bubble+'” · ':'')+(speaking?'Speaking · ':'')+(!self&&!playing&&this.roster.code?'Party · ':'')+a.label;
      if(a.tag.textContent!==label)a.tag.textContent=label;
      const pos=a.actor.root.position;
      const pt=this.vector.set(pos.x,pos.y+2.4,pos.z).project(camera);
      a.tag.hidden=pt.z<0||pt.z>1||Math.abs(pt.x)>1||Math.abs(pt.y)>1;
      if(this.game.touch&&!playing&&!a.tag.hidden){
        const eye=camera.position,dx=pos.x-eye.x,dy=pos.y+1.6-eye.y,dz=pos.z-eye.z;
        const d=Math.hypot(dx,dy,dz),sx=(1+pt.x)*innerWidth/2,sy=(1-pt.y)*innerHeight/2;
        a.tag.hidden=d>18||sy<52||sx<75||sx>innerWidth-75||labels.some(q=>Math.abs(q.x-sx)<154&&Math.abs(q.y-sy)<46)||
          (d>.25&&!!this.game.col.raycast(eye.x,eye.y,eye.z,dx/d,dy/d,dz/d,d-.25,hit));
        if(!a.tag.hidden)labels.push({x:sx,y:sy});
      }
      a.tag.style.transform='translate(-50%,-100%) translate('+Math.round((1+pt.x)*innerWidth/2)+'px,'+Math.round((1-pt.y)*innerHeight/2)+'px)';
      a.tag.style.color=speaking?'#ffe090':playing?team?'#ff9b84':'#75ebff':'#92ffe1';
      if(!playing)continue;
      if(a.pulse!==pulse){a.flash=.35;a.pulse=pulse;}
      a.flash=Math.max(0,a.flash-dt);
      this.circle(a.x,a.z,.55,stun?'#fff':a.tag.style.color,self?5:3);
      if(a.flash)this.circle(a.x,a.z,3.5*(1-a.flash/.35),a.tag.style.color,2);
      if(self){
        this.el('.lc-pulse').textContent=cool?(cool/30).toFixed(1)+'s':'Pulse';
        this.el('.lc-round span').textContent=(team?'Ember':'Tide')+' · '+(stun?'Staggered':modes[f.mode])+' · '+Math.ceil(90-f.tick/30)+'s';
      }
    }
  }
  private xy(x:number,z:number){
    const p=this.vector.set(x,this.game.terrain.heightAt(x,z)+.08,z).project(this.game.gr.camera);
    return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2];
  }
  private circle(x:number,z:number,r:number,color:string,width:number,fill=false){
    const c=this.ctx;
    c.beginPath();
    for(let i=0;i<=32;i++){
      const t=i*Math.PI/16;
      const [u,v]=this.xy(x+r*Math.cos(t),z+r*Math.sin(t));
      if(i)c.lineTo(u,v);else c.moveTo(u,v);
    }
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
    if(fill){c.fillStyle=color;c.globalAlpha=.22;c.fill();c.globalAlpha=1;}
  }
  private draw(f:Frame){
    const c=this.ctx,el=this.canvas;
    el.hidden=false;
    if(el.width!==innerWidth||el.height!==innerHeight){el.width=innerWidth;el.height=innerHeight;}
    c.clearRect(0,0,el.width,el.height);
    c.strokeStyle='#ffe09d9c';c.lineWidth=2;
    c.beginPath();
    for(const [x,z] of [[-4.6,8.5],[4.6,8.5],[4.6,25.5],[-4.6,25.5]]){
      const [u,v]=this.xy(x,z);c.lineTo(u,v);
    }
    c.closePath();c.stroke();
    this.circle(f.target[0],f.target[1],2.2,'#ffdc77',4,true);
    for(const s of f.shades)this.circle(s.x,s.z,.42,'#e198ff',5,true);
    this.el('.lc-round strong').textContent='Tide  '+f.score[0]+'   /   '+f.score[1]+(f.mode==='vigil'?'  Shades':'  Ember');
  }
}

