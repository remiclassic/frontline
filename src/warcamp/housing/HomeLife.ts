import type { Game } from '../../Game';
import { COMPANY } from '../../core/Hearth';
import { classPortrait, fillPortraits } from '../../ui/Portraits';
import type { Walker } from '../Walker';
import type { InnRoom } from './InnPlan';
import type { HomeStore } from './HomeStore';
import type { Piece } from './HomePlan';
import type { Social } from './Social';
import { furniture, furnitureIcon } from './Furniture';
import { nursery, type Activity, type VisitAction } from './HomeDays';
import { HomePose } from './HomePose';
import { HomeGarden } from './HomeGarden';
import { books, library } from './HomeBooks';
import { discoverMoon, moon } from '../../core/CampDiscoveries';
import { HomePairs } from './HomePairs';
import './HomeLife.css';

type Mode='sleep'|'sit'|'quiet'|'library'|'pairs'|'letter'|'garden'|'awake'|'finished';
const replies=[
  'I left the last page of my field diary blank for a very long time. I’ve pasted your letter there.',
  'I read your note in the fork of the oldest apple tree. Come up next time. There’s room for two.',
  'Found your letter under the ferry bell. If you hear two rings across the river tonight, the second one is for you.',
  'The snow came in sideways today. We passed the kettle round and I read your letter aloud. For a minute it was spring.',
  'There’s a little star just above your window. I’ve marked it on my chart in the same ink you used.',
  'I ran the whole hill to bring my reply. You can tell where I got out of breath by the size of the letters.',
  'I tucked your note inside the cart seat. It rides with me now, even over the rough stones.',
];
const prompts=['Tell Clover about the last walk home','Send Bramble a sketch of the orchard','Invite Rivet for a ferry ride','Share a recipe with Oak','Ask Wisp about the evening star','Challenge Acorn to a race','Ask Timber for a travelling song'];
const times=[
  [7,'Dawn','The first cart rattles over the stones. Fresh bread is cooling downstairs.'],
  [13,'Midday','Sunlight finds the foot of the bed. Someone in the kitchen is singing.'],
  [18,'Dusk','The lamps along Foxglove Walk flicker on, one by one.'],
  [23,'Night','The last ferry bell sounds across the valley. The inn has gone quiet.'],
] as const;
const icon=(p:Piece)=>furnitureIcon(furniture(p.id),p.dye);
const envelope=`<svg aria-hidden="true" viewBox="0 0 64 64"><g transform="rotate(-12 32 32)" stroke="#885128" stroke-linejoin="round" stroke-width="1.5">
  <rect x="6" y="14" width="52" height="37" rx="3" fill="#d19c5c"/>
  <path fill="#f3d59c" d="M7 50 32 26 57 50Z"/><path fill="#ffedbd" d="M7 15 32 37 57 15Z"/>
  <circle cx="32" cy="35" r="8" fill="#ae3825"/><path stroke="#ffbd5f" d="m28 32 4 2 4-2-4 7Z" fill="#e6a236"/>
</g></svg>`;
const btn=(id:string,label:string,sub='',gold=false)=>`<button data-camp="life:${id}" class="${gold?'gold':''}"><span>${label}${sub?'<small>'+sub+'</small>':''}</span></button>`;
const target=(p:Piece)=>{
  const f=furniture(p.id);
  if(f.action==='sit')return 'sit';
  if(f.action==='rest')return 'sleep';
  if(f.action==='read')return 'library';
  if(f.category==='Plants'||p.id==='planter')return 'garden';
  if(['lowtable','table','teapot'].includes(p.id))return 'pairs';
};
const names={sit:'Sit down',sleep:'Sleep',library:'Read a book',pairs:'Play Woodland Pairs',garden:'Tend plants'};
export const homeVerb=(p:Piece)=>{const action=target(p);return action&&names[action];};

/** One activity panel borrows the real apartment and its occupant. Leaving
 * restores the original walk position even if a different camp menu opens. */
