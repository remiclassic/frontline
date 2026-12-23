import { describe,expect,it } from 'vitest';
import { discards,pack,pokerRank,twentyOne } from '../src/warcamp/TavernCards';
import { TavernGames } from '../src/warcamp/TavernGames';

// Constant .999 leaves the pack ordered. The first two poker hands are
// straight flushes ending in six and jack, and the next card is an ace.
const play=(g:TavernGames,...actions:string[])=>{
  for(const a of actions)g.act(a);
  return g.render();
};
const faceCount=(html:string)=>html.match(/ of (spades|hearts|clubs|diamonds)"/g)?.length??0;

describe('Copper Acorn cards',()=>{
  it('ranks all nine classes including a low ace and orders kickers',()=>{
    expect(new Set(pack(Math.random)).size).toBe(52);
    const classes=[
      [12,8,4,2,13], [12,25,4,2,13], [12,25,2,15,13],
      [12,25,38,2,13], [12,0,14,2,3], [12,0,2,4,6],
      [12,25,38,0,13], [12,25,38,51,0], [8,9,10,11,12],
    ].map(pokerRank);
    expect(classes.map(r=>r.category)).toEqual([0,1,2,3,4,5,6,7,8]);
    expect(classes[8].label).toBe('Royal flush');
    expect(classes[4].score).toBeLessThan(pokerRank([4,0,14,2,3]).score);
    expect(pokerRank([12,25,4,2,14]).score).toBeGreaterThan(classes[1].score);
    expect(pokerRank([51,38,30,28,0]).score).toBe(classes[1].score);
    expect(pokerRank([0,13,26,12,25]).score).toBeLessThan(classes[6].score);
  });

  it('holds strong hands and never discards a pair',()=>{
    expect(discards([12,25,38,51,0])).toEqual([]);
    expect(discards([12,25,2,15,13])).toEqual([4]);
    expect(discards([12,25,4,2,13])).toEqual([2,3,4]);
    expect(discards([12,8,4,2,13])).toEqual([4]);
    expect(twentyOne([12,25,9])).toBe(12);
    expect(twentyOne([12,25,7])).toBe(21);
  });
});

describe('Copper Acorn games',()=>{
  it('lets a visitor swap at most three cards, call a bet and settle only once',()=>{
    const g=new TavernGames(()=>.999);
    const deal=play(g,'poker','Berry','3','deal','swap0','swap1','swap2','swap3');
    expect(deal).toContain('Swap 3 & continue');
    expect(faceCount(deal)).toBe(5);
    expect(play(g,'swap2','swap1','swap0','draw','check')).toContain('Berry bet 3 chips');
    const result=play(g,'call','call','refill');
    expect(faceCount(result)).toBe(10);
    expect(result).toContain('J beats 6 on the tiebreak.');
    expect(g.chips).toBe(18);
    expect(play(g,'deal','draw','check','fold')).toContain('You fold.');
    expect(g.chips).toBe(15);
  });

  it('hides both hands on every pass, settles the two wallets and voids an interrupted game',()=>{
    const g=new TavernGames(()=>.999);
    const pass=play(g,'poker','friend','5','deal');
    expect(pass).toContain('Pass to Player 1');
    expect(faceCount(pass)).toBe(0);
    expect(faceCount(play(g,'ready'))).toBe(5);
    expect(faceCount(play(g,'draw','draw'))).toBe(0);
    expect(play(g,'ready')).not.toContain('2 of spades');
    expect(faceCount(play(g,'draw'))).toBe(0);
    expect(faceCount(play(g,'ready','bet'))).toBe(0);
    const result=play(g,'ready','call');
    expect(result).toContain('P2 · 34 chips');
    expect(g.chips).toBe(14);
    play(g,'deal','ready','swap1');
    g.leave();
    expect(g.chips).toBe(14);
    expect(g.render()).not.toContain('stakes:swap');
  });

  it('hides the dealer card, charges a double only on the first decision and shares chips between tables',()=>{
    const g=new TavernGames(()=>.999);
    const deal=play(g,'blackjack','5','deal');
    expect(faceCount(deal)).toBe(3);
    expect(deal).not.toContain('5 of spades');
    expect(play(g,'double')).toContain('16 against 19');
    expect(g.chips).toBe(14);
    play(g,'deal','hit','double');
    expect(g.chips).toBe(9);
    g.leave();
    expect(play(g,'dice')).toContain('9 chips');
  });

  it('banks dice, loses only the stash on a one, and races to 24',()=>{
    const rolls=[6,6,1,4,3,3,1,6,1,1,6,6];
    const g=new TavernGames(()=>((rolls.shift()??1)-1)/6);
    expect(play(g,'dice','deal','roll','bank')).toContain('12 / 24');
    const loss=play(g,'roll','roll');
    expect(loss).toContain('Lost 6.');
    expect(loss).toContain('12 / 24');
    expect(play(g,'roll')).toContain('You win');
    expect(g.chips).toBe(25);
  });

  it('skips betting when a wallet is short and offers free chips only at zero',()=>{
    const g=new TavernGames(()=>.999);
    play(g,'poker','5','deal','draw','bet','deal','draw','bet');
    expect(g.chips).toBe(4);
    play(g,'deal','refill');
    expect(g.chips).toBe(4);
    expect(play(g,'setup','3','deal','draw')).toContain('You lose');
    expect(play(g,'setup','1','deal','draw')).toContain('stakes:refill');
    expect(g.chips).toBe(0);
    play(g,'refill','refill');
    expect(g.chips).toBe(24);
  });
});
