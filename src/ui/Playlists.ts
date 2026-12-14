import {lists,readBook,writeBook,legalRound,skyfallFields,type Round,type Rotation} from '../core/Rotation';
import {MODE_IDS,MODES,type GameMode} from '../config';
import {BATTLE_MAP_IDS,MAPS,SKYFALL_MAP_IDS} from '../world/maps';
import {signatureFields} from '../core/Battlefields';
import './playlists.css';
import {replayKey,replaySeconds} from './Highlights';

export function playlists(box:HTMLElement,start:(r:Rotation)=>void){
  const book=readBook();
  let map=book.maps[0]??BATTLE_MAP_IDS[0],mode=book.modes[0]??'conquest';
  const newDrops=new Intl.ListFormat('en').format(SKYFALL_MAP_IDS.map(id=>MAPS[id].name));
  const wrap=document.createElement('section');
  box.append(wrap);
  wrap.className='rotationBook';
  const note=(s:string)=>wrap.querySelector('output')!.textContent=s;
  const save=()=>{if(!writeBook(book))note('Storage unavailable. Changes apply until this screen closes.');};
  const row=(r:Round)=>MAPS[r.map].name+' · '+MODES[r.mode].name;
  function options(ids:string[],name:(id:string)=>string,stars:string[],selected:string){
    return [...ids].sort((a,b)=>Number(stars.includes(b))-Number(stars.includes(a))).map(id=>
      '<option value="'+id+'" '+(id===selected?'selected':'')+'>'+(stars.includes(id)?'★ ':'')+name(id)+'</option>').join('');
  }
  function modeOptions(){
    const modes=MODE_IDS.filter(mode=>legalRound({map,mode}));
    if(!modes.includes(mode))mode=book.modes.find(id=>modes.includes(id))??modes[0];
    return options(modes,id=>MODES[id as GameMode].name,book.modes,mode);
  }
  function draw(){
    wrap.innerHTML=`<div class="opgrid">${lists.map((name,i)=>'<button class="btn" data-act="rotate" data-v="'+i+'">'+name+'</button>').join('')}</div>
    <p><b>Skyfall</b> · Drop into 4v4 matches across ${skyfallFields.length} fields. Start at Ravenspike, then fly to ${newDrops}. Buy gear before boarding or during play.</p>
    <p>Trenchline takes you from Ravenspike’s ruined chapel through Briarwood Cut and Greywatch Heights to Mourning Bells. Field tour starts in Ironwood Valley and visits all ${signatureFields.length} new fields.</p>
    <div class="rotationLine"><label><input id="rotateRamp" type="checkbox" ${book.ramp?'checked':''}> Increase difficulty every two rounds</label>
    <label><input id="rotateGroups" type="checkbox" ${book.signature?'checked':''}> Signature battlegroups</label></div>
    ${book.next?'<button class="btn" data-play="resume">Resume '+(book.next.queue?'queue':lists[book.next.list])+' · Round '+(book.next.round+1)+'</button>':''}
    <label>Map replay · last <select id="historyLength" aria-label="Map replay duration">${[30,90,180].map(n=>`<option value="${n}" ${n===replaySeconds()?'selected':''}>${n} seconds</option>`).join('')}</select></label>
    <h3>My queue · ${book.queue.length}/24</h3>
    <div class="rotationLine"><select aria-label="Map">${options(BATTLE_MAP_IDS,id=>MAPS[id].name,book.maps,map)}</select>
    <button class="btn" data-play="map" aria-label="Favourite map" aria-pressed="${book.maps.includes(map)}">★</button>
    <select aria-label="Mode">${modeOptions()}</select>
    <button class="btn" data-play="mode" aria-label="Favourite mode" aria-pressed="${book.modes.includes(mode)}">★</button>
    <button class="btn" data-play="add">Add</button>
    <button class="btn primary" data-play="start" ${book.queue.length?'':'disabled'}>Play queue</button></div>
    <output role="status"></output>
    ${book.queue.map((r,i)=>'<div class="rotationLine"><b>'+(i+1)+' · '+row(r)+'</b><button class="ghost" data-play="up" data-i="'+i+'" '+(!i?'disabled':'')+'>Move up</button><button class="ghost" data-play="remove" data-i="'+i+'">Remove</button></div>').join('')}
    <p>Stars pin favourites. Next battle rotates factions and repeats your list. Sandbox is open-ended and stays outside custom queues. Resume restarts the saved round using your current battle rules.</p>
    <button class="ghost" data-act="battle">Custom Battle</button>`;
  }
  wrap.onchange=e=>{
    const el=e.target as HTMLSelectElement;
    if(el.id==='historyLength'){
      try{localStorage.setItem(replayKey,el.value);note('Replay length saved for future battles.');}
      catch{el.value=String(replaySeconds());note('Storage unavailable.');}
      return;
    }
    const [a,b]=wrap.querySelectorAll('.rotationLine select') as NodeListOf<HTMLSelectElement>;
    map=a.value;mode=b.value as GameMode;
    if(el===a)b.innerHTML=modeOptions();
    book.ramp=wrap.querySelector<HTMLInputElement>('#rotateRamp')!.checked;
    book.signature=wrap.querySelector<HTMLInputElement>('#rotateGroups')!.checked;
    wrap.querySelector('[data-play=map]')!.setAttribute('aria-pressed',String(book.maps.includes(map)));
    wrap.querySelector('[data-play=mode]')!.setAttribute('aria-pressed',String(book.modes.includes(mode)));
    save();
  };
  wrap.onclick=e=>{
    const button=(e.target as HTMLElement).closest('button');
    if(!button?.dataset.play)return;
    const act=button.dataset.play,i=Number(button.dataset.i);
    if(act==='resume'&&book.next)return start(book.next);
    if(act==='start'&&book.queue.length)return start({list:5,round:0,start:0,ramp:book.ramp,signature:book.signature,queue:book.queue.slice()});
    if(act==='add'){
      if(!legalRound({map,mode}))return note('Choose a mode available on '+MAPS[map].name+'.');
      if(book.queue.length>=24)return note('Remove a round before adding another.');
      book.queue.push({map,mode});
    }
    if(act==='remove')book.queue.splice(i,1);
    if(act==='up'&&i>0)[book.queue[i-1],book.queue[i]]=[book.queue[i],book.queue[i-1]];
    if(act==='map')book.maps=book.maps.includes(map)?book.maps.filter(v=>v!==map):[map,...book.maps];
    if(act==='mode')book.modes=book.modes.includes(mode)?book.modes.filter(v=>v!==mode):[mode,...book.modes];
    draw();save();
    wrap.querySelector<HTMLButtonElement>('[data-play="'+act+'"]')?.focus({preventScroll:true});
  };
  draw();
}
