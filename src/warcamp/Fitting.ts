import type { Object3D } from 'three/webgpu';
import type { Game } from '../Game';
import { CLASSES, CLASS_IDS, WEAPONS, type ClassId } from '../config';
import { Career, COSMETICS, DEFAULT_LOOK, EXTRA_LOOK, cosmetic, masteryOf, needText, type Look } from '../core/Career';
import { BEASTS, hunterLook, loadHunter, saveHunter, type Hunter } from '../core/Hunts';
import { stitchById, stitchesOf } from '../core/Stitches';
import { restoreColours, snapshotColours, type ColourPreset } from '../core/StitchWardrobe';
import { dyeById } from '../core/StitchDyes';
import { undeadLook, type UndeadSkin } from '../core/HollowNight';
import { armorFor } from '../core/Economy';
import { classKits, kitFor, kitSlots, savedKit, saveKit, stockKit } from '../core/Kits';
import { arsenal, arsenalItem, families } from '../core/Arsenal';
import { ArsenalPicker } from '../ui/ArsenalPicker';
import { AbilityPicker } from '../ui/AbilityPicker';
import { CLASS_CHARACTER, movementFor } from '../sim/CreatureMovement';
import { signature as findSignature } from '../core/Celebrations';
import { celebrationPanel } from './CelebrationFitting';
import { classPortrait } from '../ui/Portraits';
import { dawnMark, graveMark } from '../ui/NightRewards';
import { warIcon } from '../ui/WarTableIcons';
import { button, hero, grid } from './Guide';
import { Turntable, type Exhibit } from './Turntable';
import type { Profile } from '../loot/Types';
import { Shop } from './Shop';
import { StitchRoom } from './StitchRoom';
import { LacquerStudio } from './LacquerStudio';
import { equippedPattern, patternById, paintsOf } from '../core/Lacquer';
import type { PaintedLook } from '../core/ArtisanLook';
import './patternShelf.css';
import { REGALIA } from '../core/Regalia';
import './fitting.css';

type Facility = 'armory' | 'barracks' | 'tailor' | 'motor' | 'shop' | 'celebrations' | 'stitches';
type Paint = Exclude<keyof Look,'vehicle'>;
type Garage = { model:Object3D, title:string, body:string };
type Preset = { cls:ClassId, kit:string, look:Look, colours?:ColourPreset };
const presetKey = 'frontline.warcamp.preset.v1.';
const skinNames:Record<UndeadSkin,string> = {dawnwoken:'Dawnwoken',graveking:'Grave Sovereign'};
const slots = Object.keys(DEFAULT_LOOK) as (keyof Look)[];
const cloth = ['uniform','helmet','pack','cape','scarf','shoulders','gloves','boots','badge','celebration'] as const;
type Garment = typeof cloth[number];
const silhouette=(d:string)=>`<svg aria-hidden="true" class="wt-icon" viewBox="0 0 64 64"><path fill="url(#wc-gold)" d="${d}"/></svg>`;
const garmentIcons:Record<Garment,string>={
  uniform:warIcon('customize','wc-gold'), pack:warIcon('inventory','wc-gold'),
  badge:warIcon('shield','wc-gold'), celebration:warIcon('trophy','wc-gold'),
  helmet:silhouette('M6 28C6 15 17 6 32 6S58 15 58 28L56 50 42 58V40L51 34V28L35 32V52H29V32L13 28V34L22 40V58L8 50Z'),
  cape:silhouette('M20 5Q32 18 44 5L52 14Q51 35 61 54L44 59 39 40 40 60H23L25 36 19 58 3 54Q11 37 12 14Z'),
  scarf:silhouette('M8 12Q32 20 56 10L58 23Q32 35 6 24Z M9 29Q31 38 55 26L52 36Q31 45 11 38Z M28 44L44 42 40 61 24 57Z M46 41L54 38 60 51 46 55Z'),
  shoulders:silhouette('M3 27Q3 9 20 8L31 14 22 29 5 34Z M6 38L21 33 25 45 10 54Z M61 27Q61 9 44 8L33 14 42 29 59 34Z M58 38L43 33 39 45 54 54Z'),
  gloves:silhouette('M17 45L4 26Q1 17 10 20L18 28 14 10Q15 3 21 7L27 23 25 6Q27 0 32 5L35 22 37 7Q42 3 44 9L43 24 48 14Q54 10 55 17L50 37 46 44Z M16 49H47L50 60H13Z'),
  boots:silhouette('M10 5H42V15H10Z M14 19H39L38 32 46 40Q58 41 57 52H9L10 37Z M9 55H57V60H31L25 57V60H9Z'),
};
const finishes: Paint[] = ['camo','charm'];
const option = (action:string,name:string,selected:boolean,detail='') =>
  `<button data-camp="fit:${action}" class="${selected?'sel':''}" aria-pressed="${selected}"><span>${name}${detail?'<small>'+detail+'</small>':''}</span></button>`;

