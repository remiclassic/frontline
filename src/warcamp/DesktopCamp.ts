import type {Game} from '../Game';
import {CLASSES,MODES} from '../config';
import {aimHelp} from '../core/Bindings';
import {classPortrait} from '../ui/Portraits';
import {warIcon} from '../ui/WarTableIcons';
import {tableOptions} from './WarTable';
import {site} from './Places';
import {selectedSlot} from '../core/CaptainStorage';

const art:Record<string,string>={
 'barracks':'bellgarden',armory:'brassworks',market:'exchange',tailor:'loft',hearth:'oakheart',map:'valley',shop:'exchange',homes:'loft',
 'march-menu':'titans-reach','modal:zombies':'hollow','mode:conquest':'ironwood','mode:skyfall':'skyfall',
 'mode:siege':'kingsfall','modal:iron':'iron','modal:frontier':'alpine','hunts:contracts':'briarwood',
 'modal:story':'bellgarden','modal:realm':'capital',blackwake:'chainhaven','modal:frostfall':'frost',
 arena:'amber',live:'brassworks',training:'ironwood',motor:'ashwick','modal:ops':'twinfang','drill:weapons':'valley'
};
const sections=['Play','Campaign','Battle modes','Operations','Custom','Training'];
type Position={key:string;section:string;scroll:number};
const campPosition=new WeakMap<Game,Position>(),tablePosition=new WeakMap<Game,Position>();
type Option=[string,string,string,string];
const link=(key:string,label:string,icon:string)=>'<button data-camp="'+key+'">'+warIcon(icon)+label+'</button>';

