import type { Game } from '../Game';
import { CLASSES, CLASS_IDS, type ClassId } from '../config';
import { Frostfall, FROST_CAPACITY, FROST_CONTRACTS, FROST_MISSIONS, type FrostItem, type FrostPos } from '../core/Frostfall';
import {frostRescues,rescueFor,type FrostRescue} from '../sim/FrostRescue';
import {rescuePoint} from '../sim/FrostRoute';
import {arrivalLetter,rescueBrief,rescueOffer,passengerList} from './FrostRescueBook';
import { frostBridges, frostWalks, frostBuildings, frostEntries, frostExits, frostSites } from '../world/Frostfall';
import { flatDistance, hollowSide, frostRoutes, frostTarget, frostWeather, levelName, points, type FrostPoint } from '../sim/FrostRoute';
import { keyName } from '../core/Bindings';
import { savedKit } from '../core/Kits';
import { RARITIES } from '../loot/Catalog';
import { classPortrait, fillPortraits } from './Portraits';
import { escapeText as esc } from './LockerCommon';
import './frostfall.css';
import {cityBook,isBookPage,readCityAction} from './FrostCityBook';
import {mass} from '../core/FrostLife';
import {frostFactions} from '../sim/FrostCity';
import type {BookPage} from '../FrostExploration';
import {frostVenues} from '../world/FrostfallAddresses';
import {frostContacts} from '../sim/FrostCrowd';
import {NIGHT_PAY} from '../core/Frostfall';
import {afterDark,frostHour,watchTime} from '../sim/FrostTime';

const mission=(id:string)=>FROST_CONTRACTS.find(m=>m.id===id)??FROST_MISSIONS[0];
const total=(items:FrostItem[])=>items.reduce((n,i)=>n+i.value,0);
const duration=(seconds:number)=>Math.floor(seconds/60)+'m '+Math.floor(seconds%60)+'s';
const northMission=(id:string)=>rescueFor(id)?.district==='hollow'||!!mission(id).sites[0]?.startsWith('hs-');
const westMission=(id:string)=>rescueFor(id)?.district==='mile'||!!mission(id).sites[0]?.startsWith('fm-');
const initialPin=(id:string)=>mission(id).sites[0]??id;
const allGoal=(l:Frostfall,id:string|undefined,north:boolean,rail:boolean)=>
  points(l.state).find(p=>p.id===(id??l.target())&&hollowSide(p)===north&&(p.y<6)===rail)?.id;
