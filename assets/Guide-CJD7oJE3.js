import{t as e}from"./CreatureMovement-CZX7KxAs.js";import{n as t,t as n}from"./Icons-BHj-EtOx.js";import{n as r,t as i}from"./WarTableIcons-BdYEcYAH.js";import{d as a,n as o}from"./config-BuOXMJuO.js";import{n as s,o as c}from"./EmoteWheel-BJ7GIJaU.js";import{r as l}from"./Species-5J1QQrfD.js";import{i as u}from"./maps-DasKeCRK.js";import{i as d,r as f,t as p}from"./Places-BDfsZcgQ.js";import{Gt as m,Kt as h,Xt as g,Zt as _,d as v,en as y,n as b,t as x,u as ee}from"./Hunts-DB8u_hCH.js";import{t as te}from"./HollowMark-BswF20UZ.js";import{gt as ne}from"./Hearth-Bg7TAxTI.js";import{f as S}from"./Career-CFK-nVXz.js";import{t as C}from"./GatherSites-DspIvNta.js";import{a as w,i as re,n as T,t as E}from"./Trails-Qbrw4efa.js";import{t as D}from"./Settlement-BhvjvNpB.js";var O=e=>`<path d="${e}"/><path transform="translate(100 0) scale(-1 1)" d="${e}"/>`,k={wildwood:O(`M49 71L38 58 24 49 15 31 17 17 22 32 31 38 28 22 34 9 35 28 40 37 45 22 46 32 41 46 35 42 25 39 31 46 44 53Z M43 72Q23 70 16 52Q36 54 43 72M47 78Q31 86 21 70Z`)+`<path d="M50 14L56 32 50 41 44 32Z"/>`,dawn:O(`M41 57L31 44 6 29 13 45 30 51 10 48 18 59 35 60 18 62 28 70 44 65 29 75 38 78 48 68Z M48 35L39 18 40 37 25 26 34 45Z`)+`<path d="M50 4L56 29 50 35 44 29Z M50 69L57 79 50 90 43 79Z"/><circle cx="50" cy="51" r="15"/>`,eclipse:O(`M48 80Q7 72 19 29Q21 21 31 14Q10 56 48 69Z M36 81L14 71 22 70 8 54 15 55 6 35Q9 64 36 81Z`)+`<path d="M50 7L55 31 72 37 55 43 50 61 45 43 28 37 45 31Z M50 79L55 85 50 92 45 85Z"/>`};function A(e){let t=e===`eclipse`?38:e===`wildwood`?56:51;return`<svg class="royal-crest" viewBox="0 0 100 100" aria-hidden="true">
    <defs><linearGradient id="metal-${e}" x2="0" y2="1">
      <stop stop-color="#fff8cb"/><stop offset=".42" stop-color="var(--metal)"/>
      <stop offset=".78" stop-color="var(--burnish)"/><stop offset="1" stop-color="var(--metal)"/>
    </linearGradient></defs>
    <path fill="#0a0b16" fill-opacity=".48" stroke="var(--metal)" stroke-opacity=".5" d="M50 6L86 19 81 63 50 92 19 63 14 19Z"/>
    <g fill="url(#metal-${e})" stroke="#271710" stroke-width=".65">${k[e]}</g>
    <g transform="translate(50 ${t})"><path fill="var(--jewel)" stroke="#fff1b5" stroke-width="2" d="M0 -14L9 0 0 14 -9 0Z"/>
    <path fill="#10092688" d="M0 13V0H8Z"/><path fill="#fff9" d="M-8 0H0V-13Z"/></g></svg>`}var j=`<svg class="laurels" aria-hidden="true" viewBox="0 0 36 36">
  <circle cx="18" cy="18" r="16" stroke="#ffe3a1" stroke-width="1.5" fill="url(#wc-gold)"/>
  <circle cx="18" cy="18" r="12.5" fill="#69300e" stroke="#ae641e" stroke-width="2"/>
  <path fill="#ffe59b" d="M18 6L22 16 18 23 14 16Z M17 29Q6 24 8 14L12 19 12 13 15 22 13 22Z M19 29Q30 24 28 14L24 19 24 13 21 22 23 22Z"/>
</svg>`,M={crown:`helmet`,shoulders:`shoulders`,plate:`uniform`,cloak:`cape`},N=e=>e.toLocaleString(),ie=class{id=`wildwood`;pending;current=!1;message=``;enter(e){let t=e.data.regalia.equipped;this.id=t.plate??t.crown??t.shoulders??t.cloak??`wildwood`,this.current=!!Object.keys(t).length,this.pending=void 0,this.message=``}preview(e){return this.current?e.data.regalia.equipped:g(this.id)}act(e,t){let[n,r]=e.split(`-`),{owned:i,equipped:a}=t.data.regalia,o=this.id,s=h[o],c=this.pending;this.pending=void 0,this.message=``;let l=`Couldn’t save changes. Check browser storage or reload your career.`;if(n===`view`&&y.includes(r))this.id=r,this.current=!1;else if(n===`compare`)this.current=!this.current;else if(n===`buy`&&!i.includes(o)&&t.laurels>=s.price)this.current=!1,this.pending=o;else if(n===`confirm`&&c===o)t.buySet(o)?(this.current=!0,this.message=s.name+` purchased and equipped.`):this.message=l;else if(n===`clear`||i.includes(o)&&(n===`equip`||n===`piece`)){let e=n===`clear`?{}:g(o);if(n===`piece`){let t=r;if(!_.includes(t))return;e={...a},e[t]===o?delete e[t]:e[t]=o}t.wear(e)?(this.current=!0,this.message=n===`clear`?`Base outfit restored.`:n===`equip`?s.name+` equipped.`:`Outfit saved.`):this.message=l}}get showingCurrent(){return this.current}panel(e,t){let{owned:n,equipped:r}=e.data.regalia,a=this.id,o=h[a],s=o.price,c=e.laurels,l=e=>_.filter(t=>r[t]===e).length,u=l(a)===_.length,d=n.includes(a),f=y.map(e=>{let t=h[e],r=l(e),i=r===_.length?`Equipped`:r?r+` worn`:n.includes(e)?`Owned`:j+N(t.price);return`<button class="collection ${e}" data-camp="fit:shop-view-${e}" aria-pressed="${e===a}">
        <small>${t.tier}</small>${A(e)}<b>${t.name}</b><span>${i}</span></button>`}).join(``),p=_.map(e=>{let n=r[e]===a,i=t[M[e]]+`<span>${o.pieces[e]}</span>`;return d?`<button data-camp="fit:shop-piece-${e}" aria-pressed="${n}">${i}${n?`<i>✓</i>`:``}</button>`:`<div>${i}</div>`}).join(``),g=this.pending===a,v=(e,t,n=!1)=>`<button data-camp="fit:shop-${e}" class="${n?`gold`:``}">${t}</button>`,b=``;g?b=v(`cancel`,`Cancel`)+v(`confirm`,`Confirm · `+N(s),!0):d?(Object.keys(r).length&&(b+=v(`clear`,`Wear base outfit`)),u||(b+=v(`equip`,`Equip full set`,!0))):b=c>=s?v(`buy`,`Buy & equip · `+j+N(s),!0):`<div class="shop-progress" role="status"><progress aria-label="Laurels saved" value="${c}" max="${s}"></progress><b>${N(s-c)} more Laurels needed</b></div>`;let x=g?`Buy ${o.name}? You’ll have ${N(c-s)} Laurels left.`:this.message||(d?`Select individual pieces to mix your owned sets.`:`Cosmetic set · Wear on any character`);return`<section class="royal-shop">
      <div class="shop-balance">${j}<b>${N(c)} Laurels</b><small>${n.length} / ${y.length} sets owned</small></div>
      <div class="shop-cards" role="group" aria-label="Armour sets">${f}</div>
      <div class="shop-heading"><b>${o.name}</b>${u?`<small>Equipped</small>`:g?``:v(`compare`,this.current?`Preview set`:`View equipped`)}</div>
      <div class="shop-pieces">${p}</div>
      <div class="shop-checkout"><div role="status">${x} </div><div>${b}</div></div>
      <footer>${i(`trophy`,`wc-gold`)}<span>Career match <b>+${m.matches}</b> · Win bonus <b>+${m.wins}</b> · Daily challenge <b>+${m.dailies}</b></span></footer>
    </section>`}},P=[{name:`Featured battles`,tab:`Featured`,cards:[[`mode:skyfall`,`skyfall`,`Skyfall`,`4 v 4 · Choose a drop`],[`modal:iron`,`iron`,`Iron Colossus`,`Escort or defend`],[`modal:frontier`,`frontier`,`Wild Frontiers`,`Resource Wars`],[`hunts:contracts`,`hunts`,`Beast Hunts`,`PvE · Hunting contracts`],[`mode:siege`,`siege`,`Castle Siege`,`Kingsfall Citadel`],[`mode:conquest`,`conquest`,`Conquest`,`Ironwood Valley`],[`modal:realm`,`campaign`,`Grand Campaign`,`Territories & castles`],[`modal:battle`,`custom`,`Custom Battle`,`All modes, maps & rules`]]},{name:`More ways to play`,tab:`Play options`,cards:[[`modal:browse`,`map`,`Browse`,`Search & favourites`],[`modal:lists`,`library`,`Playlists`,`Battle rotations`],[`modal:ops`,`missions`,`Campaigns`,`Missions & operations`],[`modal:scen`,`campaign`,`Scenarios`,`Play or share missions`],[`modal:training`,`shield`,`Training`,`Guided drills`],[`training`,`training`,`Practice`,`Training grounds`],[`motor`,`iron`,`Motor Pool`,`Vehicles & courses`],[`editor`,`custom`,`Map Editor`,`Build a battlefield`]]},{name:`Around camp`,tab:`Around camp`,cards:[[`barracks`,`company`,`Characters`,`Change your main`],[`armory`,`play`,`Armory`,`Kits & equipment`],[`works:craft`,`custom`,`Crafting`,`Recipes & professions`],[`works:gather`,`frontier`,`Gathering`,`Find resources`],[`social`,`missions`,`Camp Residents`,`Find someone`],[`hall`,`trophy`,`Hall of Champions`,`Service record`],[`tavern`,`hub`,`The Copper Acorn`,`Poker, piano & brawls`],[`gym`,`training`,`Gilded Gains Gym`,`Train with Anaflow`]]}];function F(){return P.slice(0,2).flatMap(e=>e.cards)}function I([e,t,n,r]){return`<button class="wt-card" data-camp="${e}">${i(t)}
    <span><b>${n}</b><small>${r}</small></span></button>`}var L=[[`hub`,`hub`,`Hub`],[`board`,`missions`,`Missions`],[`play`,`play`,`Play`],[`hearth`,`company`,`Company`],[`market`,`inventory`,`Inventory`],[`tailor`,`customize`,`Customize`],[`map`,`map`,`Map`]];function R(){return`<nav class="wt-rail" id="wc-rail" aria-label="Warcamp" hidden>${L.map(([e,t,n])=>`<button data-camp="nav:${e}" aria-controls="wc-panel">${i(t)}${n}</button>`).join(``)}</nav>`}function z(e,t=0){switch(e){case`command`:return`play`;case`quick`:return`hub`;case`march`:return`play`;case`talk`:case`rangebook`:return;case`buildview`:case`companion`:case`projects`:case`archive`:return`hearth`;case`celebrations`:case`barracks`:case`armory`:case`stitches`:case`rumour`:return`tailor`;case`workshop`:case`bench`:case`shop`:return`market`;case`fire`:case`social`:return`hearth`;case`moonbook`:case`ironseal`:case`hall`:return`board`;case`training`:case`motor`:case`lodge`:case`mechs`:return`play`;case`discoveries`:return`map`;default:return L.find(([t])=>t===e)?.[0]??`hub`}}function B(e){let t=(t,n,r)=>`<button class="wt-arrow" data-camp="table:${(e+r+P.length)%P.length}" aria-label="${n} page">${i(t)}</button>`;return`<div class="wt-pager" role="group" aria-label="War table pages">
    ${t(`left`,`Previous`,-1)}
    <div>${P.map(({name:t,tab:n},r)=>`<button class="wt-tab" data-camp="table:${r}" title="${t}"${r===e?` aria-current="page"`:``}>${n}</button>`).join(``)}</div>
    ${t(`right`,`Next`,1)}
  </div>`}function V(t,n,r,o=0,f=`Start · 0/16 chapters`,p=`leader`,m=`Last Boat at Six`,h){let g=d(`command`),_=`${u[t.map].name} · ${a[t.mode].name} · ${t.teamSize} v ${t.teamSize}`;return`<div class="wt-layout">
    <div class="wt-intro">
      <div class="wt-rowan"></div>
      <h2 id="wc-title">${g.name}</h2>
      <p><strong>${g.host}</strong>  -  ${g.line}</p>
    </div>
    <div class="wt-board">
      <div class="wt-feature">
        <button class="wt-quick" data-camp="play">${i(`quick`)}
          <span><b>Quick Play</b><small>${_}</small></span>
        </button>
        <button class="wt-night" data-camp="modal:zombies">${te}
          <span><b>Zombie Survival</b><small>Hollow Night</small></span>
        </button>
      </div>
      <div class="wt-grid" role="group" aria-label="${P[n].name}">
        ${P[n].cards.map(I).join(``)}
      </div>
      ${B(n)}
    </div>
    <div class="wt-extras">
      <button class="wt-campaign" data-camp="modal:story">
        <span><b>Story Mode</b><small data-story-label>${f}</small></span>${i(`right`)}
      </button>
      <button class="wt-quay" data-camp="blackwake"><span><b>Quests</b><small>${m}</small></span></button>
      <button class="wt-frost" data-camp="modal:frostfall">
        <span><b>Frostfall</b><small>City extraction</small></span>
      </button>
      <button class="wt-arena" data-camp="arena">${i(`play`)}
        <span><b>Sword Arena</b><small>5 v 5 · Fight or watch</small></span>
      </button>
    </div>
  </div>
  <div class="wt-tools">
    <button data-camp="live" title="Shared Warcamp, parties and live matches" style="color:#92f5dc">● Live</button>
    <button data-camp="locker:inventory" title="Field locker · Inventory, loadouts &amp; workshop (L)">${i(`inventory`)}Locker</button>
    <button data-camp="homes" title="The Golden Fox Inn & Residences">${i(`hub`)}Housing</button>
    <button data-camp="shop" title="Armour Shop · ${o.toLocaleString()} Laurels">${i(`shop`)}Shop<span>${j}${o.toLocaleString()}</span></button>
    <button data-camp="mechs" title="Mech Foundry · Customize & play mech battles">${i(`iron`)}Mechs</button>
    <button data-camp="modal:journal" aria-label="Field Journal" title="Field Journal · How to play">${i(`campaign`)}<span>Journal</span></button>
    <button data-camp="quick" aria-label="Quick access" title="Quick access">${i(`custom`)}</button>
    <button data-camp="${r?`back`:`close`}" title="${r?`Back`:`Explore camp`} (Esc)">${i(r?`back`:`close`)}${r?`Back`:`Explore camp`}</button>
  </div>
  <div class="wt-character">
    <button data-camp="world-map" aria-label="World map" title="World map · Ascendant (Shift+M)">${i(`map`)}<span>World map</span></button>
    <button data-camp="barracks">${c(p,`ci`,h)}<span><b>${h?.name??l(e[p]).name}</b><small>Change main</small></span>${i(`right`)}</button>
    ${s()}
  </div>
  <button class="wt-play" data-camp="march-menu" aria-label="Play Titan’s Reach" title="Titan’s Reach · Breakthrough">
    ${i(`laurel`)}${i(`play`)}<span>Play</span>${i(`right`)}${i(`laurel`)}
  </button>`}function H(e,t,n){let r=ee().fieldBook?.sites??[],i=n.map(e=>`M`+e.map(e=>e.join(` `)).join(`L`)).join(``),a=[[0,86],[-89,58],[-68,-92],[79,-57],[95,17]],o=r.map(e=>{let[t,n,r,i]=w[e];return`<circle cx="`+t+`" cy="`+n+`" r="2.5" fill="`+(r===`fire`?`#ffcc66`:`#f5e2ba`)+`" stroke="#30241f"><title>`+i+`</title></circle>`}).join(``);return`<details class="wc-region"><summary>Beyond the gates · `+r.length+` / 20</summary><svg role="img" aria-label="Warcamp field survey, north up" style="display:block;width:100%;max-height:48vh" viewBox="-150 -150 300 300"><rect x="-150" y="-150" width="300" height="300" rx="6" fill="#304d41"/><path d="M`+Array.from({length:76},(e,t)=>{let n=t*4-150;return[116+6*Math.sin(n*Math.PI/40)+3*Math.sin(n*Math.PI/80+Math.PI/2),n].join(` `)}).join(`L`)+`" stroke="#6facc3" stroke-width="9" fill="none"/><path d="`+i+`" fill="none" stroke="#dbb579" stroke-width="2.3"/><rect x="-26" y="-27" width="52" height="56" fill="#a56d41" stroke="#eec985"/><g text-anchor="middle" fill="#ffedc0" font-family="Georgia" font-size="8"><text y="2">Warcamp</text><text x="-135" y="-130">↑ N</text>`+a.map(([e,t],n)=>`<text x="`+e+`" y="`+t+`">`+T[n]+`</text>`).join(``)+`</g>`+o+`<circle r="3.7" cx="`+e+`" cy="`+t+`" fill="#fff" stroke="#933a27" stroke-width="2"/></svg><p>White marks your position. Gold marks a visited hearth.</p>`+a.map((e,t)=>r.filter(e=>E(e)===t).map(e=>w[e][3]).join(` · `)).filter(Boolean).join(`<br>`)+`</details>`}var U=55,W=37;function G(e,t){return`left:${50+e*50/U}%;top:${50+t*50/W}%`}var K=D.roads.map(e=>`M`+e.map(e=>e.join(` `)).join(`L`)).join(``),q=(e,t,n,r=1,i=0)=>`<use href="#wc-${e}" transform="translate(${t} ${n}) rotate(${i}) scale(${r})"/>`;function J(e,t,n=p.lodge){let{x:r,z:i,yaw:a}=d(e);return q(`house`,r-n*Math.sin(a),i-n*Math.cos(a),t,-a*180/Math.PI)}var ae=`<defs>
  <radialGradient id="wc-meadow">
    <stop stop-color="#aeab68"/><stop offset=".67" stop-color="#748352"/>
    <stop offset="1" stop-color="#304d41"/>
  </radialGradient>
  <radialGradient id="wc-light">
    <stop offset=".62" stop-color="#fbc878" stop-opacity="0"/>
    <stop offset="1" stop-color="#101f2c" stop-opacity=".48"/>
  </radialGradient>
  <g id="wc-fir">
    <ellipse cx=".55" cy="0" rx="1.64" ry=".61" fill="#122b2c" opacity=".7"/>
    <path d="M0-5.2L-1.1-2.9H-.6L-1.5-1.5H-.9L-1.9 0Q0 .8 1.9 0L.9-1.5H1.5L.6-2.9H1.1Z" fill="#254837" stroke="#1a3531" stroke-width=".2"/>
    <path d="M0-5.2L-1.1-2.9H-.6L-1.5-1.5H-.9L-1.9 0L-.2-.45L.18-2.1L-.22-2Z" fill="#658656"/>
    <path d="M0-5.2L-1.1-2.9L.06-3.55Z" fill="#bdc081"/>
  </g>
  <pattern id="wc-wood" width="13" height="10" patternUnits="userSpaceOnUse">
    <rect width="13" height="10" fill="#365a40"/>
    ${q(`fir`,2,5,.86)}${q(`fir`,6.5,4,.73)}${q(`fir`,11,5.4)}
    ${q(`fir`,4,9.5)}${q(`fir`,9,9,.88)}${q(`fir`,.4,10,.76)}
  </pattern>
  <pattern id="wc-grass" width="8" height="6" patternUnits="userSpaceOnUse">
    <path d="M1 1l.5 .8L2 .5M5 5l-.3-.7M5.3 5l.4-1" stroke="#39492a" stroke-width=".19" fill="none"/>
    <path d="M3 2h1m1.7 1h.6M0 4h1" stroke="#fbd390" stroke-width=".22"/>
  </pattern>
  <g id="wc-house" stroke-width=".28" stroke-linejoin="round">
    <path d="M-4-1H4L6 1V4H-2L-4 2Z" fill="#352726" opacity=".65"/>
    <rect x="-4" y="-3" width="8" height="5.8" fill="#e5bf85" stroke="#48312b"/>
    <path d="M-4.3-3.3H4.3V2H-4.3Z" fill="#a34934" stroke="#45272a"/>
    <path d="M-4.3-3.3H4.3L2.8-.7H-2.8Z" fill="#dc784b"/>
    <path d="M-4.3 2L-2.8-.7H2.8L4.3 2" stroke="#7e3427" fill="none"/>
    <path d="M-3-.7H3" stroke="#ffca78"/>
  </g>
  <g id="wc-turret">
    <circle r="2.7" cy=".55" fill="#44332e"/>
    <circle r="2.5" fill="#b34735" stroke="#f1c178" stroke-width=".4"/>
    <path d="M0-2.4L-2.4 0L0 .3ZM0 .3L2.4 0L0 2.4Z" fill="#ec8e52"/>
    <circle r=".52" fill="#ffe0a2"/>
  </g>
  <path id="wc-roads" d="${K}"/>
  <path id="wc-wall" d="M-30-33V-3M-30 4V32H-9L-7 35M7 35L9 32H30V4M30-3V-33"/>
</defs>
<rect x="-55" y="-37" width="110" height="74" fill="url(#wc-wood)"/>
<path d="M-51-34L-38-35L-32-29L-26-37H27L33-28L44-30L55-23V12L47 17L42 21L31 20L30 33L15 34L10 37H-12L-16 33L-28 34L-36 27L-39 14L-49 10L-55 7V-4L-50-10Z" fill="url(#wc-meadow)"/>
<path d="M-50-33H-34V-9H-50Z M32-19H55V7H32Z" fill="#79835b" stroke="#493f33" stroke-width=".5" stroke-dasharray="1 .6"/>
<path d="M-48-31V-10M-44-31V-10M-40-31V-10M-36-31V-10" stroke="#b1a472" stroke-width="2.4"/>
<path d="M-29-29H29V31H-29Z" fill="url(#wc-grass)" opacity=".55"/>
<g fill="none" stroke-linejoin="round" stroke-linecap="round">
  <use href="#wc-roads" stroke="#3d4031" stroke-width="3.1" opacity=".65"/>
  <use href="#wc-roads" stroke="#ca9e67" stroke-width="2.6"/>
  <use href="#wc-roads" stroke="#e8c589" stroke-width="1.6"/>
  <path d="M0 37V-22" stroke="#efd198" stroke-width="4.6"/>
  <path d="M0-21V-10" stroke="#dbc18e" stroke-width="7.8" stroke-linecap="butt"/>
  <path d="M0-21V-10" stroke="#987251" stroke-width="7.8" stroke-dasharray=".35 .48" stroke-linecap="butt"/>
  <circle cx="-8" cy="0" r="4.6" stroke="#e5bf80" stroke-width="2"/>
  <use href="#wc-wall" stroke="#443b2d" stroke-width="2.4"/>
  <use href="#wc-wall" stroke="#d1b37e" stroke-width="1.6"/>
  <use href="#wc-wall" stroke="#836448" stroke-width="1" stroke-dasharray=".8 .7"/>
</g>
${[-1,1].map(e=>`<g transform="scale(${e} 1)">
  ${q(`house`,8,-31,1.36)}
  ${q(`turret`,18,-33,1.28)}${q(`turret`,7,34,1.17)}
  ${q(`fir`,26,25,1.53)}${q(`fir`,22,27,1.15)}${q(`fir`,25,29,1.2)}
  ${q(`fir`,10,15)}${q(`fir`,8,16,.74)}
  ${q(`fir`,26,-23,1.3)}${q(`fir`,23,-25)}
  ${q(`fir`,11.7,-10.4,.88)}
