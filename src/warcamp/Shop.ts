import type { Career } from '../core/Career';
import { fullSet, LAURELS, parts, REGALIA, sets, type Piece, type RegaliaId } from '../core/Regalia';
import { warIcon } from '../ui/WarTableIcons';

// The same silhouettes as the three crowns. Each crest is inlaid over
// a lacquered shield and a cut stone in the collection's enamel colour.
const pair=(d:string)=>`<path d="${d}"/><path transform="translate(100 0) scale(-1 1)" d="${d}"/>`;
const heraldry={
  wildwood:pair('M49 71L38 58 24 49 15 31 17 17 22 32 31 38 28 22 34 9 35 28 40 37 45 22 46 32 41 46 35 42 25 39 31 46 44 53Z M43 72Q23 70 16 52Q36 54 43 72M47 78Q31 86 21 70Z')
    +'<path d="M50 14L56 32 50 41 44 32Z"/>',
  dawn:pair('M41 57L31 44 6 29 13 45 30 51 10 48 18 59 35 60 18 62 28 70 44 65 29 75 38 78 48 68Z M48 35L39 18 40 37 25 26 34 45Z')
    +'<path d="M50 4L56 29 50 35 44 29Z M50 69L57 79 50 90 43 79Z"/><circle cx="50" cy="51" r="15"/>',
  eclipse:pair('M48 80Q7 72 19 29Q21 21 31 14Q10 56 48 69Z M36 81L14 71 22 70 8 54 15 55 6 35Q9 64 36 81Z')
    +'<path d="M50 7L55 31 72 37 55 43 50 61 45 43 28 37 45 31Z M50 79L55 85 50 92 45 85Z"/>',
};
function crest(id:RegaliaId) {
  const y=id==='eclipse'?38:id==='wildwood'?56:51;
  return `<svg class="royal-crest" viewBox="0 0 100 100" aria-hidden="true">
    <defs><linearGradient id="metal-${id}" x2="0" y2="1">
      <stop stop-color="#fff8cb"/><stop offset=".42" stop-color="var(--metal)"/>
      <stop offset=".78" stop-color="var(--burnish)"/><stop offset="1" stop-color="var(--metal)"/>
    </linearGradient></defs>
    <path fill="#0a0b16" fill-opacity=".48" stroke="var(--metal)" stroke-opacity=".5" d="M50 6L86 19 81 63 50 92 19 63 14 19Z"/>
    <g fill="url(#metal-${id})" stroke="#271710" stroke-width=".65">${heraldry[id]}</g>
    <g transform="translate(50 ${y})"><path fill="var(--jewel)" stroke="#fff1b5" stroke-width="2" d="M0 -14L9 0 0 14 -9 0Z"/>
    <path fill="#10092688" d="M0 13V0H8Z"/><path fill="#fff9" d="M-8 0H0V-13Z"/></g></svg>`;
}
export const coin=`<svg class="laurels" aria-hidden="true" viewBox="0 0 36 36">
  <circle cx="18" cy="18" r="16" stroke="#ffe3a1" stroke-width="1.5" fill="url(#wc-gold)"/>
  <circle cx="18" cy="18" r="12.5" fill="#69300e" stroke="#ae641e" stroke-width="2"/>
  <path fill="#ffe59b" d="M18 6L22 16 18 23 14 16Z M17 29Q6 24 8 14L12 19 12 13 15 22 13 22Z M19 29Q30 24 28 14L24 19 24 13 21 22 23 22Z"/>
</svg>`;
const gear={crown:'helmet',shoulders:'shoulders',plate:'uniform',cloak:'cape'} as const;
const number=(n:number)=>n.toLocaleString();

export class Shop {
  id:RegaliaId='wildwood';
  private pending?:RegaliaId;
  private current=false;
  private message='';

