import { gameDialog } from './ScreenExit';
import type {Game} from '../Game';
import type {SettingsData} from '../core/Settings';

// Swapping occupied slots keeps every saved arrangement collision-free when
// returning on a smaller display. Reserve the larger aim and fire targets.
const slots=['jump','dodge','crouch','reload','orders','nade'];
export function placement(raw:unknown){
  return Array.isArray(raw)&&raw.length===slots.length&&slots.every(key=>raw.includes(key))
    ?raw.slice() as string[]:slots.slice();
}
export function applyControls(root:HTMLElement,settings:SettingsData,order=placement(settings.touchOrder)){
  root.toggleAttribute('data-left',settings.campLeft);
  root.style.setProperty('--button-scale',String(settings.touchSize));
  root.style.setProperty('--action-alpha',String(settings.campOpacity));
  for(const [i,id] of order.entries()){
    const el=root.querySelector<HTMLElement>('[data-tb="'+id+'"]');
    if(el)el.dataset.slot=slots[i];
  }
}

export function editCombat(g:Game){
  if(document.querySelector('#combat-layout[open]'))return;
  const root=document.getElementById('touch')!;
  const dialog=gameDialog('combat-layout');
  dialog.ariaLabel='Combat controls';
  dialog.innerHTML='<header><strong>Drag to swap actions</strong><button>Reset</button><button>Cancel</button><button>Save</button></header><div class="pad-preview"></div>';
  const pad=dialog.querySelector<HTMLElement>('.pad-preview')!;
  const [reset,cancel,save]=dialog.querySelectorAll('button');
  let order=placement(g.settings.data.touchOrder);
  const render=()=>applyControls(pad,g.settings.data,order);
  for(const id of [...slots,'aim','fire']){
    const source=root.querySelector<HTMLElement>('[data-tb="'+id+'"]')!;
    const b=document.createElement('button');
    b.dataset.tb=id;
    b.className='t-btn t-'+id;
    const svg=source.querySelector('svg');
    if(svg)b.append(svg.cloneNode(true));
    b.append(id==='nade'?'Frag':id);
    pad.append(b);
    if(!slots.includes(id)){b.disabled=true;continue}
    let x=0,y=0;
    b.onpointerdown=e=>{
      x=e.clientX;y=e.clientY;b.setPointerCapture(e.pointerId);
      b.classList.add('dragging');
    };
    b.onpointermove=e=>{
      if(b.hasPointerCapture(e.pointerId))b.style.translate=(e.clientX-x)+'px '+(e.clientY-y)+'px';
    };
    b.onpointerup=e=>{
      const target=document.elementsFromPoint(e.clientX,e.clientY).find(el=>el!==b&&el.hasAttribute('data-slot'));
      const j=order.indexOf(target?.getAttribute('data-tb')??''),i=order.indexOf(id);
      if(j>=0){[order[i],order[j]]=[order[j],order[i]];render()}
    };
    b.onlostpointercapture=()=>{b.style.translate='';b.classList.remove('dragging')};
  }
  reset.onclick=()=>{order=slots.slice();render()};
  cancel.onclick=()=>dialog.close();
  save.onclick=()=>{g.settings.set('touchOrder',order);applyControls(root,g.settings.data);dialog.close()};
  render();document.body.append(dialog);dialog.showModal();
}