export class Fitting {
  private page?: Facility;
  private cls:ClassId='leader';
  private kit='';
  private index=0;
  private slot:Paint='uniform';
  private tint='';
  private sheet='kits';
  private rack=new ArsenalPicker();
  private abilities=new AbilityPicker();
  private shop=new Shop();
  private finishPreview='';
  private studio=new LacquerStudio();
  private skinItem='';
  private skinLink?:{pattern:string;item:string};
  get browsingSkins(){return this.page==='armory'&&this.sheet==='skins';}
  get skinSelection(){
    return this.browsingSkins?{item:this.skinItem,pattern:this.studio.selectedId}:undefined;
  }
  requestSkins(pattern='',item=''){this.skinLink={pattern,item};}
  refreshSkins(){if(this.browsingSkins)this.studio.refreshInventory();}
  private note='';
  private stage?:Turntable;
  private exhibit?:Exhibit;
  private signature='';
  private yaw?:number;
  private spin=false;
  readonly stitches: StitchRoom;
  constructor(private game:Game) {this.stitches=new StitchRoom(game);}
  get previewClass() { return this.cls; }
  // A preset or locker change can keep the same character and outfit.
  refreshLoadout(profile:Profile) { this.stage?.refreshLoadout(profile); }

  private preset(n:number,h:Hunter,ledger:Career) {
    try {
      const p:Preset = JSON.parse(localStorage.getItem(presetKey+n)??'null');
      if (!p || !CLASS_IDS.includes(p.cls) || kitFor(p.cls,p.kit).id!==p.kit) return;
      p.look={...EXTRA_LOOK,...p.look};
      // The career may have been reset in another tab since the slot was saved.
      if (!slots.every(slot=>ledger.unlocked(slot,p.look[slot])&&this.game.career.unlocked(slot,p.look[slot]))) return;
      // Old slots never captured armour. A new, explicitly empty fit clears it.
      if (p.colours===undefined) return {p,next:h};
      const next=restoreColours(h,p.cls,p.colours);
      if (!next) return;
      if(p.colours.fit.some(id=>id&&stitchById(id)?.route==='Laurels'&&!ledger.data.stitchPurchases?.includes(id)))return;
      return {p,next};
    } catch { return; }
  }
  private presets() {
    const h=loadHunter(),ledger=new Career();
    return '<div class="wc-kicker">Saved outfits & kits</div>'+[1,2].map(n=>{
      const p = this.preset(n,h,ledger)?.p;
      const design=p?.colours?.fit.find(Boolean), dye=p?.colours?.palette.flat().find(Boolean);
      const name=design?stitchById(design)!.name:p?cosmetic('uniform',p.look.uniform).name:'';
      return `<div class="wc-preset"><span>${n} · ${p?hero(p.cls).name:'Empty'}${p?'<small>'+kitFor(p.cls,p.kit).title+' · '+name+(dye?' · '+dyeById(dye)!.name:'')+'</small>':''}</span>
        ${p?button('fit:load-'+n,'Use'):''}${button('fit:save-'+n,p?'Replace':'Save current')}</div>`;
    }).join('');
  }
  private loadPreset(n:number) {
    const h=loadHunter(),saved=this.preset(n,h,new Career());
    if(!saved){this.note='Preset unavailable';return;}
    const {p,next}=saved,{career,choice}=this.game;
    const oldKit=savedKit(p.cls).id,oldLook={...career.data.look};
    const changed=slots.filter(slot=>slot!=='celebration'&&oldLook[slot]!==p.look[slot]);
    const armour=p.colours&&JSON.stringify(snapshotColours(stitchesOf(h),p.cls))!==JSON.stringify(p.colours);
    // Change the active character only after all three saves have been verified.
    this.note='Unable to equip preset. Check storage or reload.';
    if(armour&&!saveHunter(next,h))return;
    if(oldKit!==p.kit&&!saveKit(p.cls,p.kit)){
      if(armour)saveHunter(h,next);
      return;
    }
    if(changed.length){
      const equipped=changed.every(slot=>career.setLook(slot,p.look[slot]));
      const persisted=new Career().data.look;
      if(!equipped||changed.some(slot=>persisted[slot]!==p.look[slot])){
        for(const slot of changed)career.setLook(slot,oldLook[slot]);
        if(oldKit!==p.kit&&savedKit(p.cls).id===p.kit)saveKit(p.cls,oldKit);
        if(armour)saveHunter(h,next);
        return;
      }
    }
    this.cls=choice.cls=p.cls;
    this.note='Equipped preset '+n;
  }
  private roster() {
    const cards=CLASS_IDS.map(id=>{
      const member=hero(id), main=this.game.choice.cls===id;
      return `<button data-camp="fit:class-${id}" aria-pressed="${this.cls===id}"${main?' aria-current="true"':''}
        aria-label="${member.name}, ${member.species}, ${member.role}${main?', current main':''}">
        ${classPortrait(id)}<span>${member.name}<small>${member.species}</small></span></button>`;
    });
    return `<div class="wc-roster" role="group" aria-label="Preview a character">${cards.join('')}</div>`;
  }
  private rosterDetails() {
    const member=hero(this.cls), xp=this.game.career.data.classXp[this.cls]??0;
    const skill=masteryOf(xp), active=this.game.choice.cls;
    return `<div class="wc-fitinfo"><b>${member.name} · ${skill.name}</b> <small>${xp.toLocaleString()} XP${skill.next?' / '+skill.next.toLocaleString()+' XP':''} · ${savedKit(this.cls).title} kit</small>
    <p>${CLASSES[this.cls].role}</p></div>
    ${this.cls!==active?'<div class="wc-kicker">Current main · '+hero(active).name+'</div>':''}
    ${grid(button('armory','Loadouts'),button('tailor','Visit tailor'))}
    ${this.presets()}`;
  }
  private get previewSkin():UndeadSkin|null {
    return this.sheet==='dawnwoken'||this.sheet==='graveking'?this.sheet:null;
  }
  private undeadSkin(skin:UndeadSkin) {
    const h=this.game.hollow, preview=this.previewSkin===skin, equipped=h.skin===skin, owned=h.owns(skin);
    const name=skinNames[skin], legendary=skin==='graveking', suffix=legendary?'-graveking':'';
    const state=equipped?'Equipped':owned?'Unlocked':'Locked';
    const action=equipped?'Remove':h.equipped?'Swap':'Equip';
    const hint=!owned?(legendary?'Defeat Grave Sovereign on Nightmare and escape through the Dawn Gate.':
      'Escape through the Dawn Gate in Zombie Survival on any difficulty.'):
      legendary?'A burning halo and drifting embers surround every class. Your outfit stays underneath.':
      'Wear this skin over your outfit on every class. Remove it to reveal your gear.';
    return `<div class="wc-undead" data-skin="${skin}" data-preview="${preview}" role="group" aria-label="${name} undead skin">
      <div>${legendary?graveMark:dawnMark}<span><b>${name}</b><small>${legendary?'Legendary':'Undead skin'} · ${state}</small></span></div>
      <div>
        <button data-camp="fit:skin${suffix}" aria-label="${preview?'Show base outfit':'Preview '+name}"${owned||preview?'':` aria-description="${hint}"`}>${preview?'Outfit':'Preview'}</button>
        ${owned?`<button data-camp="fit:undead${suffix}" class="${equipped?'':'gold'}" aria-label="${action==='Swap'?'Swap to':action} ${name}">${action}</button>`:
          preview?button('modal:zombies','Play'):''}
      </div>
      ${preview?`<small role="status">${hint}</small>`:''}
    </div>`;
  }
  private currentStyle(slot:Paint) {
    const career=this.game.career;
    return slot==='celebration'?career.celebrationFor(CLASS_CHARACTER[this.cls]):career.data.look[slot];
  }
  private wardrobe(slot:Garment) {
    const career=this.game.career, active=this.currentStyle(slot), preview=cosmetic(slot,this.tint);
    const {title,items}=COSMETICS[slot];
    const unlocked=items.filter(item=>career.unlocked(slot,item.id));
    const choices=items.map(item=>{
      const equipped=item.id===active;
      const state=equipped?'Equipped':unlocked.includes(item)?'Unlocked':'Locked';
      const tones=item.colors?.map(color=>'#'+color.toString(16).padStart(6,'0'));
      const fabric=tones?.length ? tones.map((color,i)=>
        `${color} ${i*100/tones.length}% ${(i+1)*100/tones.length}%`).join(',') : '';
      const mark=fabric?`<span class="wc-fabric" aria-hidden="true" style="background:linear-gradient(125deg,${fabric})"></span>`:garmentIcons[slot];
      return `<button data-camp="fit:look-${item.id}" aria-pressed="${item.id===this.tint}"${equipped?' class="wc-equipped"':''}>
        ${mark}<span>${item.name}<small>${state}</small></span></button>`;
    });
    const selected=this.tint===active;
    const available=career.unlocked(slot,this.tint);
    const action=selected?'':button('fit:revert','Revert')+(available?button('fit:apply','Equip','','custom',true):'');
    const message=selected&&slot==='celebration'?'Equipped · '+(findSignature(active)?.label??preview.name):
      selected?(this.game.hollow?.equipped?'Base outfit · ':'Wearing ')+preview.name:available?'Previewing '+preview.name:
      '<strong>Preview only</strong> · '+needText(preview.need);
    return `<div class="wc-wardrobe">
      ${this.game.hollow?this.undeadSkin('dawnwoken')+this.undeadSkin('graveking'):''}
      ${this.game.hollow?.saved===false?'<small role="status">Storage unavailable. Changes last for this session.</small>':''}
      <div class="wc-garments" role="group" aria-label="Outfit">
        ${cloth.map(id=>`<button data-camp="fit:slot-${id}" aria-pressed="${id===slot&&!this.previewSkin}">${garmentIcons[id]}<span>${COSMETICS[id].title}</span></button>`).join('')}
      </div>
      ${this.previewSkin?'':`<h3>${title}<small>${unlocked.length} / ${items.length} unlocked</small></h3>
      <div class="wc-styles" role="group" aria-label="${title} styles">${choices.join('')}</div>
      <div class="wc-fitinfo"><span role="status">${message}</span>${action}</div>
      ${slot==='celebration'?button('celebrations','All celebrations','Browse every animal’s signatures'):''}`}
    </div>`;
  }
  private paints(types:Paint[]) {
    const career=this.game.career, active=career.data.look[this.slot], c=cosmetic(this.slot,this.tint);
    const unlocked = career.unlocked(this.slot,c.id);
    const categories = types.map(t=>option('slot-'+t,COSMETICS[t].title,t===this.slot)).join('');
    const choices = COSMETICS[this.slot].items.map(item=>{
      const available=career.unlocked(this.slot,item.id);
      const color = item.colors?.[0];
      const swatch = color?`<i style="background:#${color.toString(16).padStart(6,'0')}"></i>`:'';
      return option('look-'+item.id,swatch+item.name,this.tint===item.id,item.id===active?'Equipped':available?'Unlocked':'Locked');
    });
    return `<div class="wc-fitrow">${categories}</div>${grid(...choices)}
      <div class="wc-fitinfo">${active===c.id?'Wearing '+c.name:unlocked?button('fit:apply','Equip '+c.name,'','custom',true):'<strong>Preview only</strong> · '+needText(c.need)}</div>`;
  }
  private openSkins(item:string,pattern?:string){
    const current=kitSlots(kitFor(this.cls,this.kit))[this.index];
    const fallback=this.sheet==='rack'?this.rack.selected.id:this.sheet==='finish'?this.finishPreview:current;
    this.skinItem=(arsenalItem(item)??arsenalItem(fallback)??arsenal[0]).id;
    this.sheet='skins';
    this.studio.enter(this.skinItem,patternById(pattern??'')?.id);
  }
  private itemPicker(){
    const h=loadHunter(),kit=kitSlots(savedKit(this.cls));
    const choices=Object.entries(families).map(([k,label])=>{
      const group=arsenal.filter(a=>a.family===k).map(a=>{
        const tags=[kit.includes(a.id)?'In kit':'',patternById(equippedPattern(h,a.id)??'')?.name].filter(Boolean);
        return `<option value="${a.id}"${this.skinItem===a.id?' selected':''}>${a.name}${tags.length?' · '+tags.join(' · '):''}</option>`;
      });
      return `<optgroup label="${label}">${group.join('')}</optgroup>`;
    });
    return `<div class="lac-picker"><button data-camp="fit:surface-prev" aria-label="Previous item">‹</button>
      <select aria-label="Item to customise" data-lac-item>${choices.join('')}</select>
      <button data-camp="fit:surface-next" aria-label="Next item">›</button></div>`;
  }
  private armory(skins?:string) {
    const selected=kitFor(this.cls,this.kit), equipped=savedKit(this.cls);
    const tabs=`<div class="wc-fitrow wc-armory-tabs">
      ${option('rack','Arsenal<span class="ap-extra"> · '+arsenal.length+'</span>',this.sheet==='rack')}
      ${option('kits','<span class="ap-extra">'+hero(this.cls).name+' · </span>Kits',this.sheet==='kits')}
      ${option('skins','Skins',this.sheet==='skins')}
      ${option('abilities','Abilities',this.sheet==='abilities')}
      ${option('finish','Finishes',this.sheet==='finish')}
    </div>`;
    if(skins)return tabs+this.itemPicker()+skins;
    if(this.sheet==='rack')return tabs+this.rack.render(equipped,true);
    if(this.sheet==='abilities')return tabs+this.abilities.render(this.cls,true,this.game.settings?.data.binds,
      this.game.touch ? this.game.settings.data.touchAutoAbilities : undefined);
    if(this.sheet==='finish'){
      const skin=equippedPattern(loadHunter(),this.finishPreview);
      const hint=skin?`<p class="wc-fitinfo">${patternById(skin)!.name} covers the base finish. Remove it in Skins to show the finish on this item.</p>`:'';
      return tabs+hint+this.paints(arsenalItem(this.finishPreview)?.family==='melee'?['camo']:finishes);
    }
    const choices=classKits(this.cls).map(k=>stockKit(this.cls,k.id,equipped));
    if(!choices.some(k=>k.id===equipped.id))choices.unshift(equipped);
    const rows=choices.map(k=>option('kit-'+k.id,k.title,k.id===this.kit,k.id===equipped.id?'Equipped':WEAPONS[k.slots[0]].name));
    const slots=kitSlots(selected);
    const items=slots.map((id,i)=>option('item-'+i,WEAPONS[id].name,this.index===i));
    const comparison = WEAPONS[kitSlots(equipped)[this.index]??equipped.slots[0]], item=WEAPONS[slots[this.index]];
    const stat=(name:string,value:number,current:number)=>
      `<div><small>${name}</small><b>${value}</b>${value!==current?'<small>vs '+current+'</small>':''}</div>`;
    const chart = item.kind==='gun'?`<div class="wc-fitrow wc-stats">${stat('Power',item.dmg,comparison.dmg)}
      ${arsenalItem(item.id)?.family==='melee'?'':stat('Capacity',item.mag,comparison.mag)}${stat('Speed',item.rpm,comparison.rpm)}${stat('Range',item.range,comparison.range)}</div>
      <small>Game stats compared with equipped ${comparison.name}</small>`:'';
    const kit = `<div class="wc-fitrow">${rows.join('')}</div>
      <div class="wc-fitinfo">${selected.description}<small>${selected.dressings} dressings · ${selected.smoke} smoke</small></div>
      <div class="wc-fitrow">${items.join('')}</div>${chart}
      ${grid(...(this.kit!==equipped.id?[button('fit:equip','Equip kit','','battle',true)]:[button('barracks','Change character','','custom')]),
      button('practice:range','Try equipped kit','','training',this.kit===equipped.id))}`;
    return tabs+kit;
  }

