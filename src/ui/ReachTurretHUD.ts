import { Vector3 } from 'three/webgpu';
import type { Game } from '../Game';
import { ReachRaidSounds } from '../audio/ReachRaidSounds';
import { keyName } from '../core/Bindings';
import { clamp } from '../core/math';
import type { Match } from '../sim/Match';
import { MAX_REACH_FLIERS } from '../sim/ReachRaid';
import { HudMarker } from './HudMarkers';
import './reachTurrets.css';

const crest=`<svg viewBox="0 0 56 34" aria-hidden="true" fill="currentColor">
  <path d="M1 4l17 5 4 8L8 13zm7 12 13 4 2 5-10-4zM55 4 38 9l-4 8 14-4zm-7 12-13 4-2 5 10-4z"/>
  <path d="M28 1 36 14 28 33 20 14z" fill="none" stroke="currentColor" stroke-width="2"/>
  <path d="M28 7 32 14 28 24 24 14z"/>
</svg>`;
const hook=`<svg viewBox="0 0 28 28" aria-hidden="true" stroke="currentColor" stroke-width="2.2"
    fill="none" stroke-linejoin="round" stroke-linecap="round">
  <circle cx="14" cy="6" r="3.4"/><path d="M14 10v4a6 6 0 1 0 6 6v-4l-4 4M4 6h3m14 0h3"/>
</svg>`;
const set=(e:Element,s:string)=>{if(e.textContent!==s)e.textContent=s;};
const visible=(e:HTMLElement,on:boolean)=>{if(e.hidden===on)e.hidden=!on;};
const state=(e:HTMLElement,s:string)=>{if(e.dataset.state!==s)e.dataset.state=s;};
const fill=(e:HTMLElement,fraction:number)=>{
  const value='scaleX('+Math.round(100*clamp(fraction,0,1))/100+')';
  if(e.style.transform!==value)e.style.transform=value;
};

/** Only captions and edge arrows can shift away from their projections.
 * Airframe brackets always stay over the actual target. */
function pointer(air:boolean){
  const el=document.createElement('div');
  el.className=air?'skyTrack':'skyPoint';
  el.innerHTML=air?'<i></i><div><b></b><em></em></div><span></span>':'<i></i>'+hook+'<span></span>';
  const marker=new HudMarker(el);
  marker.show(false);
  return {marker,el,air,arrow:el.querySelector('i')!,label:el.querySelector('span')!,
    health:el.querySelector('b'),charge:el.querySelector('em'),x:0,y:0,edge:false,
    name:'',pair:false,selected:false};
}
type Pin=ReturnType<typeof pointer>;

export class ReachTurretHUD {
  private audio=new ReachRaidSounds();
  private root=document.createElement('div');
  private hud=document.getElementById('hud')!;
  private cable=document.createElement('div');
  private station=pointer(false);
  private hooks=Array.from({length:5},()=>pointer(false));
  private craft=Array.from({length:MAX_REACH_FLIERS},()=>pointer(true));
  private placed:Pin[]=[];
  private v=new Vector3();
  private top:HTMLElement;
  private mission:HTMLElement;
  private stats:HTMLElement;
  private prompt:HTMLElement;
  private flight:HTMLElement;
  private keys:HTMLElement;
  private meter:HTMLElement;
  private hp:HTMLElement;
  private arc:SVGPathElement;
  private next=0;
  private mobile=false;
  private width=0;
  private height=0;
  private active=false;

