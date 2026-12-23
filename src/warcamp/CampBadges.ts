import {cloud} from '../core/Cloud';

const badges=[
  {id:'plain',name:'Plain',icon:'',color:'#e8dfc4'},
  {id:'pine',name:'Pine Guard',icon:'♠',color:'#97e4ad'},
  {id:'tide',name:'High Tide',icon:'≋',color:'#83cfff'},
  {id:'sunrise',name:'First Light',icon:'☀',color:'#ffca60'}
];
export function tagged(name:string,id?:string){
  const icon=badges.find(b=>b.id===id)?.icon;
  return icon?icon+' '+name:name;
}

export function badgePanel(body:HTMLElement,owner:string){
  const box=document.createElement('details'),head=document.createElement('summary');
  head.textContent='Warcamp badges';
  const preview=document.createElement('p'),actions=document.createElement('div'),notice=document.createElement('p');
  actions.style.cssText='display:flex;flex-wrap:wrap;gap:6px';
  preview.style.cssText='border:1px solid currentColor;padding:12px;border-radius:6px;text-align:center;font-weight:bold;background:#17242b';
  const equip=document.createElement('button');
  equip.textContent='Equip badge';equip.disabled=true;
  box.append(head,preview,actions,equip,notice);body.append(box);
  let selected=badges[0],active='',busy=false,paid=false;
  function paint(){
    preview.style.color=selected.color;
    preview.textContent=tagged('Captain',selected.id)+' · '+selected.name;
    const locked=selected.id==='sunrise'&&!paid;
    equip.disabled=busy||locked||active===selected.id;
    notice.textContent=locked?'Preview only · Unavailable for purchase':active===selected.id?'Equipped · Visible when you join Warcamp':'Applies to all Captains on this account.';
  }
  for(const item of badges){
    const btn=document.createElement('button');
    btn.textContent=tagged(item.name,item.id);btn.onclick=()=>{selected=item;paint();};actions.append(btn);
  }
  async function update(save:boolean){
    if(busy)return;
    busy=true;actions.inert=true;equip.disabled=true;notice.textContent='Checking badges…';
    try{
      if((await cloud.auth.getSession()).data.session?.user.id!==owner)throw Error();
      const result=await cloud.rpc('camp_badge',{chosen:save?selected.id:null});
      if(result.error)throw Error();
      if(!save){
        const items=await cloud.rpc('owned_products');
        paid=items.data?.some((v:{item:string})=>v.item==='badge.sunrise')??false;
      }
      active=result.data;selected=badges.find(b=>b.id===active)??badges[0];
      busy=false;paint();
    }catch{notice.textContent='Unable to verify badges. Reopen the panel to retry.';}
    finally{busy=false;actions.inert=false;}
  }
  box.ontoggle=()=>{if(box.open)void update(false);};
  equip.onclick=()=>void update(true);
}
