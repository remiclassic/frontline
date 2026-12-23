import { WEAPONS, type ClassId } from '../config';
import { arsenal, arsenalItem, families, familyIds, type ArsenalItem, type ArsenalSlot } from '../core/Arsenal';
import { saveKit, setKitItem, type Kit } from '../core/Kits';
import { FACTIONS } from '../sim/Factions';
import { arsenalArt } from './ArsenalArt';
import './arsenal.css';

const slotLabels = {primary:'Primary',secondary:'Sidearm',melee:'Melee',hunt:'Hunts only'};
const slots:ArsenalSlot[] = ['primary','secondary','melee','hunt'];
const current = (kit:Kit,slot:ArsenalSlot) => slot==='hunt'||slot==='melee'?kit[slot]:kit.slots[slot==='primary'?0:1];

function trait(a:ArsenalItem) {
  switch(a.family){
    case 'hunt': return ['Beast plates take 30% more damage.','Recover 3 health on each beast hit.','Recover 12% stamina on each beast hit.'][a.variant%3];
    case 'melee': return 'Close combat · Unlimited swings';
    case 'launcher': return 'A pulse spreads from each impact.';
    case 'shotgun': return 'Power is split across five hits.';
    default: return FACTIONS[a.origin].name;
  }
}

/** Warcamp and deployment share the same preview and explicit equip action.
 * Only ids from the library can reach a saved class kit. */
export class ArsenalPicker {
  selected=arsenal[0];
  note='';

  reset(kit:Kit,hunting=false){
    this.selected=arsenalItem(hunting?kit.hunt??'beastbreaker':kit.slots[0])!;
    this.note='';
  }

  act(cmd:string,cls:ClassId,kit:Kit) {
    this.note='';
    const a=this.selected;
    const [action,key]=cmd.split('-');
    if(action==='item'){
      this.selected=arsenalItem(key)??a;
    }else if(action==='slot'||action==='family'||action==='next'||action==='prev'){
      const index=familyIds.indexOf(a.family);
      const family=action==='family'?key:familyIds[(index+(action==='prev'?-1:1)+familyIds.length)%familyIds.length];
      const group=arsenal.filter(item=>action==='slot'?item.slot===key:item.family===family);
      if(group.length)this.selected=group.find(item=>item.id===current(kit,item.slot))??group[0];
    }else if(action==='equip'||action==='clear'&&(a.slot==='hunt'||a.slot==='melee')){
      const next=setKitItem(cls,kit,a.slot,action==='clear'?'':a.id);
      if(!next)return;
      if(!saveKit(cls,next.id)){
        this.note='Storage unavailable. Kit unchanged.';
        return;
      }
      this.note=action==='clear'
        ? (a.slot==='hunt'?'Hunts now use your primary.':'Melee slot cleared.')
        : a.name+' equipped'+(a.slot==='hunt'?' for Beast Hunts.':'.');
      return next;
    }
  }

  render(kit:Kit,camp:boolean){
    const a=this.selected, d=WEAPONS[a.id];
    const group=arsenal.filter(item=>item.family===a.family);
    const equipped=current(kit,a.slot);
    const blocked=a.slot==='secondary'&&!arsenalItem(kit.slots[1]);
    const attrs=(cmd:string)=>camp?`data-camp="fit:rack-${cmd}"`:`data-act="rack" data-v="${cmd}"`;
    const compare=equipped?WEAPONS[equipped]:a.slot==='hunt'?WEAPONS[kit.slots[0]]:undefined;
    const stat=(label:string,value:number,ref?:number)=>{
      const diff=ref===undefined?0:+(value-ref).toFixed(1);
      return `<div><span>${label}</span><b>${value}</b>${diff&&!blocked?`<i class="${diff>0?'up':'down'}">${diff>0?'+':''}${diff}</i>`:''}</div>`;
    };
    const melee=a.family==='melee';
    const clear=equipped&&(melee||a.slot==='hunt')
      ? `<button ${attrs('clear')}>${melee?'Clear melee':'Use primary'}</button>`:'';
    const summary=blocked?'This kit carries a tool. Choose Recommended or First responder for a sidearm.':trait(a);
    const primaryAction=blocked?`<button class="rack-gold" ${camp?'data-camp="fit:kits"':'data-act="kits"'}>Change kit</button>`:
      a.id===equipped?`<button class="rack-done" disabled>✓ Equipped</button>`:
      `<button class="rack-gold" ${attrs('equip')}>${a.slot==='hunt'?'Equip for hunts':'Equip '+slotLabels[a.slot].toLowerCase()}</button>`;
    return `<section class="arsenal" aria-label="Arsenal">
      <div class="rack-slots">${slots.map(slot=>{
        const id=current(kit,slot);
        return `<button ${attrs('slot-'+slot)} aria-pressed="${slot===a.slot}"><span>${slotLabels[slot]}</span>${id?WEAPONS[id].name:slot==='melee'?'Empty':'Use primary'}</button>`;
      }).join('')}</div>
      <div class="rack-family">
        <button ${attrs('prev')} aria-label="Previous family">‹</button>
        <select aria-label="Weapon family" data-rack-family>${familyIds.map(f=>`<option value="${f}" ${f===a.family?'selected':''}>${families[f]} · ${arsenal.filter(i=>i.family===f).length}</option>`).join('')}</select>
        <button ${attrs('next')} aria-label="Next family">›</button>
      </div>
      <div class="rack-items">${group.map(item=>`<button ${attrs('item-'+item.id)} aria-pressed="${item.id===a.id}" ${item.id===equipped?'class="worn"':''}>
        ${arsenalArt(item)}<span>${item.name}</span></button>`).join('')}</div>
      <div class="rack-detail">
        <div class="rack-info"><b>${a.name}</b><span>${summary}</span></div>
        <div class="rack-stats"${compare?' title="Difference from equipped '+compare.name+'"':''}>
          ${stat('Power',d.dmg,compare?.dmg)}${stat('Pace',d.rpm,compare?.rpm)}${melee?'':stat('Capacity',d.mag,compare?.mag)}${stat(melee?'Reach':'Range',d.range,compare?.range)}
        </div>
        <div class="rack-actions">${camp?`<button data-camp="practice:free:${a.id}">Try at range</button>`:''}${clear}${primaryAction}</div>
        <div role="status">${this.note||(!blocked&&compare&&a.id!==compare.id?'Compared with '+compare.name:'')}</div>
      </div>
    </section>`;
  }
}
