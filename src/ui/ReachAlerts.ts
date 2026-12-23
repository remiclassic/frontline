import { Vector3 } from 'three/webgpu';
import type { Game } from '../Game';
import { ReachSounds } from '../audio/ReachSounds';
import { clamp } from '../core/math';
import { localPoint } from '../sim/ColossusPlatforms';
import type { Match } from '../sim/Match';

const set=(el:Element,value:string)=>{if(el.textContent!==value)el.textContent=value;};
const wheel=`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
  <circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="3.5"/>
  <path d="M16 1v11m0 8v11M1 16h11m8 0h11M5.4 5.4l7.8 7.8m5.6 5.6 7.8 7.8M5.4 26.6l7.8-7.8m5.6-5.6 7.8-7.8"/>
</svg>`;

/** One call to action in place of the ordinary sector label. World labels
 * follow the live lock positions even between the slower text refreshes. */
export class ReachAlerts {
  private panel=document.createElement('div');
  private title=document.createElement('strong');
  private action=document.createElement('span');
  private count=document.createElement('b');
  private line=document.createElement('i');
  private layer=document.createElement('div');
  private call=document.createElement('div');
  private callUntil=0;
  readonly audio=new ReachSounds();
  private projected=new Vector3();
  private device=new Vector3();
  private banner=new Vector3(-160,0,36);
  private pins=Array.from({length:4},()=>{
    const el=document.createElement('div');
    el.className='reachPin';
    const arrow=document.createElement('i'),label=document.createElement('span');
    el.append(arrow,label);
    el.hidden=true;
    return {el,arrow,label,x:0,y:0,half:0};
  });
  private used=0;
  private duration=0;
  private step='';
  private nextText=0;
  private rideUntil=-1;
  private offered=false;

  constructor(private g:Game, private m:Match){
    this.panel.id='reachAlert';
    this.panel.hidden=true;
    this.panel.innerHTML=wheel;
    const words=document.createElement('div');
    words.setAttribute('role','status');
    words.append(this.title,this.action);
    this.panel.append(words,this.count,this.line);
    document.querySelector('#hud .hud-top')!.append(this.panel);
    this.layer.id='reachMarks';
    this.layer.append(...this.pins.map(p=>p.el));
    // Compact controls hide the ordinary radio feed. Keep the crew's
    // spoken reports readable without opening a second scrolling feed.
    this.call.id='reachCall';
    this.call.setAttribute('role','status');
    this.layer.append(this.call);
    m.ev.on('notice',({text})=>{
      if(text.startsWith('Free his arm!'))this.audio.speak(g,text);
      if(text.endsWith('We’re boarding! Watch both winches!'))this.audio.speak(g,'We’re boarding! Watch both winches!');
    });
    m.ev.on('radio',({name,text})=>{
      const a=m.colossus!.assault!;
      const lookout=name==='Lookout' && !a.turrets.seated;
      if(g.touch && (lookout || /^(Nell|Rivet) · /.test(text)) && !a.complete) {
        set(this.call,lookout?'Lookout · '+text:text);
        this.callUntil=m.time+5;
      }
    });
    document.getElementById('hud')!.append(this.layer);
    this.banner.y=m.terrain.heightAt(this.banner.x,this.banner.z)+4;
  }

  dispose(){
    this.audio.silence();
    this.panel.remove();
    this.layer.remove();
  }

  private message(tone:string,title:string,action:string,seconds=0,fraction=0){
    if(this.panel.hidden)this.panel.hidden=false;
    if(this.panel.dataset.tone!==tone)this.panel.dataset.tone=tone;
    set(this.title,title);
    set(this.action,action);
    set(this.count,seconds>0?Math.ceil(seconds)+'s':'');
    this.line.style.transform='scaleX('+clamp(fraction,0,1)+')';
  }

