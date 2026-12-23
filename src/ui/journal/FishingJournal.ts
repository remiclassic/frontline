import { Hearth } from '../../core/Hearth';
import { riverSpecies, validFishRecords, type RiverSpecies } from '../../world/RiverSpecies';
import type { JournalTopic } from './Topics';

export const fishingTopic:JournalTopic={
  id:'fishing-journal',section:'camp',title:'Fishing Journal',
  intro:'Riverbank and East Bridge records',
  steps:['Face the river and press [KeyE] to start fishing. Choose a rod [KeyR] and bait [KeyB], then press [KeyE] to cast. Leaving before you cast uses no bait. If another activity is nearby, open Quick access [KeyQ] and choose Fish here. The East Bridge club still requires the workshop.',
    'When the float dips, press [KeyE] to reel in. Every landed fish counts, even while supply rewards recharge.'],
  tags:'fishing journal fish personal best biggest catch length rarity river '+riverSpecies.map(s=>s.name).join(' '),
  image:'fields/valley.jpg',
};

function fishIcon(fish:RiverSpecies){
  const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0');
  return `<svg aria-hidden="true" width="46" height="28" viewBox="0 0 60 32">
    <path fill="${hex(fish.fin)}" d="M16 16 2 5l3 11-3 11zm9-6 6-9 10 8zm5 13 7 8 3-9z"/>
    <path fill="${hex(fish.flank)}" d="M12 16Q35 -5 58 16Q38 37 12 16Z"/>
    <path fill="${hex(fish.back)}" d="M12 16Q35 -5 58 16Q39 10 12 16"/>
    <circle cx="48" cy="15" r="2.3" fill="#172233"/></svg>`;
}

export function fishingJournal(){
  const {catches,fishRecords}=new Hearth().data;
  const records=fishRecords&&validFishRecords(fishRecords,catches)?fishRecords:{};
  const prior=catches-Object.values(records).reduce((sum,r)=>sum+r.count,0);
  const colors={Common:'#788fa0',Uncommon:'#188353',Rare:'#327bd7',Epic:'#904cbf',Legendary:'#cc7d00'};
  return `<style>
    .fj-reader:has(.catch-book) .fj-art{height:clamp(72px,15vh,136px)!important}
    .fj-reader:has(.catch-book) .fj-intro{display:none}
    .catch-book{font:500 14px/1.25 var(--font);color:#18273c;margin:10px 0 18px;background:#faebcb;border:1px solid #aa844a;border-radius:5px;overflow:hidden}
    .catch-book .fish-totals{background:#13283f;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;color:#ffda95;padding:8px 12px}
    .catch-book table{width:100%;border-collapse:collapse;font:inherit;color:inherit}
    .catch-book :is(th,td){text-align:right;padding:7px 10px;border-bottom:1px solid #ba995b42;font-variant-numeric:tabular-nums}
    .catch-book thead th{font-size:11px;text-transform:uppercase;color:#564029!important;letter-spacing:.06em}
    .catch-book tr>:first-child{text-align:left}
    .catch-book tbody tr:nth-child(odd){background:#8cbbd00a}
    .catch-book td{white-space:nowrap}
    .catch-book td:last-child{color:#5e3708;font-weight:700}
    .catch-book .fish-totals b{color:#ffe1a9!important}
    .catch-book span{display:flex;align-items:center;gap:9px}
    .catch-book small{display:block;font-size:12px;font-weight:500}
    .catch-book footer{padding:10px;color:#423529;font-size:13px}
    @media(max-width:850px){.catch-book svg{display:none}.catch-book{font-size:13px}.catch-book :is(th,td){padding:6px 3px}}
  </style><div class="catch-book"><div class="fish-totals"><b>${Object.keys(records).length} of ${riverSpecies.length} species</b><b>${catches} caught</b></div>
  <table aria-label="Fishing records"><thead><tr><th scope="col">Species</th><th scope="col">Caught</th><th scope="col">Longest</th></tr></thead><tbody>
  ${riverSpecies.map(s=>{
    const row=records[s.name];
    return `<tr><th scope="row"><span>${fishIcon(s)}<b>${s.name}<small style="border-left:5px solid ${colors[s.rarity]};padding-left:5px;color:#243143">${s.rarity}</small></b></span></th>
      <td>${row?.count??0}</td><td>${row?row.best+' cm':'—'}</td></tr>`;
  }).join('')}</tbody></table>
  ${prior?`<footer>Earlier catches without species or length records · ${prior}</footer>`:''}</div>`;
}
