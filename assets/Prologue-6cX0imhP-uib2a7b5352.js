import * as uiExit from "./screen-exit-uib2a7b5352.js";
function e(){let e=(e,t)=>Array.from({length:e},(e,n)=>t(n)).join(``),t=(t,n,r,i)=>`<g fill="${r}">${e(102,e=>{let r=e*16-10,a=t-n*Math.abs(r-820)/820+19*Math.sin(e*.23);return`<use href="#fir" transform="translate(${r} ${a}) scale(${i*(.6+.4*Math.sin(e*23))})"/><path d="M${r-9} ${a-6}h19v600h-19z"/>`})}</g>`;return`<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#16213f"/><stop offset=".35" stop-color="#ab6872"/><stop offset=".62" stop-color="#ffd17e"/></linearGradient>
      <linearGradient id="brass"><stop stop-color="#75432c"/><stop offset=".5" stop-color="#ffa537"/><stop offset=".83" stop-color="#ffec99"/><stop offset="1" stop-color="#986237"/></linearGradient>
      <radialGradient id="haze"><stop stop-color="#ffd188" stop-opacity=".65"/><stop offset="1" stop-color="#ffb37a" stop-opacity="0"/></radialGradient>
      <path id="fir" d="M0-155 -24-86 -11-92 -36-41 -19-48 -49 7 49 7 19-48 36-41 11-92 24-86Z"/>
      <g id="house"><path fill="#583746" d="M-38 0V-44L0-73 38-44V0Z"/><path fill="#302537" d="M-50-39 0-86 50-39 0-62Z M19-78h9v29h-9Z"/><path fill="#ffd487" d="M-24-31h11v15h-11z M14-31h11v15H14z M-4-51h8v10h-8z"/></g>
    </defs>
    <path fill="url(#dusk)" d="M0 0h1600v900H0z"/>
    ${e(115,e=>`<circle cx="${e*541%1600}" cy="${e*e*7%337}" r="${.5+e%3*.44}" fill="#ffebce" opacity=".66"/>`)}
    <circle fill="url(#haze)" cx="924" cy="335" r="385"/><circle fill="#ffeac0" cx="924" cy="335" r="94"/>
    <path fill="#ae6665" d="M0 212 310 400 505 282 738 450 973 396 1132 289 1430 420 1600 210V800H0Z"/>
    <path fill="#684862" d="M0 170 169 255 343 410 451 371 795 515 1056 450 1184 382 1257 399 1505 202 1600 310V790H0Z"/>
    ${t(557,212,`#493853`,.63)}
    <ellipse fill="url(#haze)" cx="810" cy="532" rx="760" ry="155"/>
    ${t(614,161,`#312c45`,.72)}
    ${e(26,e=>`<use href="#house" transform="translate(${270+e*43} ${586+Math.sin(e*64)*20+e%3*19}) scale(${.67+e%4*.12})"/>`)}
    <g fill="#251f32"><path d="M742 625V447H858V625Z M746 450V316H760V450Z M840 450V316H854V450Z M713 322L766 277 800 175 834 277 887 322Z"/>
    <path fill="#9a4e42" d="M800 175 834 277 887 322 837 297Z"/><path d="M800 190v-79" stroke="#241e30" stroke-width="6"/>
    <path fill="#a33b39" d="M803 115Q843 98 898 118L870 131 897 146Q850 129 803 151Z"/>
    <path stroke="#e5a759" stroke-width="6" d="M724 319H876M731 445H869"/>
    <g class="opening-bell"><circle cx="800" cy="419" r="12" fill="#653f31"/><path fill="url(#brass)" d="M795 321h10v24Q826 347 827 380L830 399 840 415H760L770 399 773 380Q774 347 795 345Z"/><path d="M771 398H829" stroke="#83482b" stroke-width="4"/></g>
    <path fill="#ffd596" d="M775 475h13v31h-13z M812 475h13v31h-13z"/></g>
    ${t(733,243,`#171b31`,1.12)}
    <g class="opening-near" fill="#0d1325">${t(950,405,`#0d1325`,2.2)}</g>
    </svg>`}var t=[[`The Western Front`,`At dusk, eight towns answer the roll call.`],[`The ninth bell`,`Then a bell rings from the valley below.`],[`Graft`,`The flood map says “vacant”. Someone is ringing that bell.`]];async function n(n){let r=uiExit.gameDialog("opening");r.setAttribute(`aria-label`,`The Ninth Bell`),r.innerHTML=e()+`<div class="opening-copy" aria-live="polite"></div>
    <footer><span>Frontline &nbsp; / &nbsp; The Ninth Bell</span><button>Skip intro &nbsp; →</button></footer><i></i>`,r.classList.toggle(`still`,n.settings.data.reducedMotion||matchMedia(`(prefers-reduced-motion: reduce)`).matches),document.body.append(r);try{r.showModal(),await new Promise(e=>{let i=0,a=0,o=()=>{clearTimeout(a),e()};r.oncancel=e=>{e.preventDefault(),o()},r.onkeydown=e=>e.stopPropagation(),r.querySelector(`button`).onclick=o;function s(){if(i===t.length)return o();let[e,c]=t[i];r.querySelector(`.opening-copy`).innerHTML=`<section><h1>${e}</h1><p>${c}</p></section>`,i&&n.audio.archiveBell(i-1),i++,a=window.setTimeout(s,4800)}s()})}finally{r.close(),n.input.endFrame()}}export{n as prologue};