import { expect, test } from 'vitest';
import type { Match } from '../src/sim/Match';
import { Soldier } from '../src/sim/Soldier';
import { SquadHUD } from '../src/ui/SquadHUD';

class ElementStub {
  children: ElementStub[] = [];
  parent?: ElementStub;
  className = '';
  textContent = '';
  style = { width: '' };
  portraits: string[] = [];
  ownerDocument = {
    createElement: () => new ElementStub(),
    createTextNode: (data: string) => ({data}),
  };
  set innerHTML(markup: string) { this.portraits.push(markup); this.children = []; }
  querySelectorAll() { return []; }
  append(...children: ElementStub[]) {
    for (const child of children) child.parent = this;
    this.children.push(...children);
  }
  remove() { this.parent!.children.splice(this.parent!.children.indexOf(this), 1); }
}

test('squad distances and health update in place, including after control and roster changes', () => {
  const root = new ElementStub(), hud = new SquadHUD(root as unknown as HTMLElement);
  const player = new Soldier(0, 'A', 0, 'leader'), ally = new Soldier(1, 'B', 0, 'medic');
  player.isPlayer = true;
  player.state = ally.state = 'alive';
  const match = {player, squad: [player, ally], battle: {morale: false}} as Match;
  hud.update(match, 'Squad');
  const [title, row] = root.children;
  const [label, distance, health] = row.children;
  for (let i = 1; i <= 100; i++) {
    ally.pos.x = i;
    ally.hp = 100 - i / 2;
    hud.update(match, 'Squad');
  }
  expect(row.portraits).toHaveLength(1);
  expect(distance.textContent).toBe('100m');
  expect(health.children[0].style.width).toBe('50%');
  ally.state = 'down';
  hud.update(match, 'Squad');
  expect(row.className).toBe('sm down');
  expect(label.children[1].textContent).toBe('Down');
  expect(health.children[0].style.width).toBe('0%');
  match.player = ally;
  ally.isPlayer = true;
  player.isPlayer = false;
  hud.update(match, 'Regroup');
  expect(title.textContent).toBe('Regroup');
  expect(row.portraits).toHaveLength(2);
  expect(row.portraits[1]).not.toBe(row.portraits[0]);
  expect(label.children[0]).toHaveProperty('data', 'A');
  expect(row.className).toBe('sm');
  match.squad = [ally];
  hud.update(match, 'Regroup');
  expect(root.children).toEqual([title]);
});
