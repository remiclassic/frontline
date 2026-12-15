import type { Match } from '../sim/Match';
import type { InfantryBar } from '../player/InfantryBar';
import { powerColor } from './PowerPreview';

type Slots=ReturnType<InfantryBar['slots']>;
type Id=Slots[number]['id'];

// Each mark is drawn in a narrow strip at both edges, behind the HUD.
// Keep the centre clear even when jumping or switching to first person.
const motifs={
  ward:'M3 57 29 72v30L3 117l-26-15V72ZM30 103l26 15v30l-26 15-26-15v-30ZM4 149l26 15v30L4 209l-26-15v-30Zm0 62 26 15v30L4 271l-26-15v-30ZM30 257l26 15v30l-26 15-26-15v-30Z',
  sonar:'M0 91q117 109 0 218M0 122q84 78 0 156M0 155q48 45 0 90M5 200h66m-28-6v12m17-16v20',
  wind:'M-5 343Q39 250 39 95 25 239-5 270ZM33 347q36-123 28-182Q63 227 33 300ZM-3 202Q30 104 27 63',
  mist:'M47 125v23m-11-11h22M16 222v33m-16-17h32m28 15v15m-7-7h14M9 106v13m-6-6h12M32 309v24m-12-12h24',
  roots:'M-3 358Q36 295 44 216l-24 39 15-92-38 93M-2 200l24-54-2-23L48 67 9 120l-9-19',
  leaves:'M1 310Q47 264 12 61M21 158q1-44 39-71-4 47-39 71ZM23 227q-41-31-33-76 31 26 33 76ZM16 279q2-36 44-54-7 39-44 54Z',
  heart:'M-2 200h13l6-16 9 36 12-77 9 65 8-18 5 10h25M0 150l14-12 5-40M0 250l14 12 5 40',
  rays:'M0 53l65 123-65-89ZM0 164l55 31-55-12ZM0 193l82 9-82 8ZM0 247l55-33-55 14ZM0 347l65-123-65 89Z',
  crystal:'M-4 176 19 80l8 61-15 58ZM11 207l41-53-16 68L3 252ZM0 249l22-18 9 24-10 53Z',
};
const styles:Record<Id,[string,keyof typeof motifs]>={
  cinderfall:['#ff9845','crystal'], hollowCrown:['#5df7dc','rays'],
  bramble:[powerColor.bramble,'ward'], echo:[powerColor.echo,'sonar'], roots:[powerColor.roots,'roots'],
  spring:[powerColor.spring,'wind'], mending:[powerColor.mending,'mist'], veil:[powerColor.veil,'leaves'],
  grapple:[powerColor.grapple,'wind'],sentry:[powerColor.sentry,'rays'],bulwark:[powerColor.bulwark,'ward'],
  rally:[powerColor.rally,'rays'],recall:[powerColor.recall,'crystal'],tracker:[powerColor.tracker,'sonar'],
  jammer:[powerColor.jammer,'crystal'],cache:[powerColor.cache,'mist'],
  leader:['#ffcf4a','rays'], rifleman:['#ff8047','heart'], medic:['#38ffc3','mist'],
  engineer:['#ffa52f','rays'], support:['#6ce2ff','rays'], marksman:['#29ccff','sonar'],
  scout:['#9bff54','wind'], crewman:['#ffc337','rays'], thornback:['#54ef80','roots'],
  frostfang:['#80f4ff','crystal'], stonemaw:['#ff9a36','crystal']
};

export const effectColor=(id:Id)=>styles[id][0];

export class CastFlare {
  private root=document.createElement('div');
  constructor(hud:HTMLElement) {
    this.root.id='castFlare';
    this.root.setAttribute('aria-hidden','true');
    this.hide();
    hud.prepend(this.root);
  }
  hide() { if (!this.root.hidden) this.root.hidden=true; }

  update(m:Match,slots:Slots,firstPerson:boolean,reduced:boolean) {
    let newest=-Infinity, effect:Slots[number]|undefined;
    for (const s of slots) {
      if (!s.readyIn) continue;
      const use='embers' in s ? m.zombies?.crown?.uses[s.id] : 'shield' in s ? m.powers[s.id] :
        m.signature?.id===s.id ? m.signature : undefined;
      if (!use || use.owner!==m.player || use.spawn!==m.player.spawnCount) continue;
      // Instant class skills still get a cast cue. Never flash on a failed
      // activation or replay an effect on changing soldiers.
      if (use.start>=newest && (!s.duration || s.activeFor)) {
        newest=use.start;
        effect=s;
      }
    }
    if (!effect) return this.hide();
    const age=m.time-newest;
    const personal=['bramble','hollowCrown','veil','spring','rifleman','scout','thornback','frostfang','stonemaw'].includes(effect.id);
    const linger=firstPerson && personal ? .58*Math.min(1,effect.activeFor*2) : 0;
    const cast=Math.min(1,age*8)*Math.min(1,Math.max(0,(1.45-age)*1.2));
    const opacity=Math.max(linger,cast*(firstPerson?.95:.66))*(reduced?.5:1);
    if (opacity<=0) return this.hide();
    if (this.root.dataset.id!==effect.id) {
      const [color,motif]=styles[effect.id];
      this.root.dataset.id=effect.id;
      this.root.style.color=color;
      const svg='<svg aria-hidden="true" viewBox="0 0 100 400" preserveAspectRatio="none">'+
        '<path d="'+motifs[motif]+'" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'+
        '<path fill="white" d="M28 80l2 9 5 2-5 1-2 9-2-9-5-1 5-2ZM60 223l2 9 5 2-5 1-2 9-2-9-5-1 5-2ZM12 306l2 7 4 2-4 1-2 7-2-7-4-1 4-2Z"/></svg>';
      this.root.innerHTML=svg+svg;
    }
    this.root.hidden=false;
    const alpha=opacity.toFixed(2);
    if (this.root.style.opacity!==alpha) this.root.style.opacity=alpha;
  }
}
