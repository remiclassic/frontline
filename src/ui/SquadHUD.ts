import { AI_STATE_NAMES } from '../sim/AI';
import type { Match } from '../sim/Match';
import type { Soldier } from '../sim/Soldier';
import { classPortrait, fillPortraits } from './Portraits';

function createRow(root: HTMLElement) {
  const doc = root.ownerDocument;
  const el = doc.createElement('div');
  const label = doc.createElement('span'), name = doc.createTextNode(''), status = doc.createElement('small');
  label.className = 'n';
  label.append(name, status);
  const distance = doc.createElement('span');
  distance.className = 'd';
  const health = doc.createElement('div'), bar = doc.createElement('i');
  health.className = 'hp';
  health.append(bar);
  root.append(el);
  return { el, label, name, status, distance, health, bar, captain:undefined as Soldier["captain"], cls: undefined as Soldier['cls'] | undefined, hp: -1 };
}

/** Distances change on most HUD ticks. Keep the rows and their portrait images
 * mounted, and store no soldier references across matches or control changes. */
export class SquadHUD {
  private readonly title: HTMLElement;
  private readonly rows: ReturnType<typeof createRow>[] = [];

  constructor(private readonly root: HTMLElement) {
    this.title = root.ownerDocument.createElement('div');
    this.title.className = 'hd';
    root.append(this.title);
  }

  update(m: Match, title: string) {
    if (this.title.textContent !== title) this.title.textContent = title;
    let index = 0;
    for (const s of m.squad) {
      if (s.isPlayer) continue;
      const row = this.rows[index++] ??= createRow(this.root);
      if (s.cls !== row.cls||row.captain!==s.captain) {
        row.captain=s.captain;
        row.cls = s.cls;
        row.el.innerHTML = classPortrait(s.cls,'ci',s.captain);
        fillPortraits(row.el);
        row.el.append(row.label, row.distance, row.health);
      }
      const cls = s.state === 'alive' ? 'sm' : 'sm ' + s.state;
      const status = m.zombies
        ? s.state === 'alive' ? Math.ceil(s.hp) + ' HP' : s.state === 'down' ? 'Down · ' + Math.ceil(s.downT) + ' s' : 'Lost'
        : s.state === 'alive' ? (m.hunt?.guard && m.time - s.lastShotT < .85 ? 'Covering fire' : s.ai ? AI_STATE_NAMES[s.ai.state] : 'In field') +
          (m.battle.morale ? ' · ' + Math.round(s.morale) + '%' : '') : s.state === 'down' ? 'Down' : 'Redeploying';
      const distance = s.state === 'dead' ? '—' : Math.round(Math.hypot(s.pos.x - m.player.pos.x, s.pos.z - m.player.pos.z)) + 'm';
      const hp = s.state === 'alive' ? s.hp : 0;
      if (row.el.className !== cls) row.el.className = cls;
      if (row.name.data !== s.name) row.name.data = s.name;
      if (row.status.textContent !== status) {row.status.textContent = status;row.status.className=status==='Following'?'routine':''}
      if (row.distance.textContent !== distance) row.distance.textContent = distance;
      if (row.hp !== hp) { row.hp = hp; row.bar.style.width = hp + '%'; }
    }
    while (this.rows.length > index) this.rows.pop()!.el.remove();
  }
}
