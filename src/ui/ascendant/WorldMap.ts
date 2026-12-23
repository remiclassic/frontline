import { gameDialog } from '../ScreenExit';
import type { Journey } from './Travel';
import type { Input } from '../../core/Input';
import type { mountAtlas } from './Atlas';
import type { GameRenderer } from '../../render/Renderer';
import {lands} from '../../render/ascendant/Coasts';
import {TableFlight} from './TableFlight';

// Match the tabletop and the camera's home projection while the relief builds.
function chartPreview(){
  const shapes=lands.map(l=>`<polygon points="${l.shore.map(([x,z])=>x+','+z*.8).join(' ')}"
    fill="#${l.tone[0].toString(16).padStart(6,'0')}" stroke="#f9d688" stroke-width=".23"/>
    <circle cx="${l.site[0]}" cy="${l.site[1]*.8}" r=".65" fill="#ffde89"/>`).join('');
  return `<div role="status" style="display:grid;place-items:center;position:absolute;inset:0;background:radial-gradient(ellipse,#12415b,#031320);color:#ffe0a0">
    <svg viewBox="0 0 169 95.5" width="100%" height="100%" style="position:absolute" aria-hidden="true">${shapes}</svg>
    <span style="position:relative;padding:14px 28px;background:#031421ed;border:1px solid #aa8849;font:22px var(--royal-heading);letter-spacing:.16em">Ascendant…</span>
  </div>`;
}

/** A native modal keeps the calling screen mounted and inert, including when
 * the caller is itself a movie or a modal with its own keyboard handling. */
export class WorldMap {
  private dialog?: HTMLDialogElement;
  private atlas?: ReturnType<typeof mountAtlas>;
  private recapture=false;
  private wasWindowed=false;

  constructor(private input:Input, private ready:()=>boolean, private gr:GameRenderer, private reduced:()=>boolean,private travel?:(j:Journey)=>void,private current?:()=>string) {
    gr.onDisplayRestored=()=>{
      this.atlas?.globe.restoreRenderer(gr.renderer);
      this.cached?.restoreRenderer(gr.renderer);
    };
    // Register before any films install their own window capture listeners.
    window.addEventListener('keydown',e=>{
      const shortcut=e.code==='KeyM'&&e.shiftKey&&!e.altKey&&!e.ctrlKey&&!e.metaKey;
      if(!this.active){
        if(!shortcut||this.input.capture||!this.ready()||
          (e.target as HTMLElement)?.closest?.('input,select,textarea,[contenteditable=true]'))return;
        e.stopImmediatePropagation();
        e.preventDefault();
        if(!e.repeat)this.open();
        return;
      }
      e.stopImmediatePropagation();
      if(shortcut||e.key==='Escape'){
        e.preventDefault();
        if(!e.repeat)this.close();
      }else if(!this.closing)this.atlas?.key(e);
    },true);
  }

  get active(){return !!this.dialog}

  private clearControls(){
    this.input.keys.clear();
    this.input.buttons.fill(false);
    this.input.moveX=this.input.moveY=0;
    this.input.endFrame();
  }

  private loading?:Promise<typeof import('./Atlas')>;
  private module?:typeof import('./Atlas');
  private cached?:ReturnType<typeof mountAtlas>['globe'];
  private cacheMode='';
  private expiry?:number;
  private inCamp=false;
  private failed=false;

  private mode(){return (this.gr.q.shadow===0?'compact':'full')+(this.reduced()?'-still':'')}

  private release(){
    clearTimeout(this.expiry);
    this.cached?.dispose();
    this.cached=undefined;
  }

