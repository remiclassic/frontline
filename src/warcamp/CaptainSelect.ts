import { gameDialog } from '../ui/ScreenExit';
import {bindCaptainControls} from './CaptainControls';
import {migrateCompany,backupKey} from '../core/OriginalCompany';
import { captainLimit, isCaptainEntry, localCount, linkKey, removeCaptain } from '../core/CaptainRoster';
import { captainSlots, speciesName, type CaptainSlot } from '../core/Captain';
import { bindSlot,lastSlotKey,newId,rememberSlot } from '../core/CaptainStorage';
import { Settings } from '../core/Settings';
import { EMBLEM } from '../ui/Icons';
import './captainSelect.css';

function confirmDeletion(slot:CaptainSlot){
  const c=slot.identity!.captain;
  const box=gameDialog('cs-delete');
  box.setAttribute('aria-labelledby','delete-title');
  box.innerHTML=`<h2 id="delete-title">Delete <span></span>?</h2>
    <p>This permanently removes this Captain’s appearance, inventory, career, Warcamp and story from this browser. There is no undo. Other Captains and exported backups stay intact.</p>
    <div hidden><label>Type <strong></strong> exactly, including capitals.
      <input autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <label><input type="checkbox"> I understand this progress will be lost.</label></div>
    <p role="alert"></p><footer><button autofocus>Keep Captain</button><button class="danger">Continue</button></footer>`;
  box.querySelector('span')!.textContent=c.name+' · '+speciesName(c.species);
  box.querySelector('strong')!.textContent=c.name;
  const [cancel,confirm]=box.querySelectorAll('button');
  const [name,agree]=box.querySelectorAll('input');
  const fields=box.querySelector('div')!;
  document.body.append(box);
  cancel.onclick=()=>box.close();
  name.oninput=agree.onchange=()=>{
    confirm.disabled=!agree.checked||name.value.normalize('NFC')!==c.name;
  };
  confirm.onclick=async()=>{
    if(fields.hidden){
      fields.hidden=false;
      confirm.textContent='Delete permanently';
      confirm.disabled=true;
      name.focus();
      return;
    }
    if(!agree.checked||name.value.normalize('NFC')!==c.name)return;
    cancel.disabled=confirm.disabled=true;
    box.oncancel=e=>e.preventDefault();
    try{
      await removeCaptain(slot,name.value);
      location.reload();
    }catch(error){
      box.querySelector('[role=alert]')!.textContent=String(error);
      cancel.disabled=false;
      box.oncancel=null;
    }
  };
  box.showModal();
}

