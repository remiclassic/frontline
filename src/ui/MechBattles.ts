import type { Game } from '../Game';
import { DIFFICULTY, DIFFICULTY_IDS, MECH_MODE_IDS, MODES, type Difficulty, type MechMode } from '../config';
import { fieldBattle } from '../core/Battlefields';
import { keyName } from '../core/Bindings';
import { MECH_FRAMES } from '../core/Mechs';
import { MAPS, MECH_MAP_IDS } from '../world/maps';
import { ARENA_PIECES } from '../world/maps/mechArenas';
import './mechBattles.css';

const sizes=[4,6,8];
const seal=`<svg viewBox="0 0 60 60" aria-hidden="true" fill="currentColor">
  <path d="M30 2 54 12v17q-2 16-24 29Q8 45 6 29V12ZM9 14v15q2 15 21 25 19-10 21-25V14L30 6z" fill-rule="evenodd"/>
  <path d="M22 14h16l5 10-5 13-8 4-8-4-5-13zm2 4-2 6h16l-2-6zm0 11 2 6h2v-6zm8 0v6h2l2-6z" fill-rule="evenodd"/>
  <path d="m13 19 6-2-4 8 4 12-6-5zm34 0-6-2 4 8-4 12 6-5zM21 40l9 5 9-5-9 10z"/>
</svg>`;

/** Terrain, lanes, spawn pads and hard cover drawn directly from the same
 * data used by the arena builder. Only Control paints capture rings. */
function chart(id:string,mode:MechMode) {
  const m=MAPS[id];
  return `<svg viewBox="${id==='amber'?'-336 -227 672 454':'-192 -130 384 260'}"  role="img" aria-label="${m.name} tactical chart">
    <defs>
      <pattern id="mbGrid" width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M24 0H0V24" fill="none" stroke="#edd393" stroke-opacity=".18" />
      </pattern>
      <pattern id="mbHatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <rect width="2.2" height="5" fill="#f7ddaa" opacity=".36"/>
      </pattern>
    </defs>
    <rect x="-192" y="-130" width="384" height="260" fill="url(#mbGrid)"/>
    <g fill="none" stroke="currentColor" opacity=".24">
      ${m.terrain.hills?.map(h=>[.4,.63,.86,1.09].map(k=>`<ellipse cx="${h.x}" cy="${h.z}" rx="${h.r*k*1.25}" ry="${h.r*k}"/>`).join('')).join('')}
    </g>
    ${m.terrain.ponds?.map(p=>`<circle cx="${p.x}" cy="${p.z}" r="${p.r}" fill="#81d1ee" opacity=".38"/>`).join('')??''}
    <g fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" opacity=".51">
      ${m.roads.map(path=>`<polyline points="${path.join(' ')}"/>`).join('')}
    </g>
    ${ARENA_PIECES[id].map(([x,z,w,d,,k])=>`<rect x="${x-w/2}" y="${z-d/2}" width="${w}" height="${d}" fill="url(#mbHatch)" stroke="currentColor" stroke-width="${k==='tower'?1.8:1}"/>`).join('')}
    ${m.hq.map(({x,z},i)=>`<g transform="translate(${x} ${z})" fill="var(--${i?'enemy':'friend'})">
      <path d="M-13-14H13V5L0 16-13 5Z" stroke="#e9f0eb" stroke-width="1.5"/>
      <path d="M-8 -8H-4V-3H-2V-8H2V-3H4V-8H8V5H2V0H-2V5H-8Z" fill="#131824"/>
    </g>`).join('')}
    ${mode==='mechcontrol'?m.objectives.map(o=>`<g transform="translate(${o.x} ${o.z})">
      <circle r="${o.r}" fill="#181c23" stroke="#ffe0a4" stroke-width="2" stroke-dasharray="4 2"/>
      <text y="7" text-anchor="middle" font-family="Georgia" font-weight="bold" font-size="21" fill="#ffe0a4">${o.id}</text>
    </g>`).join(''):''}
    <path fill="#ffe0a4" d="M-172-117l7 20-7-5-7 5z"/><text x="-172" y="-83" text-anchor="middle" fill="#ffe0a4" font-size="13">N</text>
  </svg>`;
}