const toggle=(id:string,label:string,v:string,on:boolean)=>
  `<button data-act="frost-${id}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
const inventory=(items:FrostItem[],discard='')=>items.length?items.map(i=>{
  const r=RARITIES[i.rarity];
  return `<li style="--rarity:${r.color}"><span><b>${r.icon} ${esc(i.name)}</b><small>${r.name} · ${i.gear?'Gear':'Materials'} · ${i.value} · ${mass(i)} kg</small></span>
    ${discard?`<button data-act="frost-discard" data-v="${i.id}">${discard===i.id?'Confirm loss':'Drop'}</button>`:''}</li>`;
}).join(''):'<li>Empty</li>';
const captions:Record<string,string>={yard:'Protected · Heal, resupply and send your best find home once.',
  ramp0:'South access · Follow the sloping tracks down.',ramp1:'North access · Galleries connect the stations under North Gate.',
  ramp2:'Market access · Follow the side galleries south for the Service Line.',ramp3:'Bell access · North end of the Hollow line.',
  rail0:'South platform · Ride to Hollow Station.',rail1:'North platform · Ride to Platform Seven.',
  'rail-power':'Station breaker · Restore service with two supplies.','under-camp':'Underground shelter · Warm up and restock.',
  ramp4:'Garage ramp · Follow the driveway below the Mile.',
  'mile-garage':'Below the shopping arcade · Search the garage for the final manifest.',
  'aurora-vault':'Basement · Enter via the Aurora Institute freight lift or the west gallery.'};
const symbols:Record<string,string>={clinic:'✚',home:'⌂',shop:'▤',depot:'▥',relay:'ϟ',lab:'⬡',metro:'◇'};
const crest=`<svg class="ffCrest" viewBox="0 0 60 68" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
<path d="M30 2 56 15v35L30 66 4 50V15Z"/><path d="M30 9v49M12 23l36 22m-36 0 36-22M22 15l8 8 8-8M22 52l8-8 8 8M12 32l8-4-1-9m22 0-1 9 8 4M12 36l8 4-1 9m22 0-1-9 8-4"/>
<path d="m30 24 8 10-8 10-8-10Z" fill="#ecae62"/></svg>`;

/** The same chart is used for picking a contract and navigating on foot.
 * Route buttons are normal focusable controls, including on a gamepad. */
export class FrostfallPanel {
  private ledger!:Frostfall;
  private box!:HTMLElement;
  private cls:ClassId='medic';
  private objective='watch';
  private squad=true;
  private entry=0;
  private dark=typeof location!=='undefined'&&new URLSearchParams(location.search).has('nightwatch');
  private request=typeof location==='undefined'?null:new URLSearchParams(location.search).get('rescue');
  private insured=false;
  private underground=false;
  private north=false;
  private west=false;
  private page:BookPage='pack';
  private extra:FrostPoint[]=[];
  private get districtRescue(){
    return frostRescues.find(q=>q.district===(this.west?'mile':this.north?'hollow':'outer'))!;
  }
  private chooseRescue(r:FrostRescue){
    this.objective=this.selected=r.id;
    this.dark=true;
    this.showTarget();
    this.entry=this.west?1:this.north?2:0;
  }
  private chooseStandard(){
    this.objective=this.west?'window':this.north?'bells':'watch';
    this.selected=initialPin(this.objective);
  }
  private showTarget(){
    const p=[...points(this.ledger.state),...this.extra].find(p=>p.id===this.selected);
    this.north=p?hollowSide(p):northMission(this.objective);
    this.west=p?p.x< -184:westMission(this.objective);
    this.underground=!!p&&p.y<6;
  }
  private selected='';
  private confirm='';
  private message='';
  private chart=false;
  open(g:Game,box:HTMLElement,chart:boolean){
    this.ledger=chart?g.frost!.ledger:new Frostfall();
    this.box=box;
    this.chart=chart;
    this.extra=chart?g.frost!.city.tracks:[];
    if(chart&&g.frost!.passenger)this.extra.push(g.frost!.passenger!);
    this.page=chart?g.frost!.city.request??'pack':'pack';
    if(chart)g.frost!.city.request=undefined;
    const {run}=this.ledger;
    this.cls=run?.cls??g.choice.cls;
    this.objective=run?.mission??this.objective;
    this.confirm='';
    this.message=this.ledger.warning;
    const c=run?.checkpoint,s=this.ledger.state;
    if(!run&&(this.request!==null||s.rescued?.includes(this.objective))){
      const available=frostRescues.filter(q=>!s.rescued?.includes(q.id));
      const next=available.find(q=>q.id==='rescue-'+this.request)??available[0];
      if(next)this.chooseRescue(next);
      else this.chooseStandard();
    }
    this.request=null;
    const grounded=g.settings.data.dynWeather&&frostWeather(c?.time??0,s.runs).name==='Whiteout';
    this.selected=chart?g.frost!.target.id:c?frostTarget(points(s),c,c.waypoint,this.ledger.target(),grounded).id:
      this.ledger.target()??initialPin(this.objective);
    if(this.page==='people'&&g.frost?.contact)this.selected=g.frost.contact.id;
    this.showTarget();
    this.render(g,chart?'frost-return':'frost-play');
  }
  key(g:Game,code:string,modal:string){
    const chart=modal==='frostChart',results=g.state==='results'&&!!g.frost&&!modal;
    if(!chart&&!results&&modal!=='frostfall')return false;
    if(code==='Escape'||code==='KeyC'&&g.input.padActive||chart&&code==='KeyM'){
      if(chart)g.resume();
      else if(results)g.quit();
      else g.ui.closeModal();
      return true;
    }
    if(g.input.padActive){
      const container=results?document.getElementById('results')!:this.box;
      const buttons=Array.from(container.querySelectorAll<HTMLButtonElement>('button:enabled')).filter(b=>b.offsetWidth);
      const i=buttons.findIndex(b=>b===document.activeElement);
      if(code==='Space'||code==='KeyE')buttons[i]?.click();
      else if(['KeyW','KeyA','KeyQ','Digit1','KeyD','KeyS','KeyB','Digit2'].includes(code)){
        const step=['KeyW','KeyA','KeyQ','Digit1'].includes(code)?-1:1;
        buttons[(i+step+buttons.length)%buttons.length]?.focus();
      }
    }
    return true;
  }
  act(g:Game,action:string,el:HTMLElement){
    const v=el.dataset.v??'',l=this.ledger;
    if(action==='frost-open'){
      if(g.state==='results')g.quit();
      if(g.state==='menu')g.ui.openModal('frostfall');
      return;
    }
    if(action==='frost-chart'){g.ui.openModal('frostChart');return;}
    if(action==='frost-return'){g.resume();return;}
    if(action==='frost-retry'){g.frost?.finish();g.ui.frostResults();return;}
    if(!el.isConnected||!l)return;
    const previous=this.confirm;
    this.confirm=this.message='';
    switch(action){
      case 'frost-page':
        if(isBookPage(v))this.page=v;
        break;
      case 'frost-post':{
        if(!this.chart||this.page!=='people')return;
        const [verb,id]=v.split('/');
        if(!id||(verb!=='deliver'&&verb!=='collect'))return;
        const res=g.frost!.exchange(id,verb);
        this.message=res.message;
        if(res.ok){
          this.selected=g.frost!.target.id;
          this.showTarget();
        }
        break;
      }
      case 'frost-track':
        if(this.chart){
          this.selected=g.frost!.waypoint=v;
          this.showTarget();
          this.message='Following '+g.frost!.target.name;
        }
        break;
      case 'frost-do':{
        const a=readCityAction(v);
        if(!this.chart||!a)return;
        if(a.kind==='claim'&&l.state.city?.home&&previous!=='claim'){
          this.confirm='claim';
          this.message='Move your home and all furnishings here for 2 supplies?';
          break;
        }
        const result=g.frost!.city.act(a);
        this.message=result.message;
        this.extra=g.frost!.city.tracks;
        if(result.ok&&a.kind==='favor'){
          this.selected=g.frost!.waypoint;
          this.showTarget();
        }
        break;
      }
      case 'frost-play':{
        if(g.state!=='menu')return;
        if(!l.run){
          this.page='pack';
          const result=l.start(this.objective,this.insured,frostEntries[this.entry].name,this.squad,this.cls,this.dark);
          if(!result.ok){this.message=result.message;break;}
        }
        g.startFrostfall(l);
        return;
      }
      case 'frost-abandon':{
        if(!l.run||g.state!=='menu')return;
        if(previous!=='abandon'){this.confirm='abandon';break;}
        const c=l.run.checkpoint;
        const result=l.finish('abandoned',c??frostEntries[0],c??{time:0,kills:0,distance:0});
        this.message=result.message;
        break;
      }
      case 'frost-role':this.cls=CLASS_IDS[(CLASS_IDS.indexOf(this.cls)+1)%CLASS_IDS.length];break;
      case 'frost-team':this.squad=v==='team';break;
      case 'frost-insure':this.insured=!this.insured;break;
      case 'frost-entry':this.entry=Number(v);break;
      case 'frost-shift':
        if(!l.run){
          this.dark=v==='night';
          if(!this.dark&&rescueFor(this.objective))this.chooseStandard();
        }
        break;
      case 'frost-district':{
        this.north=v==='north';
        this.west=v==='west';
        if(!l.run){
          this.page='pack';
          const q=this.districtRescue;
          if(rescueFor(this.objective)&&!l.state.rescued?.includes(q.id))this.chooseRescue(q);
          else this.chooseStandard();
          this.entry=this.west?1:this.north?2:0;
          this.showTarget();
        }else{
          const goal=g.frost?.target.id??l.target();
          const p=[...points(l.state),...this.extra].find(p=>p.id===goal);
          this.selected=p&&hollowSide(p)===this.north&&(p.x< -184)===this.west?p.id:this.west?'fm-outfit':this.north?'exit3':'yard';
          this.showTarget();
        }
        break;
      }
      case 'frost-passenger':
      case 'frost-mission':{
        if(l.run||l.state.rescued?.includes(v))break;
        const q=rescueFor(v);
        if(q){
          this.chooseRescue(q);
          this.message=q.person+' · '+q.role+' · Ground floor · '+q.building;
        }else{
          this.objective=v;
          this.selected=initialPin(v);
          this.showTarget();
        }
        break;
      }
      case 'frost-layer':{
        this.underground=v==='rail';
        if(this.west){this.selected=this.underground?'mile-garage':'fm-outfit';break;}
        const fallback=this.north?(this.underground?'hs-platform':'exit3'):(this.underground?'exit2':'yard');
        this.selected=allGoal(this.ledger,g.frost?.target.id,this.north,this.underground)??fallback;
        break;
      }
      case 'frost-recover':
        if(!l.state.death)break;
        this.selected='death';
        this.showTarget();
        if(this.chart)g.frost!.waypoint='death';
        break;
      case 'frost-pin':
        // The selected story and the building's cache share a tile.
        // Press the star again to select the usual cache on that tile.
        this.selected=v===this.selected&&v.startsWith('qs-')?
          frostSites.find(s=>flatDistance(s,this.extra.find(t=>t.id===v)!)<6)?.id??v:v;
        if(this.chart)g.frost!.waypoint=this.selected;
        break;
      case 'frost-goal':
        if(this.chart)g.frost!.waypoint='';
        this.selected=g.frost!.target.id;
        this.showTarget();
        break;
      case 'frost-discard':
        if(previous===v)this.message=l.discard(v).message;
        else this.confirm=v;
        break;
    }
    this.render(g,action==='frost-passenger'?'frost-mission':action,v);
  }
  private map(g:Game){
    const {ledger:l,underground:rail,north}=this,run=l.run,all=points(l.state);
    const extra=this.extra.find(q=>q.id===this.selected);
    const rescue=run?.stage?undefined:rescueFor(this.objective);
    if(rescue&&!run)all.push(rescuePoint(rescue));
    const active=this.chart?g.frost?.city.director.active:undefined;
    if(extra)all.push(extra);
    if(active&&active.id!==this.selected)all.push(active);
    if(active?.alternative&&active.alternative.id!==this.selected)all.push(active.alternative);
    const selected=all.find(p=>p.id===this.selected)??all[0];
    const pos=this.chart?g.match!.player.pos:run?.checkpoint??frostEntries.find(e=>e.name===run?.entry)??frostEntries[this.entry];
    const top=north?-282:-131,west=this.west,left=west?-327:-173;
    const coord=(p:FrostPos)=>'left:'+((p.x-left)/3.46)+'%;top:'+((p.z-top)/2.74)+'%';
    const exits=frostExits.map((_,i)=>'exit'+i);
    const pin=(p:FrostPoint)=>{
      const id=p.id,exit=exits.includes(id),ramp=id.startsWith('ramp'),death=id==='death',yard=id==='yard';
      if(west?p.x> -184&&id!=='exit1':p.x< -184)return '';
      if(rescue?.lot===id&&this.selected!==id&&!rail)return '';
      if(extra?.id.startsWith('qs-')&&p!==extra&&frostSites.some(s=>s.id===id)&&flatDistance(p,extra)<6)return '';
      if(hollowSide(p)!==north||!ramp&&!death&&rail!==(p.y<6))return '';
      const site=frostSites.find(s=>s.id===id);
      const searched=run?.opened.includes(id);
      const goal=rescue?.id===id||mission(this.objective).sites.includes(id)&&!searched;
      const type=death?'lost':exit?'exit':yard||id==='hs-refuge'&&!goal?'protected':ramp?'ramp':goal?'goal':searched?'empty':'cache';
      const symbol=id==='passenger'?'●':id.startsWith('qs-')?'✦':exit?'➜':yard?'✚':death?'!':ramp?(rail?'↑':'↓'):goal?'◆':searched?'✓':site?symbols[site.kind]:
        id==='rail-power'?'ϟ':id==='under-camp'?'✚':id==='rail0'||id==='rail1'?'⇆':id===active?.id||id===active?.alternative?.id?'!':id==='apartment'?'⌂':frostContacts.some(c=>c.id===id)?'✉':'◆';
      // The Flood Control and Service Line targets would overlap at phone sizes.
      const label=id==='substation'?{...p,x:-43}:id==='rail-power'||id==='under-camp'?{...p,x:-56}:
        id==='rail0'||id==='rail1'?{...p,x:60,z:p.z-10}:p;
      return `<button data-act="frost-pin" data-v="${id}" title="${p.name} · ${levelName(p)}" aria-label="${p.name} · ${levelName(p)}" aria-pressed="${this.selected===id}" class="${type}" style="${coord(label)}">${symbol}</button>`;
    };
    const from=north?-250:-100,to=north?-100:100;
    const draw=`<svg viewBox="${left} ${top} 346 274" aria-hidden="true">
      <defs><pattern id="ffGrid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 10V0H10" stroke="#acc5ce" stroke-opacity=".1" fill="none" stroke-width=".5"/></pattern></defs>
      <rect x="${left}" y="${top}" width="346" height="274" fill="url(#ffGrid)"/>
      ${west?`<path d="M-304-110H-184V110H-304Z" fill="#5c4246" opacity=".52"/>
        <path d="M-200-100V100M-244-100V100M-285-50V50M-244-100H-150M-285-50H-150M-285 0H-150M-285 50H-150M-244 100H-100" fill="none" stroke="#7191a8" stroke-width="4" opacity=".45"/>
        <text x="-292" y="-114" font-size="9" letter-spacing="1.6" fill="#ffcf7a">THE FROZEN MILE</text>
        ${rail?'<path d="M-265 90V18" stroke="#84cbef" stroke-width="6" stroke-dasharray="5 3"/>':''}`:''}
      <g opacity="${rail?.15:1}">
        <path d="M-171 -280H171V-50H-171Z" fill="#8f4846" opacity=".27"/>
        <path d="M-171 50H171V142H-171Z" fill="#366b68" opacity=".3"/>
        <path d="${Array.from({length:(to-from)/50+1},(_,i)=>'M-150 '+(from+50*i)+'H150').join('')}${[-150,-100,-50,0,50,100,150].map(x=>'M'+x+' '+from+'V'+to).join('')}" fill="none" stroke-width="4" stroke="#587482" opacity=".46"/>
        ${frostBridges.map(b=>`<rect x="${b.x-b.w/2}" y="${b.z-b.d/2}" width="${b.w}" height="${b.d}" fill="#91bbcb"/>`).join('')}
        ${frostWalks.map(b=>`<path d="M${b.x} ${b.z-b.d/2}v${b.d}" stroke="#e7ba73" stroke-width="4" stroke-dasharray="4 2"/>`).join('')}
        ${frostBuildings.map(b=>`<rect x="${b.x-b.w/2}" y="${b.z-b.d/2}" width="${b.w}" height="${b.d}" fill="${b.id==='hs-refuge'?'#1e665c':hollowSide(b)?'#504353':'#2d4a5b'}" opacity="${hollowSide(b)===north?1:.25}" stroke="#718891" rx="1"/>`).join('')}
        <circle cx="${north?-75:0}" cy="${north?-175:115}" r="22" fill="#42f5b8" fill-opacity=".15" stroke="#83dfc3" stroke-dasharray="3 2"/>
      </g>
      ${this.page==='crews'&&!rail?frostFactions.map((q,i)=>{
        const owner=l.state.city?.politics?.owners[i];
        const color=frostFactions.find(t=>t.id===owner)?.color??q.color;
        return `<circle cx="${q.x}" cy="${q.z}" r="${q.r}" fill="${color}" fill-opacity=".11" stroke="${color}" stroke-dasharray="5 3"/>`;
      }).join(''):''}
      ${west?'':'<path d="M0-85V85M0-105V-235M8-55V-135M-8-55V-135" stroke="#84cbef" stroke-width="'+(rail?6:2)+'" opacity=".5" stroke-dasharray="4 2"/>'}
      ${rail&&!west?'<path d="M-56 12H0L60 2M-56-165H0L60-175M-8-67H-27V-75" stroke="#84cbef" stroke-dasharray="3 2" fill="none"/>':''}
      ${rail&&!north&&!west?'<path d="M0-47H-43" stroke="#a4d1e5" stroke-dasharray="2 2"/><text fill="#d5eaff" x="18" y="25" font-size="9">PLATFORM SEVEN</text>':''}
      <g fill="#cadde4" font-size="8" letter-spacing="1.2" text-anchor="middle">
        ${west?`<text x="-100" y="-116">${rail?'':'NORTH BEACON'}</text>
         <text x="-100" y="124">${rail?'':'WEST CHECKPOINT'}</text>
         <text x="-110" y="12" fill="#ffc778">${rail?'':'OUTER BARRICADES →'}</text>
         ${rail?'<text x="-265" y="111">GARAGE RAMP</text><text x="-265" y="7">ARGENT GARAGE</text>':''}`:
        north?`<text x="100" y="-265">${rail?'':'LAST BELL'}</text>
         <text x="0" y="-255">${rail?'BELL RAMP':''}</text>
         <text x="0" y="-78">NORTH GATE</text>
         <text x="0" y="-37" fill="#ffc778">↓ OUTER BARRICADES</text>
         ${rail?'<text x="67" y="-150">HOLLOW STATION</text><text x="65" y="-199">ASHWATER PUMP</text>':'<text x="-75" y="-146" fill="#91f6d7">BELLFLOWER</text>'}`:
        `<text x="-100" y="-116">${rail?'':'NORTH BEACON'}</text>
        <text x="0" y="-114" fill="#ffc778">↑ HOLLOW STREETS</text>
        <text x="101" y="123">${rail?'':'EAST CONVOY'}</text>
        <text x="${rail?0:-100}" y="124">${rail?'SOUTH RAMP':'WEST CHECKPOINT'}</text>
        <text x="${rail?58:0}" y="${rail?-32:139}">${rail?'SERVICE LINE':'LANTERN YARD'}</text>`}
        <text x="${left+331}" y="${top+16}">N</text>
      </g>
      <path d="M157 ${top+19}l-4 11 4-2 4 2Z" fill="#d8eefa"/>
      <path d="M${pos.x} ${pos.z}L${selected.x} ${selected.z}" fill="none" stroke="#ffcf7a" stroke-width="1.5" stroke-dasharray="2.5 3"/>
    </svg>`;
    const e=exits.indexOf(selected.id),site=frostSites.find(s=>s.id===selected.id);
    const detail=rescue&&selected.id===rescue.id?'Ground floor · '+rescue.clue:
      selected.id==='passenger'?'Slow down and wait for your passenger.':
      e>=0?(g.frost?.city.director.closed(e)??frostRoutes[e].delay+'s · '+frostRoutes[e].detail):
      selected.id.startsWith('qs-')?'Inside · Select the star again for the supply case':selected.id==='death'?this.recovery():captions[selected.id]??(run?.opened.includes(selected.id)?'Already searched':
      site?['','Low risk','Contested','High risk'][site.tier]+' · '+levelName(selected)+' · '+(frostVenues[site.id]?.role??site.kind):
      selected.id===active?.id?active.detail:selected.id===active?.alternative?.id?active.alternative.action:
        frostContacts.find(c=>c.id===selected.id)?.role??levelName(selected)+' · Follow the compass');
    return `<section class="ffMap"><div class="ffRow ffDistrict">
      <nav>${toggle('district','Outer Barricades','south',!north&&!west)}${toggle('district','Hollow Streets','north',north)}${toggle('district','Frozen Mile','west',west)}</nav>
      ${toggle('layer',rail?'↑ Streets':'↓ Transit',rail?'street':'rail',rail)}</div>
      <div class="ffAtlas">${draw}${all.map(pin).join('')}<i style="${coord(pos)}" title="Your position"></i></div>
      <div class="ffLegend"><span>◆ Contract</span><span>➜ Exit</span><span>↓ Ramp</span><span>● You</span></div>
      <div class="ffSelection"><b>${selected.name} · ${Math.round(flatDistance(pos,selected))} m</b><p>${selected.id==='hs-refuge'?'Protected · Heal and restock · ':''}${detail}</p></div>
    </section>`;
  }
  private recovery(){
    const d=this.ledger.state.death;
    if(!d)return '';
    return 'Lost pack · '+(d.x< -184?'Frozen Mile':hollowSide(d)?'Hollow Streets':'Outer Barricades')+' · '+levelName(d)+' · '+d.items.length+' left · '+Math.ceil((d.expires-Date.now())/60000)+' min before expiry. Ashborn can take items.';
  }
  private render(g:Game,focus:string,value?:string){
    const {ledger:l,box,chart}=this,r=l.run;
    const use=g.touch?'USE':g.input.padActive?'Y':keyName(g.settings.data.binds.KeyE??'KeyE');
    const map=g.touch?'MAP':g.input.padActive?'View':keyName(g.settings.data.binds.KeyM??'KeyM');
    const notes=l.state.records;
    const h=chart?g.gr.hour:r?frostHour(r,g.settings.data.dayCycle):this.dark?23:8;
    const night=afterDark(h);
    const rescue=rescueFor(this.objective),local=this.districtRescue;
    const survived=chart?g.match?.frostfall?.night.survived:r?.checkpoint?.resume?.hunt?.survived;
    const watch=r&&(night||survived?.length)?
      `<div class="ffWatch"><strong>${watchTime(h)} · ${night?'Night watch':'Daybreak'}</strong><b>+${(survived?.length??0)*NIGHT_PAY} cr on extraction</b>
      <p>${night?'Roaming packs are out. Find shelter to end a pursuit, or escape in the open to earn '+NIGHT_PAY+' credits once per district.':'Return through a green exit to collect your night pay.'}</p></div>`:'';
    const controls=r?`<div class="ffRow"><strong>${mission(r.mission).name}</strong>${chart?'<button data-act="frost-goal">'+(l.target()?'Track contract':'Find exit')+'</button>':''}</div>
      ${rescue?rescueBrief(rescue,!!r.stage,chart?g.frost?.escort:undefined):'<p>'+l.objective()+'</p>'}${watch}
      ${chart?`<p>${g.frost!.climate.name} · ${Math.floor(g.frost!.exposure)}% cold · Select a marker to guide your compass.</p>`:
        `<p>Suspended at ${duration(r.checkpoint?.time??0)} · ${CLASSES[this.cls].name} · ${r.squad?'Escort':'Solo'}</p>`}
      <div class="ffRow"><strong>Unsecured · ${r.bag.length}/${FROST_CAPACITY}</strong><b>${total(r.bag)} value</b></div>
      <ul>${inventory(r.bag,chart?this.confirm||'ask':'')}</ul>
      <p>${r.secured.length?'Courier secured '+esc(r.secured[0].name):'The Yard courier can secure one find.'} ${r.insured?'Insurance protects your best remaining find on death.':'No insurance.'}</p>
      ${chart?'':`<button class="ffRisk" data-act="frost-abandon">${this.confirm==='abandon'?'Confirm · Lose unsecured items permanently':'Abandon expedition'}</button>`}`:
      `<div class="ffRow"><strong>Free Survivors</strong><span>${l.state.rep} reputation · ${l.credits} credits</span></div>
      <div class="ffWatch${this.dark?' dark':''}">
        <nav aria-label="Departure time">${toggle('shift','Morning · 08:00','day',!this.dark)}${toggle('shift','☾ Nightfall · 23:00','night',this.dark)}</nav>
        <p>${this.dark?'Roaming enemies and ambushes. Survive a pursuit outside shelter for +'+NIGHT_PAY+' credits per district on extraction.':'The ships left for the New Lands years ago. Open Stories to find the people still hiding here.'}</p>
      </div>
      <div class="ffMissions">${rescueOffer(local,this.objective===local.id,!!l.state.rescued?.includes(local.id))}
        ${passengerList(l.state.rescued)}
        ${FROST_MISSIONS.filter(m=>northMission(m.id)===this.north&&westMission(m.id)===this.west).map(m=>toggle('mission',
        '<span><b>'+m.name+'</b><small>'+m.description+'</small></span><em>+'+m.credits+' cr</em>',m.id,m.id===this.objective)).join('')}</div>
      <div class="ffRow ffEntry"><strong>Entry</strong><nav>${frostEntries.map((e,i)=>toggle('entry',e.name,''+i,this.entry===i)).join('')}</nav></div>
      <div class="ffRow"><button data-act="frost-role" aria-label="Cycle class" class="ffRole">${classPortrait(this.cls)}<span>${CLASSES[this.cls].name} ↻<small>${esc(savedKit(this.cls).title)}</small></span></button>
        <nav>${toggle('team','Solo','solo',!this.squad)}${toggle('team','AI escort','team',this.squad)}</nav></div>
      ${toggle('insure','<span>Insure your best find · '+l.premium+' cr</span><b>'+(this.insured?'On':'Off')+'</b>','',this.insured)}
      <p>Death leaves unsecured items in a pack for up to 30 minutes. Your Warcamp gear stays safe.</p>`;
    const scroll=focus==='frost-district'||focus==='frost-page'||focus==='frost-mission'&&rescue?0:box.querySelector('.ffOrders')?.scrollTop??0;
    box.innerHTML=`<article class="ffBook">
      <header>${crest}<div><small>FRONTLINE &nbsp; / &nbsp; THE FORGOTTEN CITY</small><h2>Frostfall</h2></div>
        <button data-act="${chart?'frost-return':'close'}" aria-label="Close">×</button></header>
      <div class="ffBody">${this.map(g)}<section class="ffOrders">${cityBook(g,l,this.page,chart,this.confirm,
        (r&&l.state.death?'<button class="ffRisk" data-act="frost-recover">'+(chart?'Track lost pack':'Locate lost pack')+'</button>':'')+controls)}
        ${notes.length&&(this.page==='pack'||this.page==='cases')?`<details><summary>Recovered records · ${notes.length}</summary>${notes.map(n=>'<p>'+esc(n)+'</p>').join('')}</details>`:''}
      </section></div>
      <footer><p role="status">${esc(this.message||g.frost?.error||this.recovery()||
        (chart?'Warm up inside. If you hear the ceiling crack, move clear of the falling plaster.':this.west?'From West Checkpoint, head west under the viaduct.':this.north?'Follow the galleries under North Gate. Green markers lead to safety.':
          use+' to search or call extraction · '+map+' for routes and gear · Offline PvE'))}</p>
      <button class="ffGo" data-act="${chart?'frost-return':'frost-play'}">${chart?'Return to city':r?'Resume expedition':rescue?'Rescue '+rescue.person:'Enter Frostfall'} &nbsp; ➜</button></footer>
    </article>`;
    fillPortraits(box);
    box.querySelector('.ffOrders')!.scrollTop=scroll;
    box.querySelector<HTMLButtonElement>('[data-act="'+focus+'"]'+(value?'[data-v="'+value+'"]':''))?.focus({preventScroll:true});
  }
  results(g:Game,el:HTMLElement){
    const f=g.frost!,r=f.error?undefined:f.ledger.state.report;
    const won=r?.result==='extracted';
    const rescued=r?.completed&&won?rescueFor(r.mission):undefined;
    el.className='screen show ffReport';
    el.innerHTML=`<article class="ffBook"><header>${crest}<div><small>FROSTFALL &nbsp; / &nbsp; EXPEDITION REPORT</small>
      <h2>${f.error?'Save failed':rescued?rescued.person+' made it home':won?'Extracted':'Lost in the city'}</h2></div></header>
      ${r?`<div class="ffSummary"><strong>${mission(r.mission).name} · ${r.completed?'Complete':'Unfinished'}</strong>
      ${rescued?arrivalLetter(rescued):''}
      <p>${duration(r.time)} in the city · ${Math.round(r.distance)} m travelled · ${r.kills} defeated</p>
      <p>${r.value} secured value · +${r.xp} locker XP · +${r.credits} credits${r.nightPay?' (includes '+r.nightPay+' night pay)':''} · +${r.rep} survivor reputation</p></div>
      <div class="ffBody"><section><strong>Secured · ${r.secured.length}</strong><ul>${inventory(r.secured)}</ul></section>
      <section><strong>Lost · ${r.lost.length}</strong><ul>${inventory(r.lost)}</ul>${!won&&r.lost.length?'<p>'+this.recovery()+'</p>':''}</section></div>`:
      '<p class="ffSummary" role="alert">'+esc(f.error)+' No payout confirmed. Retry before leaving.</p>'}
      <footer><button data-act="quit">${g.returnsToCamp?'Warcamp':'Menu'}</button>
      ${r?'<button data-act="locker">Locker</button><button data-act="frost-open" class="ffGo">Plan next trip ➜</button>':
        '<button data-act="frost-retry" class="ffGo">Retry save</button>'}</footer></article>`;
    el.querySelector<HTMLButtonElement>('.ffGo')?.focus({preventScroll:true});
  }
}