  constructor(private g:Game,private m:Match) {
    const root=this.root;
    root.id='reachSky';
    root.hidden=true;
    root.innerHTML=`<div class="skySeat">
      <div class="skyOrder">${crest}<div><strong role="status"></strong><span></span></div></div>
      <div class="skyHealth"></div>
      <div class="skySight">
        <svg viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke="currentColor">
          <path d="M33 35a37 37 0 0 1 54 0M31 83a37 37 0 0 1-7-34m72 0a37 37 0 0 1-7 34" stroke-width="1.6"/>
          <path d="M60 11v13m0 5v7M6 60h21m66 0h21M34 60h12m28 0h12M60 74v11" stroke-width="2"/>
          <circle cx="60" cy="60" r="43" stroke-dasharray="1 6.1" stroke-width="3"/>
          <circle cx="60" cy="60" r="2.1" fill="currentColor" stroke="none"/>
          <path d="M27 88a43 43 0 0 0 66 0" stroke="#100e0e" stroke-width="6"/>
          <path class="skyHeat" d="M27 88a43 43 0 0 0 66 0" pathLength="100" stroke-dasharray="100" stroke-width="4"/>
          <path class="skyHit" d="M45 45l8 8m14 14 8 8M45 75l8-8m14-14 8-8" stroke-width="3"/>
        </svg><b></b>
      </div>
      <div class="skyConsole">
        <div class="skyAction" role="status"></div>
        <div class="skyKeys"><span><kbd></kbd> Hold to fire</span><span><kbd></kbd> Cable</span><span><kbd></kbd> Exit</span></div>
        <div class="skyProgress"><i></i></div>
      </div>
    </div>`;
    this.top=root.querySelector('.skyOrder')!;
    this.mission=this.top.querySelector('strong')!;
    this.stats=this.top.querySelector('span')!;
    this.hp=root.querySelector('.skyHealth')!;
    this.prompt=root.querySelector('.skyAction')!;
    this.flight=root.querySelector('.skyProgress i')!;
    this.keys=root.querySelector('.skyKeys')!;
    this.meter=root.querySelector('.skySight b')!;
    this.arc=root.querySelector('.skyHeat')!;
    this.station.el.className='skyPoint skyStation';
    this.station.el.querySelector('svg')!.outerHTML=crest;
    root.append(this.station.el,...this.craft.map(p=>p.el),...this.hooks.map(p=>p.el));
    this.hud.append(root);
    // The existing touch dispatcher maps this to the same aim-button edge
    // as right click/LT. It owns drag-to-look, cancellation and pause cleanup.
    if(g.touch){
      this.cable.className='t-btn skyCable';
      this.cable.dataset.tb='aim';
      this.cable.setAttribute('role','button');
      this.cable.setAttribute('aria-label','Launch cable');
      this.cable.innerHTML=hook+'<span>Cable</span>';
      g.touch.root.append(this.cable);
    }
  }

  dispose(){
    this.hud.classList.remove('skyMounted');
    this.cable.remove();
    this.root.remove();
  }

  update(dt:number,orders:boolean){
    const {g,m}=this,p=m.player,a=m.colossus!.assault!,t=a.turrets;
    const live=g.state==='playing' && !m.over && !a.revealing;
    if(live)this.audio.update(g,m);
    const shown=live && !orders && !g.ui.mapOpen && !g.ui.scoreOpen && !g.ui.radialOpen &&
      !g.pc?.build.open && !g.pc?.scoped && p.state==='alive' && !p.vehicle;
    const active=shown && t.seated;
    if(this.active!==active){
      this.active=active;
      this.hud.classList.toggle('skyMounted',active);
      this.next=0;
    }
    visible(this.root,shown);
    if(!shown)return;
    this.width=innerWidth;
    this.height=innerHeight;
    this.mobile=!!g.touch || this.height<540 || this.width<880;
    if(!active){
      this.entry();
      return;
    }
    this.station.marker.show(false);
    const boarding=t.boarding;
    this.root.classList.toggle('boarding',boarding);
    this.root.classList.toggle('cooling',t.overheated);
    this.root.classList.toggle('hit',m.time-t.lastHit<.15);
    this.root.classList.toggle('reeling',!!t.reeling);
    state(this.root,t.reeling?.kind ?? t.aimed?.kind ?? (t.locked?'locked':''));
    const offset=String(Math.round(100-100*t.heat));
    if(this.arc.style.strokeDashoffset!==offset)this.arc.style.strokeDashoffset=offset;
    if(t.reeling)fill(this.flight,t.progress);
    this.next-=dt;
    if(this.next<=0){
      this.next=.06;
      this.readouts();
    }
    g.gr.camera.updateMatrixWorld();
    this.placed.length=0;
    let seen=0;
    for(const target of t.targets){
      if(seen===this.hooks.length || boarding)break;
      const pin=this.hooks[seen];
      state(pin.el,target.kind);
      pin.selected=t.aimed===target || t.reeling===target;
      if(!this.project(pin,target.pos))continue;
      pin.name=target.label;
      pin.pair=false;
      seen++;
    }
    for(let i=0;i<seen;i++){
      const pin=this.hooks[i];
      pin.el.classList.toggle('selected',pin.selected);
      // Leave the centre of a lined-up ring open for the physical socket.
      pin.el.classList.toggle('centered',Math.abs(pin.x-this.width*.5)<22 && Math.abs(pin.y-this.height*.5)<22);
      set(pin.label,pin.pair?'Ankles ×2':pin.name);
      this.caption(pin,this.hooks,i);
    }
    for(let i=seen;i<this.hooks.length;i++)this.hooks[i].marker.show(false);
    let tracked=0;
    for(const f of t.raid.craft){
      if(f.falling || boarding)continue;
      if(tracked===this.craft.length)break;
      const pin=this.craft[tracked++];
      this.project(pin,f.pos);
      const locked=t.locked===f;
      let bolt=false;
      for(const b of t.raid.bolts)if(b.source===f){bolt=true;break;}
      state(pin.el,locked?'locked':f.charge>0 || bolt?'incoming':'');
      fill(pin.health!,f.hp/f.maxHp);
      fill(pin.charge!,bolt?1:f.charge);
      set(pin.label,locked || (!this.mobile && !pin.edge)?f.kind==='roc'?'Roc':'Kite':'');
      this.caption(pin,this.craft,tracked-1);
    }
    for(let i=tracked;i<this.craft.length;i++)this.craft[i].marker.show(false);
  }

