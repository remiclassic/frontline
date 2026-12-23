import type { ClassId } from '../config';
import { savedAbilities, saveAbilities } from '../core/AbilityLoadout';
import { keyName } from '../core/Bindings';
import { armorFor } from '../core/Economy';
import { loadHunter } from '../core/Hunts';
import { autoTrigger } from '../player/AutoAbilities';
import { POWERS, type PowerId } from '../sim/Powers';
import { isGadget } from '../sim/FieldGadgets';
import { readProfile } from '../loot/Store';
import { signatureFor } from '../sim/Signatures';
import { abilityIcon } from './AbilityIcons';
import { powerColor, powerPreview } from './PowerPreview';
import './abilityPicker.css';

const choices=Object.keys(POWERS) as PowerId[];
const timing=(s:{duration:number;cooldown:number})=>
  (s.duration?s.duration+'s active':'Instant')+' · '+s.cooldown+'s cooldown';

/** Warcamp and deployment edit the same two powers. Signatures follow class and armor. */
export class AbilityPicker {
  private slot=0;
  private note='';

  act(cmd:string,cls:ClassId){
    this.note='';
    if(!cmd){this.slot=0;return;}
    if(cmd==='slot-0'||cmd==='slot-1'){this.slot=Number(cmd.slice(5));return;}
    if(cmd==='reset'){
      this.slot=0;
      this.note=saveAbilities(cls,null)?'Class defaults restored.':'Couldn’t reset. Check browser storage.';
      return;
    }
    const id=choices.find(power=>power===cmd);
    if(!id)return;
    if(isGadget(id)&&!readProfile().blueprints.includes(id)){
      this.note='Collect this module in the field or craft it at the Workshop.';
      return;
    }
    const ids=savedAbilities(cls),prior=ids.indexOf(id);
    if(prior===this.slot)return;
    if(prior!==-1)ids[prior]=ids[this.slot];
    ids[this.slot]=id;
    this.note=saveAbilities(cls,ids)
      ? POWERS[id].name+' equipped in slot '+(this.slot+1)+'.'
      : 'Couldn’t save. Check browser storage.';
  }

  render(cls:ClassId,camp:boolean,binds:Record<string,string>={},auto=true,touch=false){
    const ids=savedAbilities(cls);
    const attrs=(cmd:string)=>camp?`data-camp="fit:abilities-${cmd}"`:`data-act="abilities" data-v="${cmd}"`;
    const key=(id:string)=>{
      if(touch)return '';
      const code=binds[id];
      const name=keyName(typeof code==='string'&&/^[a-zA-Z0-9]+$/.test(code)?code:id);
      return `<kbd>${name}</kbd>`;
    };
    const trigger=(id:string)=>{
      const when=autoTrigger(id);
      return when?`<span class="ap-trigger${auto?'':' manual'}"><strong>${auto?'Auto':'Auto off'}</strong> ${when}</span>`:'';
    };
    const slots=ids.map((id,i)=>{
      const name=POWERS[id].name;
      return `<button ${attrs('slot-'+i)} style="--flare:${powerColor[id]}" aria-pressed="${this.slot===i}" aria-label="Slot ${i+1}, ${name}">
        ${abilityIcon(id)}<span><small>Slot ${i+1}</small>${name}</span>${key(i?'Equal':'Minus')}</button>`;
    });
    const {blueprints}=readProfile();
    const options=choices.map(id=>{
      const power=POWERS[id],pos=ids.indexOf(id);
      const locked=isGadget(id)&&!blueprints.includes(id);
      const badge=pos<0?'':`<b aria-label="In slot ${pos+1}">${pos+1}</b>`;
      return `<button ${attrs(id)} style="--flare:${powerColor[id]}" ${locked?'disabled ':''}aria-pressed="${pos===this.slot}">
        ${['bramble','echo','spring','mending','roots','veil','grapple','sentry','bulwark','rally','recall','tracker'].includes(id)
          ? `<svg class="ap-preview" data-preview="${id}" aria-hidden="true" data-print><image href="./print/${id}.webp" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"/></svg>` : powerPreview(id)}
        <span class="ap-title">${abilityIcon(id)}${power.name}${badge}</span>
        ${locked?'<span class="ap-locked">Locked · Recover or craft this module</span>':''}
        ${trigger(id)}
        <span class="ap-time">${timing(power)}</span>
        <span class="ap-detail">${power.description}</span></button>`;
    });
    const sig=signatureFor(cls), hunter=loadHunter(), set=armorFor(hunter,cls)?null:hunter.equipped;
    const signature=(s:typeof sig,title:string)=>`<div class="ap-fixed">
      ${abilityIcon(s.id)}<div><b>${title} · ${s.name}</b>${trigger(s.id)}<span class="ap-time">${timing(s)}</span>${s.description}</div>${key('Slash')}</div>`;
    const mode=`<strong class="ap-mode">Auto abilities ${auto?'on':'off'}</strong> · `;
    const help=touch?
      'In battle, tap a ready icon to use it. Timers show active time, then cooldown. Change Auto abilities in ••• or Settings.':
      `Use the shown keys to cast early. Timers show active time, then cooldown. Toggle Auto abilities with ${key('F8')} or View + RB.<span> On a controller, hold View and press A or B. Use LT + D-pad Up for your signature.</span>`;
    return `<section class="ability-picker" aria-label="Ability bar">
      <div class="ap-head"><strong>Choose two powers</strong><button ${attrs('reset')}>Reset</button></div>
      <div class="ap-pins" role="group" aria-label="Select a slot">${slots.join('')}</div>
      <div role="status">${mode}${this.note||(touch?'Tap a slot, then a power.':'Choose a slot, then a power. Equipped powers swap places.')}</div>
      <div class="ap-options" role="group" aria-label="Choose a power for slot ${this.slot+1}">${options.join('')}</div>
      ${signature(sig,'Class signature')}
      ${set?signature(signatureFor(cls,set),'Beast Hunts & Wild Frontiers'):''}
      <div class="ap-help">${help}</div>
    </section>`;
  }
}
