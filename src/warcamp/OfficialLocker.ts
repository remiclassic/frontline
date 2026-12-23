import {officialLocker,slots,type Action,type State} from '../../server/live/economy.mjs';
import {cloud,linked} from '../core/Cloud';
import {selectedSlot} from '../core/CaptainStorage';

const names={head:'Helm',chest:'Cuirass',gloves:'Gloves',boots:'Boots'};
export function mountOfficialLocker(host:HTMLElement){
  host.replaceChildren();
  const link=linked(selectedSlot);
  if(!link)return;
  const panel=document.createElement('details'),summary=document.createElement('summary');
  const status=document.createElement('p'),body=document.createElement('div');
  summary.textContent='Official locker';
  panel.append(summary,status,body);host.append(panel);
  status.setAttribute('role','status');
  const locker=officialLocker(link.source,(name,args)=>cloud.rpc(name,args),async()=>{
    const now=linked(selectedSlot);
    return panel.isConnected&&now?.owner===link.owner&&now.source===link.source&&
      (await cloud.auth.getSession()).data.session?.user.id===link.owner;
  });
  let busy=false;
  const text=(content:string)=>{
    const p=document.createElement('p');p.textContent=content;body.append(p);
  };
  const button=(label:string,run:()=>void)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=run;body.append(b);
  };
  const refresh=()=>show(()=>locker.load());
  async function show(load:()=>Promise<State>){
    if(busy)return;
    busy=true;body.replaceChildren();status.textContent='Checking official records…';
    try{
      const state=await load();
      if(!panel.isConnected)return;
      const {revision,xp,scrap,items,materials,equipped}=state;
      status.textContent=xp+' XP · '+scrap+' scrap · Save '+revision;
      text('Official co-op gear stays separate from solo saves. One hunt trophy can be worn at a time. Reconnect for its signature in hunts and expeditions.');
      text('Hide '+materials.hide+' · Horn '+materials.horn+' · Crystal '+materials.crystal);
      button('Refresh',refresh);
      const change=(action:Action,value:string)=>show(()=>locker.change(state,action,value));
      for(const slot of slots){
        const choices=items.filter(i=>i.slot===slot);
        const current=choices.find(i=>equipped[slot]===i.id);
        const group=document.createElement('details'),title=document.createElement('summary');
        title.textContent=names[slot]+' · '+(current?'Worn '+current.id.slice(0,6):'None worn')+' · '+choices.length+' owned';
        group.append(title);body.append(group);
        const add=(label:string,run:()=>void)=>{
          const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=run;group.append(b);
        };
        if(scrap>=6)add('Craft '+names[slot]+' · 6 scrap',()=>change('craft',slot));
        else group.append('Crafting needs 6 scrap.');
        for(const item of choices){
          const trophy=({'ninth-bell/4':'Thornhide','ninth-bell/21':'Frost shield','ninth-bell/22':'Titan might'} as Record<string,string>)[item.origin];
          const worn=item===current,label=(trophy??item.origin)+' · '+item.id.slice(0,6);
          add((worn?'Unequip ':'Equip ')+label,()=>change(worn?'unequip':'equip',item.id));
          if(!worn)add('Salvage '+label+' · +2 scrap',()=>{
            if(confirm('Permanently salvage '+names[slot]+' '+label+' for 2 scrap?'))void change('salvage',item.id);
          });
        }
      }
      const more=async(before?:number)=>{
        if(busy)return;
        busy=true;
        try{
          const rows=await locker.history(before);
          if(!panel.isConnected)return;
          body.lastElementChild?.remove();
          if(!rows.length)text('No more transactions.');
          for(const row of rows)text('#'+row.revision+' · '+row.action+' '+row.value.slice(0,24)+' · '+row.xp+' XP · '+row.scrap+' scrap');
          if(rows.length===25)button('Earlier transactions',()=>more(rows[24].revision));
        }catch{status.textContent='History unavailable. Try again.';}
        finally{busy=false;}
      };
      button('Transaction history',()=>more());
    }catch(e){
      status.textContent=e instanceof Error?e.message:'Locker unavailable.';
      button('Refresh',refresh);
    }finally{busy=false;}
  }
  panel.ontoggle=()=>{if(panel.open)void refresh();};
}
