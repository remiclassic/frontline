import { discards, pack, pokerRank, rank, suit, twentyOne } from './TavernCards';

const houseStack=24, target=24, stakes=[1,3,5];
const games={
  poker:['Five-card draw','Swap up to three cards. After the draw, check or bet once. A called bet doubles the stakes. Best hand wins.',
    'Fold to give up your stake or call to match a bet. Hands from strongest to weakest go straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, one pair, high card.'],
  dice:['Pig & Whistle','Race Pip to 24. Roll to build a stash, then bank it to pass. A one on either die costs your unbanked points.',
    'Reach 24 and you win immediately. Pip takes a turn every time you bank or bust. He banks at ten unless he can win sooner.'],
  blackjack:['Blackjack','Get closer to 21 than Pip without going over. Aces count as 1 or 11. Pip stands on 17. All wins pay even money.',
    'Hit to take a card or stand to stop. Double down on your first turn to double the stake and take exactly one more card. Face cards count as ten.'],
};
type Seat=0|1;
type Poker={
  kind:'poker'; hands:number[][]; deck:number[]; turn:Seat; passing:boolean;
  marked:Set<number>; swapped:number[]; phase:'draw'|'open'|'checked'|'bet'; fold?:Seat;
};
type Dice={kind:'dice'; scores:number[]; stash:number; roll:number[]; recap:string};
type Blackjack={kind:'blackjack'; hands:number[][]; deck:number[]};
type Round=Poker|Dice|Blackjack;
const chips=(n:number)=>n+' chip'+(n===1?'':'s');
const pip=(n:number)=>['J','Q','K','A'][n-11]??String(n);
const rival=(i:Seat)=>i===0?1:0;
const choices=(...items:string[])=>`<div class="tg-actions">${items.join('')}</div>`;
const button=(action:string,label:string,attr='')=>`<button data-camp="stakes:${action}" ${attr}>${label}</button>`;
const gold='class="gold"';
const select=(name:string,label:string,selected:boolean)=>button(name,label,`aria-pressed="${selected}"`);

function die(n:number) {
  const pips=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n-1];
  return `<svg class="tg-die" role="img" aria-label="Rolled ${n}" viewBox="0 0 36 36">${
    pips.map(p=>`<circle cx="${8+p%3*10}" cy="${8+Math.floor(p/3)*10}" r="3.4" />`).join('')
  }</svg>`;
}
function card(c:number) {
  if(c<0)return '<span class="tg-card tg-back" role="img" aria-label="Face down"><i>♣</i></span>';
  const s=suit(c), symbol=['♠','♥','♣','♦'][s], value=pip(rank(c));
  const name=value+' of '+['spades','hearts','clubs','diamonds'][s];
  return `<span class="tg-card${s%2?' tg-red':''}" role="img" aria-label="${name}"><b>${value}</b><i>${symbol}</i><b>${value}</b></span>`;
}
function row(name:string,info:string,cards:string[],small=false) {
  return `<div class="tg-seat"><b>${name}</b><span>${info}</span></div>
    <div class="tg-cards${small?' tg-small':''}">${cards.join('')}</div>`;
}

/** Chips live only as long as this Warcamp. No interaction with the save,
 * camp treasury or inventory. During play both stakes are held in the pot. */
export class TavernGames {
  private table:keyof typeof games='poker';
  private opponent:'Pip'|'Berry'|'friend'='Pip';
  private wallets=[houseStack,houseStack];
  private stake=1;
  private wager=0;
  private round?:Round;
  private result?:{delta:number;reason:string};
  constructor(private random=Math.random) {}

