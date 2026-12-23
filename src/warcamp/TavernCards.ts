// One pack per hand. Each run of thirteen goes from deuce to ace.
export const rank=(card:number)=>card%13+2;
export const suit=(card:number)=>Math.floor(card/13);
export function pack(random:()=>number) {
  const cards=Array.from({length:52},(_,i)=>i);
  for(let i=51;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    [cards[i],cards[j]]=[cards[j],cards[i]];
  }
  return cards;
}

export function twentyOne(hand:number[]) {
  const sum=hand.reduce((n,c)=>n+(rank(c)===14?1:Math.min(rank(c),10)),0);
  return sum<=11&&hand.some(c=>rank(c)===14)?sum+10:sum;
}

const names=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
export function pokerRank(hand:number[]) {
  const counts=new Map<number,number>();
  for(const card of hand)counts.set(rank(card),(counts.get(rank(card))??0)+1);
  // Group size first, then rank. This orders all kickers as well as both
  // pairs, and compares a full house by its triple before looking at its pair.
  const groups=[...counts.keys()].sort((a,b)=>counts.get(b)!-counts.get(a)!||b-a);
  const wheel=groups.length===5&&groups[0]===14&&groups[1]===5;
  const straight=wheel||groups.length===5&&groups[0]-groups[4]===4;
  const flush=hand.every(c=>suit(c)===suit(hand[0]));
  const most=counts.get(groups[0]);
  const category=straight&&flush?8:most===4?7:most===3&&groups.length===2?6:
    flush?5:straight?4:most===3?3:groups.length===3?2:most===2?1:0;
  const ordered=straight?[wheel?5:groups[0]]:groups;
  let score=category;
  for(let i=0;i<5;i++)score=score*15+(ordered[i]??0);
  return {category,score,ordered,label:category===8&&groups[0]===14&&!wheel?'Royal flush':names[category]};
}

/** The innkeeper sees only their own five cards. Keep a made hand, chase
 * a four-flush, or change the three lowest cards. */
export function discards(hand:number[]) {
  const category=pokerRank(hand).category;
  if(category>=4)return [];
  const slots=hand.map((_,i)=>i);
  if(category)return slots.filter(i=>!hand.some((c,j)=>j!==i&&rank(c)===rank(hand[i])));
  const odd=slots.find(i=>hand.filter(c=>suit(c)===suit(hand[i])).length===1);
  if(odd!==undefined&&new Set(hand.map(suit)).size===2)return [odd];
  return slots.sort((a,b)=>rank(hand[a])-rank(hand[b])).slice(0,3);
}
