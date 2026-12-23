import { families, type Family } from '../core/Arsenal';
import { itemStats, weaponStats } from '../loot/Build';
import {
  generateItem, KIND_WEIGHTS, NAMED, RARITIES, RARITY_WEIGHTS, SETS, STATS, STAT_LABELS, validItem
} from '../loot/Catalog';
import { acquire, levelOf } from '../loot/Economy';
import { commit, readProfile } from '../loot/Store';
import { KINDS, type Kind, type Profile, type RollOptions } from '../loot/Types';

type Params=Partial<Omit<RollOptions,'id'|'source'>>;
type Row=number|'kinds';
const initial=[...RARITY_WEIGHTS,KIND_WEIGHTS].map(row=>row.slice());
function table(row:Row) {
  if(row==='kinds')return KIND_WEIGHTS;
  if(!Number.isInteger(row)||!RARITY_WEIGHTS[row])throw Error('Risk must be 0–3.');
  return RARITY_WEIGHTS[row];
}

/** Loaded only by the development build with ?lootLab. Merely opening the
 * panel is read-only. Changing odds affects this page until the next reload. */
export function createLootLab(store:Pick<Storage,'getItem'|'setItem'>=localStorage){
  const roll=(p:Profile,params:Params)=>generateItem({
    level:levelOf(p.xp).level,seed:p.next,...params,id:p.owner+'-'+p.next,source:'Loot lab'
  });
  return {
    weights:(row:Row)=>table(row).slice(),
    setWeights(row:Row,values:number[]){
      const target=table(row);
      if(target.length!==values.length||!values.some(n=>n>0)||
          values.some(n=>!Number.isInteger(n)||n<0||n>1000000))
        throw Error('Use whole weights from 0 to 1,000,000 with at least one positive entry.');
      target.splice(0,target.length,...values);
    },
    reset(){
      [...RARITY_WEIGHTS,KIND_WEIGHTS].forEach((row,i)=>row.splice(0,row.length,...initial[i]));
    },
    preview(params:Params={}){
      const item=roll(readProfile(store),params);
      return {item,stats:itemStats(item),weapon:item.kind==='weapon'?weaponStats(item):undefined};
    },
    sample(count=10000,params:Params={}){
      if(!Number.isInteger(count)||count<1||count>100000)throw Error('Choose 1–100,000 samples.');
      const p=readProfile(store), tiers=RARITIES.map(()=>0), kinds=KINDS.map(()=>0);
      let credits=0;
      for(let i=0;i<count;i++){
        const seed=(params.seed??0)+i;
        const item=roll(p,{...params,seed});
        if(!validItem(item))throw Error('Invalid drop at seed '+seed);
        tiers[item.rarity]++;
        kinds[KINDS.indexOf(item.kind)]++;
        credits+=item.value;
      }
      return {tiers,kinds,meanCredits:credits/count};
    },
    spawn(params:Params={}){
      return commit(p=>{
        const i=roll(p,params);
        acquire(p,i);
        return 'Added '+i.name;
      },undefined,store);
    },
    progress(xp:number,credits=0,materials=0){
      return commit(p=>{
        if(![xp,credits,materials].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000))
          throw Error('Use positive whole increments up to 1,000,000.');
        p.xp+=xp;
        p.credits+=credits;
        for(const m of Object.keys(p.materials) as (keyof Profile['materials'])[])p.materials[m]+=materials;
        const {level,mastery}=levelOf(p.xp);
        return 'Level '+level+' · Mastery '+mastery+' · '+p.credits+' credits';
      },undefined,store);
    }
  };
}

declare global { interface Window { lootLab?:ReturnType<typeof createLootLab> } }

