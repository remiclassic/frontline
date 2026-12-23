import { afterEach, describe, expect, it, vi } from 'vitest';
import { HomePairs } from '../src/warcamp/housing/HomePairs';

afterEach(()=>{ vi.restoreAllMocks(); });

// Choose the last index on each shuffle step, leaving each pair side by side.
function deal(){
  vi.spyOn(Math,'random').mockReturnValue(.999);
  return new HomePairs();
}

describe('Woodland Pairs',()=>{
  it('starts with eight face-down tiles, no spoilers and the stored best',()=>{
    const game = deal();
    expect(game.moves).toBe(0);
    const panel = game.panel(6);
    expect(panel.match(/Face down/g)).toHaveLength(8);
    expect(panel).not.toMatch(/Fox|Acorn|Toadstool|Luna moth/);
    expect(panel).toContain('Best<b>6');
    expect(game.panel(0)).toContain('Best<b>—');
    for(let i=0;i<8;i++) expect(panel).toContain(`data-camp="life:flip:${i}"`);
    expect(panel).toContain('data-camp="life:back"');
    expect(panel).toContain('data-camp="life:shuffle"');
  });

  it('ignores invalid turns, double clicks and already matched tiles',()=>{
    const game = deal();
    expect(game.turn(0)).toBe(false);
    const open = game.panel(0);
    expect(open).toContain('Tile 1, Fox');
    for(const i of [0,-1,8,1.5,NaN,Infinity]) expect(game.turn(i)).toBe(false);
    expect(game.panel(0)).toBe(open);
    expect(game.turn(1)).toBe(false);
    expect(game.moves).toBe(1);
    const matched = game.panel(0);
    expect(matched).toContain('Tile 1, Fox, matched');
    expect(game.turn(0)).toBe(false);
    expect(game.panel(0)).toBe(matched);
  });

  it('leaves a mismatch visible until another valid turn, including a reselected tile',()=>{
    const game = deal();
    game.turn(0);
    game.turn(2);
    expect(game.moves).toBe(1);
    expect(game.panel(0).match(/hp-miss/g)).toHaveLength(2);
    game.turn(-1);
    expect(game.panel(0)).toContain('No match');
    game.turn(2);
    expect(game.panel(0)).not.toContain('Tile 1, Fox');
    expect(game.panel(0)).toContain('Tile 3, Acorn');
    game.turn(3);
    expect(game.moves).toBe(2);
    expect(game.panel(0)).toContain('1 of 4 pairs');
  });

  it('awards a win exactly once per board and can replay',()=>{
    const game = deal();
    game.turn(0);
    game.turn(3);
    for(let i=0;i<7;i++) expect(game.turn(i)).toBe(false);
    expect(game.turn(7)).toBe(true);
    expect(game.moves).toBe(5);
    expect(game.panel(5)).toContain('Play again');
    expect(game.panel(5)).toContain('4 of 4 pairs');
    for(let i=0;i<8;i++) expect(game.turn(i)).toBe(false);
    game.reset();
    expect(game.moves).toBe(0);
    expect(game.panel(5).match(/Face down/g)).toHaveLength(8);
    expect(game.panel(5)).not.toContain('Play again');
    // A repeated shuffle is rotated by one tile.
    for(const i of [7,0,1,2,3,4,5]) expect(game.turn(i)).toBe(false);
    expect(game.turn(6)).toBe(true);
    expect(game.moves).toBe(4);
    expect(game.panel(4)).toContain('Perfect game');
  });
});
