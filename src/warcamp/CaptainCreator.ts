import { gameDialog } from '../ui/ScreenExit';
import type { Game } from '../Game';
import { accents, appearanceOf, available, captainName, coats, defaults, eyes, features, featureKeys,
  earringPool, ornamentPool, register, silks, speciesFeatures, speciesName, traits, type Captain, type Feature, type Presets, type Style } from '../core/Captain';
import { fullRoster, rosterWrite } from '../core/CaptainRoster';
import { loadIdentity } from '../core/Captain';
import { rememberSlot } from '../core/CaptainStorage';
import { Hearth } from '../core/Hearth';
import {bindCaptainControls} from './CaptainControls';
import {rosterStage} from './RosterStage';
import {ironIcon,bindPadFocus} from '../ui/IronControls';
import './captain.css';

const pick=<T>(list:readonly T[])=>list[Math.floor(Math.random()*list.length)];
const speciesKeys=Object.values(speciesFeatures).flat();
const groups:Record<string,Feature[]>={
  Species:['species','gender','silk'],Coat:['coat','secondary','pattern','pigment','strength'],
  Face:['face','marking','scar','scarSide','left','right','cheeks'],Body:[...speciesKeys,'height','build','ears','notch','notchSide','tail','tip'],
  Style:['hood','earring','earringSide','eyewear','tuft','ornament','keepsake'],Presets:[]
};
const titles:Record<Feature,string>={
  antlerTone:'Antler finish',ruff:'Cheek ruff',blaze:'Forehead stripe',earTips:'Ear tips',
  whiskers:'Whiskers',plumes:'Ear plumes',tassels:'Ear tufts',teeth:'Incisors',paddle:'Tail paddle',
  gender:'Gender',face:'Face shape',antlers:'Antlers',species:'Species',silk:'Uniform trim',coat:'Primary colour',secondary:'Muzzle & chest',
  pattern:'Pattern',pigment:'Pattern & marking colour',strength:'Contrast',
  marking:'Facial marking',left:'Left eye',right:'Right eye',cheeks:'Cheeks',
  ears:'Ears',tail:'Tail',tip:'Tail markings',height:'Height',build:'Build',
  notchSide:'Notch side',earringSide:'Jewellery side',scarSide:'Scar side',
  notch:'Ear notches',scar:'Scars',hood:'Headgear',earring:'Earrings',eyewear:'Eyewear',tuft:'Hair',ornament:'Ornament',keepsake:'Keepsake',
};
const colours:Partial<Record<Feature,Record<string,number|null>>>={
  coat:Object.fromEntries(Object.entries(coats).map(([k,v])=>[k,v?.fur??null])),
  silk:Object.fromEntries(Object.entries(silks).map(([k,v])=>[k,v[0]])),
  secondary:accents,pigment:{...accents,chocolate:0x693725},left:eyes,right:eyes
};
const label=(k:Feature,v:string)=>k==='height'?v+'%':k==='species'?speciesName(v as Style['species']):v;
const unique=new Set<Feature>(speciesKeys);
function choices(k:Feature){
  // 'both' used to encode one notch on each ear.
  return features[k].filter(v=>v!=='unset'&&!(k==='notch'&&v==='both'));
}
function visible(k:Feature,draft:Style){
  if(k==='notchSide')return draft.species!=='owl'&&draft.notch!=='none';
  if(k==='earringSide')return draft.earring!=='none';
  if(k==='scarSide')return draft.scar!=='none';
  if(k==='ears'||k==='notch')return draft.species!=='owl';
  if(k==='antlerTone'&&traits(draft).antlers==='none')return false;
  return !unique.has(k)||speciesFeatures[draft.species].some(key=>key===k);
}
const rackPaths:Record<Style['antlers'],string>={
  spike:'M4 26 Q10 20 7 10',
  forked:'M4 26 Q7 20 14 16 Q21 12 20 5 M13 17 Q14 11 11 7',
  lyre:'M4 26 C9 18 20 20 18 10 Q17 4 8 2 M18 11 L24 6 M9 20 L7 13',
  palm:'M4 26 Q8 19 16 17 L13 9 L18 13 L18 5 L22 12 L24 4 L26 12 L30 7 L28 16 Q23 20 16 17Z',
  full:'M4 26 Q9 20 19 18 Q31 16 29 4 M20 18 Q24 12 15 3 M21 11 L25 5 M11 20 L10 10 M15 19 L17 13',
  auto:'M0 3 L3 11 L10 14 L3 17 L0 25',none:'M0 14 H9',
};
function rackIcon(key:Style['antlers']){
  const path='<path d="'+rackPaths[key]+'"/>';
  return `<svg aria-hidden="true" viewBox="-32 0 64 29" fill="${key==='palm'?'currentColor':'none'}"
    stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    ${path}<g transform="scale(-1 1)">${path}</g></svg>`;
}
const natural='linear-gradient(120deg,#dc8647 48%,#fbe3c4 49%)';
const portrait=(id:string)=>`<img src="./print/first/${id}.webp" draggable="false" alt="">`;