  private refresh(){
    const {m,g}=this,p=m.player,sim=m.colossus!,u=sim.units[0],a=sim.assault!,c=a.chains;
    if(c.phase==='warning'||c.phase==='snared'||c.phase==='slipping'){
      const deck=sim.platforms.riders.get(p)?.surface==='deck';
      const wait=sim.wardReadyIn(u);
      let hint=sim.riding(p)?'Hit the glowing lock.':'Hit a lock or pull a release lever.';
      if(deck)hint=wait>0?'Hit the lock · Ward '+(Number.isFinite(wait)?'in '+Math.ceil(wait)+'s':'offline'):
        'Hit a lock or use its ward tower.';
      if(a.turrets.near())hint='Use the turret cable or hit a lock.';
      if(!c.sides[0].active && !c.sides[1].active)
        hint=c.stage==='C' && c.phase==='warning'?'One ward pulse. Two chains.':'Watch for the glowing lock.';
      this.message(c.phase,c.status,hint,c.remaining,this.duration?c.remaining/this.duration:0);
      return;
    }
    if(c.banner==='raising'){
      this.message('banner','Protect the volunteers','They’re raising the banner.',0,c.bannerProgress);
      return;
    }
    // Show the invitation only when the party can actually board. The
    // contextual prompt supplies the player's own bound key or touch action.
    if(!this.offered && u.target===1 && !sim.riding(p) && !u.trip && sim.available(p,'ramp') &&
       m.time>0 && !m.rewards?.pending && p.state==='alive'){
      this.offered=true;
      this.rideUntil=m.time+7;
    }
    if(m.time<this.rideUntil && u.target===1 && !sim.riding(p) && !u.trip && sim.available(p,'ramp')){
      const tip=g.pc?.prompt.includes('Ride to the deck')?'Stay by the hand as it lowers.':
        g.input.touchMode?'Tap Colossus, then Ramp.':g.input.padActive?'Move close to call the hand.':'Choose Ramp in Colossus orders.';
      this.message('ride','Ride to the trenches',tip);
      return;
    }
    if(!this.panel.hidden)this.panel.hidden=true;
  }

  update(orders:boolean){
    const {m,g}=this,sim=m.colossus!,assault=sim.assault!,c=assault.chains;
    this.audio.update(g,m);
    // The simulation stops for the falling wheel. Keep the epilogue up
    // through that shot as well as the longer victory camera.
    if(assault.complete||c.phase==='lost'){
      const saved=assault.complete;
      if(this.panel.dataset.tone!==(saved?'saved':'lost')){
        if(saved)this.message('saved','Spillway open','Nell · The water’s falling. Everyone’s clear!');
        else this.message('lost','Wheel lost','The wheel fell into the Great Divide.');
        for(const pin of this.pins)pin.el.hidden=true;
      }
      return;
    }
    // The turret sight provides its own cable targets and wheel countdown.
    // Refresh the ordinary orders immediately on stepping out of the seat.
    if(assault.turrets.seated){
      this.nextText=0;
      if(!this.panel.hidden)this.panel.hidden=true;
      for(const pin of this.pins)if(!pin.el.hidden)pin.el.hidden=true;
      return;
    }
    const step=c.stage+c.phase+c.banner;
    if(this.step!==step){
      this.step=step;
      this.duration=c.remaining;
      this.nextText=0;
    }
    if(this.callUntil && m.time>=this.callUntil){
      this.callUntil=0;
      set(this.call,'');
    }
    if(m.over){
      this.panel.hidden=true;
    }else if(m.time>=this.nextText){
      this.refresh();
      this.nextText=m.time+.1;
    }
    this.used=0;
    if(!m.over && m.player.state==='alive' && !orders && !g.ui.mapOpen && !g.ui.scoreOpen &&
       !g.ui.radialOpen && !g.pc?.build.open && !g.pc?.scoped){
      const alert=c.phase==='snared'||c.phase==='slipping'||c.phase==='warning';
      if(alert||c.banner==='raising')g.gr.camera.updateMatrixWorld();
      if(alert){
        // Give the locks priority when a release lever lines up with a lock.
        for(let i=0;i<2;i++) {
          const side=c.sides[i];
          if(!side.active && !side.winding)continue;
          const name=!i?'Shield':c.stage==='C'?'Palm':c.stage==='G'?'Wrist':'Gate';
          this.pin(side.active?side.lock:side.anchor,name+(side.active?' lock':' winch'),side.active?'lock':'warning');
        }
        const u=sim.units[0],ride=sim.platforms.riders.get(m.player);
        for(let i=0;i<2;i++){
          const side=c.sides[i];
          if(!side.active)continue;
          if(ride?.surface==='deck' && sim.wardReadyIn(u)<=0){
            localPoint(u,this.device,i?5:-5,u.deck.y-u.pos.y+1,-6);
            this.pin(this.device,!i?'Shield ward':c.stage==='C'?'Palm ward':'Right ward','ward');
          } else if(!ride && side.lever.distanceToSquared(m.player.pos)<65**2)
            this.pin(side.lever,c.stage==='C'?(i?'Palm lever':'Shield lever'):'Lever','lever');
        }
      } else if(c.banner==='raising')this.pin(this.banner,'Banner','banner');
    }
    for(let i=this.used;i<this.pins.length;i++)if(!this.pins[i].el.hidden)this.pins[i].el.hidden=true;
  }

