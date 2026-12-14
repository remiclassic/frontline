import type { Game } from '../Game';
import { keyName } from '../core/Bindings';
import { CLASSES } from '../config';
import { CLASS_CHARACTER, characterLabel } from '../render/creatures/Species';
import type { NightDifficulty } from '../sim/ZombieSurvival';
import { classPortrait, fillPortraits } from './Portraits';
import { hollowMark } from './HollowMark';
import { nightReward, trialPath } from './NightRewards';
import { abilityIcon } from './AbilityIcons';
import './nightBrief.css';

const levels={
  story:['Story','Smaller packs · More time'],
  normal:['Normal','Full horde · 45 s to escape'],
  nightmare:['Nightmare','Faster packs · Final boss'],
};

export class NightBrief {
  private difficulty:NightDifficulty='normal';
  private crown=true;

  act(g:Game,act:string,value?:string) {
    if (act==='night-open') g.ui.openModal('zombies');
    if ((act==='night-skin'||act==='night-legend') && g.hollow.toggle(act==='night-legend'?'graveking':'dawnwoken')) {
      g.audio.award();
      if(value==='results' && g.match?.zombies)g.ui.zombieResults(g,g.match);
      else g.ui.openModal(value==='custom'?'custom':'zombies');
      document.querySelector<HTMLElement>(`[data-act="${act}"][data-v="${value}"]`)?.focus({preventScroll:true});
    }
    if(act==='night-crown' && g.hollow.owns('graveking')){
      this.crown=!this.crown;
      const toggle=document.querySelector<HTMLButtonElement>('[data-act=night-crown]');
      if(toggle){
        toggle.setAttribute('aria-pressed',String(this.crown));
        toggle.querySelector('b')!.textContent=this.crown?'On':'Off';
      }
    }
    if (act==='night-play') g.startZombies(this.difficulty,this.crown);
    if (act==='night-level' && (value==='story'||value==='normal'||value==='nightmare')) {
      this.difficulty=value;
      const brief=document.querySelector<HTMLElement>('.hnBrief');
      if(brief)brief.dataset.nightmare=String(value==='nightmare');
      for(const el of document.querySelectorAll<HTMLElement>('[data-act=night-level]'))
        el.setAttribute('aria-pressed',String(el.dataset.v===value));
    }
  }

  render(g:Game,box:HTMLElement) {
    const {cls}=g.choice;
    const revive=g.touch?'Revive':g.input.padActive?'RB':keyName(g.settings.data.binds.KeyF??'KeyF');
    const use=g.touch?'Use':g.input.padActive?'Interact':keyName(g.settings.data.binds.KeyE??'KeyE');
    const heir=g.hollow.owns('graveking');
    box.innerHTML=`<article class="hnBrief" data-nightmare="${this.difficulty==='nightmare'}">
      <header>
        <div class="hnKicker">${hollowMark} Zombie Survival</div>
        <h2>Hollow Night</h2>
        <p class="hnStory">A Brute stole the bell that calls the dawn. Board up houses, survive five waves with your squad and take it back.</p>
        <p class="hnFinale">After wave 5, the <b>Grave Sovereign</b> rises. Defeat him to open the Dawn Gate. Escape to claim his legendary skin.</p>
        <button data-act="close" aria-label="Close">×</button>
      </header>
      ${trialPath(g.hollow.powers)}
      ${nightReward(g.hollow,'brief')}
      <div class="hnPrep">
      ${heir?`<button class="hnCrown" data-act="night-crown" aria-pressed="${this.crown}" aria-label="Replace your first two abilities with Cinderfall and Hollow Crown">
        ${abilityIcon('cinderfall')}${abilityIcon('hollowCrown')}<span>Crown powers</span><i>Replace slots 1 &amp; 2</i><b>${this.crown?'On':'Off'}</b></button>`:''}
      <details><summary>Survival tips</summary>
      ${heir?`<div class="hnTactics hnBorrow">
        <div><b>Cinderfall</b><span>Aim at an infected within 30 m. Fire rains down for 2 seconds.</span></div>
        <div><b>Hollow Crown</b><span>Slow nearby undead and gain a 30 HP ward for 4 seconds.</span></div>
        <div><b>3 embers per cast</b><span>Earn embers from kills, boss damage and time in combat. Works with any skin.</span></div>
      </div>`:''}
      <div class="hnTactics">
        <div><b>Hold the house</b><span>Face a teal doorway. Press <kbd>${use}</kbd> for each plank. Your squad can pass. Breaks restore four planks.</span></div>
        <div><b>Move propane</b><span>Use <kbd>${use}</kbd> to carry or place a red tank. Shoot it when the horde crowds in. Your squad is safe.</span></div>
        <div><b>Read the street</b><span>Watch low for Skitters. Dodge the green pools and leave the Goliath’s orange circle.</span></div>
      </div><div class="hnTactics">
        <div><b>Stick together</b><span>Hold <kbd>${revive}</kbd> near a fallen ally. Your squad can rescue you too.</span></div>
        <div><b>Break the howl</b><span>Stop violet Howlers before their cry speeds up the horde.</span></div>
        <div><b>Chain five kills</b><span>Keep kills within 4 seconds to stun nearby zombies and refill your magazine.</span></div>
      </div><div class="hnTactics hnFinale">
        <div><b>Cinderfall</b><span>Move out of the blazing circles before they erupt.</span></div>
        <div><b>Hollow Crown</b><span>Run into the safe center or past the outer rim of the red ring.</span></div>
        <div><b>Grave Call</b><span>Interrupt his summons to reload your squad and deal 50% more damage for 3 seconds.</span></div>
      </div></details></div>
      <div class="hnLevels" role="group" aria-label="Survival difficulty">
        ${Object.entries(levels).map(([id,[title,desc]],i)=>`<button data-act="night-level" data-v="${id}" aria-pressed="${id===this.difficulty}">
          <b>${title}${g.hollow.escaped(id as NightDifficulty)?' ✓':''}</b><i aria-hidden="true">${'◆'.repeat(i+1)}</i><small>${desc}</small></button>`).join('')}
      </div>
      <footer>
        ${classPortrait(cls)}
        <div><strong>${characterLabel(CLASS_CHARACTER[cls]).name} · ${CLASSES[cls].name}</strong><small>Mourning Bells · Printer Street</small></div>
        <button data-act="night-play">Start survival <span aria-hidden="true">→</span></button>
      </footer>
    </article>`;
    fillPortraits(box);
  }
}