</g>`).join(``)}
${J(`armory`,1.15)}${J(`hall`,1.15)}${J(`lodge`,.87)}
${J(`barracks`,1.15)}${J(`tavern`,1.15)}
${J(`gym`,1,3.4)}
${J(`tailor`,.85,p.stalls)}${J(`market`,.85,p.stalls)}
${J(`infirmary`,.93,p.tent)}${J(`workshop`,.93)}
${q(`house`,0,-29,1.94)}${q(`turret`,-7,-26)}${q(`turret`,7,-26)}
${q(`turret`,0,-33,1.4)}
${q(`house`,38,13,1.63)}${J(`board`,.47,p.board)}
<g stroke="#493329" stroke-width=".38">
  <rect x="32.4" y="-31.1" width="14" height="11.7" rx=".66" fill="#796451"/>
  <path d="M41-30V-20M45-30V-20" stroke="#e9b755" stroke-width=".7"/>
  <path d="M43-29V-20" stroke="#edc785" stroke-dasharray="1 .73"/>
  <path d="M33-29H39.5V-21H33Z" fill="#844030"/>
  <path d="M33-29L36-27V-22L33-21Z" fill="#d87340" stroke-width=".18"/>
  <path d="M33-26H39.5M33-24H39.5" stroke="#ffd483" stroke-width=".45"/>
</g>
<rect x="-55" y="-37" width="110" height="74" fill="url(#wc-light)"/>
<g transform="translate(-46 25)">
  <circle r="5.2" fill="#142430" stroke="#edc381" stroke-width=".36"/>
  <path d="M0-7L1.3-1.3L7 0L1.3 1.3L0 7L-1.3 1.3L-7 0L-1.3-1.3Z" fill="#f8dd98"/>
  <path d="M0-7V0L1.3-1.3ZM-7 0H0L-1.3-1.3ZM0 7V0L-1.3 1.3ZM7 0H0L1.3 1.3Z" fill="#b97939"/>
  <text text-anchor="middle" y="-7.7" fill="#fff0b1" font-family="Georgia,serif" font-weight="bold" font-size="3.5">N</text>
</g>`;function oe(e,t,n,r){let i=Math.max(1,Math.abs(e)/51,Math.abs(t)/33),a=e/i,o=t/i,s=i>1?Math.atan2(e,-t):-n,c=`M${a} ${o} L${r.x} ${r.z}`;return{terrain:`<svg aria-hidden="true" viewBox="-55 -37 110 74" width="100%">
    ${ae}
    <g stroke-linecap="round">
      <path d="${c}" stroke="#392813" stroke-width="1" opacity=".62"/>
      <path d="${c}" stroke="#ffec96" stroke-dasharray=".68 1.24" stroke-width=".55"/>
    </g>
  </svg>`,player:`<i aria-hidden="true" class="${f.some(n=>Math.hypot(e-n.x,t-n.z)<3.8)?`at-station`:``}" style="${G(a,o)};rotate:${s}rad"></i>`,offMap:i>1}}var Y=t=>l(e[t]),X={homes:`hub`,arena:`play`,celebrations:`trophy`,stitches:`customize`,rumour:`campaign`,command:`play`,play:`quick`,quick:`custom`,board:`missions`,market:`inventory`,shop:`shop`,hearth:`company`,barracks:`company`,social:`company`,companion:`shield`,hall:`trophy`,archive:`library`,projects:`siege`,build:`siege`,map:`map`,"world-map":`map`,tailor:`customize`,lodge:`hunts`,armory:`play`,training:`training`,motor:`iron`,gate:`hub`,mechs:`iron`,"modal:mech":`custom`,"modal:mechBattles":`play`,infirmary:`shield`,workshop:`custom`,fire:`hub`,tavern:`hub`,gym:`training`,rangebook:`training`,"modal:custom":`customize`,"modal:frontier":`frontier`,"modal:journal":`campaign`,"modal:settings":`settings`,"modal:stats":`trophy`,"modal:ops":`missions`,"hunts:bestiary":`campaign`,"hunts:contracts":`hunts`,"hunts:forge":`shield`,"works:pack":`inventory`,"works:craft":`custom`,"works:gather":`frontier`,"works:build":`siege`,bench:`custom`,"bench:smith":`custom`,"bench:tailor":`customize`,"bench:wardrobe":`company`,track:`map`,go:`quick`,story:`campaign`,recruit:`company`,"fit:left":`left`,"fit:right":`right`,exit:`back`,photo:`camera`};function se(e,t,r,a){return`<header>
    <div class="wc-seal">${X[e]?i(X[e]):n}</div>
    <div><div class="wc-kicker">${r}</div><h2 id="wc-title">${t}</h2></div>
    <button data-camp="back">${i(a?`back`:`close`)}${a?`Back`:`Close`}</button>
  </header>`}function Z(e,n,r=``,a,o=!1){let s=X[e]??X[e.split(`:`)[0]],c=s?i(s,o?`wc-bright`:`wc-gold`):a?t[a]:``;return`<button data-camp="${e}" class="${o?`gold`:``}">${c}<span>${n}${r?`<small>${r}</small>`:``}</span></button>`}var Q=(...e)=>`<div class="wc-grid">${e.join(``)}</div>`;function ce(e){return`<svg aria-hidden="true" width="0" height="0" style="position:absolute">
    ${r(`wc-gold`)}
    <g class="wc-bright">${r(`wc-bright`)}</g>
  </svg>
  <div id="wc-visitors" aria-hidden="true" hidden></div>
  <div id="wc-hud">
    ${e?`<div class="mc-tools"><button data-camp="world-map" aria-label="World map">`+i(`map`)+`</button><button data-camp="quick" aria-label="Main menu"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M3 6H21M3 12H21M3 18H21"/></svg></button></div><button class="mc-deploy" data-camp="command">`+i(`play`)+`Deploy</button>`:``}
    <div id="wc-beer" hidden><button data-camp="water"><span></span></button>
      ${Array.from({length:18},(e,t)=>`<i style="left:${t*41%100}%;--size:${8+t%6*7}px;animation-delay:-${t*.71%4.2}s"></i>`).join(``)}</div>
    <div class="wc-brand">${n}<div><div class="wc-kicker">Golden Crown</div><strong>The Warcamp</strong></div></div>
    <button id="wc-world" data-camp="world-map" aria-keyshortcuts="Shift+M" title="World map (Shift+M)">${i(`map`)}World map${e?``:`<kbd>Shift + M</kbd>`}</button>
    ${e?``:`<button id="wc-mouse" data-camp="mouse-mode" hidden><span>Mouse look</span><kbd>X</kbd></button>`}
    <div class="wc-account">
      <button data-camp="barracks" class="wc-switch">Characters</button>
      ${s(!e)}
      <button data-camp="hearth" id="wc-home">${i(`company`)}<span id="wc-home-name">My company</span></button>
      <button data-camp="social" id="wc-online">Residents</button>
      <button data-camp="binoculars" aria-label="Raise binoculars" title="Raise binoculars${e?``:` · Right mouse`}">
        <svg viewBox="0 0 32 24" aria-hidden="true" fill="url(#wc-gold)">
          <path d="M2 13 6 4Q7 2 10 2H13V5H19V2H22Q25 2 26 4L30 13 19 14V10H13V14Z"/>
          <g fill="#141b24" stroke="currentColor" stroke-width="2.6"><circle cx="8" cy="15.5" r="6"/><circle cx="24" cy="15.5" r="6"/></g>
          <path d="M5 16Q5 12 9 12M21 16Q21 12 25 12" fill="none" stroke="currentColor" stroke-width="1.4"/>
        </svg>${e?``:`<kbd id="wc-binocular-key">F</kbd>`}
      </button>
      <button data-camp="modal:journal" aria-label="Field Journal" title="Field Journal · How to play">${i(`campaign`)}<span>Journal</span></button>
      <button data-camp="modal:settings" aria-label="Settings">${i(`settings`)}</button>
    </div>
    <button id="wc-way" data-camp="map" hidden></button>
    <div class="wc-foot">
      <button id="wc-me" data-camp="barracks"></button>
      <div class="wc-bar">
        ${Z(`map`,`Map`,e?``:`M`,`scenario`)}
        ${Z(`quick`,`Warcamp`,e?``:`Q`,`battle`)}
        <button data-camp="works:craft" id="wc-craft">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
            <path d="M10 3l11 11-4 4L6 7zM10 11l-8 8 3 3 8-8M4 4l2-2M18 3v5M15.5 5.5h5"/>
          </svg>Crafting
        </button>
        <button data-camp="hunts:contracts" id="wc-hunts">${i(`hunts`)}Beast Hunts</button>
        <button data-camp="modal:frontier" id="wc-frontier">${i(`frontier`)}Wild Frontiers</button>
        ${Z(`live`,`Live`,e?``:`J`,`battle`)}
        ${Z(`command`,`War table`,e?``:`P`,`play`,!0)}
      </div>
    </div>
    <button id="wc-use" data-camp="interact" hidden></button>
    <div id="wc-tips"></div><div id="wc-status" role="status"></div>
    ${e?`<div id="wc-stick" aria-label="Movement stick"><i></i></div><div class="wc-touch">${Z(`view`,`View`)}${Z(`action`,`Use`)}${Z(`dodge`,`Dodge`)}${Z(`jump`,`Jump`)}</div>`:``}
    <div id="wc-activity" hidden></div>
    <div id="wc-glass" hidden>
      <div class="wc-glass-controls">
        <strong id="wc-power" aria-live="polite"></strong>
        <button data-camp="zoom">Zoom${e?``:`<kbd id="wc-zoom-key">R</kbd>`}</button>
        <button data-camp="binoculars" aria-label="Lower binoculars">Lower${e?``:`<kbd id="wc-lower-key">F</kbd>`}</button>
      </div>
    </div>
  </div>
  <div id="wc-shade" hidden data-camp="back" role="dialog" aria-modal="true" aria-labelledby="wc-title">
    ${R()}
    <section id="wc-panel"></section>
  </div>`}function le(e){let t=e.choice.cls;return`${c(t,`ci`,e.activeCaptain)}<span title="${ne(t).title} kit"><span class="wc-kicker">${S(e.career.data.xp).name}${e.touch?``:` · `+Y(t).role}</span>
    <b>${e.activeCaptain?.name??Y(t).name}</b><small>Change main${e.touch?``:` · <kbd id="wc-main-key">B</kbd>`}</small></span>`}function ue(e){let t=e.recommended();return Q(Z(`play`,`Quick Play`,u[t.map].name+` · `+a[t.mode].name,`play`,!0),Z(`modal:story`,`Story Mode`,e.ui.story.label,`campaign`,!0),Z(`command`,`War table`,`Modes & campaigns`,`campaign`),Z(`arena`,`Sword Arena`,`5 v 5 · Fight or take a seat`),Z(`discoveries`,`Camp discoveries`,`The Black Arsenal · Magnet fishing · Keepsakes`,`record`),Z(`modal:journal`,`Field Journal`,`How to play, controls & tips`,`howto`),Z(`homes`,`The Golden Fox`,`Player homes & dining`),Z(`tavern`,`The Copper Acorn`,`Tavern · Poker, piano & brawls`),Z(`gym`,`Gilded Gains Gym`,`Work out with Anaflow`),Z(`mechs`,`Mech Foundry`,`Customize & play mech battles`),Z(`stitches`,`Armour collection`,`Craft, earn & mix 172 pieces`),Z(`shop`,`Armour Shop`,`Spend Laurels on outfits`),Z(`celebrations`,`Celebrations`,`Choose your VIP moves`),Z(`modal:frontier`,`Wild Frontiers`,`Resource Wars · Extract cargo`,`scenario`),Z(`lodge`,`Beast Hunts`,`Beast gear & lodge trophies`,`training`),Z(`workshop`,`Engineers’ Yard`,`Technology lab & gear workshop`),Z(`bench:smith`,`Blacksmith`,`Forge gear & tools`),Z(`bench:tailor`,`Sewing table`,`Stitch clothing at the tailor`),Z(`bench:wardrobe`,`Squad wardrobe`,`Mix crafted pieces`),Z(`works:craft`,`Crafting`,`Recipes & professions`,`custom`),Z(`works:gather`,`Gathering`,`Find natural resources`,`scenario`),Z(`hearth`,`My company`,`Recruit & build · J`,`record`),Z(`map`,`Camp map`,`Track or travel`,`scenario`),Z(`world-map`,`World map`,`Ascendant · Shift + M`,`scenario`),Z(`social`,`Camp residents`,`Find residents & visitors · T`,`catalog`),Z(`barracks`,`Change main`,e.activeCaptain?`Captain `+e.activeCaptain.name:Y(e.choice.cls).name+` · `+Y(e.choice.cls).species,`custom`),s(),Z(`armory`,`Armory`,`Gunsmith & `+o[e.choice.cls].name+` loadout`,`battle`),Z(`tailor`,`Tailor`,`Armorer & outfits`,`custom`),Z(`market`,`Inventory`,`Quartermaster & field locker`,`catalog`),Z(`training`,`Practice`,`Skill trainer & range`,`training`),Z(`motor`,`Vehicles`,`Motor pool & garage`,`battle`),Z(`hall`,`Progression`,`Faction HQ & service record`,`record`),Z(`board`,`Challenges`,`Mission board`,`scenario`),Z(`modal:settings`,`Settings`,`Accessibility & controls`,`settings`),Z(`gate`,`Orientation`,`Getting around camp`,`howto`),Z(`modal:about`,`About & saves`,`Import or export`,`about`),Z(`photo`,`Photo mode`,`Light, weather & HUD`,`settings`),Z(`exit`,`Exit to title`,`Leave camp`,`play`))}function de(e,t){let n=b.filter(t=>e.records[t].wins>0).map(e=>x[e].trophy);return Q(Z(`hunts:contracts`,`Hunting contracts`,`${v(e.xp).name} · ${e.xp} Hunter Mastery XP`,`training`,!0),Z(`modal:frontier`,`Wild Frontiers`,`Expeditions, trophies & crafting`,`scenario`),Z(`hunts:bestiary`,`Bestiary`,`Field notes & research`,`howto`),Z(`hunts:forge`,`Blacksmith`,e.equipped?x[e.equipped].set+` equipped`:`Craft a hunting outfit`,`custom`),Z(`hearth`,`My company`,`Manage companions`,`record`))+`<h3>Trophy gallery · `+n.length+` / `+b.length+`</h3><p>`+(n.length?n.join(` · `):`Your first successful harvest earns a trophy for the lodge.`)+`</p>`+(t?Q(Z(`track:armory`,`Find Burr the smith`,`Armory`,`scenario`),Z(`track:hall`,`Find Archivist Elm`,`Hall of Champions`,`scenario`)):Q(Z(`track:lodge`,`Track lodge`,`North of the Hall of Champions`,`scenario`),Z(`go:lodge`,`Visit lodge`,`Fast travel`,`play`)))}function $(e,t){return Math.hypot(e.x-t.x,e.z-t.z)}function fe(e,t){let n,r=3.8;for(let i of f){if(i.id===`lodge`&&Math.abs(t-i.z+4.39)<1.38&&Math.abs(e-i.x-.64)<1.13||i.id===`lodge`&&e>=i.x&&e<i.x+9.2&&Math.abs(t-i.z)<3.1||i.id===`tavern`&&e>=i.x&&e<i.x+8.9&&Math.abs(t-i.z)<4||i.id===`mechs`&&e>=32.5&&e<=46.4&&t>=-21&&t<=-16)return i;let a=$(i,{x:e,z:t});a<r&&(n=i,r=a)}return n}function pe(e,t,n,r){return{angle:Math.atan2(r.x-e,t-r.z)+n,metres:Math.round($({x:e,z:t},r))}}function me(e,t,n,r,i=!1){let a=d(r)??d(`command`),{terrain:o,player:s,offMap:c}=oe(e,t,n,a),l=n=>Math.round($({x:e,z:t},n))+` m`,u=e=>`data-camp="pin:${e.id}" class="${e===a?`sel`:``}" aria-pressed="${e===a}"`;return`${re()?H(e,t,D.roads):``}<div class="wc-sources">${Z(`works:gather`,`Gathering sites`,`Track or travel`,`scenario`)}
    ${Z(`homes`,`Golden Fox Inn`,`Homes & dining`)}
    ${Z(`world-map`,`World map`,`Ascendant`,`scenario`)}
    <span>${C.filter(e=>e.key.endsWith(`1`)).map(e=>e.name).join(` · `)}</span></div>
    <div class="wc-chart"><div class="wc-paper" role="group" aria-label="Warcamp stations">
    ${o}
    ${f.map((e,t)=>i?`<span aria-hidden="true" class="wc-marker ${e===a?`sel`:``}" style="${G(e.x,e.z)}">${t+1}</span>`:`<button ${u(e)} aria-label="${e.name}" title="${e.name} · ${l(e)}" style="${G(e.x,e.z)}">${t+1}</button>`).join(``)}
    ${s}
    </div>
    <div class="wc-index" role="group" aria-label="Station directory">${f.map((e,t)=>`<button ${u(e)}><b>${t+1}</b><span>${e.name}</span><small>${l(e)}</small></button>`).join(``)}</div>
    <div class="wc-destination">
      <p role="status"><span>${c?`Off map`:`You`}</span><strong>${a.name}</strong><span>${l(a)}</span></p>
      ${Q(Z(`track:`+a.id,`Track destination`,``,`scenario`),Z(`go:`+a.id,`Fast travel`,``,`play`,!0))}
      ${a.id===`armory`?Z(`bench:smith`,`Visit blacksmith`):a.id===`tailor`?Z(`bench:tailor`,`Visit sewing table`):``}
    </div></div>`}export{Q as a,de as c,ue as d,z as f,j as g,ie as h,le as i,pe as l,V as m,se as n,Y as o,F as p,me as r,ce as s,Z as t,fe as u};