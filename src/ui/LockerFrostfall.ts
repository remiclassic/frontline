import { FROST_CONTRACTS, frostGoods, type FrostItem } from '../core/FrostfallSave';
import {frostRescues} from '../sim/FrostRescue';
import type { Item, Profile } from '../loot/Types';
import { districtName } from '../sim/FrostRoute';
import { art } from './LockerArt';
import { count, escapeText as esc, link, price, rule, tier, tone } from './LockerCommon';

const mission=(id:string)=>FROST_CONTRACTS.find(m=>m.id===id)!.name;

function securedFind(p:Profile,find:FrostItem) {
  const gear=find.gear;
  if(!gear)return `<div class="lk-row"><span><b>${esc(find.name)}</b>
    <small>${price(frostGoods[find.good].cost)}</small></span>+${count(find.value)} cr</div>`;

  // The report retains the expedition ID. The locker assigns a different ID
  // on transfer, but keeps the original roll even after upgrades or refits.
  const sameRoll=(i:Item)=>i.seed===gear.seed&&i.source===gear.source&&i.kind===gear.kind&&i.baseId===gear.baseId;
  const owned=p.items.filter(sameRoll);
  const item=owned.length===1?owned[0]:undefined;
  const target=item?link(item.stash?'stash':'inventory',item.stash?'View in stash':'Inspect','',item.id):
    p.pending.some(sameRoll)?link('records','Waiting to claim','','weekly'):
    owned.length?link('inventory','Inventory'):'<small>No longer stored</small>';
  return `<div class="lk-row" ${tone(gear)}><span class="lk-thumb">${art(gear)}</span>
    <span><b>${esc(find.name)}</b><small>${tier(gear)} · ${esc(gear.source)}</small></span>${target}</div>`;
}

export function frostfallRecords(p:Profile) {
  const s=p.frostfall, run=s?.active, report=s?.report, pack=s?.death;
  const n=s?.records.length??0;
  const parts=[`<div class="lk-banner lk-frost"><h2>Frostfall</h2><p>${s?.rep??0} survivor reputation · ${n} ${n===1?'record':'records'} found</p></div>`];
  if(!s?.runs)return parts[0]+'<p>Choose Frostfall at the War Table. Send a find home by courier or reach an exit to keep it.</p>';
  if(s.rescued?.length){
    parts.push(rule('Safe in the New Lands',s.rescued.length+' / '+frostRescues.length));
    for(const r of frostRescues)if(s.rescued.includes(r.id))
      parts.push('<p class="lk-receipt"><b>'+esc(r.building)+'</b><br>'+esc(r.arrival)+'</p>');
  }
  if(pack&&pack.expires>Date.now()){
    parts.push(rule('Lost pack',districtName(pack)),`<p>${pack.items.length} remaining · Track the pack on the district map and recover it before ${new Date(pack.expires).toLocaleTimeString()}.</p>`);
  }
  if(run){
    parts.push(rule('Expedition in progress',mission(run.mission)),
      `<p>${esc(run.entry)} · ${run.bag.length} unsecured · ${run.insured?'Insured':'Uninsured'}</p>`);
    if(run.secured.length)parts.push(rule('Secured by courier'),securedFind(p,run.secured[0]));
  }
  if(report){
    const result=report.result==='extracted'?'Extracted':report.result==='dead'?'Lost in the city':'Abandoned';
    parts.push(rule('Last expedition',result),
      `<p><b>${mission(report.mission)}</b> · +${count(report.xp)} XP · +${count(report.credits)} cr · +${report.rep} reputation</p>`,
      rule('Secured',String(report.secured.length)),...report.secured.map(i=>securedFind(p,i)));
    if(report.lost.length)parts.push(rule('Lost on that trip',String(report.lost.length)),
      '<p>'+report.lost.map(i=>esc(i.name)).join(' · ')+'</p>');
  }
  if(s.records.length)parts.push(rule('Recovered records'),...s.records.map(note=>'<p class="lk-receipt">'+esc(note)+'</p>'));
  return parts.join('');
}
