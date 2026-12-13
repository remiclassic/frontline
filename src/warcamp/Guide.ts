import { ICON, EMBLEM } from '../ui/Icons';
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
export function button(id:string,title:string,subtitle='',icon?:keyof typeof ICON, main=false) {
  return `<button data-camp="${id}" class="${main?'gold':''}">${icon?ICON[icon]:''}<span>${title}${subtitle?`<small>${subtitle}</small>`:''}</span></button>`;
}
export const grid = (...items:string[])=>`<div class="wc-grid">${items.join('')}</div>`;
export function hud(touch:boolean) {
  return `<div id="wc-hud">
    <div class="wc-brand">${EMBLEM}<div><div class="wc-kicker">Golden Crown</div><strong>The Warcamp</strong></div></div>
    <div class="wc-account"><button data-camp="hearth" id="wc-home">My company</button><button data-camp="social" id="wc-online">Camp residents</button><button data-camp="modal:settings" aria-label="Settings">${ICON.settings}</button></div>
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
        <button data-camp="hunts:contracts" id="wc-hunts">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 10c-3.1 0-9.3 6.5-8.2 9.4.9 2.5 3.3 2.3 5.3 1.6 2.1-.7 3.7-.7 5.8 0 2 .7 4.4.9 5.3-1.6C21.3 16.5 15.1 10 12 10Z"/>
            <ellipse cx="8.3" cy="5.3" rx="2.4" ry="3.6"/><ellipse cx="15.7" cy="5.3" rx="2.4" ry="3.6"/>
            <ellipse cx="3.2" cy="10.6" rx="2.1" ry="3" transform="rotate(-24 3.2 10.6)"/>
            <ellipse cx="20.8" cy="10.6" rx="2.1" ry="3" transform="rotate(24 20.8 10.6)"/>
          </svg>Beast Hunts
        </button>
        <button data-camp="modal:frontier" id="wc-frontier">${ICON.scenario}Wild Frontiers</button>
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
export function orders(g:Game) {
  const battle=g.recommended();
  return `<p>Solo battles with AI · Custom battle · ${MODES[g.battle.mode].name}</p>`+grid(
    button('play','Quick Play',`${MAPS[battle.map].name} · ${MODES[battle.mode].name} · ${battle.teamSize} v ${battle.teamSize}`,'play',true),
    button('modal:iron','Iron Colossus','Escort or defend · Titan’s Reach','battle'),
    button('mode:skyfall','Skyfall','4 v 4 airship drop · Ravenspike','battle'),
    button('modal:realm','Grand Campaign','Territories & objectives','campaign'),
    button('modal:frontier','Wild Frontiers','Resource Wars · Extract cargo','scenario'),
    button('hunts:contracts','Beast Hunts','PvE · Hunting contracts','training'),
    button('hearth','My company','Roster & personal missions','record'),
    button('mode:conquest','Conquest','Ironwood Valley','scenario'),
    button('mode:siege','Castle Siege','Kingsfall Citadel','campaign'),
    button('modal:battle','Custom battle','All modes, maps & rules','battle'),
    button('modal:browse','Browse','Search & favourites','catalog'),
    button('modal:ops','Campaigns','Missions & operations','record'),
    button('modal:scen','Scenarios','Play or share missions','scenario'),
    button('modal:training','Training','Guided drills','training'),
    button('editor','Map editor','Build a battlefield','editor'),
    button('social','Camp residents','Find someone','catalog'),
    button('modal:lists','Playlists','Battle rotations','howto'));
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
    <svg viewBox="-55 -37 110 74" style="width:${100/scale}%">
    <g stroke="#b49359" stroke-width=".45" fill="#36423b">
      <path d="M-28 -30H-17V-36H17V-30H28V-3H32V5H28V29H-28V5H-32V-3H-28Z"/>
      <path d="M-51 -34H-33V-5H-51ZM36 -33H53V22H36Z" stroke-dasharray="1"/>
      <circle cx="-8" cy="2" r="5"/>
    </g><path d="M0 37V-27M-50 1H29L44-8M-43 1V-25M-19 9H18M-21-6H20M-17 19H17M-14-20L0-9L14-20" fill="none" stroke="#96805f" stroke-width="2"/>
    <path d="M-10-35H10V-27H-10ZM-25-12H-19V-2H-25ZM-25 5H-19V13H-25ZM19-12H25V-2H19ZM19 5H25V13H19ZM18-18H26V-12H18Z" stroke="#dfbd7a" stroke-width=".3" fill="#895237"/>
    <path d="M-4-19H4V-9H-4Z" fill="#aa4235" stroke="#e9bb70" stroke-width=".4"/>
    </svg>
    <b>N ↑</b>
    ${PLACES.map((p,i)=>`<button data-camp="pin:${p.id}" aria-label="${p.name}" title="${p.name}" class="${p===selected?'sel':''}" style="${pin(p.x,p.z)}">${i+1}</button>`).join('')}
    <i style="${pin(x,z)};transform:translate(-50%,-50%) rotate(${-yaw}rad)">▲</i>
    </div>
    <div class="wc-index">${PLACES.map((p,i)=>`<button class="${p===selected?'sel':''}" data-camp="pin:${p.id}">${i+1} · ${p.name}</button>`).join('')}</div></div>
    <p>▲ You · ${selected.name} · ${Math.round(distance({x,z},selected))} m</p>
    ${grid(button('track:'+selected.id,'Track destination','','scenario'),button('go:'+selected.id,'Fast travel','','play',true))}`;
}