import {release} from '../core/Release';
function choose(slots:CaptainSlot[],last:string,auto?:CaptainSlot){
  const dialog=gameDialog('captain-select');
  dialog.setAttribute('aria-labelledby','cs-title');
  const fresh=!slots.length;
  dialog.classList.add(fresh?'cs-new':'cs-roster');
  dialog.innerHTML=`<section>
    <div class="cs-brand">${EMBLEM}<div>Frontline <small>Ascendant</small></div></div>
    <div class="cs-rule">Western Front</div>
    <h1 id="cs-title">${fresh?'Your first Captain':'Choose your Captain'}</h1>
    <p>${fresh?'Choose a look and a name. In Warcamp you can join a Conquest battle or practise at the firing range.':'Return to Warcamp with your gear and progress. Each Captain has a separate save.'}</p>
    <div class="cs-list"></div>
    <button type="button" data-create><span>${fresh?'Create Captain':'New Captain'}<small></small></span><span aria-hidden="true">${fresh?'→':'＋'}</span></button>
    <footer><button type="button" class="cs-account">Account</button><small>${fresh?'Already have a cloud save?':'Cloud saves'}</small></footer>
    <small class="cs-release">${release}</small></section>
    <div class="cs-print" aria-hidden="true">
      <div class="cs-landscape"></div><div class="cs-mountains"></div>
      <div class="cs-post"></div><div class="cs-banner"></div>
      <div class="cs-fold"></div>
    </div>`;
  const count=localCount(slots);
  let finish:(slot?:CaptainSlot)=>void;
  const play=(id:string)=>{
    const current=captainSlots().find(s=>s.id===id);
    if(current)finish(current);
    else location.reload();
  };
  const account=dialog.querySelector<HTMLButtonElement>('.cs-account')!;
  account.onclick=async event=>{
    event.stopPropagation();
    try{(await import('./CloudPanel')).openCloud(play);}
    catch{alert('Cloud saves unavailable. You can still play locally.');}
  };
  void import('../core/Cloud').then(async({linked,cloud,history})=>{
    const owner=(await cloud.auth.getSession()).data.session?.user.id;
    if(!owner)return;
    const [{heads,findLocal,resume},{openCloud},versions]=await Promise.all([
      import('../core/CloudHandoff'),import('./CloudPanel'),
      history(owner).catch(async()=>{
        await new Promise(resolve=>setTimeout(resolve,800));
        if((await cloud.auth.getSession()).data.session?.user.id!==owner)throw Error('Account changed');
        return history(owner);
      })
    ]);
    if(import.meta.env.VITE_WARCAMP_URL&&versions.length)void Promise.all([import('./LiveCamp'),import('./Warcamp')]).catch(()=>{});
    if((await cloud.auth.getSession()).data.session?.user.id!==owner)return;
    for(const head of heads(versions)){
      if(findLocal(owner,head.captain)!==undefined)continue;
      const remote=document.createElement('button');
      remote.textContent=head.name+' · Continue from cloud';
      remote.onclick=event=>{
        event.stopPropagation();
        openCloud(play,()=>resume(owner,head.captain));
      };
      remote.className='cs-remote';
      list.append(remote);
    }
    for(const [index,slot] of slots.entries()){
      const link=linked(slot.id);
      if(link?.owner!==owner)continue;
      const head=versions.find(v=>v.captain===link.source);
      const label=dialog.querySelector('[data-preview="'+index+'"] small');
      if(label&&head){
        label.textContent+=head.revision===link.revision?'':' · Checking progress on play';
      }
    }
  }).catch(()=>{ /* Local selection remains available offline. */ });
  const create=dialog.querySelector<HTMLButtonElement>('[data-create]')!;
  create.disabled=count>=captainLimit;
  create.querySelector('small')!.textContent=fresh?'Saves on this device':count+' / '+captainLimit+' local'+(create.disabled?' · Roster full':' · Start fresh');
  const list=dialog.querySelector('.cs-list')!;
  for(const [i,slot] of slots.entries()){
    const c=slot.identity?.captain;
    const row=document.createElement('button');
    row.type='button';
    row.dataset.preview=String(i);
    row.innerHTML='<strong>✦</strong><span></span>';
    if(c){
      const image=new Image();
      image.alt='';
      image.src='./print/first/'+c.species+'.webp';
      row.firstElementChild!.replaceWith(image);
    }
    const label=row.querySelector('span')!;
    label.textContent=c?.name??'Original company';
    label.title=label.textContent;
    label.toggleAttribute('data-long',label.title.length>11);
    const detail=document.createElement('small');
    detail.textContent=(slot.id===''&&c&&localStorage.getItem(backupKey)?'Original company · ':'')+(c?speciesName(c.species):'Existing roster and progress')+(slot.id===last?' · Last played':'');
    label.append(detail);
    row.title=label.title+' · '+detail.textContent;
    const line=document.createElement('div');
    const enter=document.createElement('button');
    enter.dataset.slot=String(i);
    enter.textContent='Play →';
    enter.setAttribute('aria-label','Play '+label.firstChild!.textContent);
    line.append(row,enter);
    if(c){
      const del=document.createElement('button');
      del.className='cs-remove';
      del.innerHTML='<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M5 9h22M11 8l1-4h8l1 4M7 10l2 18h14l2-18M12 13l1 12m3-12v12m4-12-1 12M4 7h24"/></svg><span role="tooltip">Delete</span>';
      del.setAttribute('aria-label','Delete '+c.name);
      del.onclick=e=>{e.stopPropagation();confirmDeletion(slot);};
      line.append(del);
    }
    list.append(line);
  }
  let dispose=()=>{};
  if(!fresh){
    const stage=document.createElement('div');
    stage.className='cs-stage';
    stage.innerHTML='<div class="cs-cycle"><button aria-label="Previous Captain">‹</button><output></output><button aria-label="Next Captain">›</button></div><img alt=""><canvas hidden aria-label="Drag to rotate Captain"></canvas><div class="cs-turn" hidden><button>Turn left</button><button>Replay</button><button>Turn right</button></div>';
    stage.insertAdjacentHTML('beforeend','<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs><filter id="cs-engraving" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 .045 0 0 0 0 .13 0 0 0 0 .22 -.4 -.6 0 1 0"/></filter></defs></svg>');
    dialog.append(stage);
    const petals=dialog.querySelector('.cs-landscape')!;
    petals.innerHTML='<i></i>'.repeat(5);
    const settings=new Settings().data;
    dialog.classList.toggle('cs-still',settings.reducedMotion);
    let audio:AudioContext|undefined;
    function tick(){
      const gain=settings.master*settings.ui*settings.sfx;
      if(!gain||!window.AudioContext)return;
      try{
        audio??=new AudioContext();
        const noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.074),audio.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*Math.exp(-i/data.length*5);
        const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),level=audio.createGain();
        source.buffer=noise;filter.frequency.value=1350;level.gain.value=.32*gain;
        source.connect(filter).connect(level).connect(audio.destination);source.start();
      }catch{/* Device audio is optional. */}
    }
    dialog.addEventListener('click',tick,true);
    const [prev,next,left,replay,right]=stage.querySelectorAll('button');
    const art=stage.querySelector('img')!,canvas=stage.querySelector('canvas')!;
    const controls=stage.querySelector<HTMLElement>('.cs-turn')!;
    const rows=Array.from(list.querySelectorAll<HTMLButtonElement>('[data-preview]'));
    let current=0,viewer:Awaited<ReturnType<typeof import('./RosterStage').rosterStage>>|undefined;
    function preview(i:number,selected=true){
      current=(i+slots.length)%slots.length;
      const slot=slots[current],c=slot.identity?.captain;
      rows.forEach((r,j)=>{
        const active=selected&&j===current;
        r.setAttribute('aria-pressed',String(active));

      });
      const output=stage.querySelector('output')!;
      output.title=output.textContent=c?.name??'Original company';
      output.toggleAttribute('data-long',output.title.length>11);
      art.src='./print/first/'+(c?.species??'fox')+'.webp';
      viewer?.show(selected?slot:undefined);
      art.hidden=!canvas.hidden;
      controls.hidden=canvas.hidden;
      const line=rows[current].parentElement!;
      if(line.offsetTop<list.scrollTop||line.offsetTop+line.offsetHeight>list.scrollTop+list.clientHeight)
        list.scrollTop=line.offsetTop;
    }
    rows.forEach((row,i)=>row.onclick=()=>preview(i,row.getAttribute('aria-pressed')!=='true'));
    prev.onclick=()=>preview(current-1);
    next.onclick=()=>preview(current+1);
    prev.disabled=next.disabled=slots.length===1;
    bindCaptainControls(left,replay,right,()=>viewer);
    preview(0);
    void import('./RosterStage').then(async({rosterStage})=>{
      if(!dialog.isConnected)return;
      viewer=await rosterStage(canvas);
      if(!dialog.isConnected){viewer.dispose();return;}
      preview(current,rows[current].getAttribute('aria-pressed')==='true');
    }).catch(error=>console.warn('Using illustrated Captain preview',error));
    let previous=0;
    const padTimer=window.setInterval(()=>{
      const pad=navigator.getGamepads?.().find(p=>p?.mapping==='standard');
      if(!pad||document.hidden||document.querySelector('#cloud-panel[open],#cs-delete[open]'))return;
      const mask=pad.buttons.reduce((m,b,i)=>m|(Number(b.pressed)<<i),0);
      const press=mask&~previous;previous=mask;
      const buttons=Array.from(dialog.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')).filter(b=>b.offsetWidth);
      const index=buttons.indexOf(document.activeElement as HTMLButtonElement);
      if(press&1)buttons[index]?.click();
      else if(press&(1<<4))prev.click();
      else if(press&(1<<5))next.click();
      else if(press&0xf000)buttons[(index+buttons.length+((press&0x5000)?-1:1))%buttons.length]?.focus();
    },60);
    dispose=()=>{clearInterval(padTimer);void audio?.close();viewer?.dispose();};
  }
  document.body.append(dialog);
  dialog.oncancel=e=>e.preventDefault();
  dialog.showModal();
  return new Promise<CaptainSlot|undefined>(resolve=>{
    finish=slot=>{
      dispose();
      dialog.close();
      resolve(slot);
    };
    let checking=false;
    async function select(slot:CaptainSlot){
      if(checking)return;
      checking=true;
      try{
        if(!slot.id&&!slot.identity&&import.meta.env.VITE_WARCAMP_URL){
          slot.identity=await migrateCompany();
          if(!slot.identity)console.warn('Original company needs storage or identity recovery');
        }
        if(navigator.onLine&&slot.identity){
          const {linked,cloud,history}=await import('../core/Cloud');
          const link=linked(slot.id),owner=(await cloud.auth.getSession()).data.session?.user.id;
          const source=link?.source??slot.identity.captainId;
          // A device can retain a Captain after its local link record is lost.
          // Check the authenticated roster before starting a competing first save.
          if(owner&&source&&(link?link.owner===owner:(await history(owner)).some(v=>v.captain===source))){
            const {resume}=await import('../core/CloudHandoff');
            const {openCloud}=await import('./CloudPanel');
            openCloud(play,()=>resume(owner,source,slot.id),slot.id);
            return;
          }
        }
        finish(slot);
      }catch{finish(slot);}
      finally{checking=false;}
    }
    dialog.onclick=e=>{
      const button=(e.target as HTMLElement).closest('button');
      if(!button||checking)return;
      if(button.hasAttribute('data-create'))finish();
      else if(button.dataset.slot!==undefined)void select(slots[Number(button.dataset.slot)]);
    };
    if(auto)void select(auto);
  });
}

