import type {Game} from '../Game';
import type {BookPage} from '../FrostExploration';
import type {Frostfall} from '../core/Frostfall';
import {
  atFloor,atHome,atLot,atYard,availableFavors,cases,comfortable,favors,furnishings,goods,homePoint,
  keepsake,life,loadKg,names,pace,price,projects,residents,type CityAction,
} from '../core/FrostLife';
import {frostFactions,frostPolitics} from '../sim/FrostCity';
import {callFor,effectSite} from '../sim/FrostEvents';
import {frostBuildings} from '../world/Frostfall';
import {frostVenues} from '../world/FrostfallAddresses';
import {escapeText as esc} from './LockerCommon';
import {peopleBook} from './FrostPeople';
import {storyBook} from './FrostStoryBook';

const pages:Record<BookPage,string>={pack:'Trip',radio:'Radio',stories:'Stories',yard:'Yard',home:'Home',cases:'Clues',crews:'Factions',people:'People'};
const mark=(id:string,label='Track')=>`<button data-act="frost-track" data-v="${id}">${label} ↗</button>`;
const action=(key:string,label:string)=>`<button data-act="frost-do" data-v="${key}">${label}</button>`;
const title=(name:string,text:string,extra='')=>`<div class="ffStory"><b>${name}</b><p>${text}</p>${extra}</div>`;
const row=(name:string,info:string,end='')=>`<div class="ffLine"><div><b>${name}</b><small>${info}</small></div>${end}</div>`;
const heading=(a:string,b:string)=>`<div class="ffRow"><strong>${a}</strong><span>${b}</span></div>`;
const crew=(id:string)=>frostFactions.find(f=>f.id===id)!;
export function isBookPage(v:string):v is BookPage{return Object.hasOwn(pages,v);}
export function readCityAction(value:string):CityAction|undefined{
  const [kind,id]=value.split('/');
  switch(kind){
    case 'claim':case 'lamp':case 'rest':case 'fuse':return {kind};
    case 'buy':case 'furnish':case 'project':case 'favor':return {kind,id};
  }
}
export function cityBook(g:Game,l:Frostfall,page:BookPage,chart:boolean,confirm:string,standard:string){
  const session=chart?g.frost:undefined,city=session?.city,p=session?.position,c=life(l.state);
  const active=city?.director.active,field=l.run?.field,lot=p&&atLot(p);
  const local=callFor(active?.kind);
  const track=(id:string,label='Track')=>chart?mark(id,label):'';
  const use=(key:string,label:string)=>chart?action(key,label):'';
  const nav=`<nav class="ffPages" aria-label="Expedition log">${(Object.keys(pages) as BookPage[]).map(id=>
    `<button data-act="frost-page" data-v="${id}" aria-pressed="${page===id}">${pages[id]}${id==='radio'&&active?' •':''}</button>`).join('')}</nav>`;
  function content(){
    if(page==='stories')return storyBook(g,l,chart);
    if(page==='people')return peopleBook(g,l,chart);
    if(page==='pack'){
      const pack=l.run;
      const burden=pack?Math.round(100*(1-pace(pack,c))):0;
      const bag=pack?row(loadKg(pack)+' kg / '+comfortable(c)+' kg comfortable',burden?'Movement −'+burden+'% · Drop an item or visit Kit.':'Eight slots · Heavier loads slow you down.',
        use('lamp',field?.lamp?'Extinguish':'Light lamp')):'';
      return (active?title('◉ '+active.name,active.detail,track(active.id,'Follow signal')):'')+standard+bag;
    }
    const wallet=heading(c.supplies+' supplies',l.credits+' credits');
    if(page==='radio'){
      const timer=active?Math.max(0,Math.ceil(active.until-g.match!.time)):0;
      const meal=Math.ceil((field?.meal??0)-(session?.stats.time??l.run?.checkpoint?.time??0));
      const help=city?.director.effects.filter(q=>!q.lost)??[];
      const outcome=help.length?heading('Community support','This trip')+help.map(q=>{
        const site=effectSite(q);
        return row(callFor(q.kind)!.outcome,Math.max(0,Math.ceil(q.until-g.match!.time))+'s remaining',
          ['salvage','pumps','clinic'].includes(q.kind)?track('aid-'+q.kind,site.site):'');
      }).join(''):'';
      return (active&&local?
        heading(active.district!,timer+'s left')+
        title('◉ '+active.name,active.detail)+
        row(active.site!,active.action+' · '+crew(active.faction).name,track(active.id,'Follow signal'))+
        (active.alternative?row(active.alternative.name,active.alternative.action,track(active.alternative.id,'Choose route')):'')+
        row('20 credits · 2 supplies',local.outcome+'. Finish for +6 standing. An unfinished job costs 2 standing only after you start it.'):
        active?title('◉ '+active.name,active.detail+' '+timer+' seconds left in the field. '+active.action+' for '+crew(active.faction).name+'.',track(active.id,'Follow signal')):
        title('Listening on channel nine',chart?'Calls arrive as you explore. Answer a call to earn supplies and help a faction.':'Enter the city to receive live calls. Time stops when the map is open.'))+
        outcome+
        heading('Service status',c.rail?'Electric service':'On foot')+
        (c.rail?row('Platform Seven','Ride north to Hollow Station.',track('rail0'))+row('Hollow Station','Ride south to Platform Seven.',track('rail1')):
          row('Station breaker','Spend 2 supplies below Lantern Yard to restore both stations.',track('rail-power')))+
        row('The Undercroft','Shelter on the west platform at Hollow Station.',track('under-camp'))+
        row('Underground link','Stay below the road on the side galleries through North Gate. The ramps lead back outside.')+
        heading('Field gear',meal>0?'Stew · '+meal+'s':'')+
        row('Lantern · '+(field?.lamp?'Lit':'Off'),'Press L on foot or use this button.',use('lamp',field?.lamp?'Extinguish':'Light lamp'))+
        row('Insulation',goods.filter(q=>c.owned.includes(q.id)).map(q=>q.name).join(' · ')||'Visit Mara and Kit to prepare for whiteouts.');
    }
    if(page==='yard'){
      const v=city?.vendor?.id,here=p&&atYard(p);
      const market=['mara','kit','roe'].sort((a,b)=>Number(b===v)-Number(a===v)).map(id=>{
        const quote=id==='mara'?'“I saved the good wool for the night shift.”':id==='kit'?'“Bring me two coils and I can wake up the whole line.”':'“There’s always enough for one more bowl.”';
        return row(names[id],quote,v===id?'':track(id,'Visit'))+(v===id?goods.filter(q=>q.vendor===v).map(q=>row(q.name,q.text,
          c.owned.includes(q.id)?'<em>Owned</em>':use('buy/'+q.id,price(c,q)+' cr'))).join(''):'');
      }).join('');
      return wallet+title('Lantern Yard',c.residents?residents.slice(0,c.residents).join(', ')+' now live here.':'Answer distress calls to bring residents back. Search drawers and extract with finds to gather building supplies.',
        here?'':track('board','Visit the Yard'))+
        heading('Market',c.politics?.owners[1]==='white'?'White Lanterns · 15% off at Kit’s':'Stand at a stall to trade')+market+
        heading('Rebuild the Yard',c.yard.length+' / '+projects.length)+projects.map(q=>row(q.name,q.text,c.yard.includes(q.id)?'<em>Built</em>':
          here?use('project/'+q.id,q.cost+' supplies'):q.cost+' supplies')).join('');
    }
    if(page==='home'){
      const h=c.home,point=homePoint(h),here=!!p&&atHome(p,h),canClaim=lot?.kind==='home'&&!here;
      const free=here&&h?.decor.includes('bed');
      const options=lot?row(lot.name+' · Floor '+(atFloor(p!)+1),frostVenues[lot.id].role,
        canClaim?use('claim',h?confirm==='claim'?'Confirm move':'Move · 2 supplies':'Claim free'):'')+
        row('Rest and make camp','Warm up and recover 40 health. Your last camp stays protected this trip.',
          field?.rested.includes(lot.id)?'<em>Rested</em>':use('rest',free?'Rest free':'Rest · 1 supply'))+
        row('Backup wiring','Keep the lift and lights working in a blackout.',
          c.grid.includes(lot.id)||c.yard.includes('power')?'<em>Connected</em>':use('fuse','1 supply')):'';
      return wallet+(point?title(point.name+' · Floor '+(h!.floor+1),h!.decor.includes('stove')?'Heated and protected.':'Install the tile stove to make your room a permanent shelter.',here?'':track('apartment','Go home')):
        title('A key of your own','Enter any residential floor, then choose Claim free. Return here to furnish your rooms. You can move later for 2 supplies.',canClaim?'':track('orchard','Visit Orchard House')))+
        options+(field?.camp?row('Temporary shelter',frostVenues[field.camp.id].name+' · Floor '+(field.camp.floor+1),track('camp')):'')+
        (h?heading('Furnishings',h.decor.length+' / '+furnishings.length)+furnishings.map(d=>row(d.name,d.text,
          h.decor.includes(d.id)?'<em>Placed</em>':here?use('furnish/'+d.id,d.cost+' supplies'):d.cost+' supplies')).join(''):'')+
        (h?.decor.includes('gallery')?title('On display',[...new Set(c.found.map(keepsake))].join(' · ')||'Search drawers to find objects to display.'):'')+
        (!lot&&chart?row('Find a new address','Enter a building to rest or install backup power. The house symbol marks apartments.'):'');
    }
    if(page==='cases'){
      const next=cases[c.cases];
      const seal=!c.found.includes('fm-parcel')?'fm-parcel':!c.found.includes('fm-trust')?'fm-trust':'';
      return heading('The missing class',c.cases+' / '+cases.length)+
        (next?title(next.name,next.clue+' '+(next.id==='aurora-vault'?'':'Look for a drawer on the ground floor.'),track(next.id==='aurora-vault'?next.id:'file-'+next.id,'Follow clue')):
          title('The class is safe','The transmitter is back on the air. You received 150 credits and eight supplies.'))+
        cases.slice(0,c.cases).reverse().map(o=>row(o.name,o.note)).join('')+
        heading('The night convoy',c.manifest?'Solved':'Frozen Mile')+
        (c.manifest?row('The last manifest','The night convoy carried no gold. Its cargo was a mobile kitchen for Lantern Yard.'):
          row('Two shipping seals',seal?'Search the drawers at Mile Freight and Gilt Trust.':'The manifest is waiting below the shopping arcade.',track(seal?'file-'+seal:'mile-garage'))) +
        heading('Drawer finds',c.found.length+' / '+frostBuildings.length)+
        (c.found.length?c.found.slice().reverse().map(id=>row(keepsake(id),frostVenues[id].name+' · '+frostVenues[id].story)).join(''):
          '<p>Look past the contract cache. Each building has a searchable ground-floor drawer. The first visit gives two supplies and a collectible.</p>');
    }
    const pol=city?.director.politics??frostPolitics(c.politics),job=favors.find(o=>o.id===field?.favor);
    return (job?title(job.name,field?.delivered?'Delivered · You earned 25 credits and two extra supplies.':job.text+' Search the ground-floor drawer.',field?.delivered?'':track('file-'+job.site)):
      title('Neighborhood jobs','One job per trip. Visit the marked drawer for 25 credits, supplies and standing. Taking sides can cost you support elsewhere.')+
      availableFavors(c,l.run?l.state.runs:l.state.runs+1).map(o=>row(o.name,crew(o.id).name+' · '+o.text,use('favor/'+o.id,'Accept'))).join(''))+
      heading('District control','Standing')+frostFactions.map((q,i)=>{
        const owner=crew(pol.owners[i]);
        return row('<span style="color:'+q.color+'">●</span> '+q.name,['Lantern Yard','Glass Market','West Barricades','North Gate','Bellflower','East Barricades'][i]+' · '+owner.name,
          '<b>'+(pol.standings[q.id]>0?'+':'')+pol.standings[q.id]+'</b>');
      }).join('')+'<p>Influence changes patrols and local aid. At 12 standing, allies can help you in territory they hold. Hostile crews stop offering jobs.</p>';
  }
  return nav+'<div class="ffChapter">'+content()+'</div>';
}
