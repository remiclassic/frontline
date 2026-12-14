import type { Game } from '../../Game';
import { COMPANY, grade, storyBond, unlocked, type Hearth } from '../../core/Hearth';
import { craft, equip, requirements, saveError, skill, worksOf } from '../../core/Economy';
import { loadHunter, saveHunter } from '../../core/Hunts';
import { recipes } from '../../core/Recipes';
import { classPortrait } from '../../ui/Portraits';
import { button, campHeader, grid } from '../Guide';
import type { Walker } from '../Walker';
import { FARE, KITCHEN, TEA, atHome, bondFor, order, recollect, shiftAt, story, unavailable, type Dish } from './SocialMenu';
import { SocialRoom, dining, distance, type HomeVisit } from './SocialRoom';
import { finishNames } from './HomePlan';
import { INN } from './InnPlan';
import './Social.css';

const sketches={
  bowl:'M5 19h30c-2 9-6 12-15 12S7 28 5 19ZM15 34h10M12 15c5-4-5-6 1-10m7 10c5-4-5-6 1-10m7 10c5-4-4-6 1-10',
  tea:'M6 16h23l-1 8c-2 11-19 11-21 0Zm24 2c9-3 7 8-2 8M5 34h27M13 12c4-3-4-4 0-8m8 8c4-3-4-4 0-8',
  cider:'M7 14v20h20V13Q10 17 7 14Zm20 3c12-2 10 11 0 11M13 19v10m7-10v10M7 14C1 11 8 4 13 7c3-6 10-4 11 0 6-2 9 5 3 6',
  pie:'M5 22q15 7 30 0L31 31q-11 4-22 0Zm0 0c-2-4 1-5 3-5Q20 3 32 17c3 0 5 3 3 5M18 11l13 10m-20-6 11 8m-11-2 12-10m-5 12 11-9',
  bread:'M7 32C-5 19 24-2 34 9S16 41 7 32Zm14-22 6 5m-14 0 7 6M7 22l6 5',
  honey:'M7 22v7c0 6 26 6 26 0v-7M7 16v7c0 6 26 6 26 0v-7M7 15v2c0 6 26 6 26 0v-2c0-6-26-6-26 0ZM14 9l7-4 7 4-7 5Z',
  coin:'M6 14l7 5 7-10 7 10 7-5-4 13H10zm4 17h20',
  seat:'M8 21h24v4H8zm2 4v10m20-10v10M11 21 9 6h22l-2 15M15 7l1 14m8 0 1-14',
  chat:'M5 7h30v19H20l-9 7v-7H5Zm8 8h14m-14 5h7',
  friend:'M8 32c0-12 24-12 24 0M14 13a6 6 0 1 0 12 0a6 6 0 1 0-12 0ZM30 12h7m-3.5-3.5v7',
};
function art(kind:keyof typeof sketches){
  return `<svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="${sketches[kind]}"/></svg>`;
}
type Page='food'|'sweets'|'provisions'|'invite'|'talk'|'listen'|'door';
const provisions=recipes.filter(r=>r.kind==='meal'&&r.profession==='Cook');
const option=(id:string,label:string,icon:keyof typeof sketches,active=false)=>
  `<button data-camp="fox:${id}" aria-pressed="${active}">${art(icon)}<span>${label}</span></button>`;
