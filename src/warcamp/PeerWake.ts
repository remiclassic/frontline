import {selectedSlot} from '../core/CaptainStorage';
import {BlackwakeRun,validWakeSave,type WakeInput} from '../sim/Blackwake';
import {validControls,validStep,type PracticeStep,type Turn} from './PeerProtocol';
import type {PeerRoster} from './PeerPanel';

const key=()=>'frontline.practice.blackwake.'+selectedSlot;
export function previousWake(){
  try{
    const raw=localStorage.getItem(key());
    if(raw&&validWakeSave(JSON.parse(raw)))return raw;
  }catch{}
}
const opts={difficulty:'story',assist:true,medic:false} as const;
function decode(c:number[]|null):WakeInput{
  const [x,z,yaw,pitch,b]=c??[0,0,0,0,0];
  return {x,z,yaw,pitch,attack:!!(b&1),use:!!(b&2),skill:!!(b&4),dodge:!!(b&8),sprint:!!(b&16),jump:!!(b&32)};
}
// Run the existing expedition on both peers. Only input pairs cross the channel.
// Unlike battlefield snapshots this renderer needs the live floor and actor objects.
export class PeerWake {
  run=new BlackwakeRun(opts);
  private previous?:PracticeStep;
  private timer=0;
  private death=0;
  private data=new Map<string,number[]>();
  private roster:PeerRoster['players']=[];
  private me='';
  private pair:Turn[]=[];
  private ended=false;
  private owner=false;
  private shared=false;
  checkpoint?:(value:string|null)=>void;
  private savedRevision=0;
  onmessage?:(e:{data:{packet?:PracticeStep,frame:{wake:PeerWake,phase:string}}})=>void;
  onerror?:()=>void;
  get companion(){return this.roster[0]?.connected&&this.roster[1]?.id===this.me;}
  get tick(){return this.previous?.tick??0;}
  terminate(){this.ended=true;clearInterval(this.timer);}
  postMessage(m:{room?:PeerRoster,roster?:PeerRoster['players'],controls?:number[],id?:string,replay?:PracticeStep,host?:boolean,skip?:boolean}){
    if(this.ended)return;
    if(m.room){
      this.me=m.room.me;
      this.owner=this.me===m.room.host;
      this.shared=!!m.room.partySave||!this.owner;
      if(m.room.wakeStart){
        try{
          const save=JSON.parse(m.room.wakeStart);
          if(validWakeSave(save)&&save.room!==4)this.run=new BlackwakeRun(opts,save);
        }catch{} // A malformed optional practice checkpoint starts at the coast.
      }
      this.savedRevision=this.run.revision;
    }
    if(m.roster){
      this.roster=m.roster;
      for(const s of this.roster)if(!s.connected)this.data.delete(s.id);
    }
    if(m.id&&validControls(m.controls))this.data.set(m.id,m.controls);
    if(m.replay){
      if(this.timer||!validStep(m.replay,this.roster.length,this.previous))throw Error('Invalid Blackwake replay');
      this.apply(m.replay.turns,m.replay,m.skip);
    }
    if(m.host&&!this.timer){
      this.owner=true;
      this.timer=window.setInterval(()=>{
        if(this.ended||this.run.finished)return;
        const inputs=this.roster.map(s=>s.connected?this.data.get(s.id)??null:null);
        const online=this.roster.reduce((n,s,i)=>s.connected?n|(1<<i):n,0);
        this.pair.push({online,inputs});
        if(this.pair.length===2){
          try{this.apply(this.pair);}catch{this.terminate();this.onerror?.();}
          this.pair=[];
        }
      },1000/30);
    }
  }
  private apply(turns:Turn[],replay?:PracticeStep,skip=false){
    if(this.run.finished)throw Error('Expedition ended');
    for(const {online,inputs} of turns){
      const r=this.run;
      if(r.dead){
        if(++this.death===90){this.run=new BlackwakeRun(opts,r.snapshot());this.death=0;}
        continue;
      }
      r.companionInput=online===3?decode(inputs[1]):undefined;
      r.step(1/30,decode(inputs[online&1?0:1]??null));
    }
    const r=this.run,tick=this.tick+2,prior=this.previous?.check??0;
    let check=prior;
    for(const n of [tick,r.room,r.revision,r.hero.x,r.hero.z,r.hero.hp,r.ally.x,r.ally.z,r.ally.hp,r.ammo,this.death,...r.foes.map(f=>f.hp)])
      check=Math.imul(check^Math.round(n*100),16777619)>>>0;
    if(replay&&replay.check!==check)throw Error('Expedition disagreement');
    const packet:PracticeStep={t:'state',turns,tick,prior,check,inventory:0,score:[0,0],before:{inventory:0,score:[0,0]}};
    this.previous=packet;
    if(this.owner&&r.revision!==this.savedRevision){
      this.savedRevision=r.revision;
      if(!replay)this.checkpoint?.(r.finished?null:JSON.stringify(r.snapshot()));
      try{
        if(!this.shared){
          if(r.finished)localStorage.removeItem(key());
          else localStorage.setItem(key(),JSON.stringify(r.snapshot()));
        }
      }catch{} // Local storage may be disabled. The active run still works.
    }
    if(!skip||r.finished)this.onmessage?.({data:{packet:replay?undefined:packet,frame:{wake:this,phase:r.finished?'end':'play'}}});
  }
}
