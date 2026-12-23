import { bays, fitsModule, platforms, systems } from '../loot/Fleet';
import type { Profile } from '../loot/Types';
import { abilityIcon } from './AbilityIcons';
import { charge, rule, select } from './LockerCommon';

const icons:Record<string,string>={
  springs:'spring',freight:'supply',transit:'medkit',relay:'crewman',stride:'scout',
  repair:'repair',sensor:'echo',shield:'bramble',
};
function swatches(colors:number[]){
  return `<svg viewBox="0 0 32 30" aria-hidden="true">${colors.map((c,i)=>
    `<path d="M${2+i*9} 4h8v22h-8z" fill="#${c.toString(16).padStart(6,'0')}"/>`).join('')}</svg>`;
}

export function garageSystems(p:Profile,selected:string){
  const id=selected||Object.keys(platforms)[0],rig=p.garage?.rigs[id];
  const choices=Object.fromEntries(Object.entries(platforms).map(([key,name])=>[key,name+(p.garage?.rigs[key]?' · Modified':'')]));
  const known=p.garage?.unlocked??[];
  const groups=Object.entries(bays).map(([bay,name])=>{
    const rows=Object.entries(systems).filter(([k,part])=>part.bay===bay&&fitsModule(id,k))
      .map(([part,info])=>{
        const active=rig?.[info.bay]===part,unlocked=known.includes(part);
        const action=charge(p,{type:'refit',id,part},active?'Remove':unlocked?'Fit':'Craft & fit');
        return `<div class="lk-row">
          ${info.colors?swatches(info.colors):abilityIcon(icons[part])}
          <span><b class="${active?'lk-up':''}">${active?'✓ ':''}${info.name}</b>
          <small>${info.description}</small></span>
          <div style="max-width:42%">${action}</div></div>`;
      }).join('');
    return rule(name)+rows;
  }).join('');
  return `${rule('Vehicle or mech',known.length+' / '+Object.keys(systems).length+' discovered')}
    ${select('platform','Vehicle or mech',choices,id)}
    <p>Choose one option per group. Find modules with mechanical loot or craft them once to use across compatible vehicles. Bonuses apply while you drive in PvE.</p>
    ${groups}
    <p>Fleet colors apply to allied vehicles of this type or to your own mech. Remove a livery to restore your Warcamp finish.</p>`;
}

