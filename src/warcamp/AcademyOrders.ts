import {button,grid} from './Guide'
import {progressStore} from '../core/CaptainStorage'
import {deckHeight,towers,towerZ} from './AcademyLayout'
import type {Walker} from './Walker'

export const instructors=[
 ['Drillmaster','Keep your feet under you. When my shoulder turns, meet the blow. Three touches win the bout.'],
 ['Quartermaster','Try any weapon on the line. I count the rounds back in at dusk, so leave your own supplies packed.'],
 ['Weapons instructor','Watch the rail from the trench. The wolf changes direction at the posts. Save a round for the rising plate.'],
 ['Melee instructor','Guard as the red arm comes around. Wait for the last third of a second to parry.'],
 ['Recruit','My turn after yours. Take the same course twice and we can compare our marks.']
]
export type Drill='sabre'|'rifle'
export const recordPrefix='frontline.warcamp.academy.v1.'
export function dailyOrder(now=new Date()){
 const day=now.toISOString().slice(0,10)
 const n=Math.floor(now.getTime()/86400000)
 const mode:Drill=n%2?'sabre':'rifle'
 const quota=(mode==='sabre'?14:9)+n%5
 return {day,mode,quota}
}
export function watchAccess(w:Walker){
 const x=towers.find(x=>Math.abs(x-w.x)<1.25)
 if(x===undefined)return
 if(w.y>=deckHeight-.22&&Math.abs(w.z-towerZ)<1.79)
   return {title:'Descend watchtower',use:()=>w.teleport(x,towerZ+2.86,Math.PI)}
 if(w.y<5&&Math.abs(w.z-towerZ-2.81)<.99)
   return {title:'Climb watchtower',use:()=>w.teleport(x,towerZ,Math.PI,deckHeight)}
}
type Entry={name:string,points:number}
const boardKey=recordPrefix+'company.'
function board(key:string):Entry[]{
 try{
   const rows=JSON.parse(localStorage.getItem(boardKey+key)||'[]')
   if(Array.isArray(rows))return rows.filter(r=>typeof r?.name==='string'&&Number.isSafeInteger(r.points)&&r.points>=0&&r.points<10000).slice(0,8)
 }catch{}
 return []
}
function safe(name:string){return name.replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,24)||'Guest'}
export function postScore(key:string,name:string,points:number){
 try{
   const rows=board(key),label=safe(name),old=rows.find(e=>e.name===label)
   if(old)old.points=Math.max(points,old.points)
   else rows.push({name:label,points})
   localStorage.setItem(boardKey+key,JSON.stringify(rows.sort((a,b)=>b.points-a.points).slice(0,8)))
   return true
 }catch{return false}
}
export function drillPanel(person:number){
 const today=dailyOrder()
 const title=(mode:Drill)=>mode==='sabre'?'Sabre':'Rifle'
 const [name,quote]=instructors[person]??['Company scores','Scores stay on this device. For a friendly contest, take turns as Red and Gold on the same drill.']
 const scores=(mode:Drill)=>{
   let best=0
   try{best=Number(progressStore().getItem(recordPrefix+mode))||0}catch{}
   const rows=board(mode).map((e,i)=>(i+1)+'. '+safe(e.name)+' · '+e.points)
   return '<p><b>'+title(mode)+' · Personal best '+best+'</b><br>'+(rows.join('　')||'No scores yet')+'</p>'
 }
 const daily=board('day.'+today.day).map(e=>safe(e.name)+' · '+e.points).join('　')
 return '<h3>'+name+'</h3><p class="wc-speech">'+quote+'</p>'+
 grid(button('academy:duel','Spar with the drillmaster','Three touches · Guard with F or right click','custom',true),
 button('academy:daily','Daily order · '+title(today.mode),'Earn '+today.quota+' points · Resets at midnight UTC'),
 button('academy:sabre','Sabre drill','Strike, guard and evade'),
 button('academy:rifle','Cover drill','Move, shoot and reload'),
 button('training','See Captain Briar','Kits, magic and arena'),
 button('academy:tower','Watchtower','Inspect the range from above'))+
 '<h3>Company scores</h3>'+scores('sabre')+scores('rifle')+
 '<p>Today · '+(daily||'No scores yet')+'</p><h3>Two players · Take turns on this device</h3>'+
 grid(...['sabre','rifle'].flatMap(id=>['Red','Gold'].map(team=>button('academy:'+id+':'+team,team+' · '+(id==='sabre'?'Sabre':'Rifle'),'30 seconds'))))
}
