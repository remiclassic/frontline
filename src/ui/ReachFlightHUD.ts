import type { Game } from '../Game';
import { keyName } from '../core/Bindings';
import { clamp } from '../core/math';
import type { ReachTurrets } from '../sim/ReachTurrets';
import './reachFlight.css';

const plane=`<path d="M14 2c-2 0-2 4-2 8L2 16v3l10-3v5l-4 3v2l6-1 6 1v-2l-4-3v-5l10 3v-3l-10-6c0-4 0-8-2-8Z"/>`;
const up=`<path d="m5 15 9-9 9 9m-18 7 9-9 9 9"/>`;
const touchActions=[
  ['Launch','jump',plane],
  ['Rise','jump',up],
  ['Dive','crouch','<g transform="rotate(180 14 14)">'+up+'</g>'],
  ['Boost','down','<g transform="rotate(90 14 14)">'+up+'</g>'],
  ['Land','use','<path d="M5 5v8q0 4 4 4h13m-6-6 6 6-6 6M3 24h7"/>'],
] as const;

function dial(name:string,unit:string,limit:number){
  const el=document.createElement('div');
  el.className='pilotDial pilot'+name;
  el.innerHTML=`<svg viewBox="-60 -60 120 120" fill="none" aria-hidden="true">
    <circle r="56" stroke="#dfb371" stroke-width="1.3"/>
    <circle r="53" stroke="#9b794799"/>
    <path d="M-31 31a44 44 0 1 1 62 0" stroke="#54626a" stroke-width="4"/>
    <path d="M-31 31a44 44 0 1 1 62 0" stroke="currentColor" stroke-width="4"
          pathLength="100" stroke-dasharray="100" stroke-linecap="round"/>
    <path d="M-36 36a51 51 0 1 1 72 0" stroke="#ffedbd" stroke-width="3"
          pathLength="100" stroke-dasharray=".52 2.605"/>
    <g fill="#ffdd95"><path d="M-4-51h8l-4 12z"/></g>
  </svg><small>${name}</small><strong>0</strong><span>${unit}</span><b></b>`;
  const sweep=el.querySelectorAll('path')[1],pointer=el.querySelector('g')!;
  const digits=el.querySelector('strong')!,label=el.querySelector('b')!;
  let last=-1;
  return {el,update(value:number,text:string){
    if(label.textContent!==text)label.textContent=text;
    const rounded=Math.max(0,Math.round(value));
    if(rounded===last)return;
    last=rounded;
    digits.textContent=String(rounded);
    const f=clamp(rounded/limit,0,1);
    sweep.style.strokeDashoffset=String(Math.round(100-100*f));
    pointer.setAttribute('transform','rotate('+Math.round(270*f-135)+')');
  }};
}

/** Flight instruments and controls live on the seated HUD. No document
 * input listeners: TouchControls owns held fingers, cancellation and blur. */
export class ReachFlightHUD {
  private speed=dial('Speed','m/s',78);
  private altitude=dial('Height','m',165);
  private wrap=document.createElement('div');
  private arc:SVGPathElement;
  private buttons:HTMLElement[]=[];
  private keys:NodeListOf<HTMLElement>;
  private phase='';
  private mobile?:HTMLElement;
  constructor(private g:Game,private root:HTMLElement){
    this.mobile=g.touch?.root;
    const seat=root.querySelector('.skySeat')!;
    seat.append(this.speed.el,this.altitude.el);
    this.wrap.className='skyWrap';
    this.wrap.innerHTML=`<svg viewBox="0 0 68 41" fill="none" aria-hidden="true">
      <path d="M5 34a29 29 0 0 1 58 0" stroke="#665774" stroke-width="6"/>
      <path d="M5 34a29 29 0 0 1 58 0" stroke="#e8c8ff" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="100"/>
      <path d="M34 1v8M11 10l6 6m40-6-6 6" stroke="#ffdc8c" stroke-width="2"/>
      <path d="M2 32h6l-3 8zm58 0h6l-3 8z" fill="#ffdc8c"/>
    </svg><b></b>`;
    this.arc=this.wrap.querySelectorAll('path')[1];
    root.querySelector('.skyOrder')!.prepend(this.wrap);
    const keys=root.querySelector('.skyKeys')!;
    keys.innerHTML=['Fire','Cable','Launch','Exit','Fly','Rise','Dive','Boost','Land']
      .map(label=>'<span class="key'+label+'"><kbd></kbd> '+label+'</span>').join('');
    this.keys=keys.querySelectorAll('kbd');
    if(this.mobile)for(const [label,id,art] of touchActions){
      const b=document.createElement('div');
      b.className='t-btn sky'+label;
      b.setAttribute('role','button');
      b.setAttribute('aria-label',label);
      b.dataset.tb=id;
      b.innerHTML=`<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art}</svg><span>${label}</span>`;
      this.mobile.append(b);
      this.buttons.push(b);
    }
  }

  dispose(){
    if(this.mobile)delete this.mobile.dataset.sky;
    for(const b of this.buttons)b.remove();
  }

  update(t:ReachTurrets,active:boolean) {
    const flight=t.flight;
    const phase=active?(t.boarding?'boarding':flight.phase):'';
    const changed=phase!==this.phase;
    if(changed){
      this.phase=phase;
      this.root.dataset.flight=phase;
      if(this.mobile){
        if(phase)this.mobile.dataset.sky=phase;
        else delete this.mobile.dataset.sky;
      }
    }
    if(!active)return changed;
    this.root.classList.toggle('boost',flight.boosting);
    const wrapping=flight.active && t.tripLeft>0;
    const wrapChanged=wrapping!==this.root.classList.contains('wrapping');
    this.root.classList.toggle('wrapping',wrapping);
    if(wrapping){
      const progress=clamp(t.orbit,0,1);
      const angle=Math.round(180*progress)+'°';
      const value=this.wrap.lastElementChild!;
      if(value.textContent!==angle){
        value.textContent=angle;
        this.arc.style.strokeDashoffset=String(Math.round(100-100*progress));
      }
    }
    if(flight.active){
      this.speed.update(flight.speed,flight.boosting?'Boost':flight.speed<.5?'Hover':'');
      this.altitude.update(flight.altitude,flight.velocity.y>2?'Climb':flight.velocity.y< -2?'Dive':'');
    }
    return changed || wrapChanged;
  }

  bindings(){
    const input=this.g.input,binds=this.g.settings.data.binds;
    const key=(action:string)=>keyName(binds[action]||action);
    const keys=input.padActive?['RT','LT','A','Y','LS','A','B','L3','Y']:
      ['LMB','RMB',key('Space'),key('KeyE'),['KeyW','KeyA','KeyS','KeyD'].map(key).join(''),
       key('Space'),key('KeyC'),key('ShiftLeft'),key('KeyE')];
    for(let i=0;i<keys.length;i++)if(this.keys[i].textContent!==keys[i])this.keys[i].textContent=keys[i];
    return {
      fire:this.mobile?'Fire':keys[0],cable:this.mobile?'Tap Cable':keys[1],exit:keys[3],
      bank:this.mobile?'Push stick left or right':input.padActive?'Push LS left or right':'Hold '+key('KeyA')+' or '+key('KeyD'),
    };
  }
}
