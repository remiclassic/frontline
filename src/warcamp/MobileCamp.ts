import { gameDialog } from '../ui/ScreenExit';
import {editCombat} from '../ui/TouchLayout';
import {PLACES} from './Places';
import type {Game} from '../Game';
import {warIcon} from '../ui/WarTableIcons';
import './mobileCamp.css';

const groups = [
 ['Captain','barracks hall tailor stitches bench:wardrobe celebrations'],
 ['Equipment','armory market locker:inventory mechs shop lodge'],
 ['World','world-map map board discoveries modal:journal fieldwork photo'],
 ['Social','chat hearth social emotes calls homes tavern gym'],
 ['Crafting','works:craft works:gather workshop bench:smith bench:tailor'],
 ['System','modal:settings hud sync view binoculars gate modal:about exit']
];
const symbols=['play','inventory','map','company','custom','settings'];
const art=['capital','airship','alpine','frost','brassworks','ashwick'];
const extra:Record<string,string>={'locker:inventory':'Locker',live:'Live & party',chat:'Chat',sync:'Sync',fieldwork:'Fieldwork',calls:'Calls',hud:'Touch layout',view:'Change view',binoculars:'Binoculars'};
function control(label:string,action?:string){
 const b=document.createElement('button');
 b.textContent=label;
 if(action)b.dataset.camp=action;
 return b;
}

export function mobilePanel(panel:HTMLElement,g:Game,close:()=>void){
 const play=panel.dataset.page==='command';
 const buttons=new Map(Array.from(panel.querySelectorAll<HTMLButtonElement>('button[data-camp]'),b=>[b.dataset.camp!,b]));
 const header=document.createElement('div');
 header.className='mc-head';
 header.innerHTML='<button data-camp="back" aria-label="Back">'+warIcon('back')+'</button><h2 id="wc-title">'+(play?'Grand War Table':'Warcamp')+'</h2><button data-camp="modal:settings" aria-label="Settings">'+warIcon('settings')+'</button>';
 const list=document.createElement('div'),detail=document.createElement('div');
 list.className='mc-list';detail.className='mc-detail';
 panel.replaceChildren(header,list,detail);
 if(!play){
   groups.forEach(([name,actions],i)=>{
     const tab=control(name);
     tab.insertAdjacentHTML('afterbegin',warIcon(symbols[i]));
     tab.onclick=()=>{
       for(const el of list.children)el.setAttribute('aria-pressed',String(el===tab));
       detail.replaceChildren();
       for(const key of actions.split(' ')){
         const target=key==='calls'?'#camp-calls button[data-call-open]':key==='chat'?'#fa-chat button':key==='sync'?'#cloud-status:not([hidden])':'';
         if(target&&!document.querySelector(target))continue;
         const b=buttons.get(key)??control(extra[key],key);
         b.removeAttribute('title');
         b.querySelectorAll('small,kbd').forEach(el=>el.remove());
         if(!b.querySelector('svg'))b.insertAdjacentHTML('afterbegin',warIcon(symbols[i]));
         if(target||key==='fieldwork'||key==='hud'){
           delete b.dataset.camp;
           b.onclick=()=>{
             if(key==='fieldwork'){close();g.fieldwork.requestMenu()}
             else if(target){close();document.querySelector<HTMLElement>(target)?.click()}
             else layout(detail,g);
           };
         }
         detail.append(b);
       }
       detail.scrollTop=0;
     };
     list.append(tab);
     if(!i)tab.click();
   });
   return;
 }

 const modes=[
 ['Featured','play','Quick Play',buttons.get('play')!.querySelector('small')!.textContent!,0],
 ['Multiplayer','live','Live & party','Browse servers, host or join friends.',0],
 ['Adventure','watch','Last Light','Rescue the missing before the last bell.',3],
 ['Warfare','mode:conquest','Conquest','Ironwood Valley · Solo with bots. Hold more flags to drain enemy tickets.',2],
 ['Warfare','march-menu','Titan’s Reach','Breakthrough',1],
 ['Practice','drill:weapons','Weapons drill','Learn to aim, fire and reload on the range.',2],
 ['Warfare','mode:siege','Castle Siege','Kingsfall Citadel',0],
 ['Survival','modal:zombies','Zombie Survival','Hollow Night',5],
 ['Survival','hunts:contracts','Beast Hunts','Cooperative hunting contracts',2],
 ['Operations','mode:skyfall','Skyfall','4 v 4 · Choose a drop',1],
 ['Operations','modal:iron','Iron Colossus','Escort or defend',4],
 ['Exploration','modal:frontier','Wild Frontiers','Resource Wars',2],
 ['Exploration','modal:frostfall','Frostfall','City extraction',3],
 ['Adventure','modal:realm','Grand Campaign','Territories and castles',0],
 ['Adventure','modal:story','Story Mode',g.ui.story.label,5],
 ['Adventure','blackwake','Quests',buttons.get('blackwake')!.querySelector('small')!.textContent!,1],
 ['Competitive','arena','Sword Arena','5 v 5 · Fight or watch',0],
 ['Custom','modal:battle','Custom Battle','All modes, maps and rules',4],
 ['Custom','modal:training','Training','Guided drills',2],
 ['Custom','training','Practice','Training grounds',5],
 ['Custom','motor','Motor Pool','Vehicles and courses',4],
 ['Library','modal:browse','Browse','Search and favourites',3],
 ['Library','modal:lists','Playlists','Battle rotations',1],
 ['Library','modal:ops','Campaigns','Missions and operations',0],
 ['Library','modal:scen','Scenarios','Play or share missions',2],
 ['Library','editor','Map Editor','Build a battlefield',4]
 ] as const;
 modes.forEach(([group,key,name,info,index],i)=>{
   const b=control('');
   const map=key==='mode:conquest'?'ironwood':key==='play'?g.recommended().map:art[index];
   const bg='url(./fields/'+map+'.jpg)';
   b.style.setProperty('--scene',bg);
   b.innerHTML='<small>'+group+'</small><strong>'+name+'</strong>';
   b.onclick=()=>{
     for(const el of list.children)el.setAttribute('aria-pressed',String(el===b));
     detail.style.setProperty('--scene',bg);
     const title=document.createElement('h3'),desc=document.createElement('p');
     title.textContent=name;desc.textContent=info;
     const action=key==='play'?'Play now':key==='drill:weapons'?'Start drill':key==='mode:conquest'||key==='mode:siege'?'Choose spawn':'Continue';
     detail.replaceChildren(title,desc,control(action,key));
   };
   list.append(b);
   if(!i)b.click();
 });
}