export function installLootLab(){
  if(!import.meta.env.DEV||window.lootLab)return;
  const lab=window.lootLab=createLootLab();
  const host=document.createElement('aside');
  host.id='loot-lab';
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`
    <style>
      :host{position:fixed;z-index:99999;right:10px;top:10px;pointer-events:auto;
        font:13px/1.4 system-ui,sans-serif;color:#e8f1f4;text-transform:none;letter-spacing:normal}
      details{background:#101f28;border:1px solid #508084;max-height:91dvh;overflow:auto}
      summary{padding:10px;color:#9ae3ca;cursor:pointer;font-weight:700}
      section{width:min(340px,86vw);padding:0 12px 14px;display:grid;gap:9px}
      label{display:grid;gap:4px;flex:1;min-width:0}div{display:flex;gap:6px}
      input,select,button{padding:6px;color:inherit;background:#243d4a;border:1px solid #508084;
        font:inherit;min-width:0}button{cursor:pointer;flex:1}button:hover{background:#385868}
      small{font-size:12px;color:#b1c9d1}output{white-space:pre-line}#status{color:#ffce78}
    </style>
    <details><summary>DEV · Loot lab</summary>
      <section>
        <div><label>Seed<input id="seed" type="number" min="0" step="1" value="1"></label>
          <label>Risk<select id="risk"></select></label><label>Rarity<select id="tier"></select></label></div>
        <label>Target<select id="target"></select></label>
        <div><button id="preview">Preview</button><button id="sample">Sample 10,000</button></div>
        <output id="result"></output>
        <small>Weights are relative and last until reload. Use the selected risk to edit its rarity table.</small>
        <label id="rarityLabel">Rarity weights<input id="tiers"></label>
        <label>Weapon, armor, skill, mod, vehicle, mech<input id="kinds"></label>
        <div><button id="apply">Apply weights</button><button id="reset">Restore tables</button></div>
        <small>These actions change the local locker. Reopen the locker to refresh its contents.</small>
        <div><button id="spawn">Add item</button><button id="xp">+500 XP</button><button id="fund">Grant supplies</button></div>
        <output id="status" role="status"></output>
      </section>
    </details>`;
  root.addEventListener('keydown',e=>e.stopPropagation());
  root.addEventListener('mousedown',e=>e.stopPropagation());
  const $=(id:string)=>root.getElementById(id)!;
  const input=(id:string)=>$(id) as HTMLInputElement;
  const select=(id:string)=>$(id) as HTMLSelectElement;
  const option=(id:string,value:string,name:string)=>select(id).add(new Option(name,value));
  RARITY_WEIGHTS.forEach((_,i)=>option('risk',String(i),String(i)));
  option('tier','','Random');
  RARITIES.forEach((t,i)=>option('tier',String(i),t.name));
  option('target','','Any drop');
  for(const kind of KINDS)option('target','kind-'+kind,kind);
  for(const [id,label] of Object.entries(families))option('target','family-'+id,label);
  for(const [id,item] of Object.entries(SETS))option('target','set-'+id,item.name);
  for(const [id,item] of Object.entries(NAMED))option('target','named-'+id,item.name+' · fixed rarity');
  $('rarityLabel').firstChild!.textContent=RARITIES.map(t=>t.name).join(', ');
  const risk=()=>Number(select('risk').value);
  const params=():Params=>{
    const [type,id]=select('target').value.split('-');
    const o:Params={risk:risk(),seed:input('seed').valueAsNumber};
    if(!Number.isSafeInteger(o.seed)||o.seed!<0)throw Error('Use a whole seed of zero or more.');
    if(select('tier').value)o.rarity=Number(select('tier').value);
    if(type==='kind')o.kind=id as Kind;
    if(type==='family')o.family=id as Family;
    if(type==='set')o.set=id;
    if(type==='named')o.named=id;
    return o;
  };
  const preview=()=>{
    const {item,stats}=lab.preview(params()), tier=RARITIES[item.rarity];
    $('result').style.color=tier.color;
    $('result').textContent=[tier.icon+' '+tier.name+' · '+item.name,'Level '+item.level+' · Score '+item.score,
      STATS.filter(k=>stats[k]).map(k=>STAT_LABELS[k]+' '+(stats[k]>0?'+':'')+stats[k]+'%').join(' · ')].join('\n');
  };
  const refresh=()=>{
    input('tiers').value=lab.weights(risk()).join(', ');
    input('kinds').value=lab.weights('kinds').join(', ');
  };
  const action=(key:string,run:()=>string|void)=>{
    $(key).onclick=()=>{
      try{$('status').textContent=run()??'';}
      catch(e){$('status').textContent=e instanceof Error?e.message:'Invalid parameters.';}
    };
  };
  action('preview',preview);
  action('sample',()=>{
    const {tiers,meanCredits}=lab.sample(10000,params());
    $('result').style.color='inherit';
    $('result').textContent=tiers.map((n,i)=>RARITIES[i].name+' '+n).join(' · ')+'\nMean sale '+meanCredits.toFixed(2)+' credits';
  });
  action('apply',()=>{
    const previous=lab.weights(risk());
    lab.setWeights(risk(),input('tiers').value.split(',').map(Number));
    try{lab.setWeights('kinds',input('kinds').value.split(',').map(Number));}
    catch(error){lab.setWeights(risk(),previous);throw error;}
    preview();
    return 'Weights active until reload.';
  });
  action('reset',()=>{lab.reset();refresh();preview();});
  action('spawn',()=>lab.spawn(params()).message);
  action('xp',()=>lab.progress(500).message);
  action('fund',()=>lab.progress(0,1000,20).message);
  select('risk').onchange=refresh;
  refresh();
  preview();
  document.body.append(host);
}
