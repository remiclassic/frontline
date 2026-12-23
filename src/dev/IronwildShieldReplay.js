import {yawTo} from '../core/math';
const reactions={riseguard:'Right impact → rise → guard',riseevade:'Left bash → rise → dodge',wound:'Hit → return cut',recoil:'Parried → thrust',shatter:'Guard break → rise → cut'};
const links={...reactions,chain:'Three-hit chain',catchcut:'Block → cut',riposte:'Parry → thrust',leftcut:'Left dodge → cut',rightcut:'Right dodge → cut'};
export const ridgeHeight=(x,z)=>.22*Math.sin(.91*x+.43*z)+.09*Math.sin(1.42*z);
export const swordDrills={exchange:"Adaptive duel · 20 s",...links,cut:'Cross cut',reverse:'Return cut',chop:'Overhead',point:'Thrust',bind:'Block',turn:'Parry',slip:'Dodge left',stepout:'Dodge right'};
export class ShieldReplay{
 constructor(mode){
  this.mode=mode;this.exchange=mode==="exchange"||mode==="spar";
  this.angled=mode==='riseguard'||mode==='riseevade';
  this.struck=Object.hasOwn(reactions,mode);
  this.linked=Object.hasOwn(links,mode);
  this.second=-1;
  this.special=mode==='ridge'||mode==='charge'||mode==='leap';
  this.sword=this.special||mode==='backcut'||mode==='spar'||Object.hasOwn(swordDrills,mode);
  this.execution=/^(rabbit|otter)[123]$/.test(mode);
  this.take=Number(mode.slice(-1));
  this.entry=-1;this.end=-1;
  this.ko=mode==='rabbitko'||mode==='otterko';
  this.release=-1;this.settle=-1;
  this.fall=mode==='fall';
  this.floor=-1;this.rise=-1;this.blocked=-1;
  this.reaction=['hitguard','hitdodge','hitreturn','break'].includes(mode);
  this.recovered=-1;
  this.stable=-1;
  this.contact=-1;
  this.finisher=-1;
  this.frame=0;
  this.movement=['run','circle','left','right','brace'].includes(mode);
  this.dodge=-1;
  this.counter=-1;
 }
 reactionInput(d,i){
  const after=this.contact<0?-1:i-this.contact;
  if(this.mode==='break'){
   if(i===65)d.player.stamina=12;
   return {guard:i>=65&&(after<0||after>=60)};
  }
  if(this.mode==='hitguard')return {guard:after>=6};
  if(this.mode==='hitdodge')return {dodge:after===12,right:after>=12&&after<34?1:0,guard:after>=29};
  return {attack:i===90||after===10,forward:after>=9&&after<35?1:0};
 }
 movementInput(d,i){
  const m=this.mode,after=this.contact<0?-1:i-this.contact;
  if(after>=9)return {attack:after===9,forward:after<24?1:0};
  if(m==='run')return {forward:i>=49&&i<62?1:0,guard:i>=61};
  if(m==='circle')return {forward:i<14?1:0,right:i>=14&&i<84?1:0,guard:i>67};
  if(m==='brace')return {forward:i<14?1:0,right:i>=15&&i<74?-1:0,dodge:i===52,guard:i>=66};
  const evade=this.dodge<0&&d.enemy.phase==='release';
  return {forward:i<13?1:0,right:i>=14&&this.dodge<0?(m==='left'?-1:1):0,dodge:evade};
 }
 reactionDrill(d,i){
  const bash=this.mode==='riseevade',guard=this.mode==='riseguard';
  const broken=this.mode==='shatter'||guard,parried=this.mode==='recoil';
  if(i===0){
   d.liveFalls=broken||bash;
   d.match.trainer={plan:(me,foe)=>{
    const yaw=yawTo(foe.x-me.x,foe.z-me.z)+(this.angled&&this.contact<0&&this.frame>49?(guard?.71:-.71):0);
    const forward=d.distance>1.5&&me.phase==='idle'?.75:0;
    if(this.contact<0)return {yaw,forward,guard:broken&&this.frame>=55,
     attack:parried&&this.frame===66?'slash':undefined};
    if(guard&&this.blocked<0)return {yaw,guard:this.recovered>=0&&this.frame-this.recovered>=76};
    if(bash&&this.dodge<0)return {yaw,dodge:me.phase==='idle',right:1};
    const ready=this.counter<0&&(me.phase==='idle'||me.phase==='guard')&&d.distance<1.76&&me.stamina>=22;
    return {yaw,forward,attack:ready?(parried?'thrust':'slash'):undefined,side:-1};
   }};
  }
  if(broken&&i===76)d.enemy.stamina=9;
  if(bash)return {forward:i>=47&&i<58?.52:0,bash:i===65};
  if(guard&&this.recovered>=0)return {attack:i===this.recovered+104};
  return parried?{parry:this.contact<0&&d.enemy.phase==='release'}:{attack:i===65};
 }
 swordInput(d,i){
  if(this.mode==='ridge'){
   if(!i)d.match.trainer={plan:(me,foe)=>({yaw:yawTo(foe.x-me.x,foe.z-me.z),guard:true})};
   return {forward:d.distance>1.63?1:0,right:i>29&&i<129?.84:0,attack:i===48||i===110,strike:i===110?'thrust':'slash'};
  }
  if(this.special){
   if(!i)d.match.trainer={plan:(me,foe)=>({yaw:yawTo(foe.x-me.x,foe.z-me.z)})};
   return {forward:i<30?1:0,leap:this.mode==='leap'&&i===24,charge:this.mode==='charge'&&i>=27&&i<61};
  }
  if(this.mode==='backcut'){
   if(!i)d.match.trainer={plan:(me,foe)=>({yaw:yawTo(foe.x-me.x,foe.z-me.z),forward:d.distance>1.42?.74:0,attack:this.frame===65?'slash':undefined})};
   if(d.enemy.phase==='release'&&this.dodge<0)this.dodge=i;
   const elapsed=this.dodge<0?-1:i-this.dodge;
   return {dodge:elapsed===0,forward:elapsed===0?-1:elapsed>=18&&elapsed<55?1:0,attack:elapsed===21,strike:'thrust'};
  }
  if(this.mode==='spar'){
   if(!i){d.opponent='rival';d.liveFalls=d.executions=true}
   const beat=i%303,threat=d.enemy.phase==='release';
   const press=[23,51,79,185,223,263].includes(beat);
   return {forward:d.distance>1.57?.95:beat>106&&beat<124?-.7:0,
    right:beat<77?.5:beat>130&&beat<240?-.62:0,
    attack:press,strike:beat===51||beat===185?'thrust':beat===79||beat===263?'overhead':'slash',
    side:beat===223?-1:undefined,guard:beat>=130&&beat<158,
    parry:beat>=162&&beat<185&&threat,dodge:beat===108,feint:beat===228};
  }
  if(this.exchange){
   // Exercise the real opponent through the regular input queue.
   if(!i){d.opponent='rival';d.liveFalls=d.executions=true}
   const beat=i%255,threat=d.enemy.phase==='release';
   return {forward:d.distance>1.5?.84:0,right:beat<80?.46:beat>170?-.55:0,
    held:beat>=26&&beat<103,guard:beat>=113&&beat<164,
    parry:beat>=174&&beat<212&&threat,dodge:beat===230,bash:beat===150&&d.distance<1.3};
  }
  if(this.struck)return this.reactionDrill(d,i);
  const m=({chain:'cut',catchcut:'bind',riposte:'turn',leftcut:'slip',rightcut:'stepout'})[this.mode]||this.mode;
  const attack=({cut:'slash',reverse:'slash',point:'thrust',chop:'overhead'})[m];
  if(i===0)d.match.trainer={plan:(me,foe)=>{
   const yaw=yawTo(foe.x-me.x,foe.z-me.z);
   const closing=d.distance>1.51&&me.phase==='idle';
   if(this.linked&&this.contact>=0){
    if(attack){
     const queue=me.phase==='recover'&&me.combo<3;
     return {yaw,forward:d.distance>1.45?.75:0,attack:queue?(me.combo===1?'slash':'overhead'):undefined,side:me.combo===1?-1:1};
    }
    const wait=this.frame-this.contact<(m==='bind'?13:7);
    if(!wait){
     const ready=this.counter<0&&(me.phase==='guard'||me.phase==='idle'||(me.phase==='dodge'&&me.remaining<.09));
     return {yaw,forward:closing?.9:0,attack:ready?(m==='turn'?'thrust':'slash'):undefined,side:m==='stepout'?1:-1};
    }
   }
   if(attack)return {yaw,forward:closing?.68:0,attack:this.frame===66?attack:undefined,side:m==='reverse'?-1:1};
   const timed=foe.phase==='release'&&this.contact<0;
   if(m==='bind'||m==='turn')return {yaw,forward:closing?.68:0,guard:m==='bind'?this.frame>=55:timed||me.phase==='guard'};
   return {yaw,forward:timed?0:closing?.68:0,dodge:timed,right:timed?(m==='slip'?-1:1):0};
  }};
  return {attack:!attack&&i===65};
 }
 step(d){
  const i=this.frame++,m=this.mode,f=d.player;
  const delay=m==='block'?10:m==='bash'?13:5;
  const elapsed=i-this.contact-delay;
  let input;
  if(this.sword)input=this.swordInput(d,i);
  else if(this.execution){
   const rabbit=m.startsWith('rabbit');
   if(i===0){
    d.executions=true;
    const actor=rabbit?f:d.enemy;
    actor.take=(this.take+2-actor.id%3)%3;
    (rabbit?d.enemy:f).hp=18;
   }
   input=rabbit?{forward:i<27?1:0,attack:i===19}:{};
  }else if(this.ko){
   const rabbit=m==='rabbitko';
   if(i===0)(rabbit?f:d.enemy).hp=rabbit?25:60;
   input=rabbit?{}:{forward:i<27?1:0,held:i>18&&i<103};
  }else if(this.fall){
   d.practiceFall=true;
   const after=this.blocked<0?-1:i-this.blocked;
   input={guard:i>=183&&after<9,attack:after===9,forward:after>=9&&after<24?1:0};
  }else if(this.reaction)input=this.reactionInput(d,i);
  else if(this.movement)input=this.movementInput(d,i);
  else if(m==='combo')input={forward:i<27?1:0,held:i>18&&i<103};
  else if(this.contact>=0&&elapsed>=0){
   input={held:elapsed<89,attack:m==='parry'&&elapsed===0,forward:elapsed<10?1:0};
  }else if(m==='block')input={guard:i>48};
  else if(m==='parry')input={parry:d.enemy.phase==='release'&&this.contact<0};
  else input={forward:d.distance>1.12?1:0,guard:d.distance<1.7,bash:d.distance<=1.12&&!f.bashing&&this.contact<0};
  const events=d.step(1/60,input);
  if(this.sword){
   if(this.entry<0&&['guard','windup','dodge'].includes(d.enemy.phase))this.entry=i;
   if(this.contact<0&&events.some(e=>['block','parry','evade','hit','break'].includes(e.kind)))this.contact=i;
   if(this.struck&&this.contact>=0){
    if(d.enemy.phase==='dodge'&&this.dodge<0)this.dodge=i;
    if(events.some(e=>e.kind==='block'&&e.target===d.enemy.id))this.blocked=i;
    if(d.falls.has(d.enemy)){
     if(this.floor<0&&d.enemy.progress>=.31)this.floor=i;
     if(this.rise<0&&d.enemy.progress>=.46)this.rise=i;
    }
    if(this.recovered<0&&d.enemy.phase!=='stagger')this.recovered=i;
   }
   if(this.linked){
    if(this.contact>=0&&this.counter<0&&d.enemy.phase==='windup')this.counter=i;
    if(i>this.contact&&events.some(e=>e.source===d.enemy.id&&e.kind==='hit')){
     if(this.second<0)this.second=i;
     if(m!=='chain'||d.enemy.combo===3)this.end=i;
    }
   }else if(this.contact>=0&&this.end<0&&(d.enemy.phase==='recover'||d.enemy.phase==='idle'||i-this.contact>=14))this.end=i;
  }
  if(this.execution){
   const pair=f.execution||d.enemy.execution;
   if(pair&&this.entry<0)this.entry=i;
   if(pair&&pair.frame>=pair.impact&&this.contact<0)this.contact=i;
   if(events.some(e=>e.kind==='ko'))this.end=i;
  }
  if(this.ko){
   if(events.some(e=>e.kind==='ko'))this.contact=i;
   if(this.contact>=0){
    const age=i-this.contact;
    if(age===7)this.release=i;
    if(age===29)this.floor=i;
    if(age===71)this.settle=i;
   }
  }
  if(this.fall){
   if(this.contact<0&&f.phase==='stagger')this.contact=i;
   if(f.phase==='stagger'&&f.progress>=.31&&this.floor<0)this.floor=i;
   if(f.phase==='stagger'&&f.progress>=.46&&this.rise<0)this.rise=i;
   if(f.phase==='guard'&&this.recovered<0)this.recovered=i;
   if(events.some(e=>e.kind==='block'&&e.target===f.id))this.blocked=i;
   if(events.some(e=>e.kind==='hit'&&e.source===f.id))this.stable=i;
  }
  if(this.reaction){
   if(this.contact<0&&events.some(e=>e.target===f.id&&(e.kind==='hit'||e.kind==='break')))this.contact=i;
   if(this.contact>=0&&f.phase!=='stagger'&&this.recovered<0)this.recovered=i;
   const raised=f.phase==='guard'&&f.progress>=.93;
   const landed=events.some(e=>e.source===f.id&&e.kind==='hit');
   if(this.recovered>=0&&this.stable<0&&(raised||landed))this.stable=i;
  }
  if(this.movement){
   if(f.phase==='dodge'&&this.dodge<0)this.dodge=i;
   if(this.contact<0&&events.some(e=>e.target===f.id&&(e.kind==='block'||e.kind==='evade')))this.contact=i;
   if(f.phase==='windup'&&this.counter<0)this.counter=i;
  }
  if(this.contact<0&&d.cues.some(c=>c.kind===m))this.contact=i;
  if(this.finisher<0&&f.combo===3)this.finisher=i;
 }
}

