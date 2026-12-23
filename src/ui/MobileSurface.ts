import type {Game} from '../Game';

export type Surface='camp'|'camp-menu'|'dialog'|'fieldwork'|'modal'|'map'|'score'|'combat'|'vehicle'|'downed'|'deploy'|'paused'|'results'|'loading'|'command'|'spectate'|'dead'|'other';
export function surface(g:Game,mode:string,dialog:boolean):Surface{
  if(dialog)return 'dialog';
  if(g.ui.modalOpen)return 'modal';
  if(g.fieldwork.menuOpen)return 'fieldwork';
  if(mode==='score'||mode==='map')return mode;
  if(mode==='air'||mode==='vehicle')return 'vehicle';
  if(mode==='foot')return 'combat';
  if(mode==='downed')return 'downed';
  if(g.state==='command')return 'command';
  if(g.state==='deploy'&&g.spectate)return 'spectate';
  if(g.state==='playing'&&g.match?.player.state==='dead')return 'dead';
  if(g.state==='menu'&&g.camp)return g.camp.browsing?'camp-menu':'camp';
  switch(g.state){
    case 'deploy':case 'paused':case 'results':case 'loading':return g.state;
    default:return 'other';
  }
}

type Notice={title:string;detail:string;priority:number;life:number;expires:number};
export class NoticeQueue {
  private pending:Notice[]=[];
  push(title:string,detail='',priority=0,life=3.2,now=performance.now()){
    if(!title||this.pending.some(n=>n.title===title&&n.detail===detail))return;
    this.pending.push({title,detail,priority,life,expires:now+(priority?60000:14000)});
    this.pending.sort((a,b)=>b.priority-a.priority);
    if(this.pending.length>8)this.pending.pop();
  }
  take(now=performance.now()){
    while(this.pending.length){
      const n=this.pending.shift()!;
      if(n.expires>now)return n;
    }
  }
  remove(title:string){this.pending=this.pending.filter(n=>n.title!==title)}
  get size(){return this.pending.length}
}

/** Single touch owner for the game lifetime. Native dialogs own focus and
 * input until the last one closes, including nested confirmations. */
export class MobileSurface {
  private dialog=false;
  private current?:Surface;
  private notices=new NoticeQueue();
  private banner=document.createElement('aside');
  private until=0;
  private active='';
  private tip=document.createElement('div');
  constructor(private game:Game,release:()=>void){
    this.banner.id='mobile-notice';
    this.banner.hidden=true;
    this.banner.setAttribute('role','status');
    this.banner.append(document.createElement('strong'),document.createElement('span'));
    this.tip.id='mobile-tip';this.tip.hidden=true;
    document.body.append(this.banner,this.tip);
    window.addEventListener('frontline:sync-error',event=>{
      this.notify('Cloud save unavailable',String((event as CustomEvent).detail)+' · System › Sync',1,5);
    });
    const sync=()=>{
      this.dialog=!!document.querySelector('dialog:modal');
      if(this.dialog)release();
    };
    sync();
    document.addEventListener('beforetoggle',event=>{
      if(event.target instanceof HTMLDialogElement){
        if((event as ToggleEvent).newState==='open')release();
        queueMicrotask(sync);
      }
    },true);
    document.addEventListener('close',sync,true);
    document.addEventListener('focusin',e=>{
      if(e.target instanceof Element&&e.target.closest('dialog'))sync();
    });
    let timer=0,x=0,y=0;
    const clear=()=>{clearTimeout(timer);this.tip.hidden=true};
    document.addEventListener('pointerdown',e=>{
      clear();
      const b=(e.target as Element).closest<HTMLElement>('button[aria-label],button[title]');
      if(!b||b.innerText.trim()||e.pointerType!=='touch'||b.closest('dialog'))return;
      x=e.clientX;y=e.clientY;
      timer=window.setTimeout(()=>{
        if(!b.isConnected||!b.getClientRects().length)return;
        this.tip.textContent=b.ariaLabel||b.title;
        this.tip.hidden=false;
        this.tip.style.left=Math.max(8,Math.min(x-70,innerWidth-156))+'px';
        this.tip.style.top=(y<80?y+30:y-55)+'px';
      },500);
    },true);
    document.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>9)clear()},true);
    for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,clear,true);
  }
  get blocked(){return this.dialog||this.game.ui.modalOpen||this.game.fieldwork.menuOpen}
  dismiss(title:string){
    this.notices.remove(title);
    if(this.active.startsWith(title+'\n')){this.active='';this.banner.hidden=true}
  }
  notify(title:string,detail='',priority=0,life=3.2){
    if(this.active===title+'\n'+detail)return;
    this.notices.push(title,detail,priority,life);
  }
  update(mode:string){
    const next=surface(this.game,mode,this.dialog);
    if(next!==this.current){
      this.current=next;
      document.body.dataset.surface=next;
    }
    if(!this.active&&!this.notices.size)return;
    const now=performance.now();
    if(this.active&&now>=this.until){this.active='';this.banner.hidden=true}
    if(next!=='camp'&&next!=='combat'&&next!=='vehicle'){
      if(!this.banner.hidden)this.banner.hidden=true;
      return;
    }
    if(!this.active){
      const n=this.notices.take(now);
      if(!n)return;
      this.active=n.title+'\n'+n.detail;
      this.banner.firstElementChild!.textContent=n.title;
      this.banner.lastElementChild!.textContent=n.detail;
      this.banner.classList.toggle('important',n.priority>0);
      this.until=now+n.life*1000;
    }
    if(this.banner.hidden)this.banner.hidden=false;
  }
}
