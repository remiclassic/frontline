import{d as e,n as t,o as n}from"./EmoteWheel-anim4ac6fa6ddb-fxaae478ba42.js";import{Ln as r,Nn as i,Tn as a,f as o,h as s,p as c,v as l,wn as u,zn as d}from"./Sounding-CzuhO02Z-fxaae478ba42.js";import{s as f}from"./BeastView-anime02fcf9d67-fxaae478ba42.js";import{t as p}from"./CampActor-anim287f4bb9f0-fxaae478ba42.js";import{V as m,f as h,h as g,i as _}from"./Career-9PJpsXIH.js";import{$t as v,An as y,Lt as b,Xt as x,Yt as S,Zt as C,en as ee,ht as te}from"./three-D7uzDdA1-fxaae478ba42.js";import{i as w,r as T,t as E}from"./Places-BDfsZcgQ.js";import{o as D}from"./CaptainStorage-CxkykvRg.js";import{i as ne,r as re,t as ie}from"./Portraits-Cmqj4HBz-fxaae478ba42.js";import{n as ae,t as O}from"./WarTableIcons-BdYEcYAH.js";import{d as k,n as oe}from"./config-BuOXMJuO.js";import{r as A}from"./Species-yv5Ye2mK-fxaae478ba42.js";import{i as j}from"./maps-C2eBdd9w-fxaae478ba42.js";import{$n as M,$t as se,a as ce,ar as N,at as le,cn as ue,cr as P,en as de,er as F,ir as fe,ln as pe,o as I,sn as me,t as L,ut as he}from"./Hearth-MrzEndIY.js";import{t as ge}from"./HollowMark-DD2Wo1f1-fxaae478ba42.js";import{i as _e,t as ve}from"./Settlement-BVwHYRdy-fxaae478ba42.js";var R=e=>`<path d="${e}"/><path transform="translate(100 0) scale(-1 1)" d="${e}"/>`,ye={wildwood:R(`M49 71L38 58 24 49 15 31 17 17 22 32 31 38 28 22 34 9 35 28 40 37 45 22 46 32 41 46 35 42 25 39 31 46 44 53Z M43 72Q23 70 16 52Q36 54 43 72M47 78Q31 86 21 70Z`)+`<path d="M50 14L56 32 50 41 44 32Z"/>`,dawn:R(`M41 57L31 44 6 29 13 45 30 51 10 48 18 59 35 60 18 62 28 70 44 65 29 75 38 78 48 68Z M48 35L39 18 40 37 25 26 34 45Z`)+`<path d="M50 4L56 29 50 35 44 29Z M50 69L57 79 50 90 43 79Z"/><circle cx="50" cy="51" r="15"/>`,eclipse:R(`M48 80Q7 72 19 29Q21 21 31 14Q10 56 48 69Z M36 81L14 71 22 70 8 54 15 55 6 35Q9 64 36 81Z`)+`<path d="M50 7L55 31 72 37 55 43 50 61 45 43 28 37 45 31Z M50 79L55 85 50 92 45 85Z"/>`};function be(e){let t=e===`eclipse`?38:e===`wildwood`?56:51;return`<svg class="royal-crest" viewBox="0 0 100 100" aria-hidden="true">
    <defs><linearGradient id="metal-${e}" x2="0" y2="1">
      <stop stop-color="#fff8cb"/><stop offset=".42" stop-color="var(--metal)"/>
      <stop offset=".78" stop-color="var(--burnish)"/><stop offset="1" stop-color="var(--metal)"/>
    </linearGradient></defs>
    <path fill="#0a0b16" fill-opacity=".48" stroke="var(--metal)" stroke-opacity=".5" d="M50 6L86 19 81 63 50 92 19 63 14 19Z"/>
    <g fill="url(#metal-${e})" stroke="#271710" stroke-width=".65">${ye[e]}</g>
    <g transform="translate(50 ${t})"><path fill="var(--jewel)" stroke="#fff1b5" stroke-width="2" d="M0 -14L9 0 0 14 -9 0Z"/>
    <path fill="#10092688" d="M0 13V0H8Z"/><path fill="#fff9" d="M-8 0H0V-13Z"/></g></svg>`}var z=`<svg class="laurels" aria-hidden="true" viewBox="0 0 36 36">
  <circle cx="18" cy="18" r="16" stroke="#ffe3a1" stroke-width="1.5" fill="url(#wc-gold)"/>
  <circle cx="18" cy="18" r="12.5" fill="#69300e" stroke="#ae641e" stroke-width="2"/>
  <path fill="#ffe59b" d="M18 6L22 16 18 23 14 16Z M17 29Q6 24 8 14L12 19 12 13 15 22 13 22Z M19 29Q30 24 28 14L24 19 24 13 21 22 23 22Z"/>
</svg>`,xe={crown:`helmet`,shoulders:`shoulders`,plate:`uniform`,cloak:`cape`},B=e=>e.toLocaleString(),Se=class{id=`wildwood`;pending;current=!1;message=``;enter(e){let t=e.data.regalia.equipped;this.id=t.plate??t.crown??t.shoulders??t.cloak??`wildwood`,this.current=!!Object.keys(t).length,this.pending=void 0,this.message=``}preview(e){return this.current?e.data.regalia.equipped:fe(this.id)}act(e,t){let[n,r]=e.split(`-`),{owned:i,equipped:a}=t.data.regalia,o=this.id,s=F[o],c=this.pending;this.pending=void 0,this.message=``;let l=`Couldn’t save changes. Check browser storage or reload your career.`;if(n===`view`&&P.includes(r))this.id=r,this.current=!1;else if(n===`compare`)this.current=!this.current;else if(n===`buy`&&!i.includes(o)&&t.laurels>=s.price)this.current=!1,this.pending=o;else if(n===`confirm`&&c===o)t.buySet(o)?(this.current=!0,this.message=s.name+` purchased and equipped.`):this.message=l;else if(n===`clear`||i.includes(o)&&(n===`equip`||n===`piece`)){let e=n===`clear`?{}:fe(o);if(n===`piece`){let t=r;if(!N.includes(t))return;e={...a},e[t]===o?delete e[t]:e[t]=o}t.wear(e)?(this.current=!0,this.message=n===`clear`?`Base outfit restored.`:n===`equip`?s.name+` equipped.`:`Outfit saved.`):this.message=l}}get showingCurrent(){return this.current}panel(e,t){let{owned:n,equipped:r}=e.data.regalia,i=this.id,a=F[i],o=a.price,s=e.laurels,c=e=>N.filter(t=>r[t]===e).length,l=c(i)===N.length,u=n.includes(i),d=P.map(e=>{let t=F[e],r=c(e),a=r===N.length?`Equipped`:r?r+` worn`:n.includes(e)?`Owned`:z+B(t.price);return`<button class="collection ${e}" data-camp="fit:shop-view-${e}" aria-pressed="${e===i}">
        <small>${t.tier}</small>${be(e)}<b>${t.name}</b><span>${a}</span></button>`}).join(``),f=N.map(e=>{let n=r[e]===i,o=t[xe[e]]+`<span>${a.pieces[e]}</span>`;return u?`<button data-camp="fit:shop-piece-${e}" aria-pressed="${n}">${o}${n?`<i>✓</i>`:``}</button>`:`<div>${o}</div>`}).join(``),p=this.pending===i,m=(e,t,n=!1)=>`<button data-camp="fit:shop-${e}" class="${n?`gold`:``}">${t}</button>`,h=``;p?h=m(`cancel`,`Cancel`)+m(`confirm`,`Confirm · `+B(o),!0):u?(Object.keys(r).length&&(h+=m(`clear`,`Wear base outfit`)),l||(h+=m(`equip`,`Equip full set`,!0))):h=s>=o?m(`buy`,`Buy & equip · `+z+B(o),!0):`<div class="shop-progress" role="status"><progress aria-label="Laurels saved" value="${s}" max="${o}"></progress><b>${B(o-s)} more Laurels needed</b></div>`;let g=p?`Buy ${a.name}? You’ll have ${B(s-o)} Laurels left.`:this.message||(u?`Select individual pieces to mix your owned sets.`:`Cosmetic set · Wear on any character`);return`<section class="royal-shop">
      <div class="shop-balance">${z}<b>${B(s)} Laurels</b><small>${n.length} / ${P.length} sets owned</small></div>
      <div class="shop-cards" role="group" aria-label="Armour sets">${d}</div>
      <div class="shop-heading"><b>${a.name}</b>${l?`<small>Equipped</small>`:p?``:m(`compare`,this.current?`Preview set`:`View equipped`)}</div>
      <div class="shop-pieces">${f}</div>
      <div class="shop-checkout"><div role="status">${g}</div><div>${h}</div></div>
      <footer>${O(`trophy`,`wc-gold`)}<span>Career match <b>+${M.matches}</b> · Win bonus <b>+${M.wins}</b> · Daily challenge <b>+${M.dailies}</b></span></footer>
    </section>`}},V=[{name:`Featured battles`,tab:`Featured`,cards:[[`mode:skyfall`,`skyfall`,`Skyfall`,`4 v 4 · Choose a drop`],[`modal:iron`,`iron`,`Iron Colossus`,`Escort or defend`],[`modal:frontier`,`frontier`,`Wild Frontiers`,`Resource Wars`],[`hunts:contracts`,`hunts`,`Beast Hunts`,`PvE · Hunting contracts`],[`mode:siege`,`siege`,`Castle Siege`,`Kingsfall Citadel`],[`mode:conquest`,`conquest`,`Conquest`,`Ironwood Valley`],[`modal:realm`,`campaign`,`Grand Campaign`,`Territories & castles`],[`modal:battle`,`custom`,`Custom Battle`,`All modes, maps & rules`]]},{name:`More ways to play`,tab:`Play options`,cards:[[`modal:browse`,`map`,`Browse`,`Search & favourites`],[`modal:lists`,`library`,`Playlists`,`Battle rotations`],[`modal:ops`,`missions`,`Campaigns`,`Missions & operations`],[`modal:scen`,`campaign`,`Scenarios`,`Play or share missions`],[`modal:training`,`shield`,`Training`,`Guided drills`],[`training`,`training`,`Practice`,`Training grounds`],[`motor`,`iron`,`Motor Pool`,`Vehicles & courses`],[`editor`,`custom`,`Map Editor`,`Build a battlefield`]]},{name:`Around camp`,tab:`Around camp`,cards:[[`barracks`,`company`,`Characters`,`Change your main`],[`armory`,`play`,`Armory`,`Kits & equipment`],[`works:craft`,`custom`,`Crafting`,`Recipes & professions`],[`works:gather`,`frontier`,`Gathering`,`Find resources`],[`social`,`missions`,`Camp Residents`,`Find someone`],[`hall`,`trophy`,`Hall of Champions`,`Service record`],[`tavern`,`hub`,`The Copper Acorn`,`Poker, piano & brawls`],[`gym`,`training`,`Gilded Gains Gym`,`Train with Anaflow`]]}];function Ce([e,t,n,r]){return`<button class="wt-card" data-camp="${e}">${O(t)}
    <span><b>${n}</b><small>${r}</small></span></button>`}var H=[[`hub`,`hub`,`Hub`],[`board`,`missions`,`Missions`],[`play`,`play`,`Play`],[`hearth`,`company`,`Company`],[`market`,`inventory`,`Inventory`],[`tailor`,`customize`,`Customize`],[`map`,`map`,`Map`]];function we(){return`<nav class="wt-rail" id="wc-rail" aria-label="Warcamp" hidden>${H.map(([e,t,n])=>`<button data-camp="nav:${e}" aria-controls="wc-panel">${O(t)}${n}</button>`).join(``)}</nav>`}function Te(e,t){switch(e){case`command`:return t===1?`play`:`hub`;case`companion`:case`projects`:case`archive`:return`hearth`;case`barracks`:case`armory`:case`stitches`:case`rumour`:return`tailor`;case`shop`:return`market`;case`social`:return`hearth`;case`hall`:return`board`;case`training`:case`motor`:case`lodge`:case`mechs`:return`play`;case`gate`:case`quick`:case`photo`:return`hub`;default:return H.find(([t])=>t===e)?.[0]}}function Ee(e){let t=(t,n,r)=>`<button class="wt-arrow" data-camp="table:${(e+r+V.length)%V.length}" aria-label="${n} page">${O(t)}</button>`;return`<div class="wt-pager" role="group" aria-label="War table pages">
    ${t(`left`,`Previous`,-1)}
    <div>${V.map(({name:t,tab:n},r)=>`<button class="wt-tab" data-camp="table:${r}" title="${t}"${r===e?` aria-current="page"`:``}>${n}</button>`).join(``)}</div>
    ${t(`right`,`Next`,1)}
  </div>`}function De(e,n,r,i=0,a=`Start · 0/16 chapters`,o=`leader`,s=`Last Boat at Six`,c){let l=w(`command`),u=`${j[e.map].name} · ${k[e.mode].name} · ${e.teamSize} v ${e.teamSize}`;return`<div class="wt-layout">
    <div class="wt-intro">
      <div class="wt-rowan"></div>
      <h2 id="wc-title">${l.name}</h2>
      <p><strong>${l.host}</strong>  -  ${l.line}</p>
    </div>
    <div class="wt-board">
      <div class="wt-feature">
        <button class="wt-quick" data-camp="play">${O(`quick`)}
          <span><b>Quick Play</b><small>${u}</small></span>
        </button>
        <button class="wt-night" data-camp="modal:zombies">${ge}
          <span><b>Zombie Survival</b><small>Hollow Night</small></span>
        </button>
      </div>
      <div class="wt-grid" role="group" aria-label="${V[n].name}">
        ${V[n].cards.map(Ce).join(``)}
      </div>
      ${Ee(n)}
    </div>
    <div class="wt-extras">
      <button class="wt-campaign" data-camp="modal:story">
        <span><b>Story Mode</b><small data-story-label>${a}</small></span>${O(`right`)}
      </button>
      <button class="wt-quay" data-camp="blackwake"><span><b>Quests</b><small>${s}</small></span></button>
      <button class="wt-frost" data-camp="modal:frostfall">
        <span><b>Frostfall</b><small>City extraction</small></span>
      </button>
      <button class="wt-arena" data-camp="arena">${O(`play`)}
        <span><b>Sword Arena</b><small>5 v 5 · Fight or watch</small></span>
      </button>
    </div>
  </div>
  <div class="wt-tools">
    <button data-camp="live" title="Shared Warcamp, parties and live matches" style="color:#92f5dc">● Live</button>
    <button data-camp="locker:inventory" title="Field locker · Inventory, loadouts &amp; workshop (L)">${O(`inventory`)}Locker</button>
    <button data-camp="homes" title="The Golden Fox Inn & Residences">${O(`hub`)}Housing</button>
    <button data-camp="shop" title="Armour Shop · ${i.toLocaleString()} Laurels">${O(`shop`)}Shop<span>${z}${i.toLocaleString()}</span></button>
    <button data-camp="mechs" title="Mech Foundry · Customize & play mech battles">${O(`iron`)}Mechs</button>
    <button data-camp="modal:journal" aria-label="Field Journal" title="Field Journal · How to play">${O(`campaign`)}<span>Journal</span></button>
    <button data-camp="quick" aria-label="Quick access" title="Quick access">${O(`custom`)}</button>
    <button data-camp="${r?`back`:`close`}" title="${r?`Back`:`Explore camp`} (Esc)">${O(r?`back`:`close`)}${r?`Back`:`Explore camp`}</button>
  </div>
  <div class="wt-character">
    <button data-camp="world-map" aria-label="World map" title="World map · Ascendant (Shift+M)">${O(`map`)}<span>World map</span></button>
    <button data-camp="barracks">${ie(o,`ci`,c)}<span><b>${c?.name??A(m[o]).name}</b><small>Change main</small></span>${O(`right`)}</button>
    ${t()}
  </div>
  <button class="wt-play" data-camp="march-menu" aria-label="Play Titan’s Reach" title="Titan’s Reach · Breakthrough">
    ${O(`laurel`)}${O(`play`)}<span>Play</span>${O(`right`)}${O(`laurel`)}
  </button>`}var Oe=55,ke=37;function U(e,t){return`left:${50+e*50/Oe}%;top:${50+t*50/ke}%`}var Ae=ve.roads.map(e=>`M`+e.map(e=>e.join(` `)).join(`L`)).join(``),W=(e,t,n,r=1,i=0)=>`<use href="#wc-${e}" transform="translate(${t} ${n}) rotate(${i}) scale(${r})"/>`;function G(e,t,n=E.lodge){let{x:r,z:i,yaw:a}=w(e);return W(`house`,r-n*Math.sin(a),i-n*Math.cos(a),t,-a*180/Math.PI)}var je=`<defs>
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
    ${W(`fir`,2,5,.86)}${W(`fir`,6.5,4,.73)}${W(`fir`,11,5.4)}
    ${W(`fir`,4,9.5)}${W(`fir`,9,9,.88)}${W(`fir`,.4,10,.76)}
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
  <path id="wc-roads" d="${Ae}"/>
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
  ${W(`house`,8,-31,1.36)}
  ${W(`turret`,18,-33,1.28)}${W(`turret`,7,34,1.17)}
  ${W(`fir`,26,25,1.53)}${W(`fir`,22,27,1.15)}${W(`fir`,25,29,1.2)}
  ${W(`fir`,10,15)}${W(`fir`,8,16,.74)}
  ${W(`fir`,26,-23,1.3)}${W(`fir`,23,-25)}
  ${W(`fir`,11.7,-10.4,.88)}
</g>`).join(``)}
${G(`armory`,1.15)}${G(`hall`,1.15)}${G(`lodge`,.87)}
${G(`barracks`,1.15)}${G(`tavern`,1.15)}
${G(`gym`,1,3.4)}
${G(`tailor`,.85,E.stalls)}${G(`market`,.85,E.stalls)}
${G(`infirmary`,.93,E.tent)}${G(`workshop`,.93)}
${W(`house`,0,-29,1.94)}${W(`turret`,-7,-26)}${W(`turret`,7,-26)}
${W(`turret`,0,-33,1.4)}
${W(`house`,38,13,1.63)}${G(`board`,.47,E.board)}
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
</g>`;function Me(e,t,n,r){let i=Math.max(1,Math.abs(e)/51,Math.abs(t)/33),a=e/i,o=t/i,s=i>1?Math.atan2(e,-t):-n,c=`M${a} ${o} L${r.x} ${r.z}`;return{terrain:`<svg aria-hidden="true" viewBox="-55 -37 110 74" width="100%">
    ${je}
    <g stroke-linecap="round">
      <path d="${c}" stroke="#392813" stroke-width="1" opacity=".62"/>
      <path d="${c}" stroke="#ffec96" stroke-dasharray=".68 1.24" stroke-width=".55"/>
    </g>
  </svg>`,player:`<i aria-hidden="true" class="${T.some(n=>Math.hypot(e-n.x,t-n.z)<3.8)?`at-station`:``}" style="${U(a,o)};rotate:${s}rad"></i>`,offMap:i>1}}var K=e=>A(m[e]),q={homes:`hub`,arena:`play`,celebrations:`trophy`,stitches:`customize`,rumour:`campaign`,command:`play`,play:`quick`,quick:`custom`,board:`missions`,market:`inventory`,shop:`shop`,hearth:`company`,barracks:`company`,social:`company`,companion:`shield`,hall:`trophy`,archive:`library`,projects:`siege`,build:`siege`,map:`map`,"world-map":`map`,tailor:`customize`,lodge:`hunts`,armory:`play`,training:`training`,motor:`iron`,gate:`hub`,mechs:`iron`,"modal:mech":`custom`,"modal:mechBattles":`play`,infirmary:`shield`,workshop:`custom`,fire:`hub`,tavern:`hub`,gym:`training`,rangebook:`training`,"modal:custom":`customize`,"modal:frontier":`frontier`,"modal:journal":`campaign`,"modal:settings":`settings`,"modal:stats":`trophy`,"modal:ops":`missions`,"hunts:bestiary":`campaign`,"hunts:contracts":`hunts`,"hunts:forge":`shield`,"works:pack":`inventory`,"works:craft":`custom`,"works:gather":`frontier`,"works:build":`siege`,bench:`custom`,"bench:smith":`custom`,"bench:tailor":`customize`,"bench:wardrobe":`company`,track:`map`,go:`quick`,story:`campaign`,recruit:`company`,"fit:left":`left`,"fit:right":`right`,exit:`back`,photo:`camera`};function Ne(e,t,n,r){return`<header>
    <div class="wc-seal">${q[e]?O(q[e]):re}</div>
    <div><div class="wc-kicker">${n}</div><h2 id="wc-title">${t}</h2></div>
    <button data-camp="back">${O(r?`back`:`close`)}${r?`Back`:`Close`}</button>
  </header>`}function J(e,t,n=``,r,i=!1){let a=q[e]??q[e.split(`:`)[0]],o=a?O(a,i?`wc-bright`:`wc-gold`):r?ne[r]:``;return`<button data-camp="${e}" class="${i?`gold`:``}">${o}<span>${t}${n?`<small>${n}</small>`:``}</span></button>`}var Y=(...e)=>`<div class="wc-grid">${e.join(``)}</div>`;function Pe(e){return`<svg aria-hidden="true" width="0" height="0" style="position:absolute">
    ${ae(`wc-gold`)}
    <g class="wc-bright">${ae(`wc-bright`)}</g>
  </svg>
  <div id="wc-visitors" aria-hidden="true" hidden></div>
  <div id="wc-hud">
    <div id="wc-beer" hidden><button data-camp="water"><span></span></button>
      ${Array.from({length:18},(e,t)=>`<i style="left:${t*41%100}%;--size:${8+t%6*7}px;animation-delay:-${t*.71%4.2}s"></i>`).join(``)}</div>
    <div class="wc-brand">${re}<div><div class="wc-kicker">Golden Crown</div><strong>The Warcamp</strong></div></div>
    <button id="wc-world" data-camp="world-map" aria-keyshortcuts="Shift+M" title="World map (Shift+M)">${O(`map`)}World map${e?``:`<kbd>Shift + M</kbd>`}</button>
    ${e?``:`<button id="wc-mouse" data-camp="mouse-mode" hidden><span>Mouse look</span><kbd>X</kbd></button>`}
    <div class="wc-account">
      <button data-camp="barracks" class="wc-switch">Characters</button>
      ${t(!e)}
      <button data-camp="hearth" id="wc-home">${O(`company`)}<span id="wc-home-name">My company</span></button>
      <button data-camp="social" id="wc-online">Residents</button>
      <button data-camp="binoculars" aria-label="Raise binoculars" title="Raise binoculars${e?``:` · Right mouse`}">
        <svg viewBox="0 0 32 24" aria-hidden="true" fill="url(#wc-gold)">
          <path d="M2 13 6 4Q7 2 10 2H13V5H19V2H22Q25 2 26 4L30 13 19 14V10H13V14Z"/>
          <g fill="#141b24" stroke="currentColor" stroke-width="2.6"><circle cx="8" cy="15.5" r="6"/><circle cx="24" cy="15.5" r="6"/></g>
          <path d="M5 16Q5 12 9 12M21 16Q21 12 25 12" fill="none" stroke="currentColor" stroke-width="1.4"/>
        </svg>${e?``:`<kbd id="wc-binocular-key">F</kbd>`}
      </button>
      <button data-camp="modal:journal" aria-label="Field Journal" title="Field Journal · How to play">${O(`campaign`)}<span>Journal</span></button>
      <button data-camp="modal:settings" aria-label="Settings">${O(`settings`)}</button>
    </div>
    <button id="wc-way" data-camp="map" hidden></button>
    <div class="wc-foot">
      <button id="wc-me" data-camp="barracks"></button>
      <div class="wc-bar">
        ${J(`map`,`Map`,e?``:`M`,`scenario`)}
        ${J(`quick`,`Quick access`,e?``:`Q`,`battle`)}
        <button data-camp="works:craft" id="wc-craft">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
            <path d="M10 3l11 11-4 4L6 7zM10 11l-8 8 3 3 8-8M4 4l2-2M18 3v5M15.5 5.5h5"/>
          </svg>Crafting
        </button>
        <button data-camp="hunts:contracts" id="wc-hunts">${O(`hunts`)}Beast Hunts</button>
        <button data-camp="modal:frontier" id="wc-frontier">${O(`frontier`)}Wild Frontiers</button>
        ${J(`live`,`Live`,e?``:`J`,`battle`)}
        ${J(`command`,`Deploy`,e?``:`P`,`play`,!0)}
      </div>
    </div>
    <button id="wc-use" data-camp="interact" hidden></button>
    <div id="wc-tips"></div><div id="wc-status" role="status"></div>
    ${e?`<div id="wc-stick" aria-label="Movement stick"><i></i></div><div class="wc-touch">${J(`view`,`View`)}${J(`action`,`Use`)}${J(`dodge`,`Dodge`)}${J(`jump`,`Jump`)}</div>`:``}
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
    ${we()}
    <section id="wc-panel"></section>
  </div>`}function Fe(e){let t=e.choice.cls;return`${ie(t,`ci`,e.activeCaptain)}<span title="${le(t).title} kit"><span class="wc-kicker">${h(e.career.data.xp).name} · ${K(t).role}</span>
    <b>${e.activeCaptain?.name??K(t).name}</b><small>Change main${e.touch?``:` · <kbd id="wc-main-key">B</kbd>`}</small></span>`}function Ie(e){let n=e.recommended();return Y(J(`play`,`Quick Play`,j[n.map].name+` · `+k[n.mode].name,`play`,!0),J(`modal:story`,`Story Mode`,e.ui.story.label,`campaign`,!0),J(`command`,`War table`,`Modes & campaigns`,`campaign`),J(`arena`,`Sword Arena`,`5 v 5 · Fight or take a seat`),J(`modal:journal`,`Field Journal`,`How to play, controls & tips`,`howto`),J(`homes`,`The Golden Fox`,`Player homes & dining`),J(`tavern`,`The Copper Acorn`,`Tavern · Poker, piano & brawls`),J(`gym`,`Gilded Gains Gym`,`Work out with Anaflow`),J(`mechs`,`Mech Foundry`,`Customize & play mech battles`),J(`stitches`,`Armour collection`,`Craft, earn & mix 172 pieces`),J(`shop`,`Armour Shop`,`Spend Laurels on outfits`),J(`celebrations`,`Celebrations`,`Choose your VIP moves`),J(`modal:frontier`,`Wild Frontiers`,`Resource Wars · Extract cargo`,`scenario`),J(`lodge`,`Beast Hunts`,`Beast gear & lodge trophies`,`training`),J(`workshop`,`Engineers’ Yard`,`Technology lab & gear workshop`),J(`bench:smith`,`Blacksmith`,`Forge gear & tools`),J(`bench:tailor`,`Sewing table`,`Stitch clothing at the tailor`),J(`bench:wardrobe`,`Squad wardrobe`,`Mix crafted pieces`),J(`works:craft`,`Crafting`,`Recipes & professions`,`custom`),J(`works:gather`,`Gathering`,`Find natural resources`,`scenario`),J(`hearth`,`My company`,`Recruit & build · J`,`record`),J(`map`,`Camp map`,`Track or travel`,`scenario`),J(`world-map`,`World map`,`Ascendant · Shift + M`,`scenario`),J(`social`,`Camp residents`,`Find residents & visitors · T`,`catalog`),J(`barracks`,`Change main`,e.activeCaptain?`Captain `+e.activeCaptain.name:K(e.choice.cls).name+` · `+K(e.choice.cls).species,`custom`),t(),J(`armory`,`Armory`,`Gunsmith & `+oe[e.choice.cls].name+` loadout`,`battle`),J(`tailor`,`Tailor`,`Armorer & outfits`,`custom`),J(`market`,`Inventory`,`Quartermaster & field locker`,`catalog`),J(`training`,`Practice`,`Skill trainer & range`,`training`),J(`motor`,`Vehicles`,`Motor pool & garage`,`battle`),J(`hall`,`Progression`,`Faction HQ & service record`,`record`),J(`board`,`Challenges`,`Mission board`,`scenario`),J(`modal:settings`,`Settings`,`Accessibility & controls`,`settings`),J(`gate`,`Orientation`,`Getting around camp`,`howto`),J(`modal:about`,`About & saves`,`Import or export`,`about`),J(`photo`,`Photo mode`,`Light, weather & HUD`,`settings`),J(`exit`,`Exit to title`,`Leave camp`,`play`))}function Le(e,t){let n=de.filter(t=>e.records[t].wins>0).map(e=>se[e].trophy);return Y(J(`hunts:contracts`,`Hunting contracts`,`${pe(e.xp).name} · ${e.xp} Hunter Mastery XP`,`training`,!0),J(`modal:frontier`,`Wild Frontiers`,`Expeditions, trophies & crafting`,`scenario`),J(`hunts:bestiary`,`Bestiary`,`Field notes & research`,`howto`),J(`hunts:forge`,`Blacksmith`,e.equipped?se[e.equipped].set+` equipped`:`Craft a hunting outfit`,`custom`),J(`hearth`,`My company`,`Manage companions`,`record`))+`<h3>Trophy gallery · `+n.length+` / `+de.length+`</h3><p>`+(n.length?n.join(` · `):`Your first successful harvest earns a trophy for the lodge.`)+`</p>`+(t?Y(J(`track:armory`,`Find Burr the smith`,`Armory`,`scenario`),J(`track:hall`,`Find Archivist Elm`,`Hall of Champions`,`scenario`)):Y(J(`track:lodge`,`Track lodge`,`North of the Hall of Champions`,`scenario`),J(`go:lodge`,`Visit lodge`,`Fast travel`,`play`)))}function X(e,t){return Math.hypot(e.x-t.x,e.z-t.z)}function Re(e,t){let n,r=3.8;for(let i of T){if(i.id===`lodge`&&e>=i.x&&e<i.x+9.2&&Math.abs(t-i.z)<3.1||i.id===`tavern`&&e>=i.x&&e<i.x+8.9&&Math.abs(t-i.z)<4||i.id===`mechs`&&e>=32.5&&e<=46.4&&t>=-21&&t<=-16)return i;let a=X(i,{x:e,z:t});a<r&&(n=i,r=a)}return n}function ze(e,t,n,r){return{angle:Math.atan2(r.x-e,t-r.z)+n,metres:Math.round(X({x:e,z:t},r))}}function Be(e,t,n,r){let i=w(r)??w(`command`),{terrain:a,player:o,offMap:s}=Me(e,t,n,i),c=n=>Math.round(X({x:e,z:t},n))+` m`,l=e=>`data-camp="pin:${e.id}" class="${e===i?`sel`:``}" aria-pressed="${e===i}"`;return`<div class="wc-sources">${J(`works:gather`,`Gathering sites`,`Track or travel`,`scenario`)}
    ${J(`homes`,`Golden Fox Inn`,`Homes & dining`)}
    ${J(`world-map`,`World map`,`Ascendant`,`scenario`)}
    <span>${_e.filter(e=>e.key.endsWith(`1`)).map(e=>e.name).join(` · `)}</span></div>
    <div class="wc-chart"><div class="wc-paper" role="group" aria-label="Warcamp stations">
    ${a}
    ${T.map((e,t)=>`<button ${l(e)} aria-label="${e.name}" title="${e.name} · ${c(e)}" style="${U(e.x,e.z)}">${t+1}</button>`).join(``)}
    ${o}
    </div>
    <div class="wc-index" role="group" aria-label="Station directory">${T.map((e,t)=>`<button ${l(e)}><b>${t+1}</b><span>${e.name}</span><small>${c(e)}</small></button>`).join(``)}</div>
    <div class="wc-destination">
      <p role="status"><span>${s?`Off map`:`You`}</span><strong>${i.name}</strong><span>${c(i)}</span></p>
      ${Y(J(`track:`+i.id,`Track destination`,``,`scenario`),J(`go:`+i.id,`Fast travel`,``,`play`,!0))}
      ${i.id===`armory`?J(`bench:smith`,`Visit blacksmith`):i.id===`tailor`?J(`bench:tailor`,`Visit sewing table`):``}
    </div></div>`}var Ve={gate:[`Welcoming officer`,`What’s above the gate?`,`That fox is the Crown’s oldest seal. Follow its gaze up the red stair to the war table. The smaller shields mark the way back.`],command:[`Campaign marshal`,`Why build so high?`,`You can see every valley from the gallery. On a clear day even the wardens by the falls can read our signal flags.`],armory:[`Smith`,`Who made all these kits?`,`The patrols did. Every time one comes home with a good idea, I make a new pattern. Try yours out in the training yard.`],barracks:[`Roster keeper`,`Where do the patrols sleep?`,`Upstairs. Stags by the windows, owls in the rafters. You can change your companion here and keep two outfits ready for the next march.`],tailor:[`Tailor`,`Who stitched the royal standard?`,`My grandmother and her seven sisters. The gold thread comes from rushes growing by the ford. Hold it up to the light sometime.`],training:[`Drill captain`,`Any challenges today?`,`There’s a slalom through the barrels and a thirty-second target trial. I keep your best runs right here.`],gym:[`Towel steward`,`Does Anaflow always dress like that?`,`This is her quiet outfit. Yesterday her shoulder pads had their own orchestra. Match her lifts when the diamond crosses the gold band.`],motor:[`Mechanic`,`What’s the course record?`,`I only keep your own best time. Follow the gold marks round seven gates and come to a full stop in the last bay.`],mechs:[`Mechwright`,`Why the brass bells?`,`A loose joint rings twice on the turning plates. You can hear it from the yard. My first walker jingled all the way to the bridge.`],tavern:[`Innkeeper`,`What are the house rules?`,`The chips are free. The piano takes requests. Anyone who knocks over a stool has to apologise to it by name.`],hall:[`Royal archivist`,`What’s your favourite exhibit?`,`The oldest medal was pressed from a copper kettle. A cook carried an entire field hospital across the ford, one cart at a time.`],market:[`Quartermaster`,`What’s in the wagons?`,`Waxed capes, winter blankets and a month of dried apples. If you see Cog, tell him I found his spare wheel.`],board:[`Dispatch clerk`,`Where do the orders come from?`,`Up those stairs, down the red carpet, straight from the marshal. I put the newest challenges on this board.`],infirmary:[`Camp medic`,`Can I help?`,`There’s always room on the care team. Try the field lesson, then visit the barracks to travel with Clover.`],workshop:[`Workshop foreman`,`Who built the bridge?`,`The beavers got the deck in place before the first snow. We added lanterns last spring so the night watch can find the crossing.`],lodge:[`Huntsmaster`,`Where do I start?`,`Look for Thornback’s tracks. When the hunt is over, gather what you can before heading home. Burr at the Armory can work even the toughest thornhide.`]};function Z(e){let t=w(e),[n,r,i]=Ve[e];return{place:e,name:t.host,role:n,question:r,reply:i,line:t.line}}var Q=e=>{let t=L[e];return[t.name,t.role,t.greeting,t.question,t.story,t.place]},He={clover:Q(0),bramble:Q(1),rivet:Q(2),oakStag:Q(3),wisp:Q(4),acorn:Q(5),timber:Q(6),flint:[`Flint`,`West watch`,`The marshal is at the table. Mind the fresh polish.`,`Why the red carpet?`,`To hide all the red clay the scouts bring in. Works every spring.`,`command`],june:[`Juniper`,`East watch`,`Welcome to the high court.`,`Where can I see the medals?`,`Down the steps on the eastern side. Look for the hall with the blue roof.`,`hall`],moss:[`Moss`,`Stair guard`,`I’m on the early watch. The first patrol has just gone out.`,`Where do I sign up?`,`Speak with Hazel in the barracks. She keeps every name in the roll.`,`barracks`],oak:[`Cedar`,`Stair guard`,`Evening watch at your service.`,`What’s on the board?`,`Daily assignments and progress from the field. The clerk can tell you more.`,`board`],nut:[`Filbert`,`Trail scout`,`I saved you a spot by the fire.`,`Any good stories?`,`I raced the post otter all the way from the bridge. Turns out a river counts as a shortcut.`,`fire`],fennel:[`Fennel`,`Field nurse`,`Have a rest. The fire is warm enough for two.`,`Long day?`,`Three splinters and a bruised paw. Same squirrel, all three times.`,`infirmary`],ash:[`Alder`,`Camp cook`,`Soup’s almost ready. Smells like thyme, doesn’t it?`,`What’s for supper?`,`Chestnuts, wild onions and the last of the orchard cider. Pip has a bowl waiting.`,`tavern`],iris:[`Iris`,`Millwright`,`We’ve got the west mill turning again.`,`Who helped?`,`The crew from the yard. Ask Ash about the other things they build.`,`workshop`],berry:[`Berry`,`Patrol drummer`,`One more march before supper.`,`Where’s the band?`,`At the Copper Acorn. If you hurry you might beat Pip at dice.`,`tavern`],reed:[`Rusk`,`Garage hand`,`The supply truck is nearly ready.`,`Can I take a turn?`,`Pick a vehicle by the arch. The practice track is all yours.`,`motor`],copper:[`Penny`,`Hoist operator`,`Mind the chains. I’m lowering the shoulders.`,`What hangs in your cockpit?`,`A pair of lucky dice. Copper swears they throw off the balance.`,`mechs`],yew:[`Yew`,`Trial judge`,`There goes another personal best!`,`How can I enter?`,`Speak to Briar at the entrance. You can try the gates as often as you like.`,`training`],fern:[`Sorrel`,`Herbalist`,`I’m looking for mint beside the road.`,`What’s it for?`,`Tea for the night patrol. Sage keeps a pot warm in the infirmary.`,`infirmary`],sun:[`Sunny`,`Scout`,`That board is full of new orders.`,`What are you taking?`,`Something out in the valley. You can pick a challenge of your own.`,`board`],porter:[`Tuck`,`Supply porter`,`Make way for the apple delivery!`,`Where are you headed?`,`Back to Fern. She’s the only one who knows how to stack a cart properly.`,`market`],stone:[`Bryn`,`Royal courier`,`Sealed orders for the marshal.`,`Is the pass open?`,`It is. The war table has the latest reports from every region.`,`command`],otter:[`Lin`,`Apprentice smith`,`Off to collect a fresh set of buckles.`,`Where’s the forge?`,`West of the fire. You’ll find Burr behind the counter.`,`armory`],owl:[`Mallow`,`Map reader`,`You’re just in time for the new dispatch.`,`Who writes the maps?`,`Elm keeps the originals. The old borders are fascinating.`,`hall`]};function $(e){let[t,n,r,i,a,o]=He[e];return{name:t,role:n,line:r,question:i,reply:a,place:o}}var Ue=class{step=0;answer=``;seen=new Set;person;constructor(){try{let e=JSON.parse(D().getItem(`frontline.warcamp.post.v1`)??`0`);Number.isInteger(e)&&e>=0&&e<=I.length&&(this.step=e)}catch{}}begin(e){this.person=e,this.answer=this.seen.has(e.name)?`Good to see you again. `+e.line:e.line,this.seen.add(e.name)}get target(){return this.step>0&&this.step<I.length?I[this.step][0]:``}get complete(){return this.step===I.length}get dispatch(){let e=I[this.step];return e?{place:w(e[0]),objective:e[1],number:this.step+1,total:I.length}:void 0}offer(e){let t=I[this.step];return t&&e.place===t[0]&&e.name===w(t[0]).host?t:void 0}respond(e){let t=this.person;if(!t)return;e===`ask`&&(this.answer=t.reply);let n=this.offer(t);if(e===`post`&&n){this.answer=n[2],this.step++;try{let e=JSON.stringify(this.step);if(D().setItem(ce,e),D().getItem(`frontline.warcamp.post.v1`)!==e)throw Error(`Save interrupted`);this.complete&&he(D())}catch{this.answer+=` Progress lasts for this visit.`}}}panel(){let e=this.person;if(!e)return``;let t=this.offer(e),n=w(e.place);return`<div class="wc-kicker">${e.role}</div><blockquote>“${this.answer}”</blockquote>`+(t?J(`reply:post`,t[1],`Crown courier · `+(this.step+1)+` / `+I.length,`scenario`,!0):``)+(e.name===n.host?n.id===`armory`?J(`bench:smith`,`Work the forge`,`Craft armor, tools and fittings`):n.id===`tailor`?J(`bench:tailor`,`Use the sewing table`,`Stitch clothing for your squad`):``:``)+Y(J(`reply:ask`,e.question),J(`greet`,`Wave goodbye`),J(n.id,n.name,`Open now`,`play`,!t),J(`track:`+n.id,`Show me the way`,`Follow the marker`,`scenario`))+(this.target&&!t?J(`track:`+this.target,`Continue delivery`,w(this.target).host+` · `+w(this.target).name,`record`,!0):``)+(this.complete?`<p>◆ Crown Courier · Dispatch delivered</p>`:``)}},We=JSON.stringify(_),Ge={command:`support`,armory:`rifleman`,training:`leader`,barracks:`crewman`,tailor:`scout`,motor:`engineer`,tavern:`rifleman`,hall:`marksman`,market:`crewman`,board:`scout`,infirmary:`medic`,workshop:`engineer`,gate:`leader`,lodge:`marksman`,mechs:`engineer`};function Ke(){let e=[];for(let[t,r]of Object.entries(Ge)){let{x:i,z:a,yaw:o}=w(t),s=Math.sin(o),c=Math.cos(o),l=(...n)=>e.push({cls:r,person:Z(t),stops:[n]});t===`command`?e.push({cls:r,person:Z(t),model:n,stops:[[2.48,a-1.1,2.1,8,`point`]]}):t===`board`?l(i-.72,a-1.35,.04,8,`study`):t===`gate`?l(3.1,23.5,2.55,8,`wave`):t===`training`?l(i-2.25,a-.2,-2.36,8,`point`):l(i-s*1.65+c*1.45,a-c*1.65-s*1.45,o+Math.PI+.32,8,t===`market`||t===`tavern`?`wave`:t===`motor`||t===`workshop`||t===`mechs`?`tinker`:t===`hall`||t===`barracks`||t===`infirmary`||t===`lodge`?`study`:`idle`)}function t(t,n,r,i,a,o=`idle`,s){e.push({person:$(t),cls:n,stops:[[r,i,a,8,o]],bench:o===`sit`,partner:s&&$(s).name})}for(let e of[-1,1])t(e<0?`flint`:`june`,`leader`,e*3.07,-18.65,Math.PI+e*.23),t(e<0?`moss`:`oak`,`rifleman`,e*3.48,-9.05,Math.PI+e*.39);let r=w(`fire`).x,i=w(`board`);t(`nut`,`scout`,r-2.69,-2.69,-2.32,`sit`),t(`fennel`,`medic`,r+2.69,2.69,.81,`sit`),t(`ash`,`support`,r+2.26,-.78,1.58),t(`iris`,`engineer`,-8.8,7.8,-1.25,`point`,`berry`),t(`berry`,`rifleman`,-7.38,7.55,1.86,`wave`,`iris`),t(`reed`,`crewman`,36.06,10.52,-1.46,`tinker`),t(`copper`,`crewman`,33.95,-19.68,-.41,`study`),t(`yew`,`marksman`,-45,-10,0,`cheer`),e.push({person:$(`fern`),cls:`medic`,stops:[[-3.31,15,1.51,3,`wave`],[-3.3,6,1.15,5],[-2.4,-5,1.32,5,`point`],[-2.4,6,1.5,2]]},{person:$(`sun`),cls:`scout`,stops:[[7.9,4.25,.52,4],[10.5,4.54,-1.58,2],[13.5,6,-1.35,3],[10.6,4.37,1.7,1]]},{person:$(`porter`),cls:`crewman`,crate:!0,stops:[[11.6,18.45,-1.5,4],[7,17.25,1.52,1],[2.22,16.3,2.89,1],[2,7.7,2.57,4],[2.65,17.1,-1.36,1]]},{person:$(`stone`),cls:`support`,delivery:1,stops:[[-2.6,-6.3,2.97,4],[-2.68,-18.4,.23,4],[-2.6,-6.3,2.97,3]]},{person:$(`otter`),cls:`engineer`,stops:[[-12.9,-6,1.55,4,`point`],[-5,-6,3.03,2],[5.6,-5.6,-1.4,3],[10,-6,-1.73,3],[-5.4,-6,1.55,2]]},{person:$(`owl`),cls:`marksman`,stops:[[2.78,-3,-1.5,3],[2.93,i.z,-1.72,3],[i.x+.92,i.z-.22,0,8,`study`],[2.5,i.z,1,2]]});function a(t,n,...r){e.push({person:$(t),cls:n,stops:r,daily:!0})}a(`clover`,`medic`,[-11.5,-17.5,-2.5,8,`study`],[-11.2,-15.3,-2.2,8,`wave`]),a(`bramble`,`rifleman`,[12,17,-.7,8,`wave`],[5,16,2.1,8,`point`]),a(`rivet`,`engineer`,[11.5,-17.5,2.5,8,`tinker`],[11.2,-15.3,2.3,8,`wave`]),a(`oakStag`,`support`,[14,8,-1.6,8,`point`],[11,7.3,1.65,8,`wave`]),a(`wisp`,`marksman`,[15,-6,-1.3,8,`study`],[6,-6,2,8,`study`]),a(`acorn`,`scout`,[-14,-6,1.55,8,`wave`],[-6,-6,-2.15,8,`point`]),a(`timber`,`crewman`,[39,10.5,-2.5,8,`tinker`],[38,3.8,1.5,8,`wave`]);let o=w(`gym`);return e.push({person:Z(`gym`),cls:`engineer`,stops:[[o.x+.14,o.z+4.36,.37,8,`clap`]]}),e}function qe(){let e=new o;e.box(0,1.13,-.48,.57,.41,.45,0xc88949);for(let t of[-1,1])e.box(t*.222,1.13,-.48,.065,.455,.49,6371361),e.box(0,1.125+t*.188,-.48,.61,.062,.478,7815717);return e.box(0,1.12,-.716,.51,.052,.051,0xf5bc67,0,0,.59),new S(e.build().translate(0,-1.125,.448),l)}function Je(){let e=new o;e.prim(c.ico1,0,0,0,.132,.124,.128,0xd7391d),e.prim(c.cyl6,0,.061,0,.013,.038,.014,6502166,0,0,.23),e.prim(c.ico,.024,.064,.008,.063,.02,.041,8170555,0,0,.43);let t=new S(e.build(),l);return t.name=`Orchard apple`,t}function Ye(e){let t=new o;if(e===`study`){t.box(0,1.26,-.411,.38,.266,.014,0xf4dea0,-.59);for(let e=-2;e<3;e++){let n=e*.033;t.box(-.025,1.26+n,-.401-n*.667,.187+e%2*.03,.008,.007,9003070,-.59)}t.box(.119,1.188,-.351,.043,.045,.015,0x9a2225,-.59,0,.18)}else{for(let e=0;e<12;e++){let n=e*Math.PI/6;t.box(.108*Math.cos(n),1.19+.108*Math.sin(n),-.389,.069,.047,.041,0xe8ae4c,0,0,n)}for(let e of[0,Math.PI/2])t.box(0,1.19,-.39,.215,.032,.034,0xb37539,0,0,e);t.box(0,1.19,-.39,.065,.065,.068,4600878)}let n=t.build();return e===`study`?n.translate(0,-1.26,.411):n.translate(0,-1.19,.389),new S(n,l)}function Xe(e){return e===`eat`?Je():e===`supplies`?qe():Ye(e)}function Ze(e,t,n,i,o,s){let c=t-e.x,l=n-e.z,p=Math.hypot(c,l);if(p<1e-6||i<=0)return;let m=d(c,l);e.yaw=f(e.yaw,m,i,s?3.2:4.4,8);let h=1-r(.4,1.73,Math.abs(u(e.yaw,m))),g=o.x-e.x,_=o.z-e.z,v=c*g+l*_>0?r(.32,1.65,g*g+_*_):1,y=s?3.8:5.2,b=s?2.9:4.1,x=Math.min(e.pace*h*(.32+.68*v),Math.sqrt(2*y*p)),S=e.speed+a(x-e.speed,-y*i,b*i),C=Math.min(1,(e.speed+S)*.5*i/p);e.x+=c*C,e.z+=l*C,e.speed=C===1?0:S}var Qe=class{game;clock=0;seed=i(47);crowd;shadows;basis=new v;parcels=[];leaves;speaker;point=new y;hit={t:0,nx:0,ny:0,nz:0,mat:0};talking=!1;portraitYaw=0;constructor(e){this.game=e,this.crowd=Ke().map(({cls:t,person:n,stops:r,model:i,crate:a,bench:o,daily:s,partner:c,delivery:l},u)=>{let d=new p(e,u+11,t,null,!1,i);d.root.name=n.name,d.costume(n.role);let f=s?this.shift():3*u%r.length,[m,h,g,_,v]=r[f];if(a){let e=qe();d.hold(e),this.parcels.push(e),d.emote(`carry`)}else if(o&&v){d.emote(v);let e=Je();d.hold(e,!0),this.parcels.push(e)}let y=r.find(e=>e[4]===`study`||e[4]===`tinker`)?.[4],b=y&&Ye(y);return b&&(d.hold(b),this.parcels.push(b),b.visible=!1),{actor:d,person:n,stops:r,x:m,z:h,yaw:g,wait:_*this.seed(),k:f,pending:0,gesture:u*.37,bench:o,crate:a,partner:c,prop:b,daily:s,delivery:l,attire:We,speed:0,pace:1.31+this.seed()*.63}}),this.shadows=new b(new te(1,10),new x({color:2561558,transparent:!0,opacity:.39,depthWrite:!1}),this.crowd.length),this.shadows.frustumCulled=!1,this.leaves=new b(new ee(.048),new C({color:0xffb348}),52),this.leaves.frustumCulled=!1,e.gr.scene.add(this.shadows,this.leaves)}get people(){return this.crowd.map(e=>e.person)}get batchRoots(){return this.crowd.filter(e=>!L.some(t=>t.name===e.person.name)).map(e=>e.actor.root)}get positions(){return this.crowd}*onlookers(){if(!this.speaker)for(let e of this.crowd){if(e.bench||e.crate||e.partner||e.prop?.visible||e.speed||e.delivery!==void 0)continue;let[t,n]=e.stops[e.k];Math.hypot(t-e.x,n-e.z)<1e-6&&(yield e.actor)}}syncCompany(e,t=ue()){let{look:n,regalia:r}=this.game.career.data;for(let[i,a]of L.entries()){let o=this.locate(a.name),s=e.members[i].badge??`standard`;if(!o)continue;let c=me({...n,badge:s},t,r?.equipped,a.cls),l=JSON.stringify(c);if(o.attire===l)continue;o.attire=l;let u=o.actor;o.actor=new p(this.game,u.soldier.id,a.cls,c),o.actor.root.name=u.root.name,o.actor.costume(o.person.role),o.prop&&o.actor.hold(o.prop),o.actor.emote(u.emoteName,!1),u.dispose()}}shift(){return this.game.gr.hour>=6&&this.game.gr.hour<17?0:1}celebrate(){for(let e of this.crowd)!e.crate&&!e.bench&&e.actor.emote(`cheer`,!1)}locate(e){return this.crowd.find(t=>t.person.name===e)}nearby(e,t){let n,r=1/0,i=this.game.gr.camera;for(let a of this.crowd){let o=a.x-e.x,s=a.z-e.z,c=Math.hypot(o,s);if(c>(t?6.5:3.4)||!a.actor.root.visible)continue;let l=-(o*Math.sin(e.yaw)+s*Math.cos(e.yaw))/Math.max(.01,c);if(!t&&l<.08&&c>1.32)continue;let u=a.actor.soldier.pos.y+(a.bench?.88:1.23),d=u-(e.y+1.47),f=Math.hypot(o,s,d);if(Math.abs(d)>1.7||this.game.col.raycast(e.x,e.y+1.47,e.z,o/f,d/f,s/f,f-.2,this.hit))continue;let p=c-l*1.18;if(t){let e=this.point.set(a.x,u,a.z).project(i);if(e.z<0||e.z>1)continue;let n=innerHeight/(2*Math.tan(i.fov*Math.PI/360)*Math.max(.1,i.position.distanceTo(a.actor.root.position)));if(p=Math.hypot((t.clientX-innerWidth*(1+e.x)*.5)/.48,(t.clientY-innerHeight*(1-e.y)*.5)/.94)/n,p>1)continue}p<r&&(r=p,n=a.person)}return n}engage(e){this.speaker=e;let t=this.crowd.find(t=>t.person===e);t&&!t.bench&&!t.crate&&t.actor.emote(`wave`)}wave(e){let t=this.nearby(e);if(!t)return;let n=this.locate(t.name);if(!(n.crate||n.bench))return n.actor.emote(`wave`),t.name}frame(t,n){let r=this.game.gr.camera;if(!n||!this.speaker){this.talking&&=(r.clearViewOffset(),t.visible=!0,t.tick(0,0,0,0,0,!1,!1),!1);return}let i=this.crowd.find(e=>e.person===this.speaker);this.talking||(this.talking=!0,this.portraitYaw=i.bench?i.yaw:d(t.x-i.x,t.z-i.z),t.visible=!1,t.tick(0,0,0,0,0,!1,!1));let a=i.actor.soldier.pos.y+(i.bench?.84:1.33),o=Math.sin(this.portraitYaw),s=Math.cos(this.portraitYaw),c=this.game.col.raycast(i.x,a,i.z,-o,0,-s,2.25,this.hit)?Math.max(1,this.hit.t-.17):2.25;r.position.set(i.x-o*c,a+.23,i.z-s*c),r.fov=42,r.lookAt(i.x,a,i.z);let l=innerWidth<670;r.setViewOffset(e.width,e.height,l?0:-e.width*.23,l?e.height*.275:0,e.width,e.height)}tick(e,t,n){this.clock+=e;let r=this.game.gr.camera.position,i=this.game.settings.data.quality===`low`,a=this.basis;this.shadows.count=0;for(let o of this.crowd){let{actor:s,stops:c}=o,l=(r.x-o.x)**2+(r.z-o.z)**2;if(l>5184)s.root.visible=!1;else{if(s.detailRange=i?11:18,o.pending+=e,o.pending>=(l>625?.083:l>144?.032:0)||!s.root.visible){let e=Math.min(.12,o.pending);o.pending=0;let[r,i,a,,u]=c[o.k],p=Math.hypot(r-o.x,i-o.z)>1e-6,m=o.person===this.speaker,h=o.partner&&l<289?this.locate(o.partner):void 0,_=n?.watching(s);if(s.focus=m?t:_??h??((o.x-t.x)**2+(o.z-t.z)**2<8?t:void 0),m)o.speed=0,o.bench||(o.yaw=f(o.yaw,d(t.x-o.x,t.z-o.z),e,5.4,9)),!o.crate&&!o.bench&&s.emoteName===`idle`&&s.emote(`talk`);else if(p)Ze(o,r,i,e,t,!!o.crate);else if(_)o.yaw=f(o.yaw,d(_.x-o.x,_.z-o.z),e,5.4,9);else{let n=g(s.emoteName)?d(t.x-o.x,t.z-o.z):a;if(o.yaw=f(o.yaw,n,e,4,7),o.wait-=e,o.gesture-=e,h&&h.person!==this.speaker){let e=this.clock%5<2.5==o.x<h.x?`talk`:`listen`,t=s.emoteName;t!==e&&(t===`idle`||t===`talk`||t===`listen`)&&s.emote(e)}else o.gesture<=0&&u&&u!==`idle`&&!o.bench&&l<400&&!h&&(o.gesture=8+this.seed()*11,s.emote(u));o.wait<=0&&(o.k=o.daily?this.shift():(o.k+1)%c.length,o.wait=c[o.k][3]+this.seed())}let v=this.game.terrain.heightAt(o.x,o.z),y=o.bench?v+.46:Math.max(v,this.game.col.groundTop(o.x,o.z,v)),b=s.emoteName===`tinker`;if(s.tick(e,o.x,o.z,o.yaw,o.speed,y,o.crate?-.14:.065*Math.sin(this.clock+.9*o.x)),n&&!this.speaker&&s.emoteName===`idle`){let e=p&&o.delivery===o.k&&o.x===r&&o.z===i,t=b&&!p&&o.stops[o.k][4]===`tinker`;if(e||t){let t=n.play(s,e?`delivery`:`repair`);t&&(o.wait=Math.max(o.wait,t+.3),o.gesture=Math.max(o.gesture,t+.3))}}}if(!o.bench&&l<1764){let{x:e,y:t,z:n}=s.root.position;a.position.set(e,t+.076,n),a.rotation.set(-Math.PI/2,0,-.29),a.scale.set(.43,.28,1),a.updateMatrix(),this.shadows.setMatrixAt(this.shadows.count++,a.matrix)}}}if(this.shadows.instanceMatrix.needsUpdate=!0,this.leaves.visible=!i&&!this.game.settings.data.reducedMotion,this.leaves.visible){let e=this.clock;for(let t=0;t<this.leaves.count;t++){let n=(e*.095+t*.738)%1;a.position.set(Math.sin(t*6.9)*15+n*5+Math.sin(9*n+t),4+8*(1-n),Math.cos(t*3.47)*22+Math.sin(e+t)),a.rotation.set(e*2+t,e*.56,e*1.6),a.scale.set(1.54,.127,.72),a.updateMatrix(),this.leaves.setMatrixAt(t,a.matrix)}this.leaves.instanceMatrix.needsUpdate=!0}}dispose(){for(let e of this.crowd)e.actor.dispose();for(let e of this.parcels)e.geometry.dispose();for(let e of[this.shadows,this.leaves])e.removeFromParent(),e.geometry.dispose(),e.material.dispose(),e.dispose(),s(e)}};export{De as _,J as a,Fe as c,Pe as d,Le as f,Te as g,Ie as h,Ue as i,Y as l,Re as m,Xe as n,Ne as o,ze as p,Ze as r,Be as s,Qe as t,K as u,Se as v,z as y};