export class HomeLife{
  private pose:HomePose;
  private garden?:HomeGarden;
  private room!:InnRoom;
  private mode?:Mode;
  private seat?:Piece;
  private book?:typeof books[number];
  private board=new HomePairs();
  private note='';
  private wake=0;
  private picked=-1;
  private plant?:Piece;
  private bed?:Piece;
  private panel?:HTMLElement;
  private notice=0;
  constructor(private g:Game,private w:Walker,private store:HomeStore,private social:Social){
    this.pose=new HomePose(g,w);
  }
  get active(){return !!this.mode;}
  private get day(){return this.store.day;}
  private get data(){return this.store.hearth.data;}
  private get items(){return this.store.home.rooms[this.room.id]?.items??[];}
  private available(p:Piece){return !this.social.occupies(this.room.id,p);}
  private find(mode:string){
    return this.items.find(p=>target(p)===mode&&this.available(p));
  }
  private get table(){return this.items.find(p=>['desk','table','lowtable','teapot'].includes(p.id));}
  private matches(k:Activity){return this.day.done.includes(k);}
  summary(){
    const n=Math.min(2,this.day.done.length);
    return `<div class="hl-progress"><div><b>Home comforts</b><small>${n===2?'1 crown earned · Refreshes after a battle':'Do two different activities for 1 crown'}</small></div><span aria-label="${n} of 2 complete"><i class="${n?'lit':''}"></i><i class="${n===2?'lit':''}"></i>${n} / 2</span></div>`;
  }
  shortcuts(r:InnRoom){
    this.room=r;
    const a=this.day,seat=this.find('sit'),shelf=this.find('library'),bed=this.find('sleep'),plant=this.find('garden'),table=this.table;
    const card=(mode:Mode,p:Piece|undefined,title:string,sub:string,need:string,k?:Activity)=>
      `<button class="hl-card" data-camp="life:${mode}" ${p?'':'disabled'}>${p?mode==='letter'?envelope:icon(p):'<i>+</i>'}<span>${title}<small>${p?sub:need}</small></span>${p&&k&&this.matches(k)?'<b aria-label="Complete">✓</b>':''}</button>`;
    return this.summary()+`<div class="hl-grid">
      ${card('sleep',bed,'Sleep',this.matches('sleep')?'Well rested':'Next battle +1 crown','Place a bed','sleep')}
      ${card('library',shelf,'Read a book',a.finished.length+' / '+books.length+' stories','Place books or a shelf','read')}
      ${card('sit',seat,'Sit down',seat?furniture(seat.id).name:'','Need a free seat')}
      ${card('pairs',table??seat,'Woodland Pairs',a.best?'Best · '+a.best+' turns':'Match four pairs','Place a chair or table','pairs')}
      ${card('garden',plant,'Tend plants',a.sprout?'Growing · Sleep to harvest':this.matches('garden')?'Watered':'Grow a new decoration','Place a plant','garden')}
      ${card('letter',table??seat,'Write a letter',this.matches('letter')?'Read reply':'+2 bond with a recruit','Place a chair or desk','letter')}
      </div>`;
  }
  use(room:InnRoom,p:Piece){
    const mode=target(p);
    return mode&&this.begin(room,mode,p);
  }
  begin(room:InnRoom,mode:string,preferred?:Piece){
    this.room=room;
    if(!this.items.length)return false;
    const item=(k:string)=>preferred&&target(preferred)===k&&this.available(preferred)?preferred:this.find(k);
    this.seat=item('sit');
    this.plant=item('garden');
    this.bed=item('sleep');
    this.note='';this.book=undefined;this.picked=-1;
    switch(mode){
      case 'sleep':
        if(!this.bed)return false;
        this.pose.sleep(room,this.bed);
        break;
      case 'library':{
        const p=item('library');
        if(!p)return false;
        if(this.seat)this.pose.sit(room,this.seat,true);
        else this.pose.readStanding(room,p);
        break;
      }
      case 'garden':
        if(!this.plant)return false;
        (this.garden??=new HomeGarden(this.g,this.w)).begin(room,this.items,this.plant);
        break;
      case 'pairs':case 'sit':case 'letter':
        if(!this.seat&&(mode==='sit'||!this.table))return false;
        if(this.seat)this.pose.sit(room,this.seat,false);
        if(mode==='pairs')this.board.reset();
        break;
      default:return false;
    }
    this.mode=mode;
    return true;
  }
  private save(action:VisitAction){
    const out=this.store.activity(action),note=[];
    if(out.error)this.g.audio.deny();
    else{
      if(out.bond)note.push('+'+out.bond+' bond');
      if(out.gift)note.push(furniture(out.gift).name+' added to storage');
      if(out.crowns)note.push('Home comforts · +1 crown');
      else if(out.first&&this.day.done.length===1)note.push('1 more activity for a crown');
      if(out.gift||out.crowns||out.bond)this.g.audio.award();
    }
    this.note=out.error||note.join(' · ');
    this.notice=5;
    return !out.error;
  }
  act(action:string,arg:string){
    const n=Number(arg),b=this.book;
    if(action==='back')return true;
    if(this.mode==='sit'){
      if(action==='quiet')this.mode='quiet';
      else if(['pairs','library','letter'].includes(action)){
        this.pose.stand();this.begin(this.room,action,this.seat);
      }
    }else if(this.mode==='quiet'&&action==='sit')this.mode='sit';
    else if(this.mode==='sleep'&&action==='wake'&&times[n]){
      if(this.save({kind:'sleep'})){
        this.wake=n;
        this.g.camp!.alpine.wake(times[n][0]);
        this.g.camp!.walker.drink(false);
        this.g.audio.storyNote('chord');
        this.mode='awake';
      }
    }else if((this.mode==='library'||this.mode==='finished')&&action==='library'){
      this.mode='library';this.book=undefined;this.note='';
    }else if(this.mode==='library'){
      if(action==='book')this.book=books.find(q=>q.id===arg);
      if(b&&action==='page'){
        if(this.save({kind:'bookmark',title:b.id,page:n,last:b.pages.length-1}))this.g.audio.storyNote('roll');
      }
      if(b&&action==='finish'&&this.save({kind:'read',title:b.id,page:this.day.marks[b.id]??0,last:b.pages.length-1})){
        this.mode='finished';
        if(b.id==='moth'&&moon().stage==='hidden')
          this.note=[this.note,discoverMoon('read').message].filter(Boolean).join(' · ');
      }
    }else if(this.mode==='pairs'){
      if(action==='shuffle'){this.board.reset();this.note='';}
      if(action==='flip'&&this.board.turn(n))this.save({kind:'pairs',moves:this.board.moves});
    }else if(this.mode==='garden'&&action==='water'){
      if(this.save({kind:'garden'}))this.garden?.pour();
    }else if(this.mode==='letter'){
      if(action==='pick'&&this.data.members[n]?.recruited)this.picked=n;
      if(action==='post'&&this.picked>=0)this.save({kind:'letter',member:this.picked});
      if(action==='recipients')this.picked=-1;
    }
    return false;
  }
  private letters(){
    const i=this.day.letter,s=this.picked;
    if(i>=0)return `<blockquote>“${replies[i]}”<cite>${COMPANY[i].name} · Bond ${this.data.members[i].bond} / 100</cite></blockquote><p>The next post leaves after a battle.</p>`;
    if(s>=0)return `<div class="hl-mail">${classPortrait(COMPANY[s].cls)}<b>Dear ${COMPANY[s].name},</b></div>
      <blockquote>${['The last lamp to go out at the inn is always the one above the west stairs. I can see it all the way home.','I drew the view from my window. The pink trees are yours.','Save me the crossing just before the lanterns come on. I’d like to see the river light up.','Try a pinch of thyme and one sweet apple in the barley pot. Leave me a bowl.','There’s a bright star just above my window tonight. Have you given it a name?','Last one to the hilltop tomorrow owes the other a warm bun.','I’m taking the long road tomorrow. Will you teach me the song the cart wheels sing?'][s]}</blockquote>
      ${btn('post','Send to '+COMPANY[s].name,'One letter between battles',true)}${btn('recipients','Choose someone else')}`;
    return '<p>Send a note to one recruit between battles. Earn up to two bond points and keep their reply until your next outing.</p>'+
      (COMPANY.map((m,j)=>this.data.members[j].recruited?`<button data-camp="life:pick:${j}">${classPortrait(m.cls)}<span>${m.name}<small>${prompts[j]}</small></span></button>`:'').join('')||'<p>Invite company to recruit a pen pal first.</p>');
  }
  private view(){
    const a=this.day;
    switch(this.mode){
      case 'sleep':
        return ['When shall we wake?',`<p>${a.sprout?'A new plant will be ready when you wake. ':''}Well rested earns one extra crown in your next completed battle. Sleeping again changes the hour.</p><div class="hl-times">${times.map(([h,title],i)=>btn('wake:'+i,title,String(h).padStart(2,'0')+':00')).join('')}</div>`];
      case 'awake':
        return ['Well rested',`<blockquote>${times[this.wake][2]}</blockquote><p>${times[this.wake][1]} · +1 crown in your next completed battle.</p>`];
      case 'sit':return [furniture(this.seat!.id).name,
        btn('quiet','Enjoy the view')+(this.find('library')?btn('library','Read a book',a.finished.length+' stories finished'):'')+
        btn('pairs','Play Woodland Pairs',a.best?'Best · '+a.best+' turns':'Find four matching pairs')+btn('letter','Write a letter',a.letter>=0?'Read reply':'Send news to a friend')];
      case 'garden':{
        const plant=this.plant!,gift=furniture(nursery[a.harvests%nursery.length]);
        return [furniture(plant.id).name,`<div class="hl-plant">${icon(plant)}<span>→</span>${furnitureIcon(gift)}</div>
          <p>${a.sprout?'Watered. Sleep in any bed to add '+gift.name+' to your storage.':this.matches('garden')?'Your plants are watered. A fresh cutting will be ready to grow after your next battle.':'Water a cutting and sleep to grow a decoration for your room. Next up · '+gift.name+'.'}</p>
          ${a.sprout||this.matches('garden')?'':btn('water','Water the cutting','Free · Once between battles',true)}`];
      }
      case 'letter':return [a.letter>=0?'A letter came back':'The evening post',this.letters()];
      case 'finished':return [this.book!.title,`<p>Story complete · ${a.finished.length} of ${books.length} books read</p>${btn('library','Back to the shelf')}`];
      default:return ['',''];
    }
  }
  mount(panel:HTMLElement){
    this.panel=panel;
    const a=this.day,m=this.mode,b=this.book;
    const warn=this.store.warning||this.note;
    const status=warn?`<div class="hl-note" role="status">${warn}</div>`:'';
    if(m==='quiet')panel.innerHTML=`<div class="hl-quiet">${btn('sit','Activities')}${btn('back','Stand up')}</div>`;
    else if(m==='pairs')panel.innerHTML=this.board.panel(a.best)+status;
    else if(m==='library')panel.innerHTML=library(b?.id,b?a.marks[b.id]??0:0,a.marks,a.finished)+status;
    else{
      const [title,body]=this.view();
      const exit=m==='sleep'?'Get up':m==='awake'?'Leave bed':this.pose.active?'Stand up':'Back to room';
      panel.innerHTML=`<div class="hl-scene hl-${m}${this.g.settings.data.reducedMotion?' hl-still':''}"><div class="wc-kicker">The Golden Fox · ${this.room.id}</div>
        <h2 id="wc-title">${title}</h2>${body}${status}${btn('back',exit,'',m==='awake')}</div>`;
      fillPortraits(panel);
    }
    panel.scrollTop=0;
    (panel.querySelector<HTMLElement>('.hp-tile:enabled,.hb-volume,.hb-primary')??panel.querySelector<HTMLElement>('button:enabled'))?.focus({preventScroll:true});
  }
  tick(dt:number){
    if(!this.mode)return;
    this.pose.tick(dt);
    this.garden?.tick(dt);
    if(this.notice>0&&(this.notice-=dt)<=0&&this.mode==='pairs'&&!this.store.warning)this.panel?.querySelector('.hl-note')?.remove();
  }
  leave(){
    if(!this.mode)return;
    this.pose.stand();this.garden?.leave();this.mode=undefined;this.panel=undefined;
  }
  dispose(){this.leave();this.pose.dispose();this.garden?.dispose();}
}
