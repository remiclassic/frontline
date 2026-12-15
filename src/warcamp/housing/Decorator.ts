import type { Game } from '../../Game';
import { affords } from '../../core/Economy';
import { DYES,FURNITURE,furniture,furnitureCategoryIcon,furnitureIcon,furnitureLock,type Furniture } from './Furniture';
import { checkRoom,finishNames,footprint,lease,capacity,piece,snap,support, type Suite,type Piece } from './HomePlan';
import { ROOMS, type InnRoom } from './InnPlan';
import type { HomeStore } from './HomeStore';
import type { HomeView } from './HomeView';

const button=(action:string,title:string,gold=false,disabled=false)=>
  `<button data-camp="decor:${action}" ${gold?'class="gold"':''} ${disabled?'disabled':''}>${title}</button>`;
const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0');
const options=(a:string[],current:string)=>a.map(k=>`<option${k===current?' selected':''}>${k}</option>`).join('');
const filters=['All','Recent',...new Set(FURNITURE.map(f=>f.category))];
const rarities=['Any rarity','Common','Uncommon','Rare','Epic','Legendary','Mythic'];
const statuses=['All items','In storage','Craftable','Locked','Awards'];
const label=(p:Piece)=>furniture(p.id).name;
export class Decorator {
  private r!:InnRoom;
  private panel!:HTMLElement;
  private selected?:Piece;
  private index=-1;
  private f?:Furniture;
  private grid=true;
  private past:Suite[]=[];
  private future:Suite[]=[];
  private error='';
  private note='';
  private section='catalog';
  private search='';
  private category='All';
  private rarity=rarities[0];
  private status=statuses[0];
  private preview=false;
  private stock:Record<string,number>={};
  private listeners?:AbortController;
  active=false;
  constructor(private g:Game,private view:HomeView,private store:HomeStore){}
  get omit(){return this.index;}
  private get room(){return this.store.home.rooms[this.r.id];}
  private get hunter(){return this.store.hunter;}
  begin(r:InnRoom,panel:HTMLElement,preview=false,section='catalog'){
    this.leave();
    this.panel=panel;this.r=r;this.active=true;this.preview=preview;
    this.search='';this.status=statuses[0];this.category='All';this.rarity=rarities[0];
    this.past=[];this.future=[];this.note='';this.section=section;
    this.view.enter(r);
    this.listeners=new AbortController();
    const signal=this.listeners.signal;
    panel.addEventListener('input',e=>{
      const el=e.target as HTMLInputElement;
      if(el.id==='hf-search')this.search=el.value;
      if(el.id==='hf-cat')this.category=el.value;
      if(el.id==='hf-rare')this.rarity=el.value;
      if(el.id==='hf-status')this.status=el.value;
      this.list();
    },{signal});
    const stage=panel.parentElement!;
    let drag=false;
    const move=(e:PointerEvent)=>{
      if(!this.selected)return;
      const f=furniture(this.selected.id);
      const point=this.view.project(e.clientX,e.clientY,f.surface==='wall'?1.56:f.surface==='table'?.82:0);
      if(point)this.position(point.x,point.z);
    };
    stage.addEventListener('pointerdown',e=>{
      if(panel.contains(e.target as Node)||this.preview||e.button!==0)return;
      if(this.selected){
        stage.setPointerCapture(e.pointerId);drag=true;move(e);
      }else{
        const i=this.view.pick(e.clientX,e.clientY);
        if(i>=0){this.start(this.room.items[i],i);this.render();}
      }
      e.preventDefault();
    },{signal});
    stage.addEventListener('pointermove',e=>{if(drag&&stage.hasPointerCapture(e.pointerId))move(e);},{signal});
    stage.addEventListener('lostpointercapture',()=>{drag=false;},{signal});
    stage.addEventListener('wheel',e=>{
      if(!panel.contains(e.target as Node)){e.preventDefault();this.zoom(-Math.sign(e.deltaY));}
    },{signal,passive:false});
    this.render();
    this.view.frame();
  }
  leave(){
    if(!this.active)return;
    this.listeners?.abort();
    this.active=false;
    this.selected=undefined;this.index=-1;this.f=undefined;
    this.view.leave(this.store.home);
  }
  private card(f:Furniture,n:number,status:string,action:string,dye=0){
    return `<button class="hf-card" data-camp="decor:${action}" title="${f.name}">${furnitureIcon(f,dye)}<span>${f.name}<small>${n>0?'×'+n+' stored':status}</small></span></button>`;
  }
  private list(){
    const area=this.panel.querySelector<HTMLElement>('.hf-list');
    if(!area)return;
    const h=this.hunter,c=this.g.career.data;
    const home=this.store.home,recent=home.recent;
    let items=FURNITURE.filter(f=>
      (this.category==='All'||this.category==='Recent'&&recent.includes(f.id)||f.category===this.category)&&
      (this.rarity===rarities[0]||this.rarity===f.rarity)&&
      (f.name+' '+f.category+' '+f.surface).toLowerCase().includes(this.search.toLowerCase().trim()));
    if(this.category==='Recent')items.sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id));
    const available=this.store.stock(undefined,h);
    area.innerHTML=items.map(f=>{
      const count=available[f.id]??0,lock=furnitureLock(f,h,c,this.store.hearth.quay);
      if(this.status===statuses[1]&&!count||this.status===statuses[2]&&(lock||f.award||!affords(h,f.cost))||
        this.status===statuses[3]&&!lock||this.status===statuses[4]&&!f.award)return '';
      return this.card(f,count,lock?'Locked':f.award?home.owned[f.id]?'Displayed':'Claim':f.price+' crowns','item:'+f.id);
    }).join('')||'<p>No matches. Change a filter or search term.</p>';
    area.scrollTop=0;
    this.panel.querySelector('.hf-symbol')!.innerHTML=furnitureCategoryIcon(this.category);
  }
  private detail(f:Furniture){
    const h=this.hunter,n=this.store.stock(undefined,h)[f.id]??0,lock=furnitureLock(f,h,this.g.career.data,this.store.hearth.quay);
    const costs=Object.entries(f.cost).map(([id,cost])=>`<span class="${(h.inventory[id]??0)>=cost?'':'low'}">${id} · ${h.inventory[id]??0}/${cost}</span>`).join('');
    return `<div class="hf-detail">${furnitureIcon(f)}<small>${f.rarity} · ${f.surface} · ${n} stored</small><h3>${f.name}</h3><p>${f.story}</p>
      ${n?button('place','Place in room',true):''}
      ${lock?`<p>${lock}</p>`:f.award?this.store.home.owned[f.id]?'<p>You own this keepsake.</p>':button('buy','Claim keepsake',true):
      button('buy','Buy · '+f.price+' crowns',!n,this.store.hearth.data.crowns<f.price)+`<div class="hf-cost">${costs}</div>`+button('craft','Craft from stores',false,!affords(h,f.cost))}
      ${button('cancel','Back to collection')}</div>`;
  }
  private library(){
    if(this.f)return this.detail(this.f);
    if(this.section==='finishes'){
      const s=this.room;
      return (['wall','floor'] as const).map(k=>`<h3>${k==='wall'?'Wall plaster':'Floorboards'}</h3><div class="hf-finishes">${finishNames.map((name,i)=>button(k+':'+i,name,s[k]===i)).join('')}</div>`).join('');
    }
    if(this.section==='room')return `<div class="hf-list">${this.room.items.map((p,i)=>this.card(furniture(p.id),0,'Move or store','move:'+i,p.dye)).join('')}</div>`;
    return `<div class="hf-filters"><input id="hf-search" type="search" placeholder="Find furniture…" aria-label="Search furniture" />
      <div><span class="hf-symbol"></span><select aria-label="Category" id="hf-cat">${options(filters,this.category)}</select></div>
      <select aria-label="Rarity" id="hf-rare">${options(rarities,this.rarity)}</select><select aria-label="Availability" id="hf-status">${options(statuses,this.status)}</select></div>
      <div class="hf-list"></div>`;
  }
  private controls(p:Piece){
    const f=furniture(p.id);
    const stock=this.store.stock();
    return `<div class="hf-adjust"><b>${label(p)}</b><small>${f.surface==='wall'?'Tap near a wall to hang.':f.surface==='table'?'Tap a clear table, desk or shelf.':'Tap or drag to position. Use arrows to fine-tune.'}</small>
      <div class="hf-dyes">${DYES.map((d,i)=>`<button aria-label="${d.name}" title="${d.name}" aria-pressed="${i===p.dye}" style="--dye:${hex(d.color)}" data-camp="decor:dye:${i}"></button>`).join('')}</div>
      <div class="hf-row">${button('snap',this.grid?'Grid · 25 cm':'Free · 2.5 cm')}${button('rotate',f.surface==='wall'?'Next wall':'Rotate 90°')}</div>
      <div class="hf-row hf-arrows">${button('left','←')}${button('up','↑')}${button('down','↓')}${button('right','→')}</div>
      <div id="hf-valid" role="status"></div>
      <div class="hf-row">${button('confirm',this.index<0?'Place':'Confirm',true)}${button('cancel','Cancel')}</div>
      ${this.index<0?'':`<div class="hf-row">${button('duplicate','Duplicate',false,!stock[p.id])}${button('remove','Store')}</div>`}</div>`;
  }
  private render(){
    const r=this.r,s=this.room,sel=this.selected;
    const title=this.preview?lease(r.id).name:'Apartment '+r.id;
    const stats=this.preview?lease(r.id).desc:`${s.items.length} / ${capacity(r.id,s.level)} pieces · ${this.store.hearth.data.crowns} crowns`;
    this.panel.innerHTML=`<div class="hf-top"><div><div class="wc-kicker">Golden Fox · ${r.id}</div><h2 id="wc-title">${title}</h2></div>${button('done',this.preview?'Back':'Done')}</div>
      <small>${stats}</small>
      <div class="hf-row hf-camera">${button('ccw','↶')}${this.preview?'':button('camera',['Overview','First person','Third person'][this.view.mode])}${button('cw','↷')}
      ${button('out','−',false,!!this.view.mode)}${button('in','+',false,!!this.view.mode)}</div>
      ${this.note||this.store.warning?`<div class="hf-note" role="status">${this.store.warning||this.note}</div>`:''}
      ${this.preview?`<h3>Floor 2</h3><div class="hf-row">${ROOMS.slice(0,2).map(q=>button('tour:'+q.id,String(q.id),r===q)).join('')}</div>
        <h3>Floor 3</h3><div class="hf-row">${ROOMS.slice(2).map(q=>button('tour:'+q.id,String(q.id),r===q)).join('')}</div>
        <p>${s?'Owned · Level '+(s.level+1):lease(r.id).cost+' crowns'} · ${capacity(r.id,s?.level??0)} spaces</p>`:sel?this.controls(sel):
        `<div class="hf-row hf-tabs">${button('catalog','Browse',this.section==='catalog')}${button('room','Placed',this.section==='room')}${button('finishes','Finishes',this.section==='finishes')}</div>
        ${this.library()}<div class="hf-row hf-history">${button('undo','Undo',false,!this.past.length)}${button('redo','Redo',false,!this.future.length)}</div>`}`;
    if(!this.preview&&!sel&&!this.f&&this.section==='catalog'){
      this.panel.querySelector<HTMLInputElement>('#hf-search')!.value=this.search;
      this.list();
    }
    this.panel.scrollTop=0;
    for(const [k,title] of Object.entries({ccw:'Orbit left',cw:'Orbit right',out:'Zoom out',in:'Zoom in',up:'Nudge north',left:'Nudge west',right:'Nudge east',down:'Nudge south'})){
      this.panel.querySelector('[data-camp="decor:'+k+'"]')?.setAttribute('aria-label',title);
    }
    this.panel.querySelector<HTMLButtonElement>(sel?'[data-camp="decor:rotate"]':'button')?.focus({preventScroll:true});
    this.refresh();
  }
  private proposal(remove=false){
    const next=structuredClone(this.room),p=this.selected!;
    if(remove)next.items.splice(this.index,1);
    else if(this.index<0)next.items.push(p);
    else{
      const old=next.items[this.index];
      if(furniture(old.id).top){
        const turns=(p.turn-old.turn+4)%4,sin=Math.sin(turns*Math.PI/2),cos=Math.cos(turns*Math.PI/2);
        for(const q of next.items)if(furniture(q.id).surface==='table'&&support(next.items,q)===old){
          const dx=q.x-old.x,dz=q.z-old.z;
          q.x=p.x+dx*cos+dz*sin;q.z=p.z+dz*cos-dx*sin;q.turn=(q.turn+turns)%4;
        }
      }
      next.items[this.index]=p;
    }
    return next;
  }
  private refresh(){
    if(!this.selected)return;
    const s=this.proposal(),p=this.selected;
    this.error=checkRoom(this.r,s,this.stock);
    const w=this.g.camp?.walker;
    if(w&&furniture(p.id).surface==='floor'){
      const size=footprint(p);
      const local=this.g.camp!.residence.local;
      if(Math.abs(local.x-p.x)<size.w/2+.36&&Math.abs(local.z-p.z)<size.d/2+.36)this.error='Move away from your standing position.';
    }
    this.view.show(s,p,this.error);
    const valid=this.panel.querySelector<HTMLElement>('#hf-valid');
    if(valid){
      valid.textContent=this.error||'Clear to place · '+DYES[p.dye].name;
      valid.classList.toggle('low',!!this.error);
      this.panel.querySelector<HTMLButtonElement>('[data-camp="decor:confirm"]')!.disabled=!!this.error;
    }
  }
  private position(x:number,z:number){
    const p=this.selected!;
    if(Math.abs(x-this.r.x)>this.r.w||Math.abs(z-this.r.z)>this.r.d)return;
    this.selected=snap(this.r,this.room.items,{...p,x,z},this.grid);
    this.refresh();
  }
  private start(p:Piece,index=-1){
    this.f=undefined;this.index=index;this.selected={...p};this.note='';
    this.stock=this.store.stock(this.r.id);
    this.view.sync(this.store.home,this.index,true);
    if(index<0){
      const {x,z}=this.r;
      const f=furniture(p.id);
      const spots=f.surface==='table'?this.room.items.filter(q=>furniture(q.id).top):
        f.surface==='wall'?[{x:x+4,z},{x:x-4,z:z+2},{x,z:z-5},{x:x+2,z:z+5}]:
        [{x:x+1.75,z:z+1},{x:x-1.75,z:z+1},{x:x+2,z:z+2.5},{x:x+2,z:z-.5},{x,z}];
      for(const q of spots){
        this.position(q.x,q.z);
        if(!this.error)break;
      }
    }
  }
  private clear(){
    this.selected=undefined;this.index=-1;this.f=undefined;
    this.view.show(this.room);
    this.view.sync(this.store.home,-1,true);
  }
  private commit(next:Suite,history=''){
    const prev=this.room;
    this.note=this.store.arrange(this.r,next);
    if(this.note)return;
    if(history==='undo'){this.past.pop();this.future.push(prev);}
    else {this.past.push(prev);if(history==='redo')this.future.pop();else this.future=[];}
    if(this.past.length>32)this.past.shift();
    this.clear();
    this.note='Layout saved';
  }
  private zoom(step:number){
    if(!this.view.mode)this.view.zoom=Math.min(1.7,Math.max(.72,this.view.zoom+step*.12));
  }
  act(k:string,arg:string){
    this.note='';
    const i=Number(arg),p=this.selected;
    if(k==='done')return true;
    if(k==='ccw'||k==='cw'){this.view.turn(k==='cw'?.35:-.35);return false;}
    if(k==='out'||k==='in'){this.zoom(k==='in'?1:-1);return false;}
    if(this.preview){
      const room=ROOMS.find(r=>String(r.id)===arg);
      if(k==='tour'&&room){this.r=room;this.view.enter(room);this.render();}
      return false;
    }
    if(k==='camera')this.view.switchMode();
    if(['catalog','room','finishes'].includes(k)){this.f=undefined;this.section=k;}
    if(k==='item')this.f=furniture(arg);
    if(k==='cancel')this.clear();
    if(this.f&&(k==='buy'||k==='craft')){
      this.note=this.store.acquire(this.f,k==='craft')||this.f.name+' added to storage';
    }
    if(k==='place'&&this.f)this.start(piece(this.f.id,this.r.x,this.r.z));
    if(k==='move'&&this.room.items[i])this.start(this.room.items[i],i);
    if(k==='wall'||k==='floor')this.commit({...this.room,[k]:i});
    if(k==='undo'&&this.past.length)this.commit(this.past.at(-1)!,k);
    if(k==='redo'&&this.future.length)this.commit(this.future.at(-1)!,k);
    if(p){
      if(k==='rotate'){
        if(furniture(p.id).surface==='wall'){
          const n=(p.turn+1)%4;
          this.position(this.r.x+[0,-6,0,6][n],this.r.z+[-6,0,6,0][n]);
        }else p.turn=(p.turn+1)%4;
      }
      if(k==='dye')p.dye=i;
      if(k==='snap')this.grid=!this.grid;
      if(['left','right','up','down'].includes(k)){
        const step=this.grid?.25:.025;
        this.position(p.x+(k==='left'?-step:k==='right'?step:0),p.z+(k==='up'?-step:k==='down'?step:0));
        return false;
      }
      if(k==='duplicate'&&this.index>=0)this.start(p);
      if(k==='confirm'&&!this.error)this.commit(this.proposal());
      if(k==='remove'&&this.index>=0)this.commit(this.proposal(true));
    }
    this.render();
    return false;
  }
  key(code:string){
    const action=({KeyR:'rotate',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyZ:'undo',KeyY:'redo'} as Record<string,string>)[code];
    if(code==='Escape'&&(this.selected||this.f)){this.act('cancel','');return true;}
    if(!action||this.g.input.padActive||!this.selected&&action!=='undo'&&action!=='redo')return false;
    this.act(action,'');
    return true;
  }
}