  private pin(pos:Vector3,label:string,kind:'lock'|'warning'|'lever'|'ward'|'banner'){
    const {g}=this, camera=g.gr.camera, w=window.innerWidth,h=window.innerHeight;
    const small=!!g.touch || h<540 || w<860;
    const v=this.projected.copy(pos).applyMatrix4(camera.matrixWorldInverse);
    const behind=v.z>-.02;
    if(!behind)v.applyMatrix4(camera.projectionMatrix);
    const x=behind?(v.x<0?-w:w*2):(1+v.x)*w*.5;
    const y=behind?h*.5:(1-v.y)*h*.5;
    if(!Number.isFinite(x+y))return;
    const device=kind==='ward'||kind==='lever';
    const dist=Math.round(pos.distanceTo(this.m.player.pos));
    const name=label+(small?'':' · '+dist+' m');
    const half=small?42:66;
    const inset=small?Math.min(148,w*.21):Math.min(232,w*.21);
    const top=small?Math.min(h*.39,132):Math.min(h*.38,195);
    // Keep the central corridor below the reticle for use prompts, calls
    // and captions. Tall targets can pass behind the alert on a close turn.
    const bottom=h*(small?.55:.56);
    let cx=clamp(x,inset+half,w-inset-half);
    let cy=clamp(y-(small?26:35),top,bottom);
    if(Math.abs(cx-w/2)<half+13 && Math.abs(cy-h/2)<32)cy=h*.5-36;
    if(g.touch){
      // The right thumb pad extends under the low edge of the view, and
      // USE sits over the reticle while the ability bar occupies the foot.
      const pad=clamp(h*.13,44,62),gap=clamp(h*.018,5,12);
      if(cx+half>w-3.55*pad-2*gap-14)
        cy=Math.min(cy,h-3.23*pad-2.23*gap-28);
      if(g.pc?.prompt && Math.abs(cx-w/2)<w*.19+half+8 && cy<h*.45){
        if(device)return;
        cy=Math.max(cy,h*.45);
        if(Math.abs(cx-w/2)<half+12)cx=w/2+(x<w/2?-1:1)*(half+18);
      }
    }
    for(let i=0;i<this.used;i++){
      const other=this.pins[i];
      if(Math.abs(cx-other.x)>=half+other.half || Math.abs(cy-other.y)>=30)continue;
      if(device)return;
      cy=other.y+(other.y+36<=bottom?36:-36);
      if(Math.abs(cx-w/2)<half+15 && Math.abs(cy-h/2)<30)
        cx=w/2+(x<w/2?-1:1)*(half+26);
    }
    const pin=this.pins[this.used++];
    const el=pin.el;
    const px=Math.round(cx),py=Math.round(cy);
    if(el.hidden || px!==pin.x || py!==pin.y)el.style.transform='translate('+px+'px,'+py+'px) translate(-50%,-50%)';
    pin.x=px;pin.y=py;pin.half=half;
    if(el.hidden)el.hidden=false;
    if(el.dataset.kind!==kind)el.dataset.kind=kind;
    const horiz=Math.abs(x-cx)>Math.abs(y-cy)*2;
    const edge=horiz?(x<cx?'left':'right'):(y<cy?'up':'down');
    if(pin.arrow.dataset.edge!==edge)pin.arrow.dataset.edge=edge;
    set(pin.label,name);
    if(el.style.opacity!==(device?'0.9':''))el.style.opacity=device?'0.9':'';
  }
}
