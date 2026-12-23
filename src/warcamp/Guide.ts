import { ICON, EMBLEM } from '../ui/Icons';
import { warIcon, warIconGradient } from '../ui/WarTableIcons';
import { campRail } from './WarTable';
import { emoteButton } from './EmoteWheel';
import { classPortrait } from '../ui/Portraits';
import { PLACES, site, type Place } from './Places';
import type { Game } from '../Game';
import { savedKit } from '../core/Kits';
import { CLASS_CHARACTER, characterLabel } from '../render/creatures/Species';
import { type ClassId, CLASSES, MODES } from '../config';
import { MAPS } from '../world/maps';
import { rankOf } from '../core/Career';
import { BEAST_IDS, BEASTS, mastery, type Hunter } from '../core/Hunts';
import { GATHER_SITES } from './GatherSites';
import {regional} from '../living/Trails';
import {regionMap} from '../living/RegionMap';
import {CAMP_MAP} from './Settlement';
import { mapPosition, survey } from './CampMap';

export const hero = (cls:ClassId) => characterLabel(CLASS_CHARACTER[cls]!);

// Keep destinations recognizable from the War Table, the shortcuts and
// dialogue. Actions without a destination keep their original symbol.
const symbols:Record<string,string> = {
  homes:'hub', arena:'play', celebrations:'trophy', stitches:'customize',rumour:'campaign',
  command:'play', play:'quick', quick:'custom', board:'missions', market:'inventory', shop:'shop',
  hearth:'company', barracks:'company', social:'company', companion:'shield',
  hall:'trophy', archive:'library', projects:'siege', build:'siege', map:'map', 'world-map':'map', tailor:'customize',
  lodge:'hunts', armory:'play', training:'training', motor:'iron', gate:'hub',
  mechs:'iron', 'modal:mech':'custom', 'modal:mechBattles':'play',
  infirmary:'shield', workshop:'custom', fire:'hub', tavern:'hub', gym:'training', rangebook:'training',
  'modal:custom':'customize', 'modal:frontier':'frontier', 'modal:journal':'campaign',
  'modal:settings':'settings', 'modal:stats':'trophy', 'modal:ops':'missions', 'hunts:bestiary':'campaign',
  'hunts:contracts':'hunts', 'hunts:forge':'shield', 'works:pack':'inventory',
  'works:craft':'custom', 'works:gather':'frontier', 'works:build':'siege',
  bench:'custom', 'bench:smith':'custom','bench:tailor':'customize','bench:wardrobe':'company',
  'track':'map', 'go':'quick', 'story':'campaign', 'recruit':'company',
  'fit:left':'left','fit:right':'right', 'exit':'back',photo:'camera',
};

export function campHeader(id:string,title:string,kicker:string,back:boolean) {
  return `<header>
    <div class="wc-seal">${symbols[id]?warIcon(symbols[id]):EMBLEM}</div>
    <div><div class="wc-kicker">${kicker}</div><h2 id="wc-title">${title}</h2></div>
    <button data-camp="back">${warIcon(back?'back':'close')}${back?'Back':'Close'}</button>
  </header>`;
}

