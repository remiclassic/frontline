import { gameDialog } from './ScreenExit';
import type { Game } from '../Game';
import type { Match } from '../sim/Match';
import { paths, type Path, type SectorRewards } from '../sim/SectorRewards';
import heroes from './sectorHeroes.webp';
import './sectorChoice.css';

const insignia: Record<Path, string> = {
  Vanguard: 'M16 2 28 7v8q0 9-12 15Q4 24 4 15V7z M16 8v14 M9 15h14',
  Commander: 'M3 10l7 5 6-10 6 10 7-5-4 13H7z M8 27h16',
  Scout: 'M3 29 23 9 M10 22C6 10 14 4 29 3l-2 8-7 2 5 2q-5 10-15 7Z',
};

/** The battle clock stops while the player reads. Use the same input lock
 * lifecycle as the shop, without mounting a second menu behind the dialog. */
export class SectorChoice {
  private panel = gameDialog('sectorChoice', true);
  private delay = 2;
  private buttons: HTMLButtonElement[] = [];

  constructor(private game: Game, private m: Match, private rewards: SectorRewards) {
    const panel = this.panel;
    // Warm the shared portrait strip during deployment, before the first reward.
    const art = new Image();
    art.src = heroes;
    panel.style.setProperty('--heroes', `url("${art.src}")`);
    panel.setAttribute('aria-labelledby', 'sectorTitle');
    panel.setAttribute('aria-describedby', 'sectorDuration');
    panel.oncancel = e => { e.preventDefault(); this.finish(); };
    panel.onkeydown = e => {
      e.stopPropagation();
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if (/^Digit[123]$/.test(e.code)) this.finish(paths[Number(e.code.at(-1)) - 1]);
      else if (e.code.startsWith('Arrow')) {
        e.preventDefault();
        this.step(e.code === 'ArrowLeft' || e.code === 'ArrowUp' ? -1 : 1);
      }
    };
    document.body.append(panel);
  }

  update(dt: number) {
    const {game: g, m, rewards: r} = this, secured = r.pending;
    if (!secured || m.over || m.player.state !== 'alive' || m.player.team !== 0 ||
        g.ui.modalOpen || g.ui.mapOpen || g.ui.radialOpen || g.ui.scoreOpen || this.panel.open) return;
    this.delay -= dt;
    if (this.delay > 0) return;
    const details: Record<Path, [string, string, string]> = {
      Vanguard: [`${r.protection + 7}%`, 'less damage taken', 'Heal 30 HP now'],
      Commander: [`${r.squadHealing + 2} HP/s`, 'for allies in your squad within 18 m', 'Recruit an ally if space allows'],
      Scout: [`${r.recovery + 25}%`, 'faster stamina and ability recovery', 'Refill stamina now'],
    };
    g.pause(false);
    this.panel.innerHTML = `<header></header><h2 id="sectorTitle">Choose an upgrade</h2>
      <p id="sectorDuration">Upgrades stack and last until the battle ends.</p>
      <div class="paths">${paths.map((path, i) => {
        const [stat, effect, bonus] = details[path];
        return `<button class="path" type="button" data-path="${path}">
          <span class="hero" aria-hidden="true"></span>
          <span class="crest" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="${insignia[path]}"/></svg></span>
          <span class="path-name">${path}</span>
          <span class="rank">Rank ${r.ranks[path] + 1}</span>
          <span class="effect"><strong>${stat}</strong> ${effect}</span>
          <span class="bonus">${bonus}</span>
          ${g.touch || g.input.padActive ? '' : '<kbd aria-hidden="true">' + (i + 1) + '</kbd>'}
        </button>`;
      }).join('')}</div>
      <footer><span></span><button type="button" class="later">Remind me in 15s</button></footer>`;
    this.panel.querySelector('header')!.textContent = secured.def.name + ' secured';
    this.panel.querySelector('footer span')!.textContent = m.mode.status(m, 0);
    this.buttons = [...this.panel.querySelectorAll('button')];
    this.buttons.forEach((button, i) => button.onclick = () => this.finish(paths[i]));
    this.panel.showModal();
  }

  private step(direction: number) {
    const i = this.buttons.indexOf(document.activeElement as HTMLButtonElement);
    this.buttons[(i + direction + this.buttons.length) % this.buttons.length].focus();
  }

  // Controller edges arrive through Input instead of the native dialog.
  key(code: string) {
    if (!this.panel.open) return false;
    if (code === 'KeyA' || code === 'KeyW' || code === 'Digit1') this.step(-1);
    if (code === 'KeyD' || code === 'KeyS' || code === 'Digit2') this.step(1);
    if (code === 'Space') this.buttons.find(b => b === document.activeElement)?.click();
    if (code === 'Escape' || code === 'KeyC') this.finish();
    return true;
  }

  private finish(path?: Path) {
    if (!this.panel.open) return;
    const g = this.game;
    this.panel.close();
    this.delay = path ? 2 : 15;
    if (path && this.rewards.choose(path)) {
      g.audio.resupply();
      g.ui.toast(path + ' · Rank ' + this.rewards.ranks[path], this.m.mode.status(this.m, 0), 'f');
    }
    g.input.endFrame();
    g.resume();
  }

  dispose() {
    this.panel.close();
    this.panel.remove();
  }
}
