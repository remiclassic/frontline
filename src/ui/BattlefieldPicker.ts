import { atlasActivity, expeditions as atlasExpeditions } from '../world/atlas/Activities';
import { MODES, type BattleConfig } from '../config';
import { suggestedSettings, fieldModes, signatureFields } from '../core/Battlefields';
import { mapSize } from '../world/Layout';
import type { MapDef } from '../world/MapDef';
import { ATLAS_MAP_IDS, BATTLE_MAP_IDS, MAPS, SKYFALL_MAP_IDS } from '../world/maps';
import { skyfallFields } from '../core/Rotation';
import { trenchFields } from '../world/MarchTerrain';
import { mapPreview } from './MapPreview';
import { OPERATIONS, type FrontierMode } from '../sim/FrontierRules';
import './battlefields.css';

const expeditions: Record<string, FrontierMode> = {
  ironwood:'lost', shattered:'leviathan', twinfang:'hold', frostbite:'crystal',
  kingsfall:'siege', ashwick:'relic', blackhammer:'salvage',
  hollowlands: 'resource', dreadmarsh: 'leviathan', emberfall: 'crystal',
  ravenspike:'salvage', briarwood:'lost', greywatch:'relic', mourning:'night',
};
const escape = (s: string) => s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

/** Keep the browser to one row even with a large local map collection. */
export class BattlefieldPicker {
  filter = '';
  private previews?: IntersectionObserver;

  close() {
    this.previews?.disconnect();
    this.filter = '';
  }

  render(b: BattleConfig, selected: MapDef, customs: Record<string, MapDef>, low: boolean) {
    const own = Object.keys(customs).map(n=>'custom:'+n);
    const sets: Record<string,string[]> = {
      all: [...BATTLE_MAP_IDS, ...own], skyfall:skyfallFields, new: [...ATLAS_MAP_IDS,...SKYFALL_MAP_IDS,...signatureFields], trench:trenchFields,
      mode: BATTLE_MAP_IDS.filter(id=>fieldModes(MAPS[id]).includes(b.mode)), mine: own,
    };
    if (!sets[this.filter]?.length) this.filter = b.mode==='skyfall' && skyfallFields.includes(b.map) ? 'skyfall' : 'all';
    const tabs = { all:'All', skyfall:'Skyfall', new:'New', trench:'Trenchline', mode:`Best for ${MODES[b.mode].name}`, mine:'My maps' };
    const maps = sets[this.filter].map(id=>{
      const d = MAPS[id] ?? customs[id.slice(7)];
      return `<button class="mapcard ${b.map===id?'on':''}" data-act="bset" data-k="map" data-v="${escape(id)}"
        aria-pressed="${b.map===id}" title="${escape(d.biome)}"><img alt="" width="132" height="132">
        <b>${escape(d.name)}</b><i>${SKYFALL_MAP_IDS.includes(id)?'Skyfall':mapSize(d)+' m'} · ${escape(d.biome)}</i></button>`;
    });
    const battle = MAPS[b.map] && suggestedSettings(b.map, b.mode, low);
    const layer = selected.layers?.find(l=>l.id===(battle?.layer??'signature'));
    const ready = battle && Object.entries(battle).every(([k,v]) =>
      k==='layer' ? (b.layer||'standard')===v : String(b[k as keyof BattleConfig])===String(v));
    const op = expeditions[b.map];
    const featuredDrop=b.mode==='skyfall'&&b.map==='ravenspike';
    const activity=battle && atlasActivity(b.map,battle.mode);
    const settings = activity && battle ? [activity,atlasExpeditions[b.map]?'One crew · up to '+battle.teamSize:'',battle.mode==='survival'?'Survival setup':''].filter(Boolean).join(' · ') : battle ? [
      MODES[battle.mode].name, `${battle.teamSize} v ${battle.teamSize}`,
      battle.mode==='sandbox' ? 'Free play' : battle.mode==='survival' ? '5 waves' : battle.minutes+' min',
      !battle.vehicles ? 'Infantry' : battle.transport==='train' ? 'Rail' : battle.transport==='amphibian' ? 'Amphibious' : 'Vehicles',
    ].join(' · ') : '';
    return `<div class="fieldTabs" role="group" aria-label="Battlefield filters">
        ${Object.entries(tabs).filter(([id])=>sets[id].length).map(([id,name])=>`<button data-act="map-filter"
          data-v="${id}" aria-pressed="${this.filter===id}">${name} <small>${sets[id].length}</small></button>`).join('')}
        <span></span><button data-act="map-scroll" data-v="-1" aria-label="Previous maps">‹</button>
        <button data-act="map-scroll" data-v="1" aria-label="More maps">›</button>
      </div>
      <div class="maps" aria-label="Battlefields">${maps.join('')}</div>
      <div class="fieldBrief">
        ${BATTLE_MAP_IDS.includes(b.map) ? `<img class="fieldPhoto" src="./fields/${featuredDrop?'skyfall':b.map}.jpg" alt="View of ${escape(selected.name)}">` : ''}
        <div><b>${escape(selected.name)}</b>${layer ? `<small>${escape(layer.name)}</small>` : ''}
        <p>${featuredDrop?'Jump from the airship with your squad and glide to the chapel. Visit the shop before you board or during play.':escape(selected.description)}</p>
        ${battle ? `<div class="fieldFit">${ready?'Selected':'Suggested'} · ${settings}</div>` : ''}</div>
        <div class="fieldActions">
          ${battle ? `<button class="btn" data-act="map-setup" title="Set mode, layout, teams, vehicles, time, weather and rules">${ready?'Setup applied ✓':'Use setup'}</button>` : ''}
          ${op ? `<button class="ghost" data-act="map-expedition" data-v="${op}">${OPERATIONS[op].name} ↗</button>` : ''}
        </div>
      </div>`;
  }

  mount(box: HTMLElement, customs: Record<string, MapDef>) {
    const toggle=box.querySelector<HTMLButtonElement>('[data-act=battle-options]')!;
    toggle.setAttribute('aria-pressed',String(box.classList.contains('battle-options')));
    toggle.title=box.classList.contains('battle-options')?'Return to maps':'Battle settings';
    toggle.setAttribute('aria-label',toggle.title);
    const strip = box.querySelector<HTMLElement>('.maps')!;
    const selected = strip.querySelector<HTMLElement>('.on');
    if (selected) strip.scrollLeft = selected.offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2;
    // Drawing every terrain thumbnail synchronously delays the first interaction on mobile.
    this.previews?.disconnect();
    this.previews = new IntersectionObserver((entries, observer) => {
      for (const e of entries) if (e.isIntersecting && e.target.isConnected) {
        const img = e.target as HTMLImageElement, id = img.parentElement!.dataset.v!;
        if (this.filter==='skyfall' || SKYFALL_MAP_IDS.includes(id) || ATLAS_MAP_IDS.includes(id)) {
          img.style.objectFit='cover';
          img.src='./fields/'+(id==='ravenspike'?'skyfall':id)+'.jpg';
        } else img.src = mapPreview(MAPS[id] ?? customs[id.slice(7)], id);
        observer.unobserve(img);
      }
    }, { root:strip, rootMargin:'0px 132px' });
    strip.querySelectorAll('img').forEach(img=>this.previews!.observe(img));
  }
}