const rumour=[
  ['Warden Lark brought us a twisted branch. Then it moved. If you find the tracks beyond the lodge, he’ll pay for a proper survey.', 'hunts:contracts','Browse hunting contracts'],
  ['The courier cart lost a wheel. Lieutenant Reed is looking for a steady pair of paws at the gate.','board','Read the mission board'],
  ['An expedition came back with frost crystals heavy as apples. I’ve saved them a table for tomorrow.','modal:frontier','Visit Wild Frontiers']
];
function safe(text:string){return text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');}

/** The ordinary Warcamp panel owns focus, gamepad navigation, pointer lock
 * and back history. Physical seats and temporary guests outlive the panel. */
export class Social {
  private room:SocialRoom;
  private home?:HomeVisit;
  private page:Page='food';
  private waiting?:number;
  private rumour=0;
  private line='';
  private note='';
  private course='';
  get guestName(){return this.room.guest===undefined?undefined:COMPANY[this.room.guest].name;}
  occupies(id:number,p:{x:number;z:number}){
    const home=this.room.home,s=home?.seat;
    return !!s&&Number(home!.room)===id&&Math.hypot(s.x-INN.x-p.x,s.z-INN.z-p.z)<.1;
  }

  constructor(private g:Game,private w:Walker,private h:Hearth){
    this.room=new SocialRoom(g,w,h);
  }
  tick(dt:number,cutaway=false){this.room.tick(dt,cutaway);}
  dispose(){this.room.dispose();}
  prompt(){
    if(this.room.nearGuest)return 'Talk to '+this.guestName;
    if(!dining(this.w))return;
    if(this.room.seated)return (this.course||'Your table')+' · Menu & company';
    return 'Golden Fox · Dine or take a seat';
  }
  open(){
    if(this.room.nearGuest&&this.room.home)return this.invite(this.room.home);
    this.waiting=undefined;
    this.home=undefined;
    this.page='food';
    this.note='';
    this.line='';
    if(!this.room.seated)this.course='';
  }
  invite(home:HomeVisit){
    this.home=home;
    this.waiting=undefined;
    this.note='';
    this.line='';
    if(this.room.home?.room===home.room&&this.room.guest!==undefined){
      this.page='talk';
      this.line=this.welcome(this.room.guest);
    }else this.page='invite';
  }
  private welcome(i:number){
    const visit=this.home;
    if(!visit)return COMPANY[i].greeting;
    return visit.trophy?'That '+safe(visit.trophy)+' caught my eye. Is there a story behind it?':atHome[i];
  }
  private fail(text:string){
    this.note=this.h.warning||text;
    this.g.audio.deny();
    return false;
  }

  private receive(i:number){
    const seat=this.room.place;
    this.room.guestAt(i,this.home,seat);
    if(!this.home)this.room.takeSeat(seat);
    this.line=COMPANY[i].greeting;
    this.page='talk';
    this.waiting=undefined;
    this.g.audio.kingdom();
  }

  act(action:string):boolean {
    const [verb,key]=action.split(':'),i=Number(key);
    const h=this.h,r=this.room,home=this.home,hour=this.g.gr.hour;
    const guest=r.guest;
    if(home?(distance(this.w,home)>14||Math.abs(this.w.y-home.y)>2.4):!dining(this.w))return true;
    this.note='';
    switch(verb){
      case 'sit':
        if(!home){r.takeSeat(r.place);return true;}
        break;
      case 'food':case 'sweets':case 'provisions':
        if(!home)this.page=verb;
        break;
      case 'cook':case 'pack':{
        const recipe=provisions.find(q=>q.id===key);
        if(home||!recipe||this.page!=='provisions')break;
        const before=loadHunter();
        const next=verb==='cook'?craft(before,key):equip(before,key);
        if(!next)return this.fail(verb==='cook'?requirements(before,recipe).reason:'Prepare this recipe first.');
        if(!saveHunter(next,before))return this.fail(saveError);
        this.note=recipe.name+' · '+(verb==='cook'?'Ready to pack':next.works.packed===key?'Packed':'Unpacked');
        this.g.audio.pack();
        break;
      }
      case 'buy':{
        if(home||!key)break;
        const choice=FARE.find(item=>item.id===key);
        if(!choice)break;
        const reason=unavailable(h.data,choice,hour,guest);
        if(reason)return this.fail(reason);
        const dish=order(h,key,hour,guest);
        if(!dish)return this.fail('Check your purse and order again.');
        r.takeSeat(r.place,dish);
        this.course=dish.name;
        this.g.audio.award();
        return true;
      }
      case 'invite':this.page='invite';break;
      case 'guest':{
        if(!Number.isInteger(i)||!COMPANY[i])break;
        if(!h.data.members[i].recruited&&!h.recruit(i))return this.fail('Could not recruit this companion.');
        if(home){
          this.waiting=i;
          this.page='door';
          this.g.audio.storyNote('knock');
        }else this.receive(i);
        break;
      }
      case 'admit':
        if(this.page==='door'&&this.waiting!==undefined&&home)this.receive(this.waiting);
        break;
      case 'dismiss':
        r.dismiss();
        this.page=home?'invite':'food';
        this.note='Your guest has headed back to camp.';
        break;
      case 'join':return true;
      case 'listen':
        if(home)break;
        if(this.page==='listen')this.rumour=(this.rumour+1)%rumour.length;
        this.page='listen';
        r.greet();
        break;
      case 'company':
        if(guest===undefined)break;
        this.line=this.welcome(guest);
        this.page='talk';
        break;
      case 'talk':case 'memory':case 'decor':
        if(guest===undefined)break;
        r.respond();
        this.page='talk';
        if(verb==='talk'){
          const gain=Math.min(storyBond(h.data),100-h.data.members[guest].bond),{changed,gift}=story(h,guest,!!home);
          this.note=changed?`Story shared · +${gain} bond${gift?' · Your guest brought a crown to celebrate the victory.':''}`:'';
          this.line=h.data.members[guest].completed?COMPANY[guest].ending:COMPANY[guest].story;
        }else if(verb==='memory')this.line=recollect(h.data,guest);
        else{
          const suite=home&&h.data.housing?.rooms?.[Number(home.room)];
          const color=suite&&Number.isInteger(suite.wall)&&finishNames[suite.wall];
          const paint=color&&!home?.trophy?'I like the '+color.toLowerCase()+' walls. ':'';
          this.line=paint+this.welcome(guest);
        }
        break;
    }
    return false;
  }

  private dish(d:Dish) {
    const guest=this.room.guest,reason=unavailable(this.h.data,d,this.g.gr.hour,guest);
    const gain=guest===undefined?0:Math.min(bondFor(d),100-this.h.data.members[guest].bond);
    const bond=gain?' · +'+gain+' bond':'';
    const status=reason||(d.service?'Today’s special'+bond:d.together?'For two'+bond:bond.slice(3));
    return `<button data-camp="fox:buy:${d.id}" ${reason?'disabled':''}>
      <i>${art(d.kind)}</i><span>${d.name}<small>${d.note}</small>${status?`<em>${status}</em>`:''}</span>
      <b>${d.price}${art('coin')}<span class="fox-sr"> ${d.price===1?'crown':'crowns'}</span></b></button>`;
  }
  private fare(){
    const sweets=this.page==='sweets',now=shiftAt(this.g.gr.hour);
    const tabs=`<div class="fox-tabs">
      ${option('food','Kitchen','bowl',this.page==='food')}${option('sweets','Tea & treats','tea',sweets)}
      ${option('provisions','Cook & pack','bread',this.page==='provisions')}</div>`;
    if(this.page==='provisions'){
      const h=loadHunter(),w=worksOf(h);
      const row=provisions.map(r=>{
        const {cost,reason}=requirements(h,r),count=w.meals[r.id]??0;
        const stock=Object.entries(cost).map(([k,n])=>k+' '+(h.inventory[k]??0)+'/'+n).join(' · ');
        return `<div class="fox-recipe"><strong>${r.name}</strong><small>${r.desc}</small><p>${stock}</p>
          <div><button data-camp="fox:cook:${r.id}" ${reason?'disabled':''}>${reason||'Cook'}</button>
          <button data-camp="fox:pack:${r.id}" ${count?'':'disabled'} aria-pressed="${w.packed===r.id}">${w.packed===r.id?'Unpack':'Pack'} · ${count}</button></div></div>`;
      });
      return tabs+`<p>Cook · ${skill(h,'Cook')} XP · Bring ingredients from camp. Pack one recipe at a time.</p>
        <div class="fox-list">${row.join('')}</div>`+button('works:gather','Find ingredients');
    }
    const list=(sweets?TEA:KITCHEN).slice().sort((a,b)=>
      Number(!!a.service&&a.service!==now)-Number(!!b.service&&b.service!==now));
    return tabs+`<p class="fox-order">Choose a dish to pay and ${this.room.seated?'eat at your table':'take the nearest seat'}. ${this.room.guest===undefined?'Invite a friend to earn bond.':'The kitchen serves you both.'}</p>
      <div class="fox-list">${list.map(d=>this.dish(d)).join('')}</div>`;
  }
  private roster(){
    return `<h3>${this.home?'Invite someone over':'A place for two'}</h3>
      <p>Recruiting is free. ${this.home?'Your guest will knock first.':'We’ll set two places at the nearest table.'}</p>
      <div class="fox-roster">${COMPANY.map((c,i)=>{
        const member=this.h.data.members[i];
        return `<button data-camp="fox:guest:${i}">${classPortrait(c.cls)}<span>${c.name}<small>${member.recruited?grade(member)+' · '+member.bond+'/100 bond':'Recruit & invite'}</small></span></button>`;
      }).join('')}</div>`;
  }
  private conversation(){
    const i=this.room.guest;
    if(i===undefined)return this.roster();
    const c=COMPANY[i],d=this.h.data,s=d.members[i];
    const available=s.lastChat!==d.battles;
    return `<div class="fox-speaker">${classPortrait(c.cls)}<span><strong>${c.name}</strong> · ${c.role}
      <small>${grade(s)} · ${s.bond}/100 bond · ${s.missions} missions</small></span></div>
      <blockquote>“${this.line}”</blockquote>`+
      (this.home?button('fox:decor','What do you think of the room?',this.home.trophy?'Show your trophy':'Show the furniture','custom'):'')+
      grid(button('fox:talk',c.question,available?'Share a story · +'+storyBond(d)+' bond':'Already shared a story this turn'),
        button('fox:memory','Remember our patrols',s.missions?'Recall a mission':'Trade stories'),
        button('member:'+i,unlocked(s)?'Personal mission':'Company record',c.name+'’s orders'),
        button('fox:join',this.home?'Spend time together':'Enjoy the meal','Return to the room','play',true))+
      grid(button('fox:invite','Invite someone else'),button('fox:dismiss','Say goodbye'));
  }
  private body(){
    switch(this.page){
      case 'invite':return this.roster();
      case 'door':return `<h3>A knock at the door</h3><blockquote>“${COMPANY[this.waiting!].greeting}”</blockquote>`+
        grid(button('fox:admit','Let '+COMPANY[this.waiting!].name+' in','','play',true),button('fox:invite','Maybe later'));
      case 'talk':return this.conversation();
      case 'listen':{
        const [note,id,name]=rumour[this.rumour];
        return `<h3>Bay · Innkeeper</h3><blockquote>“${note}”</blockquote>`+
          grid(button(id,name,'Optional assignment','record',true),button('fox:listen','Any more news?'));
      }
      default:return this.fare();
    }
  }
  panel(){
    const r=this.room,home=this.home;
    const title=home?'Apartment '+home.room:'The Golden Fox';
    const kicker=home?'House calls':shiftAt(this.g.gr.hour)+' service · Inn & Residences';
    const nav=home?'':`<div class="fox-actions">
      ${this.page==='food'||this.page==='sweets'||this.page==='provisions'?
        (r.seated?option('join','Back to table','seat'):option('sit','Sit for free','seat')):option('food','Menu','bowl')}
      ${r.guest===undefined?option('invite','Invite','friend',this.page==='invite'):option('company',this.guestName!,'friend',this.page==='talk')}
      ${option('listen','Innkeeper','chat',this.page==='listen')}</div>`;
    const status=this.h.warning||this.note;
    return campHeader(home?'hearth':'tavern',title,kicker,false)+
      `<div class="fox-bar"><b>${art('coin')}${this.h.data.crowns} crowns</b>${nav}</div>`+
      (status?`<p class="fox-receipt" role="status">${status}</p>`:'')+this.body();
  }
}
