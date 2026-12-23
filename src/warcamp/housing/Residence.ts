import type {Game} from '../../Game';
import type {Hearth} from '../../core/Hearth';
import type {Walker} from '../Walker';
import {button,campHeader,grid} from '../Guide';
import {INN,ROOMS,DIRECTORIES,MERCHANT,FLOOR,DOOR_Z,type InnRoom} from './InnPlan';
import {FURNITURE,furniture,furnitureIcon,furnitureLock,warmFurniture} from './Furniture';
import {lease,capacity,plan,finishNames,footprint,type Piece} from './HomePlan';
import {HomeStore} from './HomeStore';
import {HomeView} from './HomeView';
import {Decorator} from './Decorator';
import {Social} from './Social';
import {HomeLife,homeVerb} from './HomeLife';
import {readProfile} from '../../loot/Store';
import {rackDisplay,rackLabel} from './WeaponRack';
import './housing.css';

const benches=[{x:-6.7,z:-2,y:FLOOR*3},{x:10.9,z:8,y:-.24}];
export const frontGate={x:INN.x,z:INN.z+10,name:'Golden Fox Inn'};
const angle=(p:Piece)=>p.turn*Math.PI/2+Math.PI;
export class Residence {
  readonly view:HomeView;
  readonly social:Social;
  readonly editor:Decorator;
  readonly store:HomeStore;
  readonly life:HomeLife;
  room=ROOMS[0];
  private note='';
  private interaction=-1;
  private preview=false;
  private section='catalog';
  private offer?:InnRoom;
  private guide=0;
  constructor(private g:Game,private w:Walker,h:Hearth){
    this.store=new HomeStore(h,g.career.data);
    this.view=new HomeView(g,w);
    this.editor=new Decorator(g,this.view,this.store);
    this.social=new Social(g,w,h);
    this.life=new HomeLife(g,w,this.store,this.social);
  }
  get local(){return {x:this.w.x-INN.x,y:this.w.y-INN.y,z:this.w.z-INN.z};}
  waypoint(){
    const route=[{x:-30,z:1,name:'West gate'},{x:-41,z:14,name:'Gym lane'},{x:-35,z:23,name:'Foxglove Walk'},frontGate];
    const {x,z}=this.w;
    if(x<-30)this.guide=Math.max(this.guide,1);
    if(x<-33&&z>14)this.guide=Math.max(this.guide,2);
    if(x<-45&&z>13)this.guide=3;
    const p=route[this.guide];
    if(this.guide<3&&Math.hypot(x-p.x,z-p.z)<3.4)this.guide++;
    return route[this.guide];
  }
  get here(){
    const {x,y,z}=this.local;
    return ROOMS.find(r=>Math.abs(y-r.y)<2.5&&Math.abs(x-r.x)<r.w/2+.08&&z<DOOR_Z-.18&&z>(r.balcony?-9.58:-7));
  }
  private nearby(r:InnRoom){
    const {x,z}=this.local;
    let best=1.64,idx=-1;
    this.store.home.rooms[r.id]?.items.forEach((p,i)=>{
      const f=furniture(p.id),size=footprint(p);
      if(f.surface==='rug')return;
      const dx=x-p.x,dz=z-p.z,dist=Math.hypot(dx,dz);
      const dot=(dx*Math.sin(this.w.yaw)+dz*Math.cos(this.w.yaw))/Math.max(.01,dist);
      const score=Math.hypot(Math.max(0,Math.abs(dx)-size.w/2),Math.max(0,Math.abs(dz)-size.d/2))+.43*(1-dot)+(f.top?.15:0);
      if(score<best){best=score;idx=i;}
    });
    return idx;
  }
  contact(){
    const {x,y,z}=this.local;
    if(Math.abs(x)>15||Math.abs(z)>14)return;
    const home=this.store.home;
    const near=(p:{x:number,z:number})=>Math.hypot(x-p.x,z-p.z);
    const bench=benches.find(b=>Math.abs(y-b.y)<1.1&&near(b)<1.65);
    if(bench)return {title:'Sit on bench',action:'bench',bench};
    if(y<1.5&&near(MERCHANT)<2.35)return {title:'Furniture merchant',action:'shop'};
    if(DIRECTORIES.some(d=>Math.abs(y-d.y)<1.55&&near(d)<1.95))
      return {title:'Golden Fox · Directory',action:'homes'};
    const social=this.social.prompt();
    if(social)return {title:social,action:'fox'};
    const r=this.here;
    if(r&&home.rooms[r.id]){
      const item=this.nearby(r);
      const p=home.rooms[r.id].items[item];
      return {title:p?(homeVerb(p)??furniture(p.id).name)+' · Home '+r.id:'Home '+r.id+' · Sleep, read & decorate',action:'apartment',r,item};
    }
    const door=ROOMS.find(r=>Math.abs(r.y-y)<1.2&&Math.hypot(r.door-x,DOOR_Z-z)<2.25);
    if(door){
      const owned=!!home.rooms[door.id];
      if(owned&&door.id===this.view.open)return {title:'Enter '+door.id+' · Walk through',action:'apartment',r:door};
      return {title:(owned?'Open ':'View ')+door.id+' · '+lease(door.id).name,action:owned?'door':'homes',r:door};
    }
    if(z>4&&z<12.2&&Math.abs(x)<3&&y<1.4)return {title:'The Golden Fox · Directory',action:'homes'};
    if(z>2&&z<6&&x>-8&&x<10&&y>2.9&&y<8.6)return {title:'Apartment directory',action:'homes'};
  }
  interact(){
    const c=this.contact();
    if(!c)return;
    this.note='';this.offer=undefined;
    if(c.bench){
      this.seat(c.bench.x,c.bench.z,c.bench.y+.46,Math.PI/2);
      return 'walk';
    }
    if(c.r){
      this.room=c.r;
      if(c.action==='door'){this.view.openDoor(c.r.id);return 'walk';}
      if(c.action==='homes')this.offer=c.r;
    }
    this.interaction=c.item??-1;
    if(c.action==='fox')this.social.open();
    if(c.action==='shop'){
      this.room=ROOMS[0];this.preview=false;this.section='catalog';
      return 'decorate';
    }
    return c.action;
  }
  private seat(x:number,z:number,y:number,yaw:number){
    this.w.teleport(INN.x+x,INN.z+z,yaw,INN.y+y);
    this.w.perform('sit');
    this.w.pitch=-.24;this.w.yaw+=2.65;
    this.w.tick(0,0,0,0,0,false,false);
  }
  visit(r?:InnRoom){
    this.guide=0;
    this.view.openDoor(r?.id??0);
    if(r)this.w.teleport(INN.x+r.door,INN.z-1.25,0,INN.y+r.y);
    else{
      this.w.teleport(frontGate.x,frontGate.z+7,0);
      this.w.pitch=this.w.first?.24:.275;
    }
    this.w.tick(0,0,0,0,0,false,false);
  }
  private get suite(){return this.store.home.rooms[this.room.id];}
  private invite(){
    const r=this.room;
    const chair=this.suite.items.find(p=>furniture(p.id).action==='sit'&&Math.hypot(p.x-this.local.x,p.z-this.local.z)>1.1);
    const display=this.suite.items.find(p=>furniture(p.id).category==='Trophies');
    this.social.invite({room:String(r.id),x:INN.x+r.door,y:INN.y+r.y,z:INN.z+.72,yaw:0,
      trophy:display?furniture(display.id).name:undefined,
      seat:chair?{x:INN.x+chair.x,z:INN.z+chair.z,yaw:angle(chair)}:undefined});
  }
  private use(p:Piece){
    const f=furniture(p.id);
    if(homeVerb(p)){
      if(this.life.use(this.room,p))return 'life';
      this.note='This seat is taken. Try another or say goodbye to your guest.';
      return 'apartment';
    }
    switch(f.action){
      case 'storage':return 'stores';
      case 'wardrobe':return 'tailor';
      case 'desk':return 'archive';
      case 'map':return 'map';
      case 'craft':this.preview=false;this.section='catalog';return 'decorate';
      case 'light':case 'curtains':{
        const next=structuredClone(this.suite);
        next.items[this.interaction].on=!p.on;
        this.note=this.store.arrange(this.room,next);
        return this.note?'apartment':'walk';
      }
      default:this.w.emote('study');return 'walk';
    }
  }
  act(action:string,arg:string){
    const r=plan(Number(arg));
    this.note='';
    const h=this.store.home;
    switch(action){
      case 'outside':this.visit();return 'walk';
      case 'track':this.guide=0;return 'track';
      case 'buy':
        if(!r||this.offer!==r)break;
        this.note=this.store.buy(r);
        if(!this.note){this.note='Apartment '+r.id+' is yours.';this.offer=undefined;this.g.audio.kingdom();}
        return 'homes';
      case 'offer':this.offer=r;return 'homes';
      case 'upgrade':
        if(r&&h.rooms[r.id])this.note=this.store.upgrade(r)||'Six new furniture spaces unlocked.';
        return 'homes';
      case 'go':
        if(r&&h.rooms[r.id]){
          this.visit(r);
          this.room=r;this.interaction=-1;
          // Portrait mode can browse camp menus, but has no walking controls.
          return this.g.touch?.portrait?'apartment':'walk';
        }
        break;
      case 'edit':case 'preview':case 'inventory':
        if(!r||action!=='preview'&&!h.rooms[r.id])break;
        this.room=r;this.preview=action==='preview';this.section=action==='inventory'?'room':'catalog';
        return 'decorate';
      case 'invite':if(this.suite){this.invite();return 'fox';}break;
      case 'use':{
        const p=this.suite?.items[this.interaction];
        if(p&&this.here===this.room)return this.use(p);
        break;
      }
    }
    return 'homes';
  }
  mount(panel:HTMLElement){this.editor.begin(this.room,panel,this.preview,this.section);}
  private directory(){
    const h=this.store.home;
    return this.life.summary()+`<div class="hf-intro"><div><b>West of the gym</b><small>Sleep, read & play upstairs · Roof garden above floor 3</small></div>
      ${button('home:track','Track inn')}${button('home:outside','Visit inn','','play',true)}</div>
      <div class="hf-directory">${ROOMS.map(r=>{
        const l=lease(r.id),s=h.rooms[r.id];
        const buy=this.offer===r;
        return `<article class="${buy?'hf-offer':''}"><div class="hf-number">${r.id}</div>
          <div><div class="wc-kicker">Floor ${Math.floor(r.id/100)} · ${s?'Owned':l.cost+' crowns'}</div><h3>${l.name}</h3>
          <small>${l.desc}</small><p>${s?`Level ${s.level+1} · ${s.items.length} / ${capacity(r.id,s.level)} pieces`:l.limit+' furniture spaces'}</p>
          <div class="hf-row">${s?button('home:go:'+r.id,'Go home','','play',true):button('home:'+(buy?'buy':'offer')+':'+r.id,buy?'Confirm · '+l.cost+' crowns':'Purchase','',undefined,true)}
          ${button('home:preview:'+r.id,'Preview')}</div>
          ${s&&s.level<2?button('home:upgrade:'+r.id,'+6 spaces · '+(s.level+1)*3+' crowns'):''}</div></article>`;
      }).join('')}</div>`;
  }
  private apartment(){
    const s=this.suite,id=this.room.id;
    if(!s)return this.directory();
    const p=s.items[this.interaction],f=p&&furniture(p.id);
    const names={sit:'Sit down',rest:'Rest on bed',light:p?.on?'Switch off':'Light',curtains:p?.on?'Draw curtains':'Open curtains',
      map:'View camp map',storage:'Open storage',desk:'View service record',craft:'Use workbench',wardrobe:'Change outfit',inspect:'Inspect',read:'Read'};
    const awards=FURNITURE.filter(f=>f.award);
    const hunter=this.store.hunter;
    const count=awards.filter(f=>!furnitureLock(f,hunter,this.g.career.data,this.store.hearth.quay)).length;
    const rack=f?.id==='rack';
    const story=rack?rackLabel(rackDisplay(readProfile())):f?.story;
    const action=rack?button('locker:inventory:weapon','Change display','Equip a weapon','play',true):
      f?button('home:use',homeVerb(p)??names[f.action],'','play',true):'';
    return (f?`<div class="hf-near">${furnitureIcon(f,p.dye)}<div><h3>${f.name}</h3><p>${story}</p>${action}</div></div>`:'')+
      this.life.shortcuts(this.room)+
      `<p class="hl-room">Level ${s.level+1} · ${finishNames[s.wall]} · ${s.items.length} / ${capacity(id,s.level)} pieces · ${count} / ${awards.length} awards</p>`+
      grid(button('home:edit:'+id,'Decorate','Furniture & finishes','custom',true),button('home:invite','Invite company','A visit at home','record'),
        button('stores','Storage','Gear, materials & furniture'),button('homes','Directory','Homes & upgrades'),button('tailor','Wardrobe'),button('armory','Loadout'),
        button('archive','Service record'),button('photo','Photo mode'),button('board','Daily challenges'),button('hearth','My company'));
  }
  panel(page:string,back:boolean){
    if(page==='fox')return this.social.panel();
    const stores=page==='stores',dir=page==='homes';
    const title=dir?'The Golden Fox':stores?'Personal storage':this.room.id+' · '+lease(this.room.id).name;
    const stock=stores?this.store.stock():{};
    const body=dir?this.directory():!stores?this.apartment():
      grid(button('home:edit:'+this.room.id,'Furniture collection','Place, craft & purchase','custom',true),
        button('works:craft','Guild stores','Materials & recipes'),
        button('locker:stash','Personal stash','Retrieve field gear','catalog'),
        button('locker:forge:stock','Field materials','Supplies & roll library','settings'))+
      '<h3>In storage</h3><p>'+FURNITURE.filter(f=>stock[f.id]>0).map(f=>f.name+' ×'+stock[f.id]).join(' · ')+'</p>'+
      '<h3>Materials</h3><p>'+(Object.entries(this.store.hunter.inventory).filter(([,n])=>n).map(([name,n])=>name+' ×'+n).join(' · ')||'Visit a gathering site to fill your stores.')+'</p>';
    const note=this.store.warning||this.note;
    return campHeader('homes',title,(dir?'Inn & Residences':'Golden Fox')+' · '+this.store.hearth.data.crowns+' crowns',back)+
      (note?`<div class="hf-note" role="status">${note}</div>`:'')+body;
  }
  tick(dt:number){
    if(Math.abs(this.w.x-INN.x)<23&&Math.abs(this.w.z-INN.z)<22)warmFurniture();
    this.life.tick(dt);
    this.view.tick(dt,this.store.home,this.editor.omit);
    this.social.tick(dt,this.editor.active);
  }
  dispose(){this.life.dispose();this.editor.leave();this.view.dispose();this.social.dispose();}
}
