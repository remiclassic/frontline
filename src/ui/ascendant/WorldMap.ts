import type { Input } from '../../core/Input';
import type { mountAtlas } from './Atlas';
import type { GameRenderer } from '../../render/Renderer';

/** A native modal keeps the calling screen mounted and inert, including when
 * the caller is itself a movie or a modal with its own keyboard handling. */
export class WorldMap {
  private dialog?: HTMLDialogElement;
  private atlas?: ReturnType<typeof mountAtlas>;
  private recapture=false;
  private wasWindowed=false;

  constructor(private input:Input, private ready:()=>boolean, private gr:GameRenderer, private reduced:()=>boolean) {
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
      }else this.atlas?.key(e);
    },true);
  }

  get active(){return !!this.dialog}

  private clearControls(){
    this.input.keys.clear();
    this.input.buttons.fill(false);
    this.input.moveX=this.input.moveY=0;
    this.input.endFrame();
  }

  open(){
    if(this.active||!this.ready())return;
    const box=document.createElement('dialog');
    box.id='world-map';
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
    box.textContent='Opening Ascendant…';
    void import('./Atlas').then(({mountAtlas})=>{
      if(this.dialog!==box)return;
      this.atlas=mountAtlas(box,()=>this.close(),this.gr.renderer,this.gr.q.shadow===0,this.reduced());
    }).catch(err=>{
      if(this.dialog!==box)return;
      console.error(err);
      box.innerHTML='<button>Map unavailable · Return to game</button>';
      box.querySelector('button')!.onclick=()=>this.close();
    });
  }

  close(){
    if(!this.dialog)return;
    this.atlas?.dispose();
    this.gr.resize();
    this.atlas=undefined;
    this.dialog.close();
    this.dialog.remove();
    this.dialog=undefined;
    this.clearControls();
    if(this.wasWindowed)this.input.windowed=true;
    if(this.recapture)this.input.lock();
  }
}
