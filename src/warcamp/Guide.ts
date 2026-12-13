import { ICON, EMBLEM } from '../ui/Icons';
import { warIcon, warIconGradient } from '../ui/WarTableIcons';
import { PLACES, site, type Place } from './Places';
import type { Game } from '../Game';
import { savedKit } from '../core/Kits';
import { CLASS_CHARACTER, characterLabel } from '../render/creatures/Species';
import { type ClassId, CLASSES, MODES } from '../config';
import { MAPS } from '../world/maps';
import { rankOf } from '../core/Career';
import { BEAST_IDS, BEASTS, mastery, type Hunter } from '../core/Hunts';
import { GATHER_SITES } from './GatherSites';

export const hero = (cls:ClassId) => characterLabel(CLASS_CHARACTER[cls]!);

// Keep destinations recognizable from the War Table, the shortcuts and
// dialogue. Actions without a destination keep their original symbol.
const symbols:Record<string,string> = {
  command:'play', play:'quick', quick:'custom', board:'missions', market:'inventory',
  hearth:'company', barracks:'company', social:'company', companion:'shield',
  hall:'trophy', archive:'library', projects:'siege', map:'map', tailor:'customize',
  lodge:'hunts', armory:'play', training:'training', motor:'iron', gate:'hub',
  infirmary:'shield', workshop:'custom', fire:'hub', tavern:'hub', rangebook:'training',
  'modal:custom':'customize', 'modal:frontier':'frontier', 'modal:howto':'campaign',
  'modal:settings':'settings', 'modal:stats':'trophy', 'hunts:bestiary':'campaign',
  'hunts:contracts':'hunts', 'hunts:forge':'shield', 'works:pack':'inventory',
  'works:craft':'custom', 'works:gather':'frontier', 'works:build':'siege',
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
  <div id="wc-hud">
    <div class="wc-brand">${EMBLEM}<div><div class="wc-kicker">Golden Crown</div><strong>The Warcamp</strong></div></div>
    <div class="wc-account"><button data-camp="hearth" id="wc-home">${warIcon('company')}<span id="wc-home-name">My company</span></button><button data-camp="social" id="wc-online">Camp residents</button><button data-camp="modal:settings" aria-label="Settings">${warIcon('settings')}</button></div>
    <button id="wc-way" data-camp="map" hidden></button>
    <div class="wc-foot">
      <button id="wc-me" data-camp="barracks"></button>
      <div class="wc-bar">
        ${button('map','Map',touch?'':'M','scenario')}
        ${button('quick','Quick access',touch?'':'Q','battle')}
        <button data-camp="works:craft" id="wc-craft">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
            <path d="M10 3l11 11-4 4L6 7zM10 11l-8 8 3 3 8-8M4 4l2-2M18 3v5M15.5 5.5h5"/>
          </svg>Crafting
        </button>
        <button data-camp="hunts:contracts" id="wc-hunts">${warIcon('hunts')}Beast Hunts</button>
        <button data-camp="modal:frontier" id="wc-frontier">${warIcon('frontier')}Wild Frontiers</button>
        ${button('command','Deploy',touch?'':'P','play',true)}
      </div>
    </div>
    <button id="wc-use" data-camp="interact" hidden></button>
    <div id="wc-tips"></div><div id="wc-status" role="status"></div>
    ${touch?`<div id="wc-stick" aria-label="Movement stick"><i></i></div><div class="wc-touch">${button('view','View')}${button('action','Use')}${button('dodge','Dodge')}${button('jump','Jump')}</div>`:''}
    <div id="wc-activity" hidden></div>
  </div>
  <div id="wc-shade" hidden data-camp="back"><section id="wc-panel" role="dialog" aria-modal="true" aria-labelledby="wc-title"></section></div>`;
}
export function characterCard(g:Game) {
  const c=g.choice.cls;
  return `<span class="wc-kicker">${rankOf(g.career.data.xp).name} · ${hero(c).role}</span><b>${hero(c).name}</b><small>${savedKit(c).title} kit</small>`;
}
export function quick(g:Game) {
  const battle=g.recommended();
  return grid(
    button('play','Quick Play',MAPS[battle.map].name+' · '+MODES[battle.mode].name,'play',true),
    button('command','War table','Modes & campaigns','campaign'),
    button('modal:frontier','Wild Frontiers','Resource Wars · Extract cargo','scenario'),
    button('lodge','Beast Hunts','Huntsmaster’s Lodge','training'),
    button('works:craft','Crafting','Recipes & professions','custom'),
    button('works:gather','Gathering','Find natural resources','scenario'),
    button('hearth','My company','Recruit & build · J','record'),
    button('map','Camp map','Track or travel','scenario'),
    button('social','Camp residents','Find someone · T','catalog'),
    button('barracks','Characters',hero(g.choice.cls).name,'custom'),
    button('armory','Armory','Loadouts · '+CLASSES[g.choice.cls].name,'battle'),
    button('tailor','Tailor','Customize','custom'),
    button('market','Inventory','Quartermaster','catalog'),
    button('training','Practice','Training grounds','training'),
    button('motor','Vehicles','Motor pool','battle'),
    button('hall','Progression','Service record','record'),
    button('board','Challenges','Mission board','scenario'),
    button('modal:settings','Settings','Accessibility & controls','settings'),
    button('gate','Help','Orientation & manual','howto'),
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
    if(p.id==='lodge'&&x>=p.x&&x<p.x+9.2&&Math.abs(z-p.z)<3.1)return p;
    const d=distance(p,{x,z});
    if(d<range) { best=p;range=d; }
  }
  return best;
}
export function marker(x:number,z:number,yaw:number,p:{x:number,z:number}) {
  const angle=Math.atan2(p.x-x,z-p.z)+yaw;
  return {angle,metres:Math.round(distance({x,z},p))};
}
export function campMap(x:number,z:number,yaw:number,focus:string) {
  const selected = site(focus) ?? site('command');
  // North-up survey, expanded to include hikers outside the courtyard.
  const scale = Math.max(1,(Math.abs(x)+3)/55,(Math.abs(z)+3)/37);
  const pin=(a:number,b:number)=>`left:${50+a*100/(110*scale)}%;top:${50+b*100/(74*scale)}%`;
  return `<div class="wc-sources">${button('works:gather','Gathering sites','Track or travel','scenario')}
    <span>${GATHER_SITES.filter(p=>p.key.endsWith('1')).map(p=>p.name).join(' · ')}</span></div>
    <div class="wc-chart"><div class="wc-paper">
    <svg aria-hidden="true" viewBox="-55 -37 110 74" style="width:${100/scale}%">
    <defs>
      <pattern id="wc-canopy" width="5" height="6" patternUnits="userSpaceOnUse">
        <path d="M1 0l-1 2h.45L0 3h2l-.45-1H2zM3.5 3l-1 2h.45L2.5 6h2l-.45-1h.45z" fill="#88a494" opacity=".33"/>
      </pattern>
      <pattern id="wc-ruling" width="5" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 5V0H5" stroke="#dcc481" stroke-width=".11" opacity=".45" fill="none"/>
      </pattern>
    </defs>
    <rect x="-55" y="-37" width="110" height="74" fill="url(#wc-canopy)"/>
    <g stroke="#c59959" stroke-width=".45" fill="#233038">
      <path d="M-28 -30H-17V-36H17V-30H28V-3H32V5H28V29H-28V5H-32V-3H-28Z"/>
      <path d="M-51 -34H-33V-5H-51ZM36 -33H53V22H36Z" stroke-dasharray="1"/>
      <circle cx="-8" cy="2" r="5"/>
    </g>
    <rect x="-55" y="-37" width="110" height="74" fill="url(#wc-ruling)"/>
    <path d="M0 37V-27M-50 1H29L44-8M-43 1V-25M-19 9H18M-21-6H20M-17 19H17M-14-20L0-9L14-20" fill="none" stroke="#937858" stroke-width="1.65"/>
    <path d="M-10-35H10V-27H-10ZM-25-12H-19V-2H-25ZM-25 5H-19V13H-25ZM19-12H25V-2H19ZM19 5H25V13H19ZM18-18H26V-12H18Z" stroke="#dfbd7a" stroke-width=".3" fill="#895237"/>
    <path d="M-4-19H4V-9H-4Z" fill="#aa4235" stroke="#e9bb70" stroke-width=".4"/>
    </svg>
    <b>N ↑</b>
    ${PLACES.map((p,i)=>`<button data-camp="pin:${p.id}" aria-label="${p.name}" title="${p.name}" class="${p===selected?'sel':''}" style="${pin(p.x,p.z)}">${i+1}</button>`).join('')}
    <i style="${pin(x,z)};transform:translate(-50%,-50%) rotate(${-yaw}rad)">▲</i>
    </div>
    <div class="wc-index">${PLACES.map((p,i)=>`<button class="${p===selected?'sel':''}" aria-pressed="${p===selected}" data-camp="pin:${p.id}"><b>${i+1}</b>${p.name}</button>`).join('')}</div>
    <div class="wc-destination">
      <p>▲ You · <strong>${selected.name}</strong> · ${Math.round(distance({x,z},selected))} m</p>
      ${grid(button('track:'+selected.id,'Track destination','','scenario'),button('go:'+selected.id,'Fast travel','','play',true))}
    </div></div>`;
}