function contents(edit:boolean,inCamp:boolean,canCancel:boolean){
  return `<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs><filter id="cc-engraving" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 .045 0 0 0 0 .13 0 0 0 0 .22 -.4 -.6 0 1 0"/></filter></defs></svg><div class="cs-print" aria-hidden="true"><div class="cs-landscape"><i></i><i></i><i></i><i></i><i></i></div><div class="cs-banner"></div><div class="cs-fold"></div><div class="cs-brand"></div></div>
  <div class="cs-stage">
    <div class="cs-cycle"><button aria-label="Previous species" data-act="previous">‹</button><output id="cc-caption"></output><button aria-label="Next species" data-act="following">›</button></div>
    <canvas id="captain-turn" aria-label="Drag to rotate your Captain"></canvas>
    <div class="cs-turn iron-view">
      <button data-act="left" aria-label="Turn left">${ironIcon('left')}<span>Turn left</span></button>
      <button data-act="replay" aria-label="Replay">${ironIcon('replay')}<span>Replay</span></button>
      <button data-act="right" aria-label="Turn right">${ironIcon('right')}<span>Turn right</span></button>
      <button data-act="turn" aria-label="Turn around" title="Turn around 180°">${ironIcon('turn')}<span>180°</span></button>
      <button data-act="zoom" aria-label="Zoom" aria-pressed="false">${ironIcon('zoom')}<span>Zoom</span></button>
    </div>
    <small class="cc-hint">Drag to rotate · Scroll to zoom</small>
  </div>
  <form>
    <div class="cc-paper">
      <div class="cc-steps"><span>01 &nbsp; Appearance</span><i></i><span>02 &nbsp; Register</span></div>
      <section id="cc-appearance">
        <h1 id="cc-title" tabindex="-1">${edit?'Edit':'Create'} your Captain</h1>
        <nav class="iron-tabs" aria-label="Appearance categories">${Object.keys(groups).map(t=>
          `<button type="button" data-tab="${t}">${t}</button>`).join('')}</nav>
        <div id="cc-options"></div>
        <div class="cc-tools iron-tools">
          <button type="button" data-act="undo" title="Undo" aria-label="Undo">${ironIcon('undo')}<span>Undo</span></button><button type="button" data-act="redo" title="Redo" aria-label="Redo">${ironIcon('redo')}<span>Redo</span></button>
          <button type="button" data-act="reset" title="Reset" aria-label="Reset">${ironIcon('reset')}<span>Reset</span></button>
          <button type="button" data-act="group">${ironIcon('group')}Shuffle section</button>
        </div>
        <div class="cc-actions"><button data-act="roll" type="button">Randomize all</button>
          <button class="cc-gold" data-act="next" type="button">Name your Captain &nbsp; →</button></div>
      </section>
      <section id="cc-register" hidden>
        <h1>Company register</h1>
        <div class="cc-clover">${portrait('rabbit')}<div><b>Clover · Field diarist</b>
          <p>“I’ve saved you a line in the book. What should I call you, Captain?”</p></div></div>
        <label for="cc-name">Captain’s name</label>
        <input id="cc-name" autocomplete="off" spellcheck="false" placeholder="Enter a name" aria-describedby="cc-rule cc-error" dir="auto">
        <p id="cc-rule">Up to 20 characters. Start with a letter or number. Spaces, hyphens and apostrophes are welcome.</p>
        <p id="cc-error" role="alert"></p>
        <p>${edit?'Your gear and progress stay with this Captain.':inCamp?'This Captain keeps your current company’s gear and progress.':'Your career, gear and story start fresh on this device.'} You can edit your Captain at the Barracks.</p>
        <div class="cc-actions"><button type="button" data-act="back">← &nbsp; Back</button>
          <button type="submit" class="cc-gold">${edit?'Save and play as Captain':inCamp?'Sign the register':'Enter Warcamp &nbsp; →'}</button></div>
      </section>
      <button type="button" data-act="skip">${inCamp||canCancel?'Cancel':'Play with a starter Captain'}</button>
    </div>
  </form>`;
}