  /** One relevant emplacement, never a screen full of distant guns. */
  private entry(){
    const {g,m}=this,sim=m.colossus!,p=m.player,t=sim.assault!.turrets;
    const surface=sim.platforms.riders.get(p)?.surface;
    const pin=this.station;
    const atSeat=!!g.pc?.prompt.includes('Enter sky turret');
    this.root.classList.toggle('atSeat',atSeat);
    let nearest=t.near(),best=(t.raid.incoming?95:48)**2;
    if(!nearest && (!surface || surface==='deck')){
      for(const s of t.stations) {
        if(s.deck!==(surface==='deck'))continue;
        const d=s.pos.distanceToSquared(p.pos);
        if(d<best){best=d;nearest=s;}
      }
    }
    if(!nearest || sim.assault!.chains.blocked || nearest.deck && atSeat){
      pin.marker.show(false);
      return;
    }
    g.gr.camera.updateMatrixWorld();
    this.project(pin,nearest.pos,2.4);
    const dist=Math.round(nearest.pos.distanceTo(p.pos));
    const raid=t.raid.incoming>0;
    state(pin.el,raid?'raid':'');
    const board=!nearest.deck && nearest.pos.distanceToSquared(sim.units[0].deck)<330**2;
    const name=board && (!raid || !sim.units[0].active)?'Cable aboard':'Sky turret';
    set(pin.label,name+(dist>3?' · '+dist+' m':''));
  }

  private readouts(){
    const {g,m}=this,sim=m.colossus!,a=sim.assault!,c=a.chains,t=a.turrets,r=t.raid;
    const onPad=g.input.padActive;
    const fire=onPad?'RT':'LMB',cable=onPad?'LT':'RMB';
    const exit=onPad?'Y':keyName(g.settings.data.binds.KeyE||'KeyE');
    const keys=this.keys.children;
    set(keys[0].firstElementChild!,fire);
    set(keys[1].firstElementChild!,cable);
    set(keys[2].firstElementChild!,exit);
    const time=c.remaining>0?' · '+Math.ceil(c.remaining)+'s':'';
    const trip=t.tripLeft>0;
    const toppled=m.time-r.scatteredAt<4;
    const canTrip=t.targets.some(q=>q.kind==='trip');
    const board=t.targets.some(q=>q.kind==='board');
    const incoming=r.incoming,warning=r.warning;
    const order=c.phase==='slipping'?'Save the wheel'+time:
      c.phase==='snared'?c.status+time:
      trip?'Cable the other ankle · '+Math.ceil(t.tripLeft)+'s':
      c.phase==='warning'?c.status:
      toppled?'Rival toppled · Air raid broken':
      !sim.units[0].active && board?'Board the Colossus':
      warning<3?'Incoming bolt · '+warning.toFixed(1)+'s':
      a.holding?a.status(m.objectives[6]):
      canTrip?'Cable both ankles to trip the rival':
      incoming?'Defend the Colossus':'Sky turret';
    set(this.mission,order);
    state(this.top,c.phase==='slipping' || warning<3?'danger':trip?'trip':'');
    set(this.stats,(incoming?incoming+' inbound':'Skies clear')+'   ·   '+r.kills+' down   ·   '+Math.ceil(sim.units[0].power)+' power');
    set(this.hp,Math.ceil(m.player.hp)+' HP');
    state(this.hp,m.player.hp<=30?'low':'');
    set(this.meter,t.overheated?'Cooling':t.heat>.01?'Heat '+Math.round(100*t.heat)+'%':'Ready');
    const action=t.aimed,fly=t.locked;
    const aim=g.touch?'Tap Cable':cable;
    const text=t.boarding?g.touch?'Reeling aboard':'Reeling aboard · '+exit+' to exit':
      t.reeling?'Reeling · '+t.reeling.label:
      action?.kind==='trip'?aim+' · '+action.label+(trip?' (2/2)':' (1/2)'):
      action?aim+' · '+action.label:
      t.overheated?'Let the turret cool':
      fly?(g.touch?'Hold Fire':'Hold '+fire)+' · '+(fly.kind==='roc'?'Roc':'Kite')+' · '+Math.ceil(100*fly.hp/fly.maxHp)+'%':
      (c.phase==='slipping'||c.phase==='snared') && t.targets.some(q=>q.kind==='free')?'Aim at a gold hook to free an arm':
      t.tripLeft>0?'Find the second violet hook':
      toppled?'Ward recharged':
      m.time-t.lastKill<1.8?'Aircraft down':
      board && !sim.units[0].active?'Aim at the blue hook to board':
      warning<3?'Down the glowing aircraft to stop the bolt':
      incoming?'Aim at the red brackets · Hold '+(g.touch?'Fire':fire):
      board?'Aim at the blue hook to board':
      canTrip?'Aim at a violet hook':
      g.touch?'Drag to look · Hold Fire':'Watch the skies';
    set(this.prompt,text);
  }