  get chips(){return this.wallets[0];}
  get dealer(){return this.table==='poker'?this.opponent:'Pip';}
  private get local(){return this.table==='poker'&&this.opponent==='friend';}
  private get limit(){return this.local?Math.min(...this.wallets):this.chips;}
  private name(i:Seat){
    return this.local?'Player '+(i+1):i===0?'You':this.table==='poker'?this.opponent:'Pip';
  }
  leave() {
    // Void interrupted pass-and-play hands for both guests. Walking away
    // from a solo game leaves the ante with the house.
    if(this.local&&this.round&&!this.result)this.settle(0,'');
    this.round=this.result=undefined;
    this.wager=0;
  }
  private pay() {
    this.wallets[0]-=this.stake;
    if(this.local)this.wallets[1]-=this.stake;
    this.wager+=this.stake;
  }
  private settle(diff:number,reason:string) {
    const delta=Math.sign(diff)*this.wager;
    this.wallets[0]+=this.wager+delta;
    if(this.local)this.wallets[1]+=this.wager-delta;
    this.result={delta,reason};
  }
  private start() {
    this.pay();
    if(this.table==='dice') {
      this.round={kind:'dice',scores:[0,0],stash:0,roll:[],recap:'Pip insists he’s on a roll. He’s sitting on the bread basket.'};
      return;
    }
    const deck=pack(this.random), n=this.table==='poker'?5:2;
    const hands=[deck.splice(0,n),deck.splice(0,n)];
    if(this.table==='poker') {
      this.round={kind:'poker',deck,hands,turn:0,passing:this.local,marked:new Set(),swapped:[],phase:'draw'};
    } else {
      this.round={kind:'blackjack',deck,hands};
      const [you,pip]=hands.map(twentyOne);
      if(you===21||pip===21)this.settle(you-pip,you===pip?'Two blackjacks! Pip checks his sleeves.':'Blackjack!');
    }
  }
  act(action:string) {
    if(action==='poker'||action==='dice'||action==='blackjack') {
      this.leave();
      this.table=action;
      return;
    }
    if(!this.round||this.result) {
      if(action==='deal'&&this.limit>=this.stake) {
        this.leave();
        this.start();
      } else if(action==='setup')this.leave();
      else if(action==='refill'&&!this.limit) {
        this.leave();
        this.wallets=this.wallets.map(n=>n||houseStack);
      } else if(!this.round) {
        if(action==='Pip'||action==='Berry'||action==='friend')this.opponent=action;
        else if(stakes.includes(Number(action))&&Number(action)<=this.limit)this.stake=Number(action);
      }
      return;
    }
    const r=this.round;
    if(r.kind==='poker')this.playPoker(r,action);
    else if(r.kind==='dice')this.playDice(r,action);
    else this.playBlackjack(r,action);
  }

  private playPoker(r:Poker,action:string) {
    if(r.passing) {
      if(action==='ready')r.passing=false;
      return;
    }
    const turn=r.turn;
    if(r.phase==='draw') {
      if(/^swap[0-4]$/.test(action)) {
        const i=Number(action[4]);
        if(!r.marked.delete(i)&&r.marked.size<3)r.marked.add(i);
        return;
      }
      if(action!=='draw')return;
      const replace=(who:Seat,slots:number[])=>{
        for(const i of slots)r.hands[who][i]=r.deck.pop()!;
        r.swapped[who]=slots.length;
      };
      replace(turn,[...r.marked]);
      r.marked.clear();
      if(!this.local)replace(1,discards(r.hands[1]));
      if(r.swapped[1]!==undefined) {
        if(this.limit<this.stake)return this.showdown(r);
        r.phase='open';
      }
      r.turn=this.local?rival(turn):0;
    } else if(r.phase==='bet') {
      if(action==='fold') {
        r.fold=turn;
        this.settle(turn?1:-1,this.name(turn)+(turn||this.local?' folds.':' fold.'));
      } else if(action==='call') {
        this.pay();
        this.showdown(r);
      }
      return;
    } else {
      if(action==='check'&&r.phase==='checked')return this.showdown(r);
      if(action!=='bet'&&action!=='check')return;
      r.phase=action==='bet'?'bet':'checked';
      r.turn=rival(turn);
    }
    if(this.local)r.passing=true;
    else if(r.turn===1) {
      // Berry is patient. Pip bets on thin air a little too often.
      const strength=pokerRank(r.hands[1]).category;
      const bluff=this.opponent==='Pip' ? .37 : .10;
      const odds=strength>=2 ? 1 : strength===1 ? .7 : bluff;
      const bold=this.random()<odds;
      this.playPoker(r,r.phase==='bet'?(bold?'call':'fold'):(bold?'bet':'check'));
    }
  }
  private showdown(r:Poker) {
    const [a,b]=r.hands.map(pokerRank);
    if(a.category===b.category&&a.score!==b.score) {
      const i=a.ordered.findIndex((v,i)=>v!==b.ordered[i]);
      const high=Math.max(a.ordered[i],b.ordered[i]),low=Math.min(a.ordered[i],b.ordered[i]);
      return this.settle(a.score-b.score,pip(high)+' beats '+pip(low)+' on the tiebreak.');
    }
    const line=this.local?'Showdown.':a.score>b.score?'“Best of sixty-three?”':
      a.score<b.score?'“I’d tip my hat, but that’s where I keep my luck.”':'“Even the kickers? Someone fetch the twins.”';
    this.settle(a.score-b.score,line);
  }