  // Called only before an uninterrupted camp render, never while the table
  // camera or interactive chart owns the shared canvas.
  prepareCamp(){
    if(this.active||this.failed)return;
    // If the module missed the loading screen, use the chart's existing cold
    // open path. Building the entire relief on a later walking frame freezes
    // the arrival camera and delays input for the first visit.
    if(this.inCamp&&!this.cached)return;
    if(!this.inCamp){
      this.inCamp=true;
      clearTimeout(this.expiry);
      this.preload();
    }
    // The optional relief adds ten synchronous programs on WebGL. Keep
    // the module handy and use the chart preview on the first actual open.
    if (this.gr.backend === 'WebGL 2') return;
    if(!this.module)return;
    const mode=this.mode();
    if(this.cached&&this.cacheMode===mode)return;
    this.release();
    try{
      this.cached=this.module.prepareAtlas(this.gr.renderer,this.gr.q.shadow===0,this.reduced());
      this.cacheMode=mode;
    }catch(error){
      this.failed=true;
      console.warn('Atlas preparation deferred to first open',error);
    }
  }

  leaveCamp(){
    this.inCamp=false;
    this.failed=false;
    this.release();
  }
  preload(){
    if(!this.loading){
      this.loading=import('./Atlas');
      this.loading.then(module=>{this.module=module},()=>{this.loading=undefined});
    }
  }

  private pending?:Journey;
  private flight?:TableFlight;
  private closing=false;
  open(fromTable=false){
    if(this.active||!this.ready())return;
    const box=gameDialog('world-map');
    box.setAttribute('aria-label','World map of Ascendant');
    box.oncancel=e=>{e.preventDefault();this.close()};
    for(const name of ['pointerdown','mousedown','wheel'])box.addEventListener(name,e=>e.stopPropagation());
    this.dialog=box;
    this.recapture=this.input.locked||this.input.touchLock;
    this.wasWindowed=this.input.windowed;
    this.input.unlock();
    this.clearControls();
    document.body.append(box);
    box.showModal();
    this.preload();
    clearTimeout(this.expiry);
    if(this.cacheMode!==this.mode())this.release();
    const cold=!this.cached;
    if(fromTable){
      box.style.cssText='position:fixed;inset:0;margin:0;border:0;width:100%;height:100%;max-width:none;max-height:none;background:#03121e';
      if(!this.reduced())this.flight=new TableFlight(this.gr,box);
    }else if(cold)box.innerHTML=chartPreview();
    const arrival=new Promise<void>(done=>{
      if(this.flight)this.flight.approach(done,!cold);
      else if(cold&&!fromTable)requestAnimationFrame(()=>requestAnimationFrame(()=>done()));
      else done();
    });
    void Promise.all([this.loading!,arrival]).then(([{mountAtlas}])=>{
      if(this.dialog!==box||this.closing)return;
      const prepared=this.cached;
      this.cached=undefined;
      this.cacheMode=this.mode();
      this.atlas=mountAtlas(box,()=>this.close(),this.gr.renderer,this.gr.q.shadow===0,this.reduced(),prepared,j=>{
        this.pending=j;this.recapture=false;this.close();
      },this.current?.());
      this.flight?.reveal();
    }).catch(err=>{
      if(this.dialog!==box||this.closing)return;
      console.error(err);
      if(this.flight){this.close();return}
      box.innerHTML='<button>Map unavailable · Return to game</button>';
      box.querySelector('button')!.onclick=()=>this.close();
    });
  }

  close(){
    const box=this.dialog;
    if(!box||this.closing)return;
    this.closing=true;
    const unmount=()=>{
      if(this.atlas){
        this.atlas.detach();
        this.cached=this.atlas.globe;
      }
      if(this.cached&&!this.inCamp)this.expiry=window.setTimeout(()=>this.release(),45000);
      this.gr.resize();
      this.atlas=undefined;
    };
    if(this.flight){
      const flight=this.flight;
      const leave=()=>flight.leave(unmount,()=>this.finish(box));
      if(this.atlas)this.atlas.returnToChart(leave);
      else leave();
    }else{
      unmount();
      this.finish(box);
    }
  }

  private finish(box:HTMLDialogElement){
    box.close();
    this.dialog=undefined;
    this.flight=undefined;
    this.closing=false;
    this.clearControls();
    if(this.wasWindowed)this.input.windowed=true;
    if(this.recapture)this.input.lock();
    const next=this.pending;
    this.pending=undefined;
    if(next)this.travel?.(next);
  }
}
