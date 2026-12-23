import {crossing,markets,quote,voyages,type CavernStop,type Freight} from '../core/MooncapTrade';
import type {Lantern} from '../core/HollowLantern';
import {button,grid} from './Guide';
import {stops} from './MooncapCaverns';

export function freightPanel(f:Freight,l:Lantern,stop?:CavernStop){
  const act=(id:string,label:string,sub='')=>button('muck:sea-'+id,label,sub);
  const job=f.order===null?undefined:markets[f.order];
  const n=voyages(f);
  const guide=job?'North pier · '+job.name+' · '+job.cargo:f.basket?'Striped stall · Choose a regional order':'Glowing beds · Gather a basket of mooncaps';
  const goal=f.home?'The fourth family has a home in Mill Grove. Their names are back on the roll.':
    !n?'Land a shipment to trace the false seals.':f.west==='sealed'?'Search the Heel House in the west tunnel.':
    !f.loads.every(Boolean)?'Serve each market to trace the missing register.':f.east==='sealed'?'Search the Drowned Office in the east tunnel.':
    'Bring 9 scrip to the striped stall to rebuild the fourth house.';
  let line='Face the sail. Mushroom beds are left, the striped stall is right. The side tunnels lead to two hideouts. The ladder behind you returns to Nell.';
  let actions='';
  if(stop==='watch'){
    line=!job?'“Book your freight at the striped stall. I can sign for an extra hull patch before you choose a passage.”':
      f.stamped?'“Already stamped. That patch gives you one extra hull point.”':f.route?'“The sailing orders are sealed. See me before booking passage next time.”':'“Your papers are in order. Let me put a spare patch on the manifest.”';
    if(job&&!f.stamped&&!f.route)actions=act('stamp','Stamp the manifest','+1 hull for this shipment');
  }else if(stop==='bed'){
    line=f.basket||job?'Your cargo slot is full.':'The miners leave the smallest caps to light the way home.';
    if(!f.basket&&!job)actions=act('pick','Gather one basket','Take it to the striped stall across the path');
  }else if(stop==='market'){
    line='The stall brokers three regional orders. Prices rotate after each arrival. One basket fills one order.';
    if(f.east!=='sealed'&&!f.home&&f.scrip>=9)actions+=act('home','Rebuild the fourth house','Spend 9 scrip · Restore the missing family to the roll');
    markets.forEach((m,i)=>{
      const detail=m.buyer+' · '+m.cargo+' · '+quote(f,i)+' scrip before passage';
      if(f.basket)actions+=act(String(i),m.name,detail);
      else line+='<br><strong>'+m.name+'</strong> · '+detail;
    });
  }else if(stop==='dock'){
    line='The packet boat takes one consignment at a time. Book an order at the striped stall.';
    if(job){
      const trip=crossing(f,l,f.route??'beacon');
      if(!f.route){
        line=(trip.fog?'Fog over the shoals. Follow the beacon.':'Clear water. The inlet saves a tide.')+' Support from the watch or Lantern adds 1 scrip. Prices include passage.';
        line+=f.stamped?' Watch stamp · +1 hull.':' Optional · Meet the blue-coated guard at the pier entrance for +1 hull before booking.';
        for(const route of ['beacon','inlet'] as const){
          const t=crossing(f,l,route);
          actions+=act(route,route==='beacon'?'Signal the watch cutter':'Take the Lantern inlet',t.pay+' scrip · '+(t.clear?'Fair passage':'Delay')+(t.help?' · Escort':''));
        }
      }else if(!f.arrived){
        line='Steer through the gold buoys in order. Avoid red patrol rings and rocks. Slow down to turn. Losing your hull returns the cargo here.';
        actions=act('play','Set sail · '+job.port,'Move to steer · Use to brake · Three gates');
      }else{
        line='Moored · '+(f.route==='beacon'?'The cutter leads you between the buoys.':'Two dark lanterns mark the inlet.')+' '+(trip.clear?'Your lines catch the first bollard.':'You miss the tide and pay for a tow.');
        actions=act('land','Unload at '+job.port,job.name+' · Collect '+trip.pay+' scrip');
      }
    }
  }else if(stop==='west'||stop==='east'){
    const west=stop==='west';
    if(f[stop]!=='sealed')line=f[stop]==='watch'?'Flint has sealed the gang’s stockroom. A watch cutter now escorts your beacon runs.':'The smugglers have fled. Lantern pilots use the captured charts to escort inlet runs.';
    else if(f.route)line='Finish the shipment at the north pier before claiming this hideout.';
    else if(west?!n:f.west==='sealed'||!f.loads.every(Boolean))line='The lock needs '+(west?'a shipping seal from your first delivery.':'the Heel House key and receipts from all three markets.');
    else if(f.cleared!==stop){
      line=west?'The forgers patrol the stamp room. Use the barrels to break their line of sight.':'The toll gang has posted a second patrol around the ledger. Watch for crossfire.';
      actions=act('play','Raid the hideout','Move to dodge · Fire at the nearest visible guard');
    }else{
      line=west?'The Heel House forgers have fled. Their boot stamps match Fern’s counterfeit crescent. Under the rack is a brass key to the Drowned Office. Who takes the gang’s charts?':'The gang collected a toll for every name it put back on the roll. The Reeds couldn’t pay. Their names are filed under “lost cargo.” Copy their names for Mill Grove. Who takes custody of the office?';
      actions=grid(act('watch','Call Flint','Permanent · Beacon escort'),act('lantern','Give Nell the charts','Permanent · Inlet escort'));
    }
  }
  if((stop==='west'||stop==='east')&&f[stop]!=='sealed'&&!f.route)actions=act('play','Replay raid','Practice only · Custody stays unchanged');
  return '<article class="wc-find"><small>MOONCAP CAVERNS · '+f.scrip+' SCRIP · '+n+' DELIVERIES</small><h3>'+
    (stop==='watch'?'Pier watch':stop?stops[stop].name:'The fourth house')+'</h3><strong>'+guide+'</strong><p>'+line+'</p></article>'+actions+
    '<article class="wc-find"><strong>'+goal+'</strong><p>'+markets.map((m,i)=>m.name+' × '+f.loads[i]).join(' · ')+'</p></article>'+
    grid(button('close','Keep exploring'),button('muck:back','Return to Nell','Cargo and receipts stay with you'));
}