  private occupied(x:number,y:number){
    for(const q of this.placed){
      if(Math.abs(x-q.x)<(q.air?40:66) && Math.abs(y-q.y)<(q.air?33:51))return true;
    }
    return false;
  }

  private project(pin:Pin,pos:Vector3,lift=0){
    const cam=this.g.gr.camera,w=this.width,h=this.height,v=this.v.copy(pos);
    v.y+=lift;
    v.applyMatrix4(cam.matrixWorldInverse);
    const behind=v.z>=-.01;
    if(!behind)v.applyMatrix4(cam.projectionMatrix);
    const x=behind?(v.x<0?-w:w*2):(1+v.x)*w*.5;
    const y=behind?h*.5:(1-v.y)*h*.5;
    const margin=pin.air?27:this.mobile?47:64;
    const corner=this.g.touch && (x<118 || x>w-118);
    const top=this.active?(corner?114:this.mobile?80:112):Math.min(h*.42,this.mobile?140:208);
    const bottom=this.active?h-(this.mobile?85:132):h*.55;
    let px=clamp(x,margin,w-margin),py=clamp(y,top,bottom);
    if(!this.active) {
      // The minimap, use prompt and command panel stay readable on foot.
      const inset=Math.min(this.mobile?147:275,.25*w);
      px=clamp(px,inset,w-inset);
      if(Math.abs(px-w/2)<95)px=w*.5+(x<w/2?-1:1)*Math.min(w*.2,110);
    }
    // The left and right thumb pads sit below the camera on touch devices.
    const pad=this.g.touch?clamp(Math.min(h*.13,w*.0735),44,62)*1.92+56:0;
    if(this.active && (px<pad || px>w-pad))py=Math.min(py,h-pad);
    pin.edge=Math.abs(x-px)>3 || Math.abs(y-py)>3;
    if(this.active){
      // Seen end-on, the ankle sockets occupy the very same pixels. Show
      // one pair until the first latch removes one of the two from targets.
      if(!pin.air && pin.el.dataset.state==='trip'){
        for(const q of this.placed)if(q.el.dataset.state==='trip' &&
            Math.abs(px-q.x)<52 && Math.abs(py-q.y)<38){
          q.pair=true;
          q.selected ||= pin.selected;
          return false;
        }
      }
      if(pin.edge && this.occupied(px,py)){
        const side=x<margin || x>w-margin;
        for(let i=0;i<12;i++){
          const shift=(1+(i>>1))*(i%2?1:-1);
          const tx=px+(side?0:shift*(pin.air?42:74)),ty=py+(side?shift*(pin.air?36:56):0);
          if(tx<margin || tx>w-margin || ty<top || ty>bottom ||
            (this.g.touch && (tx<118 || tx>w-118) && ty<114) ||
            ((tx<pad || tx>w-pad) && ty>h-pad) || this.occupied(tx,ty))continue;
          px=tx;py=ty;
          break;
        }
      }
      this.placed.push(pin);
    }
    pin.x=Math.round(px);pin.y=Math.round(py);
    pin.el.classList.toggle('edge',pin.edge);
    pin.el.classList.toggle('below',pin.edge && y>py && Math.abs(x-px)<Math.abs(y-py));
    if(pin.edge)pin.arrow.style.transform='rotate('+Math.round(Math.atan2(y-py,x-px)*180/Math.PI)+'deg)';
    pin.marker.place(pin.x,pin.y,' translate(-50%,-50%)','');
    return true;
  }

  private caption(pin:Pin,list:Pin[],count:number) {
    const centered=Math.abs(pin.x-this.width*.5)<70 && Math.abs(pin.y-this.height*.5)<64;
    let clash=centered;
    for(let i=0;i<count&&!clash;i++){
      const q=list[i];
      clash=Math.abs(q.x-pin.x)<94 && Math.abs(q.y-pin.y)<28;
    }
    visible(pin.label,!clash);
  }
}