/** Render just the figure while the world is suspended or hasn't been built yet. */
export async function createCaptain(game:Game,inCamp=false,canCancel=false) {
  const dialog=gameDialog('captain-creator');
  dialog.setAttribute('aria-label','Captain creation');
  const draft:Style&Captain={...(game.identity?appearanceOf(game.identity.captain):defaults),name:game.identity?.captain.name??''};
  const presets:Presets=game.identity?.presets?.slice()??[];
  const hearth=new Hearth().data;
  const unlocked=(v:string)=>available(v as Style['keepsake'],hearth.members[1].bond,!!hearth.members[0].completed);
  const locked=new Set<Feature>();
  type Edit={look:Style;custom:boolean;customEar:boolean};
  let custom=false,customEar=false;
  const undo:Edit[]=[],redo:Edit[]=[];
  let tab='Species',zoom=0;
  dialog.innerHTML=contents(!!game.identity,inCamp,canCancel);
  dialog.classList.add('cs-roster');
  dialog.classList.toggle('cs-still',game.settings.data.reducedMotion);
  const el=(id:string)=>dialog.querySelector<HTMLElement>('#cc-'+id)!;
  const input=el('name') as HTMLInputElement;
  const form=dialog.querySelector('form')!;
  const submit=form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const caption=()=>el('caption').textContent=el('register').hidden?speciesName(draft.species):('Captain '+captainName(input.value)).trim();
  let stage:Awaited<ReturnType<typeof rosterStage>>|undefined,sessionOnly=false;
  const button=(id:string)=>dialog.querySelector<HTMLButtonElement>('[data-act="'+id+'"]')!;
  const options=el('options');
  function controls(){
    for(const b of dialog.querySelectorAll<HTMLElement>('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab));
    button('undo').disabled=!undo.length;
    button('redo').disabled=!redo.length;
    button('group').disabled=!groups[tab].length;
    const current=traits(draft);
    const feature=(key:Feature)=>{
      const palette=colours[key];
      const title=key==='ears'&&draft.species==='stag'&&current.antlers==='full'?'Ears & antlers':
        key==='earring'&&draft.hood==='hood'&&['badger','otter','beaver','owl'].includes(draft.species)?'Hood jewellery':
        key==='earring'&&draft.species==='owl'?'Jewellery':titles[key];
      const field=key==='species'?'species':palette?'colors':'choices';
      const items=choices(key).map(v=>{
        const hex=palette?.[v];
        const paint=hex?'#'+hex.toString(16).padStart(6,'0'):natural;
        const text=key==='earring'&&(v==='steel'||v==='bronze')?v+' cuff':label(key,v);
        return `<button type="button" data-key="${key}" data-${key}="${v}" aria-pressed="${draft[key]===v}"
          ${key==='keepsake'&&!unlocked(v)?'disabled':''} title="${text}" aria-label="${text}"
          ${palette?'style="--dye:'+paint+'"':''}>${field==='species'?portrait(v):key==='antlers'?rackIcon(v as Style['antlers']):''}${v==='match'?'=':palette?'':text}</button>`;
      }).join('');
      if(key==='gender')return `<div class="cc-gender"><b>${title}</b>
        <div role="group" aria-label="${title}" class="cc-choices iron-segments">${items}</div></div>`;
      const active=key==='build'||key==='face'||key==='antlers'?current[key]:palette?draft[key]:key.endsWith('Side')?"Captain’s view":'';
      return `<div class="cc-row"><b>${title}</b><span>${active}</span>
        <button type="button" data-lock="${key}" aria-pressed="${locked.has(key)}" title="${locked.has(key)?'Unlock':'Lock'} ${title} for shuffling" aria-label="Lock ${title}">${ironIcon(locked.has(key)?'locked':'open')}</button></div>
        <div role="group" aria-label="${title}" class="cc-${field} ${field==='colors'?'iron-swatches':field==='choices'?'iron-segments':'iron-portraits'}">${items}</div>`;
    };
    const focus=(document.activeElement as HTMLElement)?.dataset;
    const rows=groups[tab].filter(k=>visible(k,draft)).map(feature);
    if(tab==='Species'){
      const details=speciesFeatures[draft.species].map(k=>titles[k]).join(' & ');
      rows.splice(1,0,`<button class="cc-detail" type="button" data-act="details"><b>${speciesName(draft.species)} details</b>
        <span>${details} &nbsp; →</span></button>`);
    }
    if(tab==='Body')rows.push('<p>Height and build are cosmetic. Your reach and movement stay the same.</p>');
    if(tab==='Style')rows.push('<p>Reach 75 bond with Bramble for the apple pip. Finish Clover’s story for her clover.</p>');
    if(tab==='Presets'){
      rows.push('<p>Store three looks for this Captain. Sign the register to save changes on this device.</p>');
      for(let i=0;i<3;i++){
        const p=presets[i];
        rows.push(`<div class="cc-slot"><b>${i+1}</b><span>${p?speciesName(p.species)+' · '+p.coat+' · '+(p.pattern??'plain'):'Empty'}</span>
          <button type="button" data-store="${i}">${p?'Replace':'Store'}</button>
          <button type="button" data-load="${i}" ${p?'':'disabled'}>Wear</button></div>`);
      }
    }
    options.innerHTML=rows.join('');

    if(focus?.key||focus?.lock){
      const sel=focus.lock?'[data-lock="'+focus.lock+'"]':focus.gender?'[data-gender="'+focus.gender+'"]':
        '[data-key="'+focus.key+'"][aria-pressed=true]';
      options.querySelector<HTMLButtonElement>(sel)?.focus({preventScroll:true});
    }
  }
  function zoomTo(value:number){
    zoom=Math.max(0,Math.min(1,value));
    stage?.zoom(zoom);
    dialog.classList.toggle('cc-close',zoom>0);
    button('zoom').querySelector('span')!.textContent=zoom>=.95?'Full body':'Zoom';
    button('zoom').setAttribute('aria-pressed',String(zoom>0));
    button('zoom').setAttribute('aria-label',zoom>=.95?'Full body':'Zoom');
  }
  function tabZoom(){zoomTo(tab==='Face'?1:tab==='Coat'?.55:tab==='Style'?.72:0);}
  function preview(){
    controls();
    caption();
    stage?.show(undefined,{...draft},game.career);
  }
  function step(naming:boolean){
    el('register').hidden=!naming;
    button('previous').hidden=button('following').hidden=naming;
    el('appearance').hidden=naming;
    dialog.classList.toggle('naming',naming);
    form.scrollTop=0;
    caption();
    if(naming){zoomTo(0);input.focus({preventScroll:true});}
    else {tabZoom();dialog.querySelector<HTMLButtonElement>('[data-tab][aria-pressed=true]')!.focus({preventScroll:true});}
  }
  const stopPad=bindPadFocus(dialog);
  game.creatingCaptain=true;
  document.body.append(dialog);
  try {
    dialog.showModal();
    stage=await rosterStage(dialog.querySelector('canvas')!);
    dialog.querySelector('canvas')!.onwheel=e=>{e.preventDefault();zoomTo(zoom-Math.sign(e.deltaY)*.15);};
    bindCaptainControls(button('left'),button('replay'),button('right'),()=>stage);
    input.value=draft.name;
    return await new Promise<boolean>((resolve,reject)=>{
      dialog.onkeydown=e=>{
        e.stopPropagation();
        if(!(e.target instanceof HTMLButtonElement)||!e.target.matches('[data-tab]'))return;
        const tabs=Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-tab]'));
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
          e.preventDefault();
          const b=tabs[(tabs.indexOf(e.target)+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length];
          b.focus();b.click();
        }
      };
      dialog.oncancel=e=>{e.preventDefault();if(!el('register').hidden)step(false);else if(inCamp||canCancel)resolve(false);};
      dialog.onclick=e=>{
        const b=(e.target as HTMLElement).closest('button');
        if(!b)return;
        const {act,tab:category,store,load}=b.dataset;
        const cycle=act==='previous'||act==='following';
        const key=cycle?'species':b.dataset.key as Feature|undefined,lock=b.dataset.lock as Feature|undefined;
        if(category||act==='details'){
          tab=category??'Body';
          controls();
          options.scrollTop=0;
          form.scrollTop=0;
          tabZoom();
          if(act==='details'){
            zoomTo(1);
            options.querySelector<HTMLButtonElement>('[data-key][aria-pressed=true]')?.focus({preventScroll:true});
          }
          return;
        }
        if(act==='turn'){stage?.turn(4);return;}
        if(act==='zoom')return zoomTo(zoom>=.95?0:1);
        if(lock){
          if(locked.has(lock))locked.delete(lock);else locked.add(lock);
          return controls();
        }
        if(store!==undefined){
          while(presets.length<=Number(store))presets.push(null);
          presets[Number(store)]=appearanceOf(draft);
          return controls();
        }
        if(act==='skip'){
          if(inCamp||canCancel)return resolve(false);
          input.value='Scout '+String(1000+Math.floor(Math.random()*9000));
          el('register').hidden=false;
          form.requestSubmit();
          return;
        }
        if(act==='next'||act==='back')return step(act==='next');
        if(key&&tab==='Style')zoomTo(key==='keepsake'?.5:.94);
        const before=appearanceOf(draft);
        const snapshot={look:before,custom,customEar};
        if(act==='undo'||act==='redo'){
          const item=(act==='undo'?undo:redo).pop();
          if(!item)return;
          (act==='undo'?redo:undo).push(snapshot);
          Object.assign(draft,item.look);
          custom=item.custom;customEar=item.customEar;
        }else{
          if(act==='roll'||act==='group'){
            for(const k of act==='roll'?featureKeys:groups[tab]){
              if(k==='gender'||locked.has(k)||!visible(k,draft))continue;
              if(k==='earring'){
                draft.earring=pick(earringPool(draft.gender));
                customEar=false;
                continue;
              }
              if(k==='ornament'){
                draft.ornament=pick(ornamentPool(draft.gender));
                custom=false;
                continue;
              }
              const values=choices(k).filter(v=>k!=='keepsake'||unlocked(v));
              Object.assign(draft,{[k]:pick(values)});
            }
          }else if(act==='reset'||load!==undefined){
            // A stored outfit or random look should never reassign the Captain's gender.
            const look=load===undefined?defaults:appearanceOf(presets[Number(load)]);
            Object.assign(draft,look,{gender:draft.gender});
            custom=customEar=load!==undefined;
            if(!customEar)draft.earring=earringPool(draft.gender)[0];
            if(!custom)draft.ornament=ornamentPool(draft.gender)[0];
          }
          else if(key){
            if(cycle){
              const ids=choices('species'),i=ids.findIndex(id=>id===draft.species);
              draft.species=ids[(i+ids.length+(act==='following'?1:-1))%ids.length] as Style['species'];
              options.scrollTop=0;
            }else if(key==='gender'&&draft.gender===b.dataset.gender)draft.gender='unset';
            else Object.assign(draft,{[key]:b.getAttribute('data-'+key)});
            if(key==='earring')customEar=true;
            if(key==='gender'&&!customEar&&!locked.has('earring')){
              draft.earring=earringPool(draft.gender)[0];
            }
            if(key==='ornament')custom=true;
            if(key==='gender'&&!custom&&!locked.has('ornament')){
              draft.ornament=ornamentPool(draft.gender)[0];
            }
          }else return;
          if(!unlocked(draft.keepsake))draft.keepsake='none';
          if(featureKeys.every(k=>draft[k]===before[k]))return;
          undo.push(snapshot);
          if(undo.length>60)undo.shift();
          redo.length=0;
        }
        try{preview();}catch(error){reject(error);}
      };
      input.oninput=()=>{if(!sessionOnly)el('error').textContent='';input.removeAttribute('aria-invalid');caption();};
      form.onsubmit=async e=>{
        e.preventDefault();
        if(el('register').hidden)return;
        draft.name=captainName(input.value);
        if(!draft.name){
          input.setAttribute('aria-invalid','true');
          el('error').textContent='Enter a name that fits the register.';
          input.focus();
          return;
        }
        const identity=register({...appearanceOf(draft),name:draft.name},game.identity);
        identity.presets=presets;
        if(sessionOnly){game.identity=identity;resolve(true);return;}
        const previous=game.identity;
        if(submit.disabled)return;
        submit.disabled=true;
        let result:boolean|string;
        try{
          result=await rosterWrite(()=>{
            if(!dialog.open)return 'Registration cancelled.';
            if(!previous&&(loadIdentity()||fullRoster()))return 'The register changed or all five slots are full. Reload to choose a Captain.';
            return game.setIdentity(identity);
          });
        }catch{result=false;}
        submit.disabled=false;
        if(typeof result==='string'){el('error').textContent=result;return;}
        if(result){rememberSlot();if(!previous)window.dispatchEvent(new Event('frontline:registered'));resolve(true);}
        else {
          game.identity=previous;
          sessionOnly=true;
          el('error').textContent='Device storage is full or blocked. Changes will last only until you reload.';
          submit.textContent='Play for this session';
        }
      };
      preview();
      step(false);
      el('title').focus({preventScroll:true});

    });
  } finally {

    stopPad();
    dialog.close();
    stage?.dispose();
    game.creatingCaptain=false;
    game.input.endFrame();
  }
}