  private playBlackjack(r:Blackjack,action:string) {
    const [you,pip]=r.hands;
    if(action==='double'&&you.length===2&&this.chips>=this.stake)this.pay();
    else if(action!=='stand'&&action!=='hit')return;
    if(action!=='stand')you.push(r.deck.pop()!);
    const total=twentyOne(you);
    if(total>21)return this.settle(-1,'Bust! The extra points go in the soup.');
    if(action==='hit'&&total<21)return;
    while(twentyOne(pip)<17)pip.push(r.deck.pop()!);
    const dealer=twentyOne(pip);
    if(dealer>21)this.settle(1,'Pip busts. “I count better with my shoes off.”');
    else this.settle(total-dealer,total===dealer?'Push. Same score, same pockets.':total+' against '+dealer+'.');
  }
  private playDice(r:Dice,action:string) {
    const toss=()=>[1+Math.floor(this.random()*6),1+Math.floor(this.random()*6)];
    let recap='';
    if(action==='roll') {
      r.roll=toss();
      if(!r.roll.includes(1)) {
        r.stash+=r.roll[0]+r.roll[1];
        if(r.scores[0]+r.stash<target)return;
        r.scores[0]+=r.stash;
        r.stash=0;
        return this.settle(1,'Pip wants a rematch. The dice have asked for a nap.');
      }
      recap='Rolled a one! Lost '+r.stash+'. ';
    } else if(action==='bank'&&r.stash) {
      r.scores[0]+=r.stash;
      recap='Banked '+r.stash+'. ';
    } else return;
    r.stash=0;
    let pot=0;
    const rolls=[];
    while(pot<10&&r.scores[1]+pot<target) {
      const dice=toss();
      rolls.push(dice.join(' + '));
      if(dice.includes(1)){pot=0;break;}
      pot+=dice[0]+dice[1];
    }
    r.scores[1]+=pot;
    r.recap=recap+'Pip rolled '+rolls.join(', then ')+(pot?' and banked '+pot+'.':' and bust!');
    if(r.scores[1]>=target)this.settle(-1,'Pip wins by a snout.');
  }