export class MechBattles {
  private arena=MECH_MAP_IDS[0];
  private mode:MechMode='mechclash';
  private size=0;
  private difficulty:Difficulty='normal';

  open(g:Game,arena?:string) {
    if(arena && MECH_MAP_IDS.includes(arena))this.arena=arena;
    if(!this.size) {
      this.size=g.settings.data.quality==='low'?4:6;
      this.difficulty=g.battle.difficulty;
    }
    g.ui.openModal('mechBattles');
  }

  render(g:Game,box:HTMLElement) {
    const frame=MECH_FRAMES[g.mech.frame];
    const page=document.createElement('section');
    page.className='mbPage';
    page.setAttribute('aria-label','Mech Battles');
    box.replaceChildren(page);
    page.innerHTML=`
      <header>${seal}<h2>Mech Battles</h2><span>Solo with AI · Mechs only</span>
        <button data-act="close" class="ghost" aria-label="Close">×</button></header>
      <div class="mbMaps" role="group" aria-label="Arena">
        ${MECH_MAP_IDS.map(id=>`<button data-arena="${id}"><img src="./fields/${id}.jpg" alt="">
        <span><small>${MAPS[id].biome}</small><strong>${MAPS[id].name}</strong></span></button>`).join('')}
      </div>
      <aside class="mbPlan"><div class="mbChart"></div><p></p></aside>
      <section class="mbSetup"><div class="mbModes" role="group" aria-label="Mode">
        ${MECH_MODE_IDS.map(id=>`<button data-rule="${id}"><strong>${MODES[id].name}</strong>
          <span>${MODES[id].desc}</span></button>`).join('')}</div>
        <div class="mbOptions" role="group" aria-label="Battle size"><small>Teams</small>
          ${sizes.map(n=>`<button data-force="${n}">${n} v ${n}</button>`).join('')}</div>
        <div class="mbOptions" role="group" aria-label="Enemy difficulty"><small>Enemy AI</small>
          ${DIFFICULTY_IDS.map(id=>`<button data-level="${id}">${DIFFICULTY[id].name}</button>`).join('')}</div>
      </section>
      <footer><div class="mbPilot"><small>Your mech</small><strong>${frame.name}</strong></div>
        <button class="ghost" data-hangar>Customize</button>
        <div class="mbControls">${g.input.touchMode?frame.ability:'<kbd></kbd> '+frame.ability+' &nbsp; <kbd></kbd> Camera'}</div>
        <button class="btn primary" data-arena-start>Start battle <small></small></button></footer>`;
    page.querySelectorAll('kbd').forEach((el,i)=>{
      const code=i?'KeyC':'KeyF';
      el.textContent=keyName(g.settings.data.binds[code]||code);
    });
    const update=()=>{
      for(const [attr,value] of [['arena',this.arena],['rule',this.mode],['force',String(this.size)],['level',this.difficulty]]) {
        page.querySelectorAll<HTMLButtonElement>('[data-'+attr+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[attr]===value)));
      }
      page.dataset.field=this.arena;
      page.querySelector('.mbChart')!.innerHTML=chart(this.arena,this.mode);
      page.querySelector('aside p')!.textContent=MAPS[this.arena].description;
      page.querySelector('[data-arena-start] small')!.textContent=this.size+' v '+this.size+' · 10 min';
    };
    update();
    page.onclick=e=>{
      const button=(e.target as Element).closest('button');
      if(!button||button.dataset.act)return;
      g.audio.uiClick();
      const d=button.dataset;
      if(d.arenaStart!==undefined) {
        const preset=fieldBattle(this.arena,this.mode);
        preset.teamSize=this.size;
        preset.difficulty=this.difficulty;
        g.choice.team=0;
        g.ui.closeModal();
        g.startMatch(false,false,preset);
      } else if(d.hangar!==undefined)g.ui.mech.open(g);
      else {
        if(d.arena)this.arena=d.arena;
        if(d.rule)this.mode=d.rule as MechMode;
        if(d.force)this.size=Number(d.force);
        if(d.level)this.difficulty=d.level as Difficulty;
        update();
      }
    };
  }
}
