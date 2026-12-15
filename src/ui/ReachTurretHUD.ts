import { Vector3 } from 'three/webgpu';
import type { Game } from '../Game';
import { ReachRaidSounds } from '../audio/ReachRaidSounds';
import { clamp } from '../core/math';
import type { Match } from '../sim/Match';
import { ironTarget } from '../sim/Modes';
import { MAX_REACH_FLIERS } from '../sim/ReachRaid';
import { HudMarker } from './HudMarkers';
import { ReachFlightHUD } from './ReachFlightHUD';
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
  private hide=()=>{if(document.hidden)this.audio.stopFlight();};
  private root=document.createElement('div');
  private hud=document.getElementById('hud')!;
  private cable=document.createElement('div');
  private station=pointer(false);
  private hooks=Array.from({length:5},()=>pointer(false));
  private craft=Array.from({length:MAX_REACH_FLIERS},()=>pointer(true));
  private placed:Pin[]=[];
  private v=new Vector3();
  private beacon=new Vector3();
  private pilot:ReachFlightHUD;
  private top:HTMLElement;
  private mission:HTMLElement;
  private stats:HTMLElement;
  private prompt:HTMLElement;
  private progress:HTMLElement;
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
        <div class="skyKeys"></div>
        <div class="skyProgress"><i></i></div>
      </div>
    </div>`;
    this.top=root.querySelector('.skyOrder')!;
    this.mission=this.top.querySelector('strong')!;
    this.stats=this.top.querySelector('span')!;
    this.hp=root.querySelector('.skyHealth')!;
    this.prompt=root.querySelector('.skyAction')!;
    this.progress=root.querySelector('.skyProgress i')!;
    this.pilot=new ReachFlightHUD(g,root);
    this.meter=root.querySelector('.skySight b')!;
    this.arc=root.querySelector('.skyHeat')!;
    this.station.el.className='skyPoint skyStation';
    this.station.el.querySelector('svg')!.outerHTML=crest;
    root.append(this.station.el,...this.craft.map(p=>p.el),...this.hooks.map(p=>p.el));
    this.hud.append(root);
    document.addEventListener('visibilitychange',this.hide);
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
    document.removeEventListener('visibilitychange',this.hide);
    this.pilot.dispose();
    this.audio.stopFlight();
    this.hud.classList.remove('skyMounted');
    this.cable.remove();
    this.root.remove();
  }

  update(dt:number,orders:boolean){
    const {g,m}=this,p=m.player,a=m.colossus!.assault!,t=a.turrets;
    const live=g.state==='playing' && !m.over && !a.revealing;
    if(live)this.audio.update(g,m);
    else this.audio.stopFlight();
    const shown=live && !orders && !g.ui.mapOpen && !g.ui.scoreOpen && !g.ui.radialOpen &&
      !g.pc?.build.open && !g.pc?.scoped && p.state==='alive' && !p.vehicle;
    const active=shown && t.seated;
    if(this.pilot.update(t,active))this.next=0;
    if(this.active!==active){
      this.active=active;
      this.root.classList.remove('atSeat');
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
    const boarding=t.boarding,transfer=t.flight.phase==='launch' || t.flight.phase==='return';
    const hideTargets=boarding || transfer;
    this.root.classList.toggle('boarding',boarding);
    this.root.classList.toggle('cooling',t.overheated);
    this.root.classList.toggle('hit',m.time-t.lastHit<.15);
    this.root.classList.toggle('reeling',!!t.reeling || transfer);
    state(this.root,t.reeling?.kind ?? t.aimed?.kind ?? (t.locked?'locked':''));
    const offset=String(Math.round(100-100*t.heat));
    if(this.arc.style.strokeDashoffset!==offset)this.arc.style.strokeDashoffset=offset;
    if(t.reeling || transfer)fill(this.progress,transfer?t.flight.progress:t.progress);
    this.next-=dt;
    if(this.next<=0){
      this.next=.06;
      this.readouts();
    }
    g.gr.camera.updateMatrixWorld();
    this.placed.length=0;
    let seen=0;
    for(const target of t.targets){
      if(seen===this.hooks.length || hideTargets)break;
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
    this.navigation();
    let tracked=0;
    for(const f of t.raid.craft){
      if(f.falling || hideTargets)continue;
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

  /** With the ordinary objective diamonds stowed, point to a single useful
   * landmark. The actual hooks take over as soon as they are reachable. */
  private navigation(){
    const sim=this.m.colossus!,a=sim.assault!,t=a.turrets,u=sim.units[0],f=t.flight;
    const pin=this.station,p=this.beacon;
    if(f.phase!=='flying' || t.tripLeft>0 || a.chains.blocked){
      pin.marker.show(false);
      return;
    }
    const target=this.m.objectives[ironTarget(this.m,0)]?.def;
    const priority=target && (target.id==='A' || target.id==='C' || target.id==='G');
    let name:string;
    if(!priority && t.rival.active && !t.rival.fallen &&
       t.rival.unit.pos.distanceToSquared(f.pos)<340**2 && !t.targets.some(q=>q.kind==='trip')){
      p.copy(t.rival.unit.pos).y+=18;
      name='Rival';
    }else if(!priority && (t.raid.incoming || a.chains.phase==='warning') && u.deck.distanceToSquared(f.pos)>175**2){
      p.copy(u.deck).y+=8;
      name='Colossus';
    }else if(target){
      p.set(target.x,this.m.terrain.heightAt(target.x,target.z)+6,target.z);
      name=target.id;
    }else{
      pin.marker.show(false);
      return;
    }
    state(pin.el,name==='Rival'?'rival':'beacon');
    this.project(pin,p);
    const distance=Math.round(Math.hypot(p.x-f.pos.x,p.z-f.pos.z));
    set(pin.label,name+' · '+distance+' m');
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
    const {fire,cable,bank,exit}=this.pilot.bindings();
    const f=t.flight,air=f.active,trip=t.tripLeft>0,wrap=air && trip;
    const toppled=m.time-r.scatteredAt<4,airTrip=m.time-t.lastAirTrip<4;
    const canTrip=t.targets.some(q=>q.kind==='trip');
    const board=t.targets.some(q=>q.kind==='board');
    const u=sim.units[0],camp=m.objectives[0],opening=camp.owner!==0;
    const inRange=opening && a.inside(camp);
    const waking=!u.active && (t.airTrips>0 || inRange);
    const incoming=r.incoming,warning=r.warning;
    const wheel=c.phase==='slipping',snared=c.phase==='snared';
    const time=c.remaining>0?' · '+Math.ceil(c.remaining)+'s':'';
    const remaining=Math.ceil(t.tripLeft)+'s';
    let order:string;
    if(wheel)order='Save the wheel'+time;
    else if(wrap)order=bank+' to circle';
    else if(snared)order=c.status+time;
    else if(trip)order='Cable the other ankle · '+remaining;
    else if(airTrip)order='Aerial trip · Rival down';
    else if(toppled)order='Rival toppled · Air raid broken';
    else if(f.phase==='launch')order='Launching the Kite';
    else if(f.phase==='return')order='Returning to the turret';
    else if(f.limited)order='Valley edge · Turn back';
    else if(c.status)order=c.status;
    else if(waking)order='Waking the Colossus · '+Math.floor(u.progress*100)+'%';
    else if(!u.active && air)order='Fly over A or trip the rival';
    else if(!u.active && board)order='Launch or cable aboard';
    else if(opening && air && !inRange)order='Fly over A to secure camp';
    else if(warning<3)order='Incoming bolt · '+warning.toFixed(1)+'s';
    else if(a.holding)order=a.status(m.objectives[6]);
    else if(canTrip)order=air?'Hook an ankle and circle':'Cable both ankles to trip the rival';
    else order=incoming?'Defend the Colossus':air?'Patrol the valley':'Sky turret';
    set(this.mission,order);
    state(this.top,wheel || f.limited?'danger':trip || airTrip?'trip':warning<3?'danger':'');
    const report=(incoming?incoming+' inbound':'Skies clear')+'   ·   '+r.kills+' down   ·   '+Math.ceil(u.power)+' power';
    set(this.stats,wrap?(wheel?bank+' to circle':'Wrap the cable to 180°')+'   ·   '+remaining:report);
    set(this.hp,Math.ceil(m.player.hp)+' HP');
    state(this.hp,m.player.hp<=30?'low':'');
    set(this.meter,t.overheated?'Cooling':t.heat>.01?'Heat '+Math.round(100*t.heat)+'%':'Ready');
    const action=t.aimed,fly=t.locked;
    let text:string;
    if(t.boarding)text=g.touch?'Reeling aboard':'Reeling aboard · '+exit+' to exit';
    else if(f.phase==='return')text='Landing automatically';
    else if(f.phase==='launch')text=g.touch?'Left stick to fly · Drag to aim':g.input.padActive?'Left stick to fly · Right stick to aim':'Release movement to hover';
    else if(t.reeling)text='Reeling · '+t.reeling.label;
    else if(action?.kind==='trip' && air)text=cable+' · '+(trip?'Other ankle':'Hook '+action.label.toLowerCase());
    else if(action?.kind==='trip')text=cable+' · '+action.label+(trip?' (2/2)':' (1/2)');
    else if(action)text=cable+' · '+action.label;
    else if(wrap)text='Or cable the second ankle';
    else if(airTrip)text=waking?'Colossus waking · '+Math.floor(u.progress*100)+'%':'Raid scattered · Ward restored';
    else if(t.overheated)text='Let the turret cool';
    else if(fly)text='Hold '+fire+' · '+(fly.kind==='roc'?'Roc':'Kite')+' · '+Math.ceil(100*fly.hp/fly.maxHp)+'%';
    else if((wheel || snared) && t.targets.some(q=>q.kind==='free'))text='Aim at a gold hook to free an arm';
    else if(trip)text='Find the second violet hook';
    else if(toppled)text='Ward recharged';
    else if(m.time-t.lastKill<1.8)text='Aircraft down';
    else if(air && canTrip)text='Aim at a violet hook';
    else if(air && opening && !inRange && !waking)text='Fly within 50 m of A';
    else if(board && !u.active && !waking)text='Aim at the blue hook to board';
    else if(warning<3)text='Down the glowing aircraft to stop the bolt';
    else if(incoming)text='Aim at the red brackets · Hold '+fire;
    else if(board)text='Aim at the blue hook to board';
    else if(canTrip)text='Aim at a violet hook';
    else if(air && this.station.el.dataset.state==='rival')text='Fly closer to the rival';
    else text=g.touch?'Drag to look · Hold Fire':'Watch the skies';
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
    const air=this.m.colossus!.assault!.turrets.flight.active;
    const pad=this.g.touch?clamp(Math.min(h*.13,w*.0735),44,62)*(air?2.64:1.92)+56:air?Math.min(210,h*.29):0;
    const sideInset=air?Math.max(pad,w*.16):pad;
    if(this.active && (px<sideInset || px>w-sideInset))py=Math.min(py,h-pad);
    if(this.active && pin===this.station && Math.abs(px-w*.5)<66 && Math.abs(py-h*.5)<62)py=h*.5-62;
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
            ((tx<sideInset || tx>w-sideInset) && ty>h-pad) || this.occupied(tx,ty))continue;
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