// Same north-up coordinates as the walkable station directory.
export function campRadar(){
 const map=document.querySelector<HTMLElement>('#wc-hud .mc-tools [data-camp="world-map"]')!;
 map.dataset.camp='map';map.ariaLabel='Camp map';map.className='mc-radar';
 map.innerHTML='<svg viewBox="-50 -50 100 100" aria-hidden="true"><path d="M0 -33V39 M-44 0H44" stroke="#99bca4" stroke-width="4"/>'+
   PLACES.filter(p=>Math.hypot(p.x,p.z)<47).map(p=>'<circle cx="'+p.x+'" cy="'+p.z+'" r="3.5" fill="#e4c180"/>').join('')+
   '<path class="mc-you" d="M0 -11L8 8 0 5 -8 8Z" fill="white" stroke="#08202b" stroke-width="2"/></svg>';
 const arrow=map.querySelector<SVGPathElement>('.mc-you')!;
 let last='';
 return (x:number,z:number,yaw:number)=>{
   const scale=Math.min(1,39/Math.max(1,Math.hypot(x,z)));
   const pos='translate('+Math.round(x*scale)+' '+Math.round(z*scale)+') rotate('+Math.round(-yaw*180/Math.PI)+')';
   if(pos!==last){arrow.setAttribute('transform',pos);last=pos}
 };
}