export function button(id:string,title:string,subtitle='',icon?:keyof typeof ICON, main=false) {
  const symbol=symbols[id]??symbols[id.split(':')[0]];
  const mark=symbol?warIcon(symbol,main?'wc-bright':'wc-gold'):icon?ICON[icon]:'';
  return `<button data-camp="${id}" class="${main?'gold':''}">${mark}<span>${title}${subtitle?`<small>${subtitle}</small>`:''}</span></button>`;
}
export const grid = (...items:string[])=>`<div class="wc-grid">${items.join('')}</div>`;
export function hud(touch:boolean) {
  return `<svg aria-hidden="true" width="0" height="0" style="position:absolute">
    ${warIconGradient('wc-gold')}
    <g class="wc-bright">${warIconGradient('wc-bright')}</g>
  </svg>
  <div id="wc-visitors" aria-hidden="true" hidden></div>
  <div id="wc-hud">
    ${touch?'<div class="mc-tools"><button data-camp="world-map" aria-label="World map">'+warIcon("map")+'</button><button data-camp="quick" aria-label="Main menu"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M3 6H21M3 12H21M3 18H21"/></svg></button></div><button class="mc-deploy" data-camp="command">'+warIcon("play")+'Deploy</button>':""}
    <div id="wc-beer" hidden><button data-camp="water"><span></span></button>
      ${Array.from({length:18},(_,i)=>`<i style="left:${(i*41)%100}%;--size:${8+i%6*7}px;animation-delay:-${(i*.71)%4.2}s"></i>`).join('')}</div>
    <div class="wc-brand">${EMBLEM}<div><div class="wc-kicker">Golden Crown</div><strong>The Warcamp</strong></div></div>
    <button id="wc-world" data-camp="world-map" aria-keyshortcuts="Shift+M" title="World map (Shift+M)">${warIcon('map')}World map${touch?'':'<kbd>Shift + M</kbd>'}</button>
    ${touch?'':'<button id="wc-mouse" data-camp="mouse-mode" hidden><span>Mouse look</span><kbd>X</kbd></button>'}
    <div class="wc-account">
      <button data-camp="barracks" class="wc-switch">Characters</button>
      ${emoteButton(!touch)}
      <button data-camp="hearth" id="wc-home">${warIcon('company')}<span id="wc-home-name">My company</span></button>
      <button data-camp="social" id="wc-online">Residents</button>
      <button data-camp="binoculars" aria-label="Raise binoculars" title="Raise binoculars${touch?'':' · Right mouse'}">
        <svg viewBox="0 0 32 24" aria-hidden="true" fill="url(#wc-gold)">
          <path d="M2 13 6 4Q7 2 10 2H13V5H19V2H22Q25 2 26 4L30 13 19 14V10H13V14Z"/>
          <g fill="#141b24" stroke="currentColor" stroke-width="2.6"><circle cx="8" cy="15.5" r="6"/><circle cx="24" cy="15.5" r="6"/></g>
          <path d="M5 16Q5 12 9 12M21 16Q21 12 25 12" fill="none" stroke="currentColor" stroke-width="1.4"/>
        </svg>${touch?'':'<kbd id="wc-binocular-key">F</kbd>'}
      </button>
      <button data-camp="modal:journal" aria-label="Field Journal" title="Field Journal · How to play">${warIcon('campaign')}<span>Journal</span></button>
      <button data-camp="modal:settings" aria-label="Settings">${warIcon('settings')}</button>
    </div>
    <button id="wc-way" data-camp="map" hidden></button>
    <div class="wc-foot">
      <button id="wc-me" data-camp="barracks"></button>
      <div class="wc-bar">
        ${button('map','Map',touch?'':'M','scenario')}
        ${button('quick','Warcamp',touch?'':'Q','battle')}
        <button data-camp="works:craft" id="wc-craft">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
            <path d="M10 3l11 11-4 4L6 7zM10 11l-8 8 3 3 8-8M4 4l2-2M18 3v5M15.5 5.5h5"/>
          </svg>Crafting
        </button>
        <button data-camp="hunts:contracts" id="wc-hunts">${warIcon('hunts')}Beast Hunts</button>
        <button data-camp="modal:frontier" id="wc-frontier">${warIcon('frontier')}Wild Frontiers</button>
        ${button('live','Live',touch?'':'J','battle')}
        ${button('command','War table',touch?'':'P','play',true)}
      </div>
    </div>
    <button id="wc-use" data-camp="interact" hidden></button>
    <div id="wc-tips"></div><div id="wc-status" role="status"></div>
    ${touch?`<div id="wc-stick" aria-label="Movement stick"><i></i></div><div class="wc-touch">${button('view','View')}${button('action','Use')}${button('dodge','Dodge')}${button('jump','Jump')}</div>`:''}
    <div id="wc-activity" hidden></div>
    <div id="wc-glass" hidden>
      <div class="wc-glass-controls">
        <strong id="wc-power" aria-live="polite"></strong>
        <button data-camp="zoom">Zoom${touch?'':'<kbd id="wc-zoom-key">R</kbd>'}</button>
        <button data-camp="binoculars" aria-label="Lower binoculars">Lower${touch?'':'<kbd id="wc-lower-key">F</kbd>'}</button>
      </div>
    </div>
  </div>
  <div id="wc-shade" hidden data-camp="back" role="dialog" aria-modal="true" aria-labelledby="wc-title">
    ${campRail()}
    <section id="wc-panel"></section>
  </div>`;
}
export function characterCard(g:Game) {
  const c=g.choice.cls;
  return `${classPortrait(c,'ci',g.activeCaptain)}<span title="${savedKit(c).title} kit"><span class="wc-kicker">${rankOf(g.career.data.xp).name}${g.touch?'':' · '+hero(c).role}</span>
    <b>${g.activeCaptain?.name??hero(c).name}</b><small>Change main${g.touch?'':' · <kbd id="wc-main-key">B</kbd>'}</small></span>`;
}
export function quick(g:Game) {
  const battle=g.recommended();
  return grid(
    button('play','Quick Play',MAPS[battle.map].name+' · '+MODES[battle.mode].name,'play',true),
    button('modal:story','Story Mode',g.ui.story.label,'campaign',true),
    button('command','War table','Modes & campaigns','campaign'),
    button('arena','Sword Arena','5 v 5 · Fight or take a seat'),
    button('discoveries','Camp discoveries','The Black Arsenal · Magnet fishing · Keepsakes','record'),
    button('modal:journal','Field Journal','How to play, controls & tips','howto'),
    button('homes','The Golden Fox','Player homes & dining'),
    button('tavern','The Copper Acorn','Tavern · Poker, piano & brawls'),
    button('gym','Gilded Gains Gym','Work out with Anaflow'),
    button('mechs','Mech Foundry','Customize & play mech battles'),
    button('stitches','Armour collection','Craft, earn & mix 172 pieces'),
    button('shop','Armour Shop','Spend Laurels on outfits'),
    button('celebrations','Celebrations','Choose your VIP moves'),
    button('modal:frontier','Wild Frontiers','Resource Wars · Extract cargo','scenario'),
    button('lodge','Beast Hunts','Beast gear & lodge trophies','training'),
    button('workshop','Engineers’ Yard','Technology lab & gear workshop'),
    button('bench:smith','Blacksmith','Forge gear & tools'),
    button('bench:tailor','Sewing table','Stitch clothing at the tailor'),
    button('bench:wardrobe','Squad wardrobe','Mix crafted pieces'),
    button('works:craft','Crafting','Recipes & professions','custom'),
    button('works:gather','Gathering','Find natural resources','scenario'),
    button('hearth','My company','Recruit & build · J','record'),
    button('map','Camp map','Track or travel','scenario'),
    button('world-map','World map','Ascendant · Shift + M','scenario'),
    button('social','Camp residents','Find residents & visitors · T','catalog'),
    button('barracks','Change main',g.activeCaptain?'Captain '+g.activeCaptain.name:hero(g.choice.cls).name+' · '+hero(g.choice.cls).species,'custom'),
    emoteButton(),
    button('armory','Armory','Gunsmith & '+CLASSES[g.choice.cls].name+' loadout','battle'),
    button('tailor','Tailor','Armorer & outfits','custom'),
    button('market','Inventory','Quartermaster & field locker','catalog'),
    button('training','Practice','Skill trainer & range','training'),
    button('motor','Vehicles','Motor pool & garage','battle'),
    button('hall','Progression','Faction HQ & service record','record'),
    button('board','Challenges','Mission board','scenario'),
    button('modal:settings','Settings','Accessibility & controls','settings'),
    button('gate','Orientation','Getting around camp','howto'),
    button('modal:about','About & saves','Import or export','about'),
    button('photo','Photo mode','Light, weather & HUD','settings'),
    button('exit','Exit to title','Leave camp','play'));
}
export function lodgePanel(h:Hunter,visiting:boolean){
  const trophies=BEAST_IDS.filter(id=>h.records[id].wins>0).map(id=>BEASTS[id].trophy);
  const record=`${mastery(h.xp).name} · ${h.xp} Hunter Mastery XP`;
  return grid(
    button('hunts:contracts','Hunting contracts',record,'training',true),
    button('modal:frontier','Wild Frontiers','Expeditions, trophies & crafting','scenario'),
    button('hunts:bestiary','Bestiary','Field notes & research','howto'),
    button('hunts:forge','Blacksmith',h.equipped?BEASTS[h.equipped].set+' equipped':'Craft a hunting outfit','custom'),
    button('hearth','My company','Manage companions','record'))+
    '<h3>Trophy gallery · '+trophies.length+' / '+BEAST_IDS.length+'</h3>'+
    '<p>'+(trophies.length?trophies.join(' · '):'Your first successful harvest earns a trophy for the lodge.')+'</p>'+
    (visiting?grid(button('track:armory','Find Burr the smith','Armory','scenario'),button('track:hall','Find Archivist Elm','Hall of Champions','scenario')):
    grid(button('track:lodge','Track lodge','North of the Hall of Champions','scenario'),button('go:lodge','Visit lodge','Fast travel','play')));
}
export function distance(p:{x:number,z:number},q:{x:number,z:number}) { return Math.hypot(p.x-q.x,p.z-q.z); }
export function nearest(x:number,z:number) {
  let best:Place|undefined,range=3.8;
  for (const p of PLACES) {
    // Let players browse at the specimen stands as well as on the porch.
    // The contract board uses the Lodge menu and its existing mastery checks.
    if(p.id==='lodge'&&Math.abs(z-p.z+4.39)<1.38&&Math.abs(x-p.x-.64)<1.13)return p;
    if(p.id==='lodge'&&x>=p.x&&x<p.x+9.2&&Math.abs(z-p.z)<3.1)return p;
    if(p.id==='tavern'&&x>=p.x&&x<p.x+8.9&&Math.abs(z-p.z)<4)return p;
    if(p.id==='mechs'&&x>=32.5&&x<=46.4&&z>=-21&&z<=-16)return p;
    const d=distance(p,{x,z});
    if(d<range) { best=p;range=d; }
  }
  return best;
}
export function marker(x:number,z:number,yaw:number,p:{x:number,z:number}) {
  const angle=Math.atan2(p.x-x,z-p.z)+yaw;
  return {angle,metres:Math.round(distance({x,z},p))};
}
export function campMap(x:number,z:number,yaw:number,focus:string,touch=false) {
  const selected = site(focus) ?? site('command');
  const {terrain,player,offMap} = survey(x,z,yaw,selected);
  const range = (p:Place) => Math.round(distance({x,z},p))+' m';
  const state = (p:Place) => `data-camp="pin:${p.id}" class="${p===selected?'sel':''}" aria-pressed="${p===selected}"`;
  return `${regional()?regionMap(x,z,CAMP_MAP.roads):''}<div class="wc-sources">${button('works:gather','Gathering sites','Track or travel','scenario')}
    ${button('homes','Golden Fox Inn','Homes & dining')}
    ${button('world-map','World map','Ascendant','scenario')}
    <span>${GATHER_SITES.filter(p=>p.key.endsWith('1')).map(p=>p.name).join(' · ')}</span></div>
    <div class="wc-chart"><div class="wc-paper" role="group" aria-label="Warcamp stations">
    ${terrain}
    ${PLACES.map((p,i)=>touch?`<span aria-hidden="true" class="wc-marker ${p===selected?'sel':''}" style="${mapPosition(p.x,p.z)}">${i+1}</span>`:`<button ${state(p)} aria-label="${p.name}" title="${p.name} · ${range(p)}" style="${mapPosition(p.x,p.z)}">${i+1}</button>`).join('')}
    ${player}
    </div>
    <div class="wc-index" role="group" aria-label="Station directory">${PLACES.map((p,i)=>
      `<button ${state(p)}><b>${i+1}</b><span>${p.name}</span><small>${range(p)}</small></button>`).join('')}</div>
    <div class="wc-destination">
      <p role="status"><span>${offMap?'Off map':'You'}</span><strong>${selected.name}</strong><span>${range(selected)}</span></p>
      ${grid(button('track:'+selected.id,'Track destination','','scenario'),button('go:'+selected.id,'Fast travel','','play',true))}
      ${selected.id==='armory'?button('bench:smith','Visit blacksmith'):selected.id==='tailor'?button('bench:tailor','Visit sewing table'):''}
    </div></div>`;
}