export function desktopCamp(panel:HTMLElement,g:Game){
 const play=panel.dataset.page==='command';
 const original=Array.from(panel.querySelectorAll<HTMLButtonElement>('button[data-camp]'));
 const detail=(key:string)=>original.find(b=>b.dataset.camp===key)?.querySelector('small')?.textContent??'';
 const back=original.some(b=>b.dataset.camp==='back'&&!b.textContent?.includes('Close'))?'back':'close';
 const modes=tableOptions();
 const choices:Option[]=[
 ['play','quick','Quick Play',detail('play')],...modes.filter(([id])=>id==='mode:conquest'),
 ['march-menu','iron','Titan’s Reach','Breakthrough'],
 ['drill:weapons','training','Weapons drill','Learn to aim, fire and reload on the range.'],
 ...modes.filter(([id])=>id!=='mode:conquest'),['modal:zombies','night','Zombie Survival','Hollow Night'],
 ['modal:story','campaign','Story Mode',detail('modal:story')],['blackwake','missions','Quests',detail('blackwake')],
 ['modal:frostfall','shield','Frostfall','City extraction'],['arena','play','Sword Arena','5 v 5 · Fight or watch'],
 ['watch','record','Last Light','Rescue the missing before the last bell.'],
 ['live','company','Live & party','Servers, parties and cooperative play']];
 const category=(key:string)=>key==='live'||key==='play'?'Play':
 ['modal:story','modal:ops','modal:realm','blackwake','watch'].includes(key)?'Campaign':
 ['training','motor','modal:training','drill:weapons'].includes(key)?'Training':
 ['modal:browse','modal:lists','modal:scen','modal:battle','editor'].includes(key)?'Custom':
 ['modal:iron','hunts:contracts','modal:frostfall','modal:frontier'].includes(key)?'Operations':'Battle modes';
 const previous=play?tablePosition:campPosition;
 const saved=previous.get(g);
 const daily=g.career.dailies();
 panel.innerHTML='<div class="pc-camp '+(play?'war-desk':'camp-desk')+'"><div class="desk-head">'+
 '<div class="desk-seal">'+warIcon(play?'play':'hub')+'</div><div class="desk-title"><small>'+(play?'Marshal Rowan':'Golden Crown')+'</small>'+
 '<h2 id="wc-title">'+(play?'Grand War Table':'Warcamp')+'</h2></div>'+
 link('modal:settings','Settings','settings')+link(back,back==='back'?'Back':'Close',back==='back'?'back':'close')+'</div>'+
 '<nav class="pc-tabs" aria-label="Sections"></nav><div class="desk-body"><div class="desk-index"><input type="search" maxlength="80" placeholder="Search '+(play?'all battles':'Warcamp')+'" aria-label="Search all sections"><div class="pc-choices"></div></div>'+
 '<div class="desk-scene"><div class="desk-art">'+(play?'':'<canvas aria-label="Captain preview"></canvas>')+
 '<div class="desk-id">'+classPortrait(g.choice.cls,'ci',g.activeCaptain)+'<div><strong></strong><div></div></div></div></div>'+
 '<div class="desk-brief" aria-live="polite"><div><small></small><h3></h3><p></p><div class="desk-objective"></div><div class="desk-route"></div></div><div class="desk-map"></div></div>'+
 '<div class="desk-orders">'+(play?link('armory','Change kit','custom'):link('nav:board','Daily challenges · '+daily.filter(q=>q.done).length+'/'+daily.length,'missions'))+link('locker:inventory','Field locker','inventory')+
 '<button class="pc-go"><span></span>'+warIcon('right')+'</button></div></div></div></div>';
 const at=<T extends HTMLElement=HTMLElement>(s:string)=>panel.querySelector<T>(s)!;
 const list=at('.pc-choices'),search=at<HTMLInputElement>('input'),go=at<HTMLButtonElement>('.pc-go');
 at('.desk-id strong').textContent=g.activeCaptain?.name??'Active duty';
 at('.desk-id strong + div').textContent=CLASSES[g.choice.cls].name;
 const recommended=g.recommended();
 const route=(key:string)=>{
   switch(key){
     case 'live':return 'Choose a server, host a session or join a party.';
     case 'play':return 'Solo with bots · '+(recommended.difficulty==='casual'?'Casual':'Normal')+'\nStart with your current kit.';
     case 'drill:weapons':return aimHelp(false,g.input.padActive,g.settings.data.toggleAim);
     case 'mode:skyfall':return 'Choose a drop zone and configure the match.';
     case 'mode:conquest':case 'mode:siege':return 'Solo with bots\nChoose your team, class and spawn point on the map.';
     default:return '';
   }
 };
 const areas:Record<string,string[]>={
   Captain:['barracks','hall','tailor','stitches','bench:wardrobe','celebrations'],
   Armory:['armory','mechs','lodge'],Inventory:['market','locker:vendor','shop'],
   Crafting:['works:craft','works:gather','workshop','bench:smith','bench:tailor'],
   Company:['hearth','board'],World:['map','world-map','wake-atlas','quay-first','bank','discoveries','modal:journal','photo','gate'],
   Social:['social','emotes','homes','tavern','gym'],System:['modal:about','exit']
 };
 const groups=Object.keys(areas);
 const routes=Object.entries(areas).flatMap(([section,keys])=>keys.map(key=>({section,key})));
 const seen=new Set(['back','close','command','locker:inventory','modal:settings',...choices.map(([key])=>key)]);
 const quick:Option[]=[];
 for(const b of original){
   const key=b.dataset.camp!;
   if(seen.has(key))continue;
   seen.add(key);
   const sub=b.querySelector('small')?.textContent??'';
   quick.push([key,b.querySelector<SVGElement>('svg[data-icon]')?.dataset.icon??'hub',key==='board'?'Mission Board':key==='lodge'?'Hunting lodge':key==='barracks'?'Change character':b.querySelector('b')?.textContent||b.textContent!.replace(sub,'').trim(),sub.replace(' · J','')]);
 }
 quick.sort(([a],[b])=>routes.findIndex(r=>r.key===a)-routes.findIndex(r=>r.key===b));
 const items=play?choices:quick;
 const group=(key:string)=>play?category(key):routes.find(r=>r.key===key)?.section??'System';
 let current=saved?.section??(play?sections[0]:groups[0]);
 const select=(item:Option,b:HTMLButtonElement)=>{
   const [key,,label,desc]=item;
   list.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
   b.setAttribute('aria-pressed','true');
   at('.desk-brief small').textContent=play?group(key):site(key)?.host??group(key);
   at('.desk-brief h3').textContent=label;
   at('.desk-brief p').textContent=desc;
   const mode=key==='play'?recommended.mode:key==='mode:conquest'?'conquest':key==='mode:siege'?'siege':undefined;
   at('.desk-objective').textContent=mode?MODES[mode].desc:play?'':site(key)?.line??'';
   const bg=key==='play'?recommended.map:art[key];
   const preview=at('.desk-map');
   preview.hidden=!play||!bg;
   preview.style.setProperty('--map','url("./fields/'+bg+'.jpg")');
   at('.desk-route').textContent=route(key);
   go.dataset.camp=key;go.disabled=false;
   at('.pc-go span').textContent=key==='play'?'Play now':key==='drill:weapons'?'Start drill':mode?'Choose spawn':key==='live'?'Browse servers':!play||key==='training'?label:'Open '+label;
   previous.set(g,{key,section:group(key),scroll:list.scrollTop});
 };
 function render(preferred=''){
   const query=search.value.trim().toLowerCase();
   for(const b of at('.pc-tabs').children)b.setAttribute('aria-pressed',String(!query&&b.textContent===current));
   list.replaceChildren();
   let first:HTMLButtonElement|undefined,chosen:Option|undefined;
   for(const item of items){
     const [key,symbol,title,desc]=item;
     if(query?![title,desc,group(key)].join(' ').toLowerCase().includes(query):group(key)!==current)continue;
     const b=document.createElement('button');
     b.innerHTML=warIcon(symbol)+'<span></span>'+warIcon('right');
     b.querySelector('span')!.textContent=title;
     b.title=desc||title;b.onclick=()=>select(item,b);
     b.onkeydown=e=>{if(e.key==='Enter'&&b.getAttribute('aria-pressed')==='true'){e.preventDefault();go.click()}};
     b.ondblclick=()=>{if(key!=='editor')go.click()};
     list.append(b);
     if(!first||key===preferred){first=b;chosen=item}
   }
   list.scrollTop=0;
   if(first&&chosen)select(chosen,first);
   else{list.textContent='No matching destinations';go.disabled=true;at('.desk-map').hidden=true;at('.desk-brief h3').textContent='No matches';at('.desk-brief p').textContent='Try another search';at('.desk-brief small').textContent='';at('.desk-route').textContent='';at('.desk-objective').textContent='';at('.pc-go span').textContent='Unavailable'}
 }
 for(const name of play?sections:groups){
   if(!items.some(([key])=>group(key)===name))continue;
   const b=document.createElement('button');b.textContent=name;
   b.onclick=()=>{current=name;search.value='';render()};at('.pc-tabs').append(b);
 }
 search.oninput=()=>render();
 search.onkeydown=e=>{if(e.key==='Escape'&&search.value){search.value='';render();e.stopPropagation()}else if(e.key==='Escape'){e.stopPropagation();panel.querySelector<HTMLButtonElement>('.desk-head button:last-child')?.click()}else if(e.key==='Enter')list.querySelector('button')?.focus()};
 render(saved?.key);
 if(saved)list.scrollTop=saved.scroll;
 list.onscroll=()=>{const state=previous.get(g);if(state&&!search.value&&state.section===current)state.scroll=list.scrollTop};
 let disposed=false,release:(()=>void)|undefined;
 const identity=g.identity;
 if(!play&&g.activeCaptain&&identity){
   const canvas=at<HTMLCanvasElement>('canvas');
   import('./RosterStage').then(async ({rosterStage})=>{
     if(disposed)return;
     const stage=await rosterStage(canvas);
     if(disposed){stage.dispose();return}
     release=()=>stage.dispose();
     stage.show({id:selectedSlot,identity},undefined,g.career);
   }).catch(()=>{canvas.hidden=true});
 }
 return ()=>{disposed=true;release?.()};
}