export function applyLayout(g:Game){
 const root=document.getElementById('warcamp')!,s=g.settings.data;
 root.style.setProperty('--mc-size',Math.max(46,Math.min(68,50*s.touchSize))+'px');
 root.style.setProperty('--mc-alpha',String(s.campOpacity));
 root.classList.toggle('mc-left',s.campLeft);
 root.classList.toggle('mc-lean',s.hudLean);
 root.classList.toggle('mc-names-off',!s.campNames);
 root.classList.toggle('mc-tracker-off',!s.campQuest);
 root.classList.toggle('mc-chat-off',!s.campChat);
 root.classList.toggle('mc-float',s.campFloat);
 root.style.setProperty('--stick-lift',s.campStick+'dvh');
 root.style.setProperty('--actions-lift',s.campActions+'dvh');
 root.classList.toggle('mc-labels',s.campLabels);
 document.body.classList.toggle('action-labels',s.campLabels);
}
function layout(detail:HTMLElement,g:Game){
 const s=g.settings;
 detail.innerHTML='<div class="mc-options"></div>';
 const box=detail.firstElementChild!;
 for(const name of ['Immersive','Balanced','Tactical']){
   const b=control(name);
   b.onclick=()=>{
     s.set('hudLean',name==='Immersive');s.set('campOpacity',name==='Immersive'?0.65:0.9);
     s.set('campLabels',name==='Tactical');s.set('hudScale',name==='Tactical'?1.12:1);
     applyLayout(g);layout(detail,g);
   };
   box.append(b);
 }
 const edit=control('Move controls'),reset=control('Reset layout');
 edit.onclick=()=>editLayout(g);
 reset.onclick=()=>{
   s.set('campLeft',false);s.set('campFloat',false);s.set('campStick',0);s.set('campActions',0);
   s.set('campNames',true);s.set('campQuest',true);s.set('campChat',true);
   s.set('touchOrder',[]);s.set('touchSize',1);s.set('touchSens',1);s.set('touchAim',1);
   box.querySelectorAll('button')[1].click();
 };
 const combat=control('Combat controls');combat.onclick=()=>editCombat(g);
 box.append(edit,combat,reset);
 for(const [key,name] of [['hudScale','HUD scale'],['touchSize','Button size'],['campOpacity','Opacity'],['touchSens','Camera sensitivity'],['touchAim','Aim sensitivity'],['campLeft','Left handed'],['campFloat','Floating stick'],['campNames','Visitor names'],['campQuest','Quest tracker'],['campChat','Chat shortcut'],['campLabels','Action labels'],['reducedMotion','Reduced motion']] as const){
   const l=document.createElement('label'),input=document.createElement('input');
   l.textContent=name;
   const value=s.data[key];
   if(typeof value==='boolean'){input.type='checkbox';input.checked=value}
   else{input.type='range';input.min=key==='hudScale'||key==='touchSize'?'0.85':'0.4';input.max=key==='campOpacity'?'1':key==='hudScale'||key==='touchSize'?'1.2':'2';input.step='0.05';input.value=String(value)}
   input.onchange=()=>{s.set(key,input.type==='checkbox'?input.checked:input.valueAsNumber);applyLayout(g)};
   l.append(input);box.append(l);
 }
}

// Keep thumb zones on opposing sides. Vertical travel is bounded so that
// even the largest action group clears the top controls at 320px.
function editLayout(g:Game){
 const dialog=gameDialog('camp-layout');
 dialog.setAttribute('aria-label','Drag controls up or down');
 const s=g.settings.data;
 const done=control('Save'),cancel=control('Cancel');
 const hint=document.createElement('strong');
 hint.textContent='Drag up or down';
 dialog.append(hint,cancel,done);
 const draft={campStick:s.campStick,campActions:s.campActions};
 for(const key of ['campStick','campActions'] as const){
   const stick=key==='campStick',b=control(stick?'Move':'Deploy · Jump · Dodge');
   b.className=stick?'edit-stick':'edit-actions';
   b.style[stick!==s.campLeft?'left':'right']='var(--safe-x)';
   const paint=()=>b.style.bottom='calc(var(--safe-y) + '+draft[key]+'dvh)';
   let start=0,base=0;
   b.onpointerdown=e=>{start=e.clientY;base=draft[key];b.setPointerCapture(e.pointerId)};
   b.onpointermove=e=>{
     if(!b.hasPointerCapture(e.pointerId))return;
     draft[key]=Math.max(0,Math.min(24,Math.round(base+(start-e.clientY)*100/innerHeight)));
     paint();
   };
   paint();dialog.append(b);
 }
 cancel.onclick=()=>dialog.close();
 done.onclick=()=>{
   g.settings.set('campStick',draft.campStick);g.settings.set('campActions',draft.campActions);
   applyLayout(g);dialog.close();
 };
 document.body.append(dialog);dialog.showModal();
}