  panel(page:Facility,garage?:Garage,previewClass=this.game.choice.cls) {
    const look:PaintedLook={...this.game.career.data.look}, equippedSkin=this.game.hollow?.skin;
    if (page!==this.page) {
      this.yaw=undefined;
      this.page=page;
      this.cls=previewClass;
      this.kit=savedKit(this.cls).id;
      this.index=0;
      this.slot=page==='armory'?'camo':'uniform';
      this.tint=look[this.slot];
      this.sheet=page==='armory'?'rack':page==='tailor'?equippedSkin??'':'';
      if(page==='armory')this.rack.reset(savedKit(this.cls));
      if(page==='shop')this.shop.enter(this.game.career);
      if(page==='stitches')this.stitches.enter(this.cls);
      if(page==='celebrations')this.tint=this.game.career.celebrationFor(CLASS_CHARACTER[this.cls]);
      this.note='';
      this.spin=false;
    }
    if(page==='armory'&&this.skinLink){
      this.openSkins(this.skinLink.item,this.skinLink.pattern);
      this.skinLink=undefined;
    }
    let title=hero(this.cls).name, detail=hero(this.cls).role, body='', ability='', main='';
    const exhibit:Exhibit={cls:this.cls,look};
    if(page==='stitches'){
      const room=this.stitches.panel(this.cls);
      ({title,body,detail}=room);
      Object.assign(look,room.look);
      exhibit.dyes=room.colors;
    }
    if(page==='celebrations') {
      const career=this.game.career;
      Object.assign(look,hunterLook(look,undefined,career.data.regalia?.equipped,this.cls));
      if(equippedSkin)Object.assign(look,undeadLook(look,equippedSkin));
      exhibit.gesture=this.tint;
      ({title,body,detail}=celebrationPanel(career,this.cls,this.tint,this.note));
    }
    if(page==='shop') {
      const preview=this.shop.preview(this.game.career),hunt=loadHunter();
      Object.assign(look,hunterLook(look,hunt,preview,this.shop.showingCurrent?this.cls:undefined));
      exhibit.collection=this.shop.id;
      const change=(dir:number)=>`<button data-camp="fit:shop-${dir<0?'prev':'next'}" aria-label="${dir<0?'Previous':'Next'} character">${warIcon(dir<0?'left':'right')}</button>`;
      title=this.shop.showingCurrent?'Equipped outfit':REGALIA[this.shop.id].name;
      detail=`<div class="shop-character">${change(-1)}<span>${hero(this.cls).name} · ${hero(this.cls).species}</span>${change(1)}</div>`;
      body=this.shop.panel(this.game.career,garmentIcons);
      body+=grid(button('stitches:05','Marigold Hussar','300 Laurels'),button('stitches:27','Velvet Swan','900 Laurels'));
      if(hunt.stitches?.fits[this.cls]?.some(Boolean))body+='<p>Your Armour collection covers some of these pieces. Clear those groups to reveal royal armour.</p>';
      if(equippedSkin)body+=`<p>Remove ${skinNames[equippedSkin]} at the tailor to reveal your armour.</p>`;
      const made=hunt.works?.outfits?.[this.cls];
      if(made&&(made.armor||Object.keys(made.gear).length))body+='<p>Individually fitted gear covers matching royal pieces. Remove it at the tailor or blacksmith to reveal them.</p>';
    }
    if(page==='barracks') {
      Object.assign(look,hunterLook(look,undefined,this.game.career.data.regalia?.equipped,this.cls));
      detail=hero(this.cls).species+' · '+detail;
      // Keep confirmation next to the live model, even when the roster scrolls.
      main=this.cls===this.game.choice.cls
        ? '<span class="wc-current-main" role="status">Current main</span>'
        : '<button data-camp="fit:choose" class="gold" aria-describedby="wc-model-name">Make main</button>';
      const move=movementFor(this.cls);
      ability=`<div class="wc-move" aria-live="polite"><strong>${move.name}</strong> · ${move.hint}
        <small>Press Jump again in midair to double jump.</small></div>`;
      body=this.roster();
    }
    if(page==='tailor') {
      const skin=this.previewSkin;
      if(!skin){
        if(this.slot==='celebration')exhibit.gesture=this.tint;
        else look[this.slot]=this.tint;
        const state=this.tint!==this.currentStyle(this.slot)?'Preview':this.game.hollow?.equipped?'Base outfit':'Equipped';
        detail=state+' · '+(findSignature(this.tint)?.label??cosmetic(this.slot,this.tint).name);
      }
      const hunt=loadHunter(), outfit=hunterLook(look,hunt,this.game.career.data.regalia?.equipped,this.cls), worn=outfit[this.slot];
      if(skin){
        Object.assign(look,undeadLook(outfit,skin));
        detail=(equippedSkin===skin?'Equipped':'Preview')+' · '+skinNames[skin];
      }
      const note=skin||worn===look[this.slot]?'':worn.startsWith('hunt-')&&hunt.equipped
        ? `<p>${BEASTS[hunt.equipped].set} covers this slot. Remove the hunting set at the blacksmith to show your base outfit.</p>`
        : worn.startsWith('stitch-')?'<p>Remove the matching piece in the Armour collection to show this style.</p>'
        : worn.startsWith('royal-')?'<p>Remove the matching royal piece in the Armour Shop to show this style.</p>'
        : '<p>Remove the matching crafted piece in the squad wardrobe to show this style.</p>';
      const dressed=Object.keys(this.game.career.data.regalia?.equipped??{}).length;
      body=this.wardrobe(this.slot as Garment)+note+button('shop','Armour Shop',dressed?'Manage the armour worn over this outfit':'Preview the royal collections')+
        `<div class="wc-tailor-links">${button('barracks','Barracks')}${button('armory','Armory')}${button('hunts:forge','Blacksmith','','custom')}${button('works:craft','Crafting')}</div>`;
    }
    if(page==='armory'&&this.sheet==='abilities'){
      Object.assign(look,hunterLook(look,undefined,this.game.career.data.regalia?.equipped,this.cls));
      body=this.armory();
    }else if(this.browsingSkins){
      const studio=this.studio.panel();
      exhibit.item=this.skinItem;
      if(studio.paint){
        look.paints={[this.skinItem]:studio.paint};
        // Tint the backdrop softly so light pigments still stand out.
        const [main,trim]=studio.paint.colors;
        exhibit.dyes=[0x343a56+((main>>1)&0x7f7f7f),0x182032+((trim>>2)&0x3f3f3f)];
      }
      title=studio.title;
      detail=arsenalItem(this.skinItem)!.name;
      body=this.armory(studio.body);
    }else if(page==='armory') {
      const kit=kitFor(this.cls,this.kit);
      exhibit.item=this.sheet==='rack'?this.rack.selected.id:this.sheet==='finish'?this.finishPreview:kitSlots(kit)[this.index];
      if (this.sheet==='finish') look[this.slot]=this.tint;
      else {
        const paint=paintsOf(loadHunter())[exhibit.item];
        if(paint)look.paints={[exhibit.item]:paint};
      }
      title=WEAPONS[exhibit.item].name;
      detail=this.sheet==='rack'?CLASSES[this.cls].name+' · '+families[this.rack.selected.family]:
        this.sheet==='finish'?cosmetic(this.slot,this.tint).name:kit.title;
      body=this.armory();
    }
    if(page==='armory'&&this.sheet!=='rack'&&this.sheet!=='abilities'&&!this.browsingSkins){
      const hunt=loadHunter(),equipped=armorFor(hunt,this.cls)?null:hunt.equipped;
      const detail=equipped?BEASTS[equipped].set+' equipped':'Craft from harvested materials';
      body=button('hunts:forge','Blacksmith',detail,'custom')+body;
    }
    if(page==='motor' && garage) {
      exhibit.vehicle=garage.model;
      title=garage.title;
      detail='Motor Pool';
      body=garage.body;
    }
    if(equippedSkin&&(page==='barracks'||page==='armory'&&this.sheet==='abilities'))
      Object.assign(look,undeadLook(look,equippedSkin));
    const signature=JSON.stringify([page,this.cls,look,exhibit.item,exhibit.vehicle?.uuid,!!exhibit.gesture,exhibit.collection,exhibit.dyes]);
    if(signature!==this.signature) {
      if((page==='shop'||page==='stitches'||this.browsingSkins&&this.exhibit?.item===exhibit.item)&&this.stage)this.yaw=this.stage.yaw;
      this.stage?.dispose();
      this.stage=undefined;
      this.signature=signature;
    } else if(exhibit.gesture!==this.exhibit?.gesture)this.stage?.replay(exhibit.gesture);
    this.exhibit=exhibit;
    return `<div class="wc-fitting">${body}
      <aside class="wc-showcase"><div class="wc-model-title"><div><div class="wc-kicker">${detail}</div><b id="wc-model-name">${title}</b></div>${main}</div>
      <div id="wc-turn" aria-label="Drag to rotate the model"></div>
      ${ability}
      <div class="wc-fitrow">${button('fit:left','Turn left')}${page==='celebrations'?button('fit:replay','Replay'):page==='tailor'?option('spin',this.spin?'Pause':'Spin',this.spin):button('fit:spin',this.spin?'Pause':'Spin')}${button('fit:right','Turn right')}</div></aside>
      ${page==='barracks'?this.rosterDetails():''}
      ${page==='celebrations'?'':'<div class="wc-fitnote" role="status">'+this.note+'</div>'}</div>`;
  }

