import type { Game } from '../Game';
import { keyName } from '../core/Bindings';
import { fieldBattle } from '../core/Battlefields';
import { MAPS } from '../world/maps';
import { TEAM_SIZES } from '../config';
import './colossus.css';

export const ironSeal = `<svg class="ironSeal" aria-hidden="true" viewBox="0 0 64 64" fill="currentColor">
  <path d="M32 1 58 12v20Q53 53 32 63 11 53 6 32V12zM9 14v18q5 18 23 28 18-10 23-28V14L32 5z" fill-rule="evenodd"/>
  <path d="m12 17 11 5 9-9 9 9 11-5-4 15-7 5-4 12-5 4-5-4-4-12-7-5z"/>
  <path d="m18 27 9 3 2 5-8-3zm28 0-9 3-2 5 8-3zM28 43h8l-4 5z" fill="#182123"/>
</svg>`;

export const sectorOrders = [
  'Wake the core at the camp',
  'Take the trench command post',
  'Cross the gorge by palm or bridge',
  'Clear the rubble in the high street',
  'Ride a hand to the upper terrace',
  'Cover the breach at the gate',
  'Hold the sanctuary with your escort',
];

export const ironSizes=TEAM_SIZES.filter(n=>n>=12);

export class IronBrief {
  private duel=false;
  private size=20;
  open(game:Game,duel=false) {
    this.duel=duel;
    this.size=game.settings.data.quality==='low'?12:20;
    game.ui.openModal('iron');
  }
  act(g:Game,act:string,value:string) {
    if(act==='iron-open'){this.open(g);return;}
    if(act==='iron-mode'||act==='iron-size'){
      if(act==='iron-mode')this.duel=value==='duel';
      else if(ironSizes.includes(+value))this.size=+value;
      this.sync(document.getElementById('modalBox')!);
      return;
    }
    const b=fieldBattle('titans-reach',this.duel?'duel':'breakthrough');
    b.teamSize=this.size;
    if(act==='iron-custom'){
      Object.assign(g.battle,b,{difficulty:g.battle.difficulty,factions:g.battle.factions});
      g.ui.openModal('battle');
    } else if(act==='iron-play'){
      g.ui.closeModal();
      g.choice.team=0;
      g.startMatch(false,false,b);
    }
  }
  private sync(box:HTMLElement){
    const mode=this.duel?'duel':'breakthrough';
    box.querySelectorAll<HTMLButtonElement>('[data-act="iron-mode"],[data-act="iron-size"]').forEach(el=>{
      el.setAttribute('aria-pressed',String(el.dataset.v===mode||el.dataset.v===String(this.size)));
    });
    box.querySelector('.ironLead')!.textContent=this.duel?
      'Two Colossi converge on the Broken City. Capture the next linked sector and hold the majority to drain enemy tickets.':
      'Escort the Iron Colossus from the encampment to the sanctuary. Join the other side at deployment to defend the pass.';
    box.querySelector('.ironForce')!.textContent=(this.duel?'15':'30')+' MIN  /  '+this.size+' v '+this.size;
    box.classList.toggle('ironDuel',this.duel);
  }
  render(g:Game,box:HTMLElement){
    const map=MAPS['titans-reach'];
    const key=keyName(g.settings.data.binds.Comma||'Comma');
    box.innerHTML=`<div class="ironPage">
      <div class="ironArt">
        <div class="ironStamp">${ironSeal}<span>Frontline<br><strong>Woodland Realms</strong></span></div>
        <div class="ironTitle"><div>Operation</div><h2>Iron Colossus</h2></div>
      </div>
      <aside class="ironRoute">
        <header><div><small>BATTLEFIELD</small><h3>Titan’s Reach</h3></div><button aria-label="Close" data-act="close">×</button></header>
        <ol>${map.objectives.map((o,i)=>`<li><em><span>${o.id}</span></em><div><strong>${o.name}</strong><span>${sectorOrders[i]}</span></div></li>`).join('')}</ol>
      </aside>
      <div class="ironSetup">
        <div class="ironModes" role="group" aria-label="Game mode">
          <button data-act="iron-mode" data-v="breakthrough">Colossus Breakthrough</button>
          <button data-act="iron-mode" data-v="duel">Clash of Colossi</button>
        </div>
        <p class="ironLead"></p>
        <div class="ironSize" role="group" aria-label="Soldiers per side"><small>PER SIDE</small>${ironSizes.map(n=>`<button data-act="iron-size" data-v="${n}">${n}</button>`).join('')}<span>Solo with AI</span></div>
      </div>
      <footer><span>${g.input.touchMode?'Tap Colossus for orders · Use to interact':'Hold <kbd>'+(key===','?'Comma':key)+'</kbd> for orders · <kbd>'+keyName(g.settings.data.binds.KeyE||'KeyE')+'</kbd> to interact'}</span>
        <button data-act="iron-custom">Custom rules</button>
        <button class="ironPlay" data-act="iron-play">Start battle <small class="ironForce"></small></button>
      </footer>
    </div>`;
    this.sync(box);
  }
}
