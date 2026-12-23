import { LAURELS } from '../core/Regalia';
import { DAILY_XP, type Career } from '../core/Career';
import { capacity, worksOf } from '../core/Economy';
import type { Hunter } from '../core/Hunts';
import { materials } from '../core/Recipes';
import { warIcon } from '../ui/WarTableIcons';
import { icon as materialIcon } from '../ui/WorkshopArt';
import type { Conversations } from './Conversations';
import { button, grid } from './Guide';

const mark=(id:string)=>warIcon(id,'wc-gold');

function feature(action:string, eyebrow:string, title:string, detail:string, link:string) {
  const content=`<span class="wc-kicker">${eyebrow}</span><b>${title}</b><small>${detail}</small>`;
  return action
    ? `<button class="wc-feature" data-camp="${action}">${content}<span class="wc-link">${link}${mark('right')}</span></button>`
    : `<div class="wc-feature">${content}</div>`;
}

export function missionBoard(dispatch:Conversations['dispatch'], claimed:boolean, daily:ReturnType<Career['dailies']>) {
  const courier=dispatch
    ? feature('track:'+dispatch.place.id,`Camp mission · ${dispatch.number} / ${dispatch.total}`,
        'Crown Courier',dispatch.objective+' · '+dispatch.place.host,'Track mission')
    : feature(claimed?'':'delivery','Mission complete','Crown Courier',
        claimed?'Dispatch delivered · Reward claimed':'The supply cart is back on the road.','Claim 3 crowns');
  return courier+`
    <h3>Daily challenges <small>+${DAILY_XP} XP · +${LAURELS.dailies} Laurels</small></h3>
    <div class="wc-challenges">${daily.map(q=>{
      const value=Math.max(0,Math.min(q.goal,q.prog));
      return `<div class="wc-challenge${q.done?' done':''}">
        <span>${q.text}</span><b>${q.done?'Complete':Math.floor(value).toLocaleString()+' / '+q.goal.toLocaleString()}</b>
        <i aria-hidden="true"><i style="width:${100*value/q.goal}%"></i></i>
      </div>`;
    }).join('')}</div>`+
    grid(button('hunts:contracts','Beast Hunts','Hunting contracts'),button('modal:ops','Campaigns','Missions & operations'),
         button('hearth','My company','Companion missions'),button('modal:stats','Service record','Challenges & medals'));
}

export function inventory(hunter:Hunter,laurels=0) {
  const works=worksOf(hunter);
  // Use the same material catalogue as the warehouse. Show stocked items
  // first and fill empty slots with common resources a new arrival can gather.
  const quantity=(name:string)=>hunter.inventory[name]??0;
  const stock=Object.keys(materials).filter(name=>quantity(name)>0).sort((a,b)=>quantity(b)-quantity(a));
  const preview=[...new Set([...stock,'Timber','Stone','Medicinal herbs','Fish'])].slice(0,4);
  const total=stock.reduce((sum,name)=>sum+quantity(name),0);
  const count=(n:number,label:string)=>n.toLocaleString()+' '+label+(n===1?'':'s');
  const summary=total||works.owned.length
    ? count(total,'material')+' · '+count(works.owned.length,'crafted item')
    : 'Gather supplies around camp.';
  return feature('works:pack','Camp stores','Warehouse',summary,'View all items')+`
    <h3>Materials <small>${capacity(works)} per stack</small></h3>
    <div class="wc-stock">${preview.map(name=>
      `<div>${materialIcon(name)}<b>${quantity(name).toLocaleString()}</b><small>${name}</small></div>`).join('')}
    </div>`+
    grid(button('works:gather','Gathering sites','Find resources'),button('works:craft','Crafting','Recipes & materials'),
         button('shop','Armour Shop',laurels.toLocaleString()+' Laurels'),button('hunts:forge','Blacksmith','Hunt materials'),
         button('modal:custom','Equipment','Gear & finishes'),button('tailor','Customize','Outfits & colours'));
}
