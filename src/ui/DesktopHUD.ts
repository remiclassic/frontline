import { gameDialog } from './ScreenExit';
import type { Game } from '../Game';

const key='frontline.pc-hud.v1';
const anchors=[
 ['Minimap','#minimap',1,1],['Score','.hud-top',0,1],['Health and squad','#fieldStatus',1,-1],
 ['Weapon','#weapon',-1,-1],['Abilities','#abilityBar',0,-1],['Kill feed','#killfeed',-1,1]
] as const;
const switches:Record<string,string>={
 Squad:'#squad',Chat:'#fa-chat', 'Kill feed':'#killfeed',Abilities:'#abilityBar',Objectives:'#objs',
 Crosshair:'#crosshair',Damage:'#dmg',Nameplates:'#markers .mk.s:not(.down)',Tutorials:'#hint','Weapon shortcuts':'#slots','Context hints':'#fieldwork.closed',Minimap:'#minimap'
};
const ranges={scale:[75,150,100],opacity:[40,100,100],inset:[0,60,0],map:[120,208,148],zoom:[75,175,100],reticle:[65,170,100],alpha:[20,100,100],caption:[12,26,14],backdrop:[10,100,82]};
type Axis=keyof typeof ranges;
const axes=Object.keys(ranges) as Axis[];
function preset(name='Standard'){
 const hidden=name==='Immersive'?['Minimap','Squad','Kill feed','Weapon shortcuts','Abilities','Context hints','Tutorials']:
 name==='Competitive'?['Chat','Tutorials','Context hints','Weapon shortcuts']:[];
 return {scale:100,opacity:name==='Immersive'?75:100,inset:0,map:name==='Tactical'?192:148,zoom:100,reticle:100,alpha:100,caption:14,backdrop:82,custom:false,friend:'#5aa9e6',enemy:'#f0604d',
 color:'#ffffff',rotate:name==='Competitive',hidden,offset:anchors.map(()=>[0,0])};
}
function read(){
 const d=preset();
 try{
 const raw=JSON.parse(localStorage.getItem(key)||'null');
 if(!raw)return d;
 for(const k of axes)if(Number.isFinite(raw[k]))d[k]=Math.max(ranges[k][0],Math.min(ranges[k][1],raw[k]));
 for(const k of ['friend','enemy','color'] as const)if(/^#[0-9a-f]{6}$/i.test(raw[k]))d[k]=raw[k];d.custom=raw.custom===true;
 d.rotate=raw.rotate===true;
 d.hidden=Object.keys(switches).filter(k=>Array.isArray(raw.hidden)&&raw.hidden.includes(k));
 d.offset=d.offset.map((v,i)=>v.map((_,j)=>Math.min(25,Math.max(0,Number(raw.offset?.[i]?.[j])||0))));
 }catch{/* Storage can be unavailable in private windows. */}
 return d;
}
export class DesktopHUD {
 prefs=read();
 history:string[]=[];
 private style=document.createElement('style');
 constructor(private g:Game){
 document.head.append(this.style);
 const b=document.createElement('button');b.id='pc-edit';b.className='btn';b.textContent='Customize HUD';
 document.querySelector('#pause .box')?.append(b);
 document.addEventListener('click',e=>{if((e.target as Element).closest?.('#pc-edit,[data-pc-hud]'))this.open()});
 this.apply();
 }
 private apply(){
 const p=this.prefs;
 this.style.textContent=anchors.map(([,s,x,y],i)=>{
 const [a,b]=p.offset[i];
 return 'body:not(.touch) #ui #hud '+s+'{translate:calc('+x*p.inset+'px + '+(x||1)*a+'vw / var(--hud-zoom,1)) calc('+y*p.inset+'px + '+y*b+'vh / var(--hud-zoom,1));opacity:'+p.opacity/100+'}';
 }).join('')+p.hidden.map(k=>'body:not(.touch) '+switches[k]+'{display:none!important}').join('')+
 'body:not(.touch) #ui #hud:not(.lean) #minimap{width:'+p.map+'px;height:'+p.map+'px;border-radius:'+(p.rotate?50:4)+'%}body:not(.touch) #crosshair svg{scale:'+p.reticle/100+';color:'+p.color+';opacity:'+p.alpha/100+'}body:not(.touch) #captions div{font-size:'+p.caption+'px;background:rgba(8,10,12,'+p.backdrop/100+')}';
 this.g.access?.layoutHud();
 }
 private open(){
 if(document.querySelector('#pc-hud-editor[open]'))return;
 const d=gameDialog('pc-hud-editor');d.setAttribute('aria-label','Customize HUD');
 const original=structuredClone(this.prefs);let part=0;
 const slider=(k:string,label:string,min:number,max:number,v:number)=>'<label>'+label+'<input type="range" min="'+min+'" max="'+max+'" name="'+k+'" value="'+v+'"><output>'+v+'</output></label>';
 const render=()=>{
 const p=this.prefs;
 d.innerHTML='<h2>Customize HUD</h2><nav>'+['Standard','Immersive','Tactical','Competitive'].map(k=>'<button data-preset="'+k+'">'+k+'</button>').join('')+'</nav>'+
 '<section><div><h3>Display</h3>'+axes.map((k,i)=>slider(k,['Scale %','Opacity %','Inset px','Map px','Map zoom %','Reticle %','Reticle ink %','Captions px','Caption fill %'][i],ranges[k][0],ranges[k][1],p[k])).join('')+
 '<label><input type="checkbox" name="custom" '+(p.custom?'checked':'')+'> Custom team colors</label><label>Friendly<input type="color" name="friend" value="'+p.friend+'"> Enemy<input type="color" name="enemy" value="'+p.enemy+'"></label><label>Reticle color<input type="color" name="color" value="'+p.color+'"></label><label><input type="checkbox" name="rotate" '+(p.rotate?'checked':'')+'> Rotate minimap</label></div>'+
 '<div><h3>Show in battle</h3>'+Object.keys(switches).map(k=>'<label><input type="checkbox" name="'+k+'" '+(p.hidden.includes(k)?'':'checked')+'>'+k+'</label>').join('')+'</div>'+
 '<div><h3>Position</h3><select aria-label="Component">'+anchors.map(([k],i)=>'<option '+(i===part?'selected':'')+'>'+k+'</option>').join('')+'</select>'+
 slider('x',!anchors[part][2]?'Right %':'Inward %',0,25,p.offset[part][0])+slider('y',anchors[part][3]>0?'Down %':'Up %',0,25,p.offset[part][1])+
 '<div class="pc-preview">'+anchors.map(([name,x,h,v],i)=>'<span title="'+name+'" class="'+(part===i?'active':'')+'" style="'+(h<0?'right:':'left:')+((h?3:43)+p.offset[i][0])+'%;'+(v<0?'bottom:':'top:')+(4+p.offset[i][1])+'%">'+name.split(' ')[0]+'</span>').join('')+'</div><button data-reset>Reset position</button></div></section>'+
 '<details><summary>Recent field tips</summary><p></p></details><footer><button data-preset="Standard">Reset all</button><button data-cancel>Cancel</button><button class="btn primary" data-save>Save HUD</button></footer>';
 d.querySelector('details p')!.textContent=this.history.join(' • ')||'No tips yet.';
 };
 d.onkeydown=e=>e.stopPropagation();
 d.oninput=e=>{
 const t=e.target as HTMLInputElement,p=this.prefs,k=t.name;
 if(t instanceof HTMLSelectElement){part=t.selectedIndex;render();d.querySelector('select')!.focus();return}
 if(k==='color'||k==='friend'||k==='enemy')p[k]=t.value;
 else if(k==='custom')p.custom=t.checked;
 else if(k==='rotate')p.rotate=t.checked;
 else if(k in switches)p.hidden=Object.keys(switches).filter(n=>n===k?!t.checked:p.hidden.includes(n));
 else{
 if(k==='x'||k==='y'){p.offset[part][Number(k==='y')]=+t.value;const tag=d.querySelector<HTMLElement>('.active')!;const [,,h,v]=anchors[part];tag.style[k==='x'?h<0?'right':'left':v<0?'bottom':'top']=((k==='x'?h?3:43:4)+Number(t.value))+'%'}
 else p[k as Axis]=+t.value;
 t.nextElementSibling!.textContent=t.value;
 }
 this.apply();
 };
 d.onclick=e=>{
 const b=(e.target as Element).closest('button');if(!b)return;
 if(b.dataset.preset)this.prefs=preset(b.dataset.preset);
 else if(b.hasAttribute('data-reset'))this.prefs.offset[part]=[0,0];
 else if(b.hasAttribute('data-save')){try{localStorage.setItem(key,JSON.stringify(this.prefs))}catch{b.textContent='Storage unavailable';return}this.g.access.apply();d.close('save');return}
 else {d.close();return}
 this.apply();render();
 };
 d.onclose=()=>{if(d.returnValue!=='save'){this.prefs=original;this.apply()}};
 render();document.body.append(d);d.showModal();
 }
}