  render() {
    const r=this.round;
    const stack=(i:Seat)=>`<span class="tg-stack">${this.local?'P'+(i+1)+' · ':''}${chips(this.wallets[i])}</span>`;
    const board=!r?this.lobby():r.kind==='poker'?this.pokerBoard(r):r.kind==='dice'?this.diceBoard(r):this.blackjackBoard(r);
    const pot=r?.kind==='poker'&&r.phase==='bet'?this.stake:0;
    const note=this.local?'One device · Leaving voids the hand.':'Free play chips · Leaving forfeits the stake.';
    const [title,rules,tip]=games[this.table];
    return `<section class="tg">
      <div class="tg-head"><b>${title}</b>${stack(0)}${this.local?stack(1):''}</div>
      <div class="tg-felt">${r&&!this.result?`<div class="tg-pot">${r.kind==='poker'?'Pot · '+chips(2*this.wager+pot):'Stake · '+chips(this.wager)}</div>`:''}
        ${board}${this.result?this.outcome():''}
      </div>
      <div class="tg-footer"><button data-camp="pub:home">Back to tavern</button>
        <small>${r&&!this.result?note:'Free play chips · This visit only'}</small>
      </div>
      ${r?'<details><summary>Table rules</summary><p>'+rules+'</p>'+tip+'</details>':''}
    </section>`;
  }
  private lobby() {
    const art=this.table==='dice'?die(5)+die(3):this.table==='poker'?[-1,-1,12,25,-1].map(card).join(''):[11,25].map(card).join('');
    const players=this.table==='poker'?choices(...(['Pip','Berry','friend'] as const).map(p=>select(p,p==='friend'?'2 players · local':p,p===this.opponent))):'';
    const line=this.local?'Pass one device. Keep your cards secret until showdown.':
      this.table==='dice'?'“They were loaded once. With jam.”':this.table==='blackjack'?'“Aces are flexible. The furniture is not.”':
      this.opponent==='Pip'?'“I never bluff. Ask either of my three grandmothers.”':'“I only bet on a sure thing. And occasionally a nice hat.”';
    const bet=stakes.map(n=>button(String(n),chips(n),`aria-pressed="${n===this.stake}" ${n>this.limit?'disabled':''}`));
    return `<div class="tg-art" aria-hidden="true">${art}</div>
      <div class="tg-line">${this.local?'':this.name(1)+' · '}${line}</div>${players}
      <p>${games[this.table][1]}</p>
      <div class="tg-bets"><b>Stake</b>${bet.join('')}</div>${choices(this.startButton())}`;
  }
  private startButton() {
    if(!this.limit)return button('refill','Broke? Take '+chips(houseStack)+' on the house',gold);
    const label=this.table==='dice'?'Start race':'Deal';
    return button('deal',label+' · '+chips(this.stake),this.limit<this.stake?'disabled':gold);
  }
  private outcome() {
    const {delta,reason}=this.result!;
    const winner=delta===0?'Draw':this.local?this.name(delta>0?0:1)+' wins':delta>0?'You win':'You lose';
    const payout=delta===0?'Stakes returned':(!this.local&&delta<0?'−':'+')+chips(Math.abs(delta));
    return `<div class="tg-result" role="status"><b>${winner} · ${payout}</b> ${reason}</div>`+
      choices(button('setup',this.table==='poker'?'Seats & stakes':'Change stake'),this.startButton());
  }
  private pokerBoard(r:Poker) {
    const turn=r.turn, other=rival(turn);
    if(r.passing)return `<div class="tg-art">${card(-1).repeat(3)}</div><div class="tg-line">Pass to ${this.name(turn)}</div>`+
      '<p>Everyone else, study the ceiling.</p>'+choices(button('ready','Reveal my hand',gold));
    if(this.result)return ([1,0] as const).map(i=>{
      const show=r.fold===undefined;
      return row(this.name(i),show?pokerRank(r.hands[i]).label:'Hidden',r.hands[i].map(c=>card(show?c:-1)),!!i);
    }).join('');
    const drawing=r.phase==='draw', count=r.marked.size;
    const swaps=r.swapped[other];
    const tell=swaps===undefined?'Waiting to draw':swaps?'Drew '+swaps:'Stood pat';
    const face=row(this.name(turn),pokerRank(r.hands[turn]).label,r.hands[turn].map((c,i)=>{
      if(!drawing)return card(c);
      const marked=r.marked.has(i);
      return button('swap'+i,card(c)+(marked?'<em>Swap</em>':''),`class="tg-swap" aria-pressed="${marked}" ${!marked&&count===3?'disabled':''}`);
    }));
    const advice=drawing?'Select up to three cards to swap.':r.phase==='bet'?this.name(other)+' bet '+chips(this.stake)+'.':
      r.phase==='checked'?this.name(other)+' checked.':'Check for free or make one bet.';
    const controls=drawing?choices(button('draw',count?'Swap '+count+' & continue':'Stand pat · Keep all five',gold)):
      r.phase==='bet'?choices(button('fold','Fold'),button('call','Call · '+chips(this.stake),gold)):
      choices(button('check','Check'),button('bet','Bet · '+chips(this.stake),gold));
    return row(this.name(other),tell,Array(5).fill(card(-1)),true)+face+'<p role="status">'+advice+'</p>'+controls;
  }
  private blackjackBoard(r:Blackjack) {
    const [you,pip]=r.hands;
    const controls=this.result?'':choices(button('hit','Hit',gold),button('stand','Stand'),
      you.length===2&&this.chips>=this.stake?button('double','Double down'):'');
    return row('Pip',this.result?String(twentyOne(pip)):'Stands on 17',pip.map((c,i)=>card(!this.result&&i?-1:c)),true)+
      row('You',String(twentyOne(you)),you.map(card))+controls;
  }
  private diceBoard(r:Dice) {
    const track=(i:Seat)=>`<div class="tg-seat"><b>${this.name(i)}</b>${r.scores[i]} / ${target}</div>
      <div class="tg-track"><i style="width:${Math.min(100,100*r.scores[i]/target)}%"></i></div>`;
    const controls=this.result?'':choices(button('roll',r.stash?'Roll again':'Roll dice',gold),button('bank','Bank '+r.stash,r.stash?'':'disabled'));
    return track(1)+`<div class="tg-art">${r.roll.length?r.roll.map(die).join(''):'<b>Ready to roll?</b>'}</div>
      <div class="tg-line">${r.recap}</div>`+track(0)+(this.result?'':`<p role="status">Stash · ${r.stash} &nbsp; One on either die loses the stash!</p>`)+controls;
  }
}
