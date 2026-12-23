import {keepsakeProof} from './Ornaments';
import {regional} from './Trails';
import {loadHunter,saveHunter,type Hunter} from '../core/Hunts';
import {debit,saveError} from '../core/Economy';
import {muckBooks,quartermaster} from '../core/CampDiscoveries';
import {blankBook,dishes,foods,keepsakes,sockets,type Socket} from './FieldBook';
import {button,grid} from '../warcamp/Guide';

export function mix(h:Hunter,a:number,b:number,moon:boolean,now=Date.now()){
 const id=dishes.findIndex(([x,y])=>x===Math.min(a,b)&&y===Math.max(a,b));
 if(id<0||((a===5||b===5)&&!moon))return;
 const next=structuredClone(h),cost:Record<string,number>={};
 for(const i of [a,b]){
   // The tavern supplies a fictional drop of Moonmuck in exchange for a mushroom.
   const key=i===5?'Mushrooms':foods[i];
   cost[key]=(cost[key]??0)+1;
 }
 if(!debit(next,cost))return;
 const book=next.fieldBook??=blankBook();
 if(!book.recipes.includes(id))book.recipes.push(id);
 book.meal=id;book.until=now+180000;
 if(!book.found.includes(19))book.found.push(19);
 return next;
}
const effect={stride:'A quicker walking pace',sight:'Spot distant keepsakes',glow:'Violet sparks illuminate hidden finds'};
export class FieldNotes{
 book=loadHunter().fieldBook??blankBook();
 private first=-1;
 private inspect=-1;
 private tab:Socket='belt';
 constructor(private locked:()=>boolean,private refresh:()=>void){}
 get bonus(){return this.book.meal!==undefined&&Date.now()<(this.book.until??0)?dishes[this.book.meal][4]:undefined;}
 commit(next:Hunter,old:Hunter){
   if(this.locked()||!saveHunter(next,old))return false;
   const belt=this.book.display.belt;
   this.book=next.fieldBook!;
   if(belt!==this.book.display.belt||old.fieldBook?.display.weapon!==this.book.display.weapon)this.refresh();
   return true;
 }
 find(i:number){
   if(this.locked()||!keepsakes[i]||this.book.found.includes(i))return false;
   const old=loadHunter(),next=structuredClone(old),book=next.fieldBook??=blankBook();
   if(book.found.includes(i)){this.book=book;return false;}
   book.found.push(i);return this.commit(next,old);
 }
 recover(){
   const stage=quartermaster().stage;
   if(stage!=='hidden')this.find(10);
   if(stage==='dug'||stage==='repaired')this.find(12);
 }
 select(action:string,arg:string,moon:boolean){
   if(this.locked())return 'Available in local Warcamp.';
   if(action==='mount'&&sockets.includes(arg as Socket)){this.tab=arg as Socket;this.inspect=this.book.display[this.tab]??this.inspect;return '';}
   const i=Number(arg);
   if(!Number.isInteger(i)||i<0)return '';
   if(action==='studyfind'&&regional()&&this.book.found.includes(i)){
     this.inspect=i;return '';
   }
   if(action==='taste'&&i<foods.length){
     if(i===5&&!moon)return 'Ask Nell at the Copper Acorn after finding a Moonmuck book.';
     if(this.first<0||this.first===i){this.first=this.first===i?-1:i;return '';}
     const a=this.first;this.first=-1;
     const h=loadHunter(),next=mix(h,a,i,moon);
     if(!next||(!regional()&&next.fieldBook!.meal!>=6))return 'That pairing needs different ingredients or more supplies. Nothing spent.';
     const dish=dishes[next.fieldBook!.meal!];
     return this.commit(next,h)?dish[2]+' · '+effect[dish[4]]+' for three minutes. '+dish[3]:saveError;
   }
   if(action==='pin'&&keepsakes[i]){
     const old=loadHunter(),next=structuredClone(old),b=next.fieldBook;
     if(!b?.found.includes(i))return '';
     this.inspect=i;
     if(b.display[this.tab]===i)delete b.display[this.tab];else b.display[this.tab]=i;
     return this.commit(next,old)?keepsakes[i][0]+' · '+(b.display[this.tab]===i?'On display':'Stowed'):saveError;
   }
   return '';
 }
 kitchen(tavern:boolean){
   const h=loadHunter(),moon=tavern&&muckBooks().length>0;
   const active=this.bonus;
   return '<p>Pick two different ingredients. A successful pairing serves one meal and replaces your current bonus.</p>'+
    (active?'<p>'+effect[active]+' · '+Math.ceil((this.book.until!-Date.now())/1000)+' s left</p>':'')+
    grid(...foods.map((name,i)=>button('taste:'+i,name,i===5?(moon?'Nell’s cellar · costs one mushroom':'Copper Acorn · read a Moonmuck book'):(h.inventory[name]??0)+' in pack',undefined,this.first===i)))+
    '<p>'+ (tavern?'Nell keeps the violet bottle under the counter. “Last time I left it out, Pip tried to tip it.”':'Pip’s advice · Try roots with berries or mushrooms.')+'</p>'+
    '<h3>Cookbook · '+this.book.recipes.length+' / '+(regional()?dishes.length:Math.max(6,this.book.recipes.length))+'</h3>'+this.book.recipes.map(i=>{
      const [a,b,name,lore,bonus]=dishes[i];return '<p><strong>'+name+'</strong> · '+foods[a]+' + '+foods[b]+'<br>'+effect[bonus]+'. '+lore+'</p>';
    }).join('');
 }
 shelf(){
   const {found,display}=this.book;
   const key=found.includes(this.inspect)?this.inspect:display[this.tab]??found.at(-1);
   const preview=key!==undefined&&regional()?'<div style="display:flex;align-items:center;gap:14px"><img alt="" width="96" height="96" style="background:radial-gradient(#345058,#15232e);border-radius:50%;border:2px solid #b78540" src="'+keepsakeProof(key)+'"><div><strong>'+keepsakes[key][0]+'</strong><p>'+keepsakes[key][2]+'</p><small>'+sockets.filter(s=>display[s]===key).join(' · ')+'</small></div></div>':'';
   const inspect=key!==undefined&&regional()&&found.length>1?
     grid(button('studyfind:'+found[(found.indexOf(key)+found.length-1)%found.length],'Previous find','Inspect'),
          button('studyfind:'+found[(found.indexOf(key)+1)%found.length],'Next find','Inspect')):'';
   return preview+inspect+'<p>Choose a display, then tap a find to equip or stow it. Weapon and cockpit changes appear on the next fitting.</p>'+
    grid(...sockets.map((slot,i)=>button('mount:'+slot,['Captain','Firearm','Mech cockpit','Inn room'][i],display[slot]===undefined?'Empty':keepsakes[display[slot]!][0],undefined,this.tab===slot)))+
    '<h3>Found · '+found.length+' / 30</h3>'+grid(...found.map(i=>button('pin:'+i,keepsakes[i][0],keepsakes[i][2],undefined,display[this.tab]===i)))+
    '<details><summary>Field clues</summary>'+keepsakes.map((k,i)=>found.includes(i)?'':'<p>'+k[2]+'</p>').join('')+'</details>';
 }
}