// Select before constructing any save-backed game system. Direct activity
// links use the last character without interrupting the requested activity.
export async function selectCaptain(){
  let slots:CaptainSlot[],last='';
  try{slots=captainSlots();}catch{return 'normal' as const;}
  const {cloud,linked,priorAccount}=await import('../core/Cloud');
  const session=(await cloud.auth.getSession()).data.session;
  const accountId=session?.user.id;
  const allSlots=slots;
  // Tear down previews, controls and any pending selection when the session ends.
  cloud.auth.onAuthStateChange((event,current)=>{
    if(event==='SIGNED_OUT'||(accountId&&event==='SIGNED_IN'&&current?.user.id!==accountId)){
      document.body.inert=true;
      document.body.style.visibility='hidden';
      location.reload();
    }
  });
  if(!accountId&&(localStorage.getItem(priorAccount)||slots.some(s=>localStorage.getItem(linkKey(s.id))))){
    const {openCloud}=await import('./CloudPanel');
    return new Promise<never>(()=>openCloud());
  }
  slots=slots.filter(s=>!localStorage.getItem(linkKey(s.id))||linked(s.id)?.owner===accountId);
  const query=new URLSearchParams(location.search),normal=isCaptainEntry(query)||slots.length!==allSlots.length;
  if(!allSlots.length&&(!normal||location.search&&!query.has('captain')&&query.get('mobile')!=='1'))return 'normal' as const;
  try{last=JSON.parse(localStorage.getItem(lastSlotKey)??'null');}catch{/* optional preference */}
  const recent=slots.find(s=>s.id===last)??slots[0];
  const owner=slots.find(s=>s.identity)?.identity?.profileId;
  if(!normal&&!localStorage.getItem(linkKey(recent.id))){
    bindSlot(recent.id,recent.identity?.profileId??owner);
    return 'normal' as const;
  }
  const choice=await choose(recent?[recent,...slots.filter(s=>s!==recent)]:[],last,normal?undefined:recent);
  if(!choice){
    if(!allSlots.length)return 'normal' as const;
    bindSlot(newId(),owner);
    return 'create' as const;
  }
  const latest=captainSlots().find(s=>s.id===choice.id);
  if(!latest||latest.identity?.captainId!==choice.identity?.captainId){
    location.reload();
    return 'legacy' as const;
  }
  bindSlot(choice.id,choice.identity?.profileId??owner);
  rememberSlot();
  if(!normal)return 'normal' as const;
  if(!choice.id&&choice.identity?.main==='roster'&&localStorage.getItem(backupKey))return 'legacy' as const;
  return choice.identity?'captain' as const:'legacy' as const;
}


