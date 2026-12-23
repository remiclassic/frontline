import { gameDialog } from '../ui/ScreenExit';
import { CLASS_IDS, type ClassId } from '../config';
import { readProfile } from '../loot/Store';
import { favorites, changeFavorite, sameFavorite, combatPlan, equipFavorite, type Favorite } from './TrainingFavorites';
import type { Game } from '../Game';
import type { Profile, Item } from '../loot/Types';
import type { Match } from '../sim/Match';
import type { PowerId } from '../sim/Powers';
import type { PlayerController } from '../player/PlayerController';

type Element='ember'|'frost'|'shock';
export type TrialId=PowerId|Element;
export type TrialCatalog=Record<TrialId,readonly [string,string]>;
const rifles={
  ember:['Ironroot','ironroot',12],frost:['Foxfire','foxfire',18],shock:['Thunderforge','thunderforge',22],
} as const;

/** Only initial conditions are scripted. Damage, movement, targeting, cooldowns
 * and all subsequent state changes belong to the regular match. */
export class MagicTrial {
  private combo?:{first:PowerId;second:PowerId;element:Element};
  private label(id:TrialId){return id==='ember'?'Scorch':this.catalog![id][0].replace(/^Try /,'');}
  private isPower(id:TrialId):id is PowerId{return this.ids.includes(id)&&!Object.hasOwn(rifles,id);}
  equip(g:Game,first:PowerId,second:PowerId,element:Element){
    if(!this.isPower(first)||!this.isPower(second)||first===second||!Object.hasOwn(rifles,element))return;
    this.combo={first,second,element};
    g.switchMagicTrial(first);
  }
  private panel?:HTMLElement;
  private picker?:HTMLDialogElement;
  constructor(public id:TrialId,public title:string,public hint:string,readonly previous:Game['choice'],readonly catalog?:TrialCatalog){}
  get ids(){return Object.keys(this.catalog??{}) as TrialId[];}
  cycle(g:Game,step:number){
    const ids=this.ids;
    g.switchMagicTrial(ids[(ids.indexOf(this.id)+step+ids.length)%ids.length]);
  }
  select(id:TrialId,m:Match,pc:PlayerController){
    if(!this.catalog||!Object.hasOwn(this.catalog,id))return;
    if(id!==this.combo?.first)this.combo=undefined;
    this.id=id;
    [this.title,this.hint]=this.catalog[id];
    m.loot!.setTrialRifle(this.element?this.rifle(this.element):undefined);
    m.resetTrialActors(id==='tracker'||this.combo?.second==='tracker');
    pc.resetForDrill();
    this.prepare(m,pc);
  }
  get element(){return this.combo?.element??(Object.hasOwn(rifles,this.id)?this.id as Element:undefined);}
  private rifle(stat:Element):Item{
    const [brand,maker,value]=rifles[stat];
    const rifle:Item={id:'trial-'+stat,seed:1,name:brand+' training rifle',description:this.catalog?.[stat][1]??this.hint,
      kind:'weapon',slot:'primary',baseId:'rifle',maker,rarity:6,level:1,score:63,source:'Training Grounds',
      value:0,upgrade:0,affixes:[{stat,value}]};
    return rifle;
  }
  loaner(profile:Profile):Profile{
    // Register the elemental hit handler once even when a power is selected first.
    const rifle=this.rifle(this.element??'ember');
    return {...profile,items:[rifle],equipped:{primary:rifle.id},mods:{},specs:{},fleet:{}};
  }
  prepare(m:Match,pc:PlayerController){
    const id=this.id,p=m.player,pair=this.combo;
    pc.abilities.override=pair?[pair.first,pair.second]:this.isPower(id)?[id,id==='echo'?'bramble':'echo']:['echo','bramble'];
    pc.abilities.invalidate();
    const has=(power:PowerId)=>id===power||pair?.second===power;
    const support=has('mending')||has('rally')||has('cache');
    const condition=(ally?:typeof p)=>{
      for(const s of ally?[p,ally]:[p]){
        if(has('mending'))s.hp=54;
        if(has('cache'))s.slots[0].reserve=0;
        if(has('rally')){m.exert(s,.98);s.suppress=1;s.suppressT=m.time;}
      }
    };
    const ally=m.squad.find(s=>s!==p);
    if(m.hunt){
      const beast=m.hunt;
      // The encounter has a clear footpath between its camp and den.
      if(has('recall')||has('roots')) {
        p.pos.lerpVectors(beast.camp,beast.den,.64);
        p.pos.y=m.terrain.heightAt(p.pos.x,p.pos.z);
      }
      if(support)condition(ally);
      if(has('sentry')||has('jammer')||has('bramble')||has('bulwark')){
        const foe=m.teams[1-p.team][0];
        foe.respawnT=0;
        m.spawn(foe,'hq');
        foe.pos.lerpVectors(beast.camp,beast.den,.31);
        foe.pos.y=m.terrain.heightAt(foe.pos.x,foe.pos.z);
        if(foe.ai){foe.ai.order='hold';foe.ai.ox=foe.pos.x;foe.ai.oz=foe.pos.z;foe.ai.reactT=m.time+5;}
      }
      this.face(m,pc,beast.pos);
      return;
    }
    const base=m.spawnPoints(p.team).find(pt=>pt.kind==='hq')!;
    const range=has('jammer')||has('roots')?9:has('sentry')?15:has('veil')?21:17;
    const forward=base.x<0?1:-1;
    // Find a walkable lane outside HQ protection, including an approach for Windline.
    let x=p.pos.x,z=p.pos.z;
    for(let i=0;i<160;i++){
      const ax=base.x+forward*(38+Math.floor(i/16)*5),az=base.z+((i%16)-8)*3;
      const y=m.terrain.heightAt(ax,az);
      let clear=true;
      for(let j=-3;j<=range+2;j++){
        const px=ax+j*forward,py=m.terrain.heightAt(px,az);
        if(m.nav.isBlocked(px,az)||Math.abs(py-y)>1.1||m.col.resolveCircle({x:px,z:az},.65,py,1.9,0)){clear=false;break;}
      }
      if(clear){x=ax;z=az;break;}
    }
    const place=(s:typeof p,a:number,b:number)=>{
      if(s.state!=='alive'){s.respawnT=0;m.spawn(s,'hq');}
      const px=x+forward*a,pz=z+b;
      if(!m.nav.isBlocked(px,pz))s.pos.set(px,m.terrain.heightAt(px,pz),pz);
      if(s.ai){s.ai.order='hold';s.ai.ox=s.pos.x;s.ai.oz=s.pos.z;}
    };
    place(p,0,0);
    if(support){
      if(ally)place(ally,2,1.8);
      condition(ally);
    }
    const target=p.pos.clone();target.x+=forward*range;
    if(pair||(!support&&!['recall','spring','grapple'].includes(id))){
      const foe=m.teams[1-p.team][0];
      place(foe,range,0);
      // Give the player time to orient before the opponent acquires a target.
      if(foe.ai)foe.ai.reactT=m.time+5;
      target.copy(foe.pos);
    }
    this.face(m,pc,target);
  }
  private face(m:Match,pc:PlayerController,target:{x:number;z:number}){
    const p=m.player;
    pc.yaw=p.yaw=Math.atan2(p.pos.x-target.x,p.pos.z-target.z);
    pc.pitch=0;
  }
  choose(g:Game){
    if(this.picker||!this.catalog||(g.state!=='playing'&&g.state!=='deploy'))return;
    g.pause(false);
    const menu=this.picker=gameDialog('magic-picker');
    menu.setAttribute('aria-label','Switch effect');
    menu.style.cssText='width:min(620px,90vw);max-height:85dvh;overflow:auto;box-sizing:border-box;padding:16px;background:#101f2cfa;border:1px solid #c9a45f;border-radius:12px;color:#fff3d6;font:14px system-ui;box-shadow:0 10px 90px 50vmax #06111d96';
    const heading=document.createElement('strong');
    heading.textContent='TRAINING GROUNDS  /  SWITCH EFFECT';
    const info=document.createElement('p');
    info.style.cssText='min-height:2.6em;line-height:1.3;margin:5px 0;color:#dbe9e5';
    if(!g.touch)heading.textContent+='  ·  PgUp / PgDn to cycle';
    const grid=document.createElement('div');
    grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(135px,100%),1fr));gap:6px';
    menu.append(heading,info,grid);
    const close=(id?:TrialId,apply?:()=>void)=>{
      menu.close();this.picker=undefined;
      if(apply)apply();
      else if(id&&(id!==this.id||this.combo)){
        this.combo=undefined;
        g.switchMagicTrial(id);
      }
      g.resume();
    };
    const button=(text:string,active:boolean,click:()=>void)=>{
      const b=document.createElement('button');
      b.type='button';b.textContent=text;b.onclick=click;
      b.style.cssText='font:600 13px system-ui;cursor:pointer;border-radius:5px;padding:10px 4px;min-height:40px;border:1px solid #718492;background:'+(active?'#ecc785;color:#142435':'#203748;color:white');
      grid.append(b);return b;
    };
    for(const id of this.ids){
      const [name,hint]=this.catalog[id];
      const b=button(id==='ember'?'Scorch':name.replace(/^Try /,''),id===this.id,()=>close(id));
      b.title=hint;b.dataset.trial=id;b.setAttribute('aria-pressed',String(id===this.id));
      b.onfocus=b.onmouseenter=()=>{info.textContent=id==='ember'?hint:b.textContent+' · '+hint;};
    }
    const builder=document.createElement('div');
    builder.hidden=true;
    menu.append(builder);
    const toggle=button('Build loadout',true,()=>openBuilder());
    const saved=button('★ Favorites',false,()=>openFavorites());
    grid.prepend(toggle,saved);
    button('Resume',false,()=>close());
    const notice=document.createElement('div');
    notice.setAttribute('role','status');
    notice.style.cssText='color:#ffda91;line-height:1.4;margin:5px 0';
    const back=()=>{
      builder.replaceChildren();builder.hidden=true;grid.style.display='grid';info.hidden=false;
      heading.textContent='TRAINING GROUNDS  /  SWITCH EFFECT';toggle.focus();
    };
    const actionsRow=()=>{
      const row=document.createElement('div');
      row.style.cssText='display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap;margin-top:8px';
      return row;
    };
    const openFavorites=(selected?:Favorite,message='')=>{
      builder.replaceChildren();builder.hidden=false;grid.style.display='none';info.hidden=true;
      heading.textContent='TRAINING GROUNDS  /  FAVORITES';
      notice.textContent=message;
      const row=actionsRow();
      const build=button('Build loadout',false,()=>{builder.replaceChildren();openBuilder();});
      row.append(button('Back',false,back),build,button('Resume',false,()=>close()));
      builder.append(notice,row);
      let list:Favorite[];
      try{list=favorites();}catch{notice.textContent='Favorites unavailable. Check browser storage.';return;}
      if(!list.length){notice.textContent='Save a combination in Build loadout to use it here.';build.focus();return;}
      const control=(label:string)=>{
        const field=document.createElement('label');
        field.textContent=label;
        field.style.cssText='display:block;margin-top:9px;font-weight:600;color:#f0d398';
        const pick=document.createElement('select');
        pick.setAttribute('aria-label',label);
        pick.style.cssText='display:block;width:100%;margin-top:4px;padding:8px;background:#213c50;color:white;border:1px solid #8299a8;border-radius:6px;font:600 14px system-ui';
        field.append(pick);builder.insertBefore(field,notice);return pick;
      };
      const pick=control('Saved combination');
      for(const [i,f] of list.entries()){
        pick.add(new Option([f.first,f.second,f.element].map(id=>this.label(id)).join('  /  '),String(i)));
        if(selected&&sameFavorite(f,selected))pick.selectedIndex=i;
      }
      const classes=control('Combat class');
      for(const cls of CLASS_IDS)classes.add(new Option(cls[0].toUpperCase()+cls.slice(1),cls));
      classes.value=this.previous.cls;
      const details=document.createElement('div');
      details.style.cssText='margin:9px 0;line-height:1.45;color:#dbe9e5';
      const buttons=actionsRow();
      builder.insertBefore(details,notice);builder.insertBefore(buttons,row);
      const update=()=>{
        const f=list[pick.selectedIndex],profile=readProfile();
        const {missing,kit,slotsChanged}=combatPlan(profile,f);
        const needs=missing.map(id=>this.label(id)+' blueprint');
        if(!kit)needs.push('a usable primary with '+this.label(f.element)+' or a compatible loose mod');
        const ready=!needs.length;
        details.textContent=ready&&kit?
          'Combat primary · '+kit.gun.name+(kit.mod?' + install '+kit.mod.name:'')+' · '+this.label(f.element)+' '+kit.value+'%. '+
          'Locker gear is shared across classes.'+(slotsChanged?' Skill modules will be reordered or unequipped to match these slots.':''):
          'Practice available · Requires '+needs.join(' and ')+'.';
        const combat=button('Equip for combat',ready,async()=>{
          combat.disabled=pick.disabled=classes.disabled=true;
          const result=await equipFavorite(f,classes.value as ClassId,profile.revision);
          if(!combat.isConnected)return;
          pick.disabled=classes.disabled=false;update();notice.textContent=result;
        });
        combat.disabled=!ready;
        if(!ready)combat.style.opacity='.55';
        buttons.replaceChildren(button('Remove',false,()=>{
          if(changeFavorite(f,false))openFavorites(undefined,'Favorite removed.');
          else notice.textContent='Could not remove favorite.';
        }),button('Practice',false,()=>close(undefined,()=>this.equip(g,f.first,f.second,f.element))),combat);
      };
      pick.onchange=classes.onchange=()=>{notice.textContent='';update();};
      update();pick.focus();
    };
    const openBuilder=()=>{
      grid.style.display='none';info.hidden=true;builder.hidden=false;
      heading.textContent='TRAINING GROUNDS  /  LOANER LOADOUT';
      const fields=document.createElement('div');
      fields.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(155px,100%),1fr));gap:10px;margin:14px 0';
      builder.append(fields);
      const field=<T extends TrialId>(name:string,options:T[],initial:T)=>{
        const label=document.createElement('label');
        label.style.cssText='display:grid;align-content:start;gap:7px;color:#ebca89;font-weight:bold';
        label.textContent=name;
        const select=document.createElement('select');
        select.setAttribute('aria-label',name);
        select.style.cssText='width:100%;min-width:0;border:1px solid #8299a8;border-radius:6px;padding:9px 4px;color:white;background:#213c50;font:600 14px system-ui';
        for(const id of options)select.add(new Option(this.label(id),id));
        select.value=initial;
        const hint=document.createElement('span');
        hint.style.cssText='color:#dbe9e5;font:13px/1.35 system-ui';
        const refresh=()=>{hint.textContent=this.catalog![select.value as T][1];};
        refresh();
        label.append(select,hint);fields.append(label);
        return {select,refresh,value:()=>select.value as T};
      };
      const powers=this.ids.filter((id):id is PowerId=>this.isPower(id));
      const first=field('Ability 1',powers,this.combo?.first??(this.isPower(this.id)?this.id:'echo'));
      const second=field('Ability 2',powers,this.combo?.second??(first.value()==='echo'?'bramble':'echo'));
      const element=field('Weapon element',Object.keys(rifles) as Element[],this.element??'ember');
      element.select.onchange=element.refresh;
      for(const [a,b] of [[first,second],[second,first]]){
        a.select.onchange=()=>{
          a.refresh();
          // Keep both slots distinct and allow swapping their order in one step.
          if(a.value()===b.value()){
            b.select.value=a.select.dataset.previous!;
            b.refresh();
          }
          for(const f of [a,b])f.select.dataset.previous=f.value();
        };
        a.select.dataset.previous=a.value();
      }
      const actions=actionsRow();
      notice.textContent='';
      builder.append(notice,actions);
      actions.append(button('Single trials',false,back),button('★ Favorites',false,()=>openFavorites()),
        button('Save favorite',false,()=>{
          const f={first:first.value(),second:second.value(),element:element.value()};
          if(changeFavorite(f,true))openFavorites(f,'Saved to this Captain’s favorites.');
          else notice.textContent='Could not save favorite. Check browser storage.';
        }),button('Cancel',false,()=>close()),button('Equip & retry',true,()=>close(undefined,()=>this.equip(g,first.value(),second.value(),element.value()))));
      first.select.focus();
    };
    menu.oncancel=e=>{e.preventDefault();close();};
    menu.onkeydown=e=>e.stopPropagation();
    document.body.append(menu);menu.showModal();
    if(this.combo)openBuilder();
    else menu.querySelector<HTMLButtonElement>('[data-trial][aria-pressed=true]')?.focus();
  }
  show(g:Game){
    this.dispose();
    const panel=this.panel=document.createElement('div');
    panel.style.cssText='position:fixed;z-index:32;left:50%;bottom:16%;transform:translateX(-50%);max-width:56vw;width:max-content;background:#0d1a27e6;color:#fff4d6;padding:6px 10px;border:1px solid #ad925c;border-radius:6px;font:600 12px/1.4 system-ui;text-align:center;pointer-events:none';
    const key=this.element?'Fire primary':g.touch?'Tap ability 1':'Ability 1 (−)';
    if(g.touch){
      panel.style.maxWidth='39vw';
      panel.style.padding='3px 5px';
      panel.style.fontSize='11px';
    }
    panel.textContent=this.combo?
      [this.combo.first,this.combo.second,this.combo.element].map(id=>this.label(id)).join('  ·  '):
      this.title+' · '+key+(g.touch?'':' · '+this.hint);
    panel.append(document.createElement('br'));
    for(const [label,action] of [['Switch · Insert',()=>this.choose(g)],['Retry · Home',()=>g.restart()],['Exit · End',()=>g.quit()]] as const){
      const button=document.createElement('button');
      button.style.cssText='pointer-events:auto;background:#263a48;color:white;border:1px solid #a78a54;padding:5px 9px;margin:3px 3px 0;border-radius:4px';
      if(g.touch)button.style.padding='5px';
      button.textContent=g.touch?label.split(' · ')[0]:label;
      button.onclick=()=>{if(g.state==='playing'||g.state==='deploy')action();};
      panel.append(button);
    }
    document.body.append(panel);
  }
  dispose(){this.picker?.close();this.picker=undefined;this.panel?.remove();this.panel=undefined;}
}
