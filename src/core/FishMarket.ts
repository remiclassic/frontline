import {tackleShop} from './Tackle';
import type {Hearth,HearthData} from './Hearth';
import {riverSpecies,type RiverSpecies} from '../world/RiverSpecies';

const premiums={Common:0,Uncommon:2,Rare:5,Epic:10,Legendary:20};
export function fishPrice(species:RiverSpecies,cm:number){
  return Math.floor(cm/10)+premiums[species.rarity];
}

/** The offer identifies stock, never a client-supplied price. */
export function sellFish(camp:Hearth,index:number,cm:number){
  const species=riverSpecies[index];
  if(!Number.isInteger(index)||!species||!Number.isInteger(cm)||cm<species.min||cm>species.max)return 0;
  const price=fishPrice(species,cm);
  const sold=camp.change(d=>{
    const stock=d.fishRecords?.[species.name]?.stock;
    if(!stock||!Number.isSafeInteger(stock[cm])||stock[cm]<1)return false;
    if(--stock[cm]===0)delete stock[cm];
    d.crowns+=price;
    return true;
  });
  return sold?price:0;
}

// Hand-painted silhouette, using the same pigments as the river models.
function catchBadge(species?:RiverSpecies){
  const pigment=(c:number)=>'#'+c.toString(16).padStart(6,'0');
  const {back,flank,fin}=species??{back:0xcb7925,flank:0xffdd87,fin:0xe8a336};
  return `<svg class="catch-badge" aria-hidden="true" viewBox="0 0 72 46" fill="${pigment(fin)}" stroke="#46251b" stroke-width="1.6" stroke-linejoin="round">
    <path d="M26 14Q36 3 51 5L47 15M32 31L47 40L44 30M53 22L68 10L65 22L69 34Z"/>
    <path fill="${pigment(flank)}" d="M3 24Q21 0 57 21L57 24Q26 44 3 24Z"/>
    <path fill="${pigment(back)}" stroke="none" d="M6 22Q23 2 56 22Q35 16 6 22"/>
    <path stroke="#fff3bc" fill="none" d="M11 18Q25 8 44 16M11 27Q25 35 44 29"/>
    <path d="M21 15Q27 24 21 31M5 25L12 24" fill="none"/>
    <path d="M28 23L39 21L36 28Z"/><circle cx="15" cy="21" r="2.8" fill="#241826" stroke="#fff0b7"/>
  </svg>`;
}

export function fishMarket(data:HearthData){
  const rows=riverSpecies.flatMap((species,index)=>{
    const stock=data.fishRecords?.[species.name]?.stock??{};
    return Object.keys(stock).map(Number).filter(cm=>Number.isInteger(cm)&&cm>=species.min&&cm<=species.max&&Number.isSafeInteger(stock[cm])&&stock[cm]>0)
      .map(cm=>({species,index,cm,count:stock[cm],price:fishPrice(species,cm)}));
  }).sort((a,b)=>b.price-a.price||b.cm-a.cm);
  const count=rows.reduce((n,row)=>n+row.count,0);
  return `<section class="fish-stall" aria-label="Fish Market">
    <style>
      #wc-panel .fish-stall{
        --oak:repeating-linear-gradient(177deg,#ffd47915 0 1px,transparent 2px 5px,#250b051f 6px,transparent 8px 12px),linear-gradient(#ac5832,#76361e 48%,#53271e);
        margin:0 0 12px;color:#39241f;border:2px solid #492219;border-radius:8px;overflow:hidden;text-align:left;
        font:500 14px/1.3 var(--font);background:var(--oak);padding:5px;
        box-shadow:inset 0 2px #ffd184,inset 0 -2px #351615,0 3px 7px #28122555;
      }
      #wc-panel .fish-stall .fish-head{
        display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 12px;color:#ffe4a5;
        background:radial-gradient(ellipse at top,#2b6b68,transparent 80%),#102c39;
        border:1px solid #df9f50;box-shadow:inset 0 0 0 2px #14252d,inset 0 -5px 10px #09121f88;text-shadow:0 2px #131521;
        font-weight:700;
      }
      #wc-panel .fish-stall .fish-title{display:flex;align-items:center;gap:8px;font:700 22px/1.1 var(--royal-heading);color:#fff0c6}
      #wc-panel .fish-stall .catch-badge{width:48px;flex:none;filter:drop-shadow(0 2px 1px #31130c44)}
      #wc-panel .fish-stall .fish-title svg{width:42px}
      #wc-panel .fish-stall .fish-row,#wc-panel .fish-stall .fish-caption{
        background:linear-gradient(90deg,#b5793830,transparent 28%,#fff7dc55 64%,#ce883f29),#f9e7c5;
        box-shadow:inset 0 3px 5px #86441623,inset 0 -1px #b17e48;
      }
      #wc-panel .fish-stall .fish-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px}
      #wc-panel .fish-stall .fish-list{max-height:35vh;overflow:auto;scrollbar-color:#ab6838 #542f24}
      #wc-panel .fish-stall .fish-list .fish-row>div{flex:1;min-width:0}
      #wc-panel .fish-stall .fish-caption{padding:9px 12px;color:#543720;font-size:13px}
      #wc-panel .fish-stall .gear-shop{gap:4px;padding:5px 0;background:var(--oak)}
      #wc-panel .fish-stall .gear-shop>div{background:#f4dfb9}
      #wc-panel .fish-stall .gear-shop .fish-head{background:var(--oak);color:#fff2ca;text-shadow:0 2px #36181a}
      #wc-panel .fish-stall button{
        background:linear-gradient(#286e65,#10413e);color:#fff5d6;border:1px solid #472918;border-radius:5px;
        box-shadow:inset 0 0 0 1px #d9ac64,inset 0 3px #ffffff30,0 2px 2px #5b311f45;
        font:700 14px/1.2 var(--font);padding:10px 13px;min-height:40px;cursor:pointer;flex:none;
      }
      #wc-panel .fish-stall button:enabled:is(:hover,:focus-visible){background:linear-gradient(#a64f29,#692523);outline:2px solid #e7ae46}
      #wc-panel .fish-stall button:disabled{cursor:default}
      @media(max-width:540px){
        #wc-panel .fish-stall .fish-title{font-size:18px;gap:4px}
        #wc-panel .fish-stall .catch-badge,#wc-panel .fish-stall .fish-title svg{width:32px}
        #wc-panel .fish-stall .fish-row{gap:5px;padding:7px}
        #wc-panel .fish-stall button{padding:9px}
      }
    </style>
    <div class="fish-head"><span class="fish-title">${catchBadge()}Fish Market</span><span>${data.crowns} crowns</span></div>
    <div class="fish-list">${rows.map(({species,index,cm,count,price})=>`<div class="fish-row">
      ${catchBadge(species)}<div><strong>${species.name} · ${cm} cm</strong><br>${species.rarity}${count>1?' · '+count+' available':''}</div>
      <button data-camp="sellfish:${index}:${cm}" aria-label="Sell one ${cm} cm ${species.name} for ${price} crowns">Sell · ${price} crown${price===1?'':'s'}</button>
    </div>`).join('')}</div>
    <div class="fish-caption">${count?count+' fish for sale. Each sale keeps your Fishing Journal records.':'Catch fish at a riverbank or East Bridge to sell them here.'} Larger and rarer fish earn more crowns.</div>
  ${tackleShop(data)}</section>`;
}