  private moveAction(arg:string) {
    const career=this.game.career,animal=CLASS_CHARACTER[this.cls];
    const next=arg.slice(5);
    if(arg.startsWith('class-')&&CLASS_IDS.includes(arg.slice(6) as ClassId)) {
      this.cls=arg.slice(6) as ClassId;
      this.tint=career.celebrationFor(CLASS_CHARACTER[this.cls]);
      this.yaw=undefined;
    } else if(arg.startsWith('move-')&&(findSignature(next)?.character===animal||COSMETICS.celebration.items.some(c=>c.id===next))) {
      this.yaw=this.stage?.yaw??this.yaw;
      this.tint=next;
      if(next===this.exhibit?.gesture)this.stage?.replay();
    } else if(arg==='replay')this.stage?.replay();
    else if(arg==='unlock'&&findSignature(this.tint)?.character===animal&&!career.ownsCelebration(this.tint)) {
      this.note=career.buyCelebration(this.tint)?'Unlocked! Equip it to use on the podium.':'Could not save the unlock. No Laurels spent.';
    } else if(arg==='wear') {
      if(career.equipCelebration(animal,this.tint))this.stage?.replay();
      else this.note='Could not save this move.';
    }
  }

  act(arg:string) {
    const [action,id]=arg.split('-'), g=this.game;
    this.note='';
    if(this.page==='celebrations'&&action!=='left'&&action!=='right')return this.moveAction(arg);
    if(this.page==='tailor' && g.hollow && (action==='skin'||action==='undead')){
      const skin=id??'dawnwoken';
      if(skin!=='dawnwoken'&&skin!=='graveking')return;
      if(action==='undead'&&!g.hollow.toggle(skin))return;
      this.yaw=this.stage?.yaw??this.yaw;
      this.sheet=action==='undead'?g.hollow.skin??'':this.previewSkin===skin?'':skin;
    } else if(action==='thread'&&this.page==='stitches'){
      if(id==='back'||id==='forward'){
        const n=CLASS_IDS.length;
        this.cls=CLASS_IDS[(CLASS_IDS.indexOf(this.cls)+(id==='back'?-1:1)+n)%n];
        this.stitches.changeCharacter();
      }else this.stitches.act(arg.slice(7),this.cls);
    } else if(action==='shop'&&this.page==='shop'){
      if(id==='prev'||id==='next') {
        this.cls=CLASS_IDS[(CLASS_IDS.indexOf(this.cls)+(id==='prev'?-1:1)+CLASS_IDS.length)%CLASS_IDS.length];
      } else this.shop.act(arg.slice(5),g.career);
    } else if(action==='skins'&&this.page==='armory'){
      if(!this.browsingSkins)this.openSkins('');
    } else if(action==='surface'&&this.browsingSkins){
      const i=arsenal.findIndex(a=>a.id===this.skinItem);
      const item=id==='prev'||id==='next'?arsenal[(i+arsenal.length+(id==='next'?1:-1))%arsenal.length]:arsenalItem(arg.slice(8));
      if(item){
        this.yaw=undefined;
        this.openSkins(item.id,this.studio.selectedId);
      }
    } else if(action==='lac'&&this.browsingSkins){
      this.studio.act(arg.slice(4));
    } else if(action==='abilities'&&this.page==='armory'){
      this.sheet='abilities';
      this.abilities.act(arg.slice('abilities-'.length),this.cls);
    } else if(action==='rack'){
      const active=savedKit(this.cls);
      if(id)this.rack.act(arg.slice(5),this.cls,active);
      else this.rack.reset(active);
      this.sheet='rack';
      this.kit=savedKit(this.cls).id;
      this.index=0;
    } else if(action==='left'||action==='right') {
      this.spin=false;
      this.yaw=(this.stage?.yaw??this.yaw??0)+(action==='left'?-1:1)*Math.PI/4;
      if(this.stage)this.stage.yaw=this.yaw;
    } else if(action==='spin')this.spin=!this.spin;
    else if(action==='class'&&CLASS_IDS.includes(id as ClassId))this.cls=id as ClassId;
    else if(action==='choose'&&this.page==='barracks') {
      g.choice.cls=this.cls;
    } else if(action==='kit') {
      const active=savedKit(this.cls);
      this.kit=id===active.id?active.id:stockKit(this.cls,kitFor(this.cls,id).baseId??id,active).id;
      this.sheet='kits';
      this.index=0;
    } else if(action==='item'&&kitSlots(kitFor(this.cls,this.kit))[Number(id)])this.index=Number(id);
    else if(action==='kits')this.sheet='kits';
    else if(action==='finish') {
      if(this.sheet!=='finish'){
        const current=kitSlots(kitFor(this.cls,this.kit))[this.index];
        this.finishPreview=this.browsingSkins?this.skinItem:this.sheet==='rack'?this.rack.selected.id:arsenalItem(current)?current:kitFor(this.cls,this.kit).slots[0];
        if(arsenalItem(this.finishPreview)?.family==='melee'&&this.slot==='charm'){
          this.slot='camo';
          this.tint=g.career.data.look.camo;
        }
      }
      this.sheet='finish';
      this.index=0;
    } else if(action==='equip')this.note=saveKit(this.cls,this.kit)?'Kit saved':'Storage unavailable. Kit unchanged.';
    else if(action==='slot'&&(this.page==='tailor'?cloth:finishes).some(slot=>slot===id)) {
      this.slot=id as Paint;
      this.tint=this.currentStyle(this.slot);
      // Selecting a different garment can reuse the same figure. Reframe
      // even if the equipped look hasn't changed, especially for packs.
      if(this.page==='tailor') {
        this.sheet='';
        this.yaw=this.slot==='pack'||this.slot==='cape'?-.22:Math.PI+.23;
        if(this.stage)this.stage.yaw=this.yaw;
      }
    } else if(action==='look'||action==='revert') {
      // Preserve a hand-picked angle when comparing adjacent finishes.
      this.yaw=this.stage?.yaw??this.yaw;
      this.tint=action==='revert'?this.currentStyle(this.slot):cosmetic(this.slot,id).id;
    }
    else if(action==='apply') {
      const changed=this.slot==='celebration'?g.career.equipCelebration(CLASS_CHARACTER[this.cls],this.tint):g.career.setLook(this.slot,this.tint);
      this.note=changed?'Equipped':'Could not equip this item';
    }
    else if(action==='save'&&(id==='1'||id==='2')) {
      const cls=g.choice.cls;
      try {
        const preset:Preset={cls,kit:savedKit(cls).id,look:g.career.data.look,colours:snapshotColours(stitchesOf(loadHunter()),cls)};
        const raw=JSON.stringify(preset);
        localStorage.setItem(presetKey+id,raw);
        if(localStorage.getItem(presetKey+id)!==raw)throw Error('Save interrupted');
        this.note='Saved '+hero(cls).name+' in slot '+id;
      } catch { this.note='Unable to save preset'; }
    } else if(action==='load'&&(id==='1'||id==='2')) {
      this.loadPreset(Number(id));
    }
  }
  tick(dt:number) {
    if(!this.exhibit) return;
    if(!this.stage) {
      this.stage=new Turntable(this.game,this.exhibit);
      if(this.yaw!==undefined)this.stage.yaw=this.yaw;
    }
    this.stage.spinning=this.spin;
    this.stage.tick(dt,this.page==='celebrations');
  }
  close() {
    this.stage?.dispose();
    this.stage=undefined;
    this.exhibit=undefined;
    this.page=undefined;
    this.yaw=undefined;
    this.signature='';
  }
  dispose() { this.close(); }
}
