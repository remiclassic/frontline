import type {Game} from '../Game';
import {cooldown,gather,type Source} from '../core/Economy';
import {jobs,complete,type Job} from '../sim/FieldJobs';
import {occupied} from '../sim/LiveAction';
import type {Soldier} from '../sim/Soldier';
import type {Move} from '../watch/Road';
import {lengthOf} from '../watch/FieldKit';
import './fieldwork.css';

const sections=['Provisions','Engineering','Signals','Movement','Ward & rest','Fists & rescue','Deception','Shield & sword','Combat drills','Recovery'];
const resources:Record<Source,Move[]>={wood:['TreeChopping_Loop'],herb:['Farm_Harvest'],scrap:['Fixing_Kneeling'],ore:['Melee_Hook','Melee_Hook_Rec'],fish:['ObjectGripShoulder01_L','ObjectGripShoulder01_R']};
const supplies:Record<Source,string>={wood:'timber',herb:'herbs',scrap:'scrap',ore:'ore',fish:'fish'};
const keyFor=(job:Job)=>'fieldwork-'+job.source;
type Active={s:Soldier;job:Job;native:boolean;index:number;age:number;spawn:number;field:boolean;x:number;z:number};
export class Fieldwork {
  private box?:HTMLElement;
  private section=-2;
  private active?:Active;
  private message='';
  private remaining=0;
  private variant:'M'|'F'='M';
  private ready=new Map<string,number>();
  private battle?:Game['match'];
  private restore?:()=>void;
  private previous='';
  constructor(private g:Game){}
  install(){
    const box=this.box=document.createElement('aside');
    box.id='fieldwork';box.hidden=true;box.setAttribute('aria-label','Fieldwork');
    document.body.append(box);
    box.addEventListener('pointerdown',event=>event.stopPropagation());
    box.addEventListener('mousedown',event=>event.stopPropagation());
    box.onclick=e=>{
      e.stopPropagation();
      const code=(e.target as HTMLElement).closest('button')?.dataset.code;
      if(code)this.key(code);
    };
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||this.g.input.capture||(e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true]'))return;
      if(e.code!=='F6'&&this.section===-2)return;
      if(e.code!=='F6'&&!/^(Digit[0-9]|Escape|Backspace|KeyT)$/.test(e.code))return;
      if(!this.player())return;
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat)this.key(e.code);
    },true);
  }
  private player(){
    const g=this.g;
    if(!g.ui||g.ui.modalOpen||g.worldMap.active||g.locker.active||g.photo||g.visit||g.cinema)return;
    if(g.camp?.liveBattle)return g.camp.liveBattle.dutyPlayer;
    if(g.state==='menu'&&g.camp?.roaming)return g.camp.walker.actor.soldier;
    if(g.state==='playing'&&g.match&&!g.match.over&&!g.ui.mapOpen&&!g.pc?.build.open&&g.match.player.state==='alive')return g.match.player;
  }
  private notify(text:string){this.message=text;this.remaining=3.5;}
  private key(code:string){
    const s=this.player();if(!s)return;
    if(code==='F6'){
      const live=this.g.camp?.liveBattle;
      if(live?.activeDuty){live.orderDuty(-1);return;}
      if(this.active){this.stop();this.notify('Stopped');return;}
      this.section=this.section===-2?-1:-2;this.remaining=0;
    }else if(code==='Escape')this.section=-2;
    else if(code==='Backspace')this.section=-1;
    else if(code==='KeyT')this.variant=this.variant==='M'?'F':'M';
    else if(code.startsWith('Digit')){
      const i=(Number(code.slice(5))+9)%10;
      if(this.section===-1)this.section=i;
      else if(this.section>=0&&i<2){
        const job=jobs[this.section*2+i];
        if(job)this.begin(s,job,false);
      }
    }
    this.draw(s);
  }
  harvest(source:Source){
    const s=this.g.camp?.walker.actor.soldier;
    if(!s)return;
    this.begin(s,{...jobs[0],moves:resources[source],label:'Gather '+supplies[source]},true);
  }
  private wait(job:Job){
    const live=this.g.camp?.liveBattle;if(live)return live.dutyWait(job.effect);
    return this.g.state==='playing'?Math.max(0,Math.ceil((this.ready.get(job.effect)??0)-(this.g.match?.time??0))):cooldown(keyFor(job));
  }
  private begin(s:Soldier,job:Job,native:boolean){
    this.section=-2;
    if(this.active)this.stop();
    if(!native&&this.wait(job)){this.notify('Ready in '+this.wait(job)+' s');return;}
    const live=this.g.camp?.liveBattle;
    if(live){if(!native)live.orderDuty(jobs.indexOf(job)+1+(this.variant==='F'?32:0));return;}
    if(this.busy(s)){this.notify('Stand still on foot to start');return;}
    const field=this.g.state==='playing';
    if(field&&this.g.pc){
      const pc=this.g.pc;
      if(!pc.thirdPerson){pc.thirdPerson=true;this.restore=()=>{pc.thirdPerson=false;};}
    }else if(this.g.camp){
      const w=this.g.camp.walker;
      w.emote('idle');
      if(w.first){w.first=false;this.restore=()=>{w.first=true;};}
    }
    this.active={s,job,native,index:0,age:0,field,spawn:s.spawnCount,x:s.pos.x,z:s.pos.z};
    this.remaining=0;
    s.duty={key:job.moves[0],progress:0,variant:this.variant,native};
  }
  private busy(s:Soldier){
    return occupied(s);
  }
  private stop(){
    if(this.active)this.active.s.duty=undefined;
    this.active=undefined;this.restore?.();this.restore=undefined;
  }
  private requested=false;
  requestMenu(){this.requested=true}
  get menuOpen(){return this.section>=-1}
  tick(dt:number){
    if(!this.box)return;
    const s=this.player(),a=this.active;
    if(this.requested&&s){this.requested=false;this.key('F6');return}
    if(this.requested&&!s&&(!this.g.camp||this.g.camp.browsing||this.g.state!=='menu'))this.requested=false;
    if(this.g.match!==this.battle){this.battle=this.g.match;this.ready.clear();}
    if(!s||a&&(s!==a.s||s.spawnCount!==a.spawn||!s.duty||a.field!==(this.g.state==='playing'))){
      this.stop();this.section=-2;this.previous='';
      // Even a repeated hidden=true invalidates styles before Touch reads the viewport.
      if(!this.box.hidden)this.box.hidden=true;
      return;
    }
    if(this.remaining>0)this.remaining-=dt;
    if(this.section!==-2&&(this.g.input.buttons[0]||this.g.input.buttons[2]))this.section=-2;
    if(a&&s.duty){
      const input=this.g.input;
      if(this.busy(s)||Math.hypot(s.pos.x-a.x,s.pos.z-a.z)>.35||
         a.field&&(input.buttons[0]||input.buttons[2]||input.btnPressed[0]||this.g.pc?.using||this.g.pc?.treatProg)){
        this.stop();this.notify('Stopped');
      }else{
        a.age+=dt;
        const duration=lengthOf(s.duty.key);
        s.duty.progress=Math.min(1,a.age/duration);
        if(a.age>=duration){
          a.age-=duration;
          if(++a.index<a.job.moves.length){
            s.duty.key=a.job.moves[a.index];s.duty.progress=0;
          }else{
            this.stop();
            if(!a.native){
              const m=a.field?this.g.match:null;
              if(m){
                this.ready.set(a.job.effect,m.time+(a.job.effect==='cache'||a.job.effect==='supply'?55:20));
                this.notify(complete(m,s,a.job.effect));
              }else this.notify(gather(a.job.source,keyFor(a.job)));
            }
          }
        }
      }
    }
    this.draw(s);
  }
  private draw(s:Soldier){
    const box=this.box;if(!box)return;
    const live=this.g.camp?.liveBattle;
    const a=live?.activeDuty??this.active;
    if(live?.action?.notice){this.message=live.action.notice;this.remaining=.01;}
    const field=!!live||this.g.state==='playing';
    const state=a?'acting':this.section>=-1?'open':this.remaining>0?'result':'closed';
    const stamp=[state,this.section,this.variant,this.message,field,a?.index,a?.job.label,state==='open'&&this.section>=0?Math.floor(this.g.match?.time??Date.now()/1000):0].join('/');
    if(stamp!==this.previous){
      this.previous=stamp;box.hidden=false;box.className=state;
      const btn=(key:string,caption:string)=>`<button data-code="${key}">${caption}</button>`;
      const open=btn('F6','Fieldwork <kbd>F6</kbd>');
      if(state==='closed')box.innerHTML=open;
      if(state==='result'){box.replaceChildren();const b=document.createElement('button');b.dataset.code='F6';b.textContent=this.message;box.append(b);}
      if(a)box.innerHTML=btn('F6',a.job.label+' · '+(a.index+1)+' / '+a.job.moves.length+(this.g.touch?'<small>Tap to stop</small>':'<small>Move or F6 to stop</small>')+'<progress max="1"></progress>');
      if(state==='open'){
        const n=this.section;
        const choices=n===-1?sections.map((name,i)=>btn('Digit'+((i+1)%10),`<kbd>${(i+1)%10}</kbd> ${name}`)):
          jobs.slice(n*2,n*2+2).map((j,i)=>{
            const left=this.wait(j);
            return btn('Digit'+(i+1),`<kbd>${i+1}</kbd> ${j.label}<small>${left?'Ready in '+left+' s':field?j.benefit:'Gather '+supplies[j.source]}</small>`);
          });
        box.innerHTML='<b>'+(n===-1?'Fieldwork':sections[n])+'</b><small>'+(field?'Match active · stay alert':'Warcamp · workshop supplies')+'</small><div>'+choices.join('')+'</div>'+
          (n>=0?btn('Backspace','Back'):'')+btn('KeyT','Take '+(this.variant==='M'?'A':'B')+(this.g.touch?'':' · T'))+btn('F6',this.g.touch?'Close':'Close · F6');
      }
    }
    if(a&&s.duty){const bar=box.querySelector('progress');if(bar)bar.value=(a.index+s.duty.progress)/a.job.moves.length;}
  }
}