  enter(career:Career) {
    const worn=career.data.regalia.equipped;
    this.id=worn.plate??worn.crown??worn.shoulders??worn.cloak??'wildwood';
    this.current=!!Object.keys(worn).length;
    this.pending=undefined;
    this.message='';
  }
  preview(career:Career) {
    return this.current?career.data.regalia.equipped:fullSet(this.id);
  }
  act(arg:string,career:Career) {
    const [action,value]=arg.split('-');
    const {owned,equipped}=career.data.regalia;
    const id=this.id, set=REGALIA[id], pending=this.pending;
    this.pending=undefined;
    this.message='';
    const fail='Couldn’t save changes. Check browser storage or reload your career.';
    if(action==='view'&&sets.includes(value as RegaliaId)) {
      this.id=value as RegaliaId;
      this.current=false;
    } else if(action==='compare'){
      this.current=!this.current;
    } else if(action==='buy'&&!owned.includes(id)&&career.laurels>=set.price) {
      this.current=false;
      this.pending=id;
    } else if(action==='confirm'&&pending===id) {
      if(!career.buySet(id))this.message=fail;
      else {
        this.current=true;
        this.message=set.name+' purchased and equipped.';
      }
    } else if(action==='clear'||(owned.includes(id)&&(action==='equip'||action==='piece'))) {
      let next=action==='clear'?{}:fullSet(id);
      if(action==='piece') {
        const part=value as Piece;
        if(!parts.includes(part))return;
        next={...equipped};
        if(next[part]===id)delete next[part];
        else next[part]=id;
      }
      if(!career.wear(next))this.message=fail;
      else {
        this.current=true;
        this.message=action==='clear'?'Base outfit restored.':action==='equip'?set.name+' equipped.':'Outfit saved.';
      }
    }
  }
  get showingCurrent(){return this.current;}
  panel(career:Career,icons:Record<typeof gear[Piece],string>) {
    const {owned,equipped}=career.data.regalia;
    const id=this.id, set=REGALIA[id], price=set.price, money=career.laurels;
    const count=(key:RegaliaId)=>parts.filter(p=>equipped[p]===key).length;
    const wearing=count(id)===parts.length, unlocked=owned.includes(id);
    const cards=sets.map(key=>{
      const item=REGALIA[key], n=count(key);
      const tag=n===parts.length?'Equipped':n?n+' worn':owned.includes(key)?'Owned':coin+number(item.price);
      return `<button class="collection ${key}" data-camp="fit:shop-view-${key}" aria-pressed="${key===id}">
        <small>${item.tier}</small>${crest(key)}<b>${item.name}</b><span>${tag}</span></button>`;
    }).join('');
    const pieces=parts.map(part=>{
      const on=equipped[part]===id;
      const content=icons[gear[part]]+`<span>${set.pieces[part]}</span>`;
      return unlocked?`<button data-camp="fit:shop-piece-${part}" aria-pressed="${on}">${content}${on?'<i>✓</i>':''}</button>`:
        `<div>${content}</div>`;
    }).join('');
    const buy=this.pending===id;
    const action=(code:string,title:string,primary=false)=>`<button data-camp="fit:shop-${code}" class="${primary?'gold':''}">${title}</button>`;
    let buttons='';
    if(buy)buttons=action('cancel','Cancel')+action('confirm','Confirm · '+number(price),true);
    else if(unlocked){
      if(Object.keys(equipped).length)buttons+=action('clear','Wear base outfit');
      if(!wearing)buttons+=action('equip','Equip full set',true);
    }else if(money>=price)buttons=action('buy','Buy & equip · '+coin+number(price),true);
    else buttons=`<div class="shop-progress" role="status"><progress aria-label="Laurels saved" value="${money}" max="${price}"></progress><b>${number(price-money)} more Laurels needed</b></div>`;
    const info=buy?`Buy ${set.name}? You’ll have ${number(money-price)} Laurels left.`:
      this.message|| (unlocked?'Select individual pieces to mix your owned sets.':'Cosmetic set · Wear on any character');
    const sandbox=import.meta.env.DEV&&typeof location!=='undefined'&&
      ['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).has('shopSandbox')
      ?`<a href="http://127.0.0.1:4197/${id}" target="_blank" rel="noopener noreferrer" style="color:#ffdf91">Test checkout · no charge</a>`:'';
    return `<section class="royal-shop">
      <div class="shop-balance">${coin}<b>${number(money)} Laurels</b><small>${owned.length} / ${sets.length} sets owned</small></div>
      <div class="shop-cards" role="group" aria-label="Armour sets">${cards}</div>
      <div class="shop-heading"><b>${set.name}</b>${wearing?'<small>Equipped</small>':buy?'':action('compare',this.current?'Preview set':'View equipped')}</div>
      <div class="shop-pieces">${pieces}</div>
      <div class="shop-checkout"><div role="status">${info} ${sandbox}</div><div>${buttons}</div></div>
      <footer>${warIcon('trophy','wc-gold')}<span>Career match <b>+${LAURELS.matches}</b> · Win bonus <b>+${LAURELS.wins}</b> · Daily challenge <b>+${LAURELS.dailies}</b></span></footer>
    </section>`;
  }
}
