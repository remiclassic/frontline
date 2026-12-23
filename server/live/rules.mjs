import {randomBytes} from 'node:crypto';

import choices from './generated/choices.json' with {type:'json'};
export const versusModes=['conquest','aas','territory','frontlines','invasion','koth','tdm','skirmish','crowns','siege','breakthrough','convoy','duel','skyfall','mechclash','mechcontrol','raas','caches'];
export const arenaMaps=Object.keys(choices).filter(id=>choices[id].tdm);
import {filterEquipment} from './authority.mjs';
import {launch,available,largeOccupied} from './squad.mjs';
// Preserve the pose, weapon identity, animation and shot timing required by
// remote views. Do not send opponents' private inventories or action messages.
function publicPose(row,team){
  if(row[4]===team)return row;
  const q=row.slice();
  q[11]=q[10]==='alive'?100:0;
  q[12]=q[18]=0;
  if(q[30]){
    // Cumulative damage would disclose the HP masked above.
    const {ready,notice,job,index,wounds,hpLost,...visual}=q[30];
    q[30]=visual;
  }
  return q;
}
export function opposing(state){
  return !!state.world?.op?.versus||state.phase==='play'&&(state.mode==='duel'||state.mode==='wild');
}
// Keep the wire format compatible. A squad sees its own spawn menu and rally.
export function squadFrame(state,squad){
  state=filterEquipment(state,squad);
  if(opposing(state))state={...state,players:state.players.map(row=>publicPose(row,squad))};
  if(!state.world?.deployments)return state;
  const {deployments,...world}=state.world;
  const {spawns,rally,rallyCd,marks,flags}=deployments[squad]??deployments[0];
  if(world.op?.versus){
    const privateRows=(rows,empty)=>rows?.map((row,i)=>state.players[i]?.[4]===squad?row:empty);
    const fog=world.op.mode==='raas'||world.op.mode==='caches';
    // The real seed reconstructs every cache and checkpoint. Send an inert
    // seed and reveal only the definitions already discovered by this team.
    const op=fog?{...world.op,seed:1}:world.op;
    const visible=fog?flags.map(row=>row[7]?row:[-1,0,0,0,0,0,0,0,0,0,0,-1]):flags;
    const packs=world.field.packs.filter(([i])=>state.players[i]?.[4]===squad);
    const care=world.field.care.map((row,i)=>state.players[i]?.[4]===squad?row:[0,0,0,0,...row.slice(4)]);
    return {...state,world:{...world,op,spawns,flags:visible,field:{...world.field,rally,rallyCd,marks,packs,care},
      status:world.briefs?.[squad?Math.ceil(world.size/2):0]??'',
      calls:world.calls.map((v,i)=>i===squad?v:''),
      orders:world.orders.map((v,i)=>i===squad?v:null),
      panels:privateRows(world.panels,null),briefs:privateRows(world.briefs,''),spawnKeys:privateRows(world.spawnKeys,'')}};
  }
  return {...state,world:{...world,spawns,field:{...world.field,rally,rallyCd}}};
}
export const HZ=30, CAP=(process.env.FLEET_BROKER&&process.env.FLEET_TEST_CAP==="4")?4:8, MODES=['bellwatch','vigil','rift','squad','front','duel','wild','versus'];
// Large matches are explicit public queues. Never raise the social, campaign
// or legacy arena caps as a side effect of enabling this experiment.
const configured=Number(process.env.LARGE_MATCH_CAP);
export const LARGE_CAP=[12,16,24,32,48,64,80,100].includes(configured)?configured:CAP;
export const largeMaps=['valley','dust'];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const pads=[[0,17],[-2,12],[2,22],[2,12],[-2,22]];
export const code=()=>randomBytes(5).toString('hex').toUpperCase();
function reset(p,i){
  const side=p.team?1:-1;
  Object.assign(p,{x:(i%4-1.5)*1.6,z:17+side*7,yaw:p.team?0:Math.PI,
    dx:0,dz:0,vx:0,vz:0,action:false,cool:0,pulse:0,stun:0,work:null,emote:'',last:0,y:null});
}
// A full pool must not continually restart the longer public-operation clock.
// Wait in readiness order, using weak references so discarded rooms cannot
// keep disconnected accounts or their saved loadouts alive.
const waiting=new Set();
const tickets=new WeakMap();
function relinquish(room){
  waiting.delete(tickets.get(room));
  tickets.delete(room);
}
function admitted(room){
  if(!tickets.has(room)){
    const ticket=new WeakRef(room);
    tickets.set(room,ticket);waiting.add(ticket);
  }
  if(!available(room))return false;
  for(const ticket of waiting){
    const head=ticket.deref();
    if(!head||head.phase!=='queue'||head.field||head.tick<head.queueTicks||!head.readyForField){
      waiting.delete(ticket);
      if(head)tickets.delete(head);
      continue;
    }
    // An active large arena blocks another large room, but an ordinary
    // match can still use the second slot. Preserve the older ticket.
    if(head.op?.large&&largeOccupied())continue;
    if(head!==room)return false;
    relinquish(room);
    return true;
  }
  return false;
}
export class Room{
  players=new Set();
  phase='camp';
  mode='';
  tick=0;
  score=[0,0];
  shades=[];
  constructor(privateCode=''){
    this.code=privateCode;
    this.id=code();
  }
  add(p){
    this.players.add(p);
    p.room=this;
    p.team=0;
    reset(p,this.players.size-1);
    p.x=0;p.z=27;
  }
  get queueTicks(){return (this.op?.large?30:this.op&&!this.op.arena&&!this.code?12:5)*HZ;}
  get online(){return [...this.players].filter(p=>p.ws);}
  get splitTeams(){return this.mode==='duel'||this.mode==='wild'||this.mode==='versus';}
  get readyForField(){
    const count=this.online.length;
    if(this.fleetSeats&&count!==this.fleetSeats)return false;
    if(this.op?.large){
      if(this.code||this.mode!=='duel'||LARGE_CAP===CAP||this.players.size>LARGE_CAP||
          !largeMaps.includes(this.op.map)||!this.online.every(p=>p.large))return false;
    }
    return count>=2&&(!this.splitTeams||count===this.players.size);
  }
  queue(mode,op){
    this.round=code();
    relinquish(this);
    this.next=undefined;this.op=op;this.winner=undefined;this.reason=undefined;
    this.mode=mode;this.phase='queue';this.score=[0,0];this.tick=0;
  }
  get target(){return pads[Math.floor(this.tick/(15*HZ))%pads.length];}
  input(p,m){
    if(m?.environment){
      // No default host. Never infer authority from camp emotes or poses.
      if(this.environment&&p.ws&&this.players.has(p)&&p.room===this)
        return this.environment.change(p.id,m.environment);
      return false;
    }
    if((this.mode==='front'||this.mode==='duel'||this.mode==='wild'||this.mode==='versus')&&this.phase==='play'){
      const c=m.controls;
      if(!Array.isArray(c)||(c.length!==8&&c.length!==9)||!c.every(Number.isFinite))return;
      const [held,edges,buttons,yaw,pitch,x,y,wheel]=c;
      const length=Math.max(1,Math.hypot(x,y));
      const pending=p.controls?.[8];
      p.controls=[held&0x7fffffff,(edges|p.controls?.[1])&0x7fffffff,
        (buttons&0x27ff000)|((buttons&224?buttons:p.controls?.[2]??0)&0x1800000)|((p.controls?.[2]??0)&0x7ff000)|((buttons&3840)||((p.controls?.[2]??0)&3840))|(buttons&31)|((p.controls?.[2]??0)&28)|((buttons&224)||((p.controls?.[2]??0)&224)),yaw%(2*Math.PI),clamp(pitch,-1.5,1.5),
        x/length,y/length,Math.sign(wheel)];
      const request=Number.isInteger(c[8])&&c[8]>=-1&&c[8]<=63?c[8]:0;
      if(request||pending)p.controls[8]=request||pending;
      p.last=this.tick;
      return;
    }
    if(![m.x,m.z,m.yaw].every(Number.isFinite))return;
    p.yaw=clamp(m.yaw,-Math.PI*2,Math.PI*2);
    if(this.phase==='camp'||this.phase==='queue'){
      // Social positions are cosmetic and are discarded on entering a round.
      if(!Number.isFinite(m.y))return;
      p.x=clamp(m.x,-145,145);p.z=clamp(m.z,-145,145);p.y=clamp(m.y,-30,80);
      p.work=Array.isArray(m.work)&&m.work.length===4&&m.work.every(n=>Number.isInteger(n)&&n>=0&&n<=255)?m.work:null;
      p.poseTime=Date.now();
      p.emote=typeof m.emote==='string'&&/^[a-z]{1,16}$/.test(m.emote)?m.emote:'';
    }else if(this.phase==='play'){
      const len=Math.max(1,Math.hypot(m.x,m.z));
      p.dx=m.x/len;p.dz=m.z/len;p.last=this.tick;
      if(this.mode==='squad'){
        p.action=m.action===true;
        if(m.mark===true&&this.tick>=(p.nextMark??0)){p.mark=true;p.nextMark=this.tick+150;}
      }
      else if(m.action===true&&p.cool===0)p.action=true;
    }
  }
  step(canStart=true){
    const online=this.online,coop=this.mode==='vigil';
    if(this.phase==='camp')return;
    if(this.field){
      if(!this.players.size)this.field.end();
      else this.field.send();
      return;
    }
    if(this.phase==='queue'){
      const duel=this.splitTeams;
      const field=this.mode==='squad'||this.mode==='front'||duel;
      const ready=field?this.readyForField:online.length>=(coop?1:2);
      if(!ready){
        relinquish(this);this.tick=0;return;
      }
      this.tick=Math.min(this.tick+1,this.queueTicks);
      if(this.tick<this.queueTicks||!canStart)return;
      if(field){
        if(!admitted(this))return;
        let seat=0;
        for(const p of this.players){p.team=duel&&seat++>=Math.ceil(online.length/2)?1:0;p.controls=null;p.mark=false;p.nextMark=0;reset(p,0);}
        this.field=launch(this);
        return;
      }
      this.tick=0;this.phase='play';this.shades=[];
      [...this.players].sort((a,b)=>Number(!!b.ws)-Number(!!a.ws)).forEach((p,i)=>{
        p.team=coop?0:i%2;reset(p,coop?i:Math.floor(i/2));
        if(coop&&i>=4)p.z=24;
      });
      return;
    }
    if(this.phase!=='play')return;
    this.tick++;
    const [x,z]=this.target,near=[0,0];
    for(const p of online){
      if(this.tick-p.last>12){p.dx=p.dz=0;p.action=false;}
      if(p.cool)p.cool--;
      if(p.stun)p.stun--;
      if(!p.stun&&p.action&&!p.cool){
        p.cool=HZ*2;p.pulse++;
        for(const q of online){
          if(q.team===p.team)continue;
          const d=Math.hypot(q.x-p.x,q.z-p.z);
          if(d<3.5){
            q.vx=(q.x-p.x)/(d||1)*18;q.vz=d?(q.z-p.z)/d*18:q.team?18:-18;
            q.stun=10;
          }
        }
        this.shades=this.shades.filter(s=>Math.hypot(p.x-s.x,p.z-s.z)>3.5);
      }
      p.action=false;
    }
    for(const p of online){
      p.x=clamp(p.x+((p.stun?0:p.dx*5.6)+p.vx)/HZ,-4.6,4.6);
      p.z=clamp(p.z+((p.stun?0:p.dz*5.6)+p.vz)/HZ,8.5,25.5);
      p.vx*=.84;p.vz*=.84;
      if(!p.stun&&Math.hypot(p.x-x,p.z-z)<=2.2)near[p.team]++;
    }
    if(this.mode!=='bellwatch'){
      if(this.tick%60===1)this.shades.push({x:this.tick%120===1?-4.5:4.5,z:this.tick%240<120?9:25});
      for(const s of this.shades){
        const d=Math.hypot(x-s.x,z-s.z)||1;
        s.x+=(x-s.x)/d*.067;s.z+=(z-s.z)/d*.067;
      }
      this.shades=this.shades.filter(s=>{
        if(Math.hypot(x-s.x,z-s.z)>.3)return true;
        for(const q of online)if(Math.hypot(q.x-x,q.z-z)<3)q.stun=HZ;
        if(coop)this.score[1]+=3;
        return false;
      });
    }
    if(this.tick%HZ===0&&near[0]!==near[1]&&(coop||online.some(p=>p.team===0)&&online.some(p=>p.team===1)))
      this.score[near[0]>near[1]?0:1]++;
    if(this.tick>=90*HZ||Math.max(...this.score)>=30){
      this.phase='end';this.shades=[];
    }
  }
  state(){
    if(this.field&&this.phase==='play')return {t:'state',phase:'play',mode:this.mode,tick:this.tick,
      arena:this.op?.arena?this.op.map:undefined,pack:this.field.pack,fx:this.field.fx,world:this.field.world,score:this.score,shades:[],target:[],players:this.field.players};
    // Existing clients display zero as waiting for a slot and queueTicks as
    // loading terrain. Keep the real admission clock independent of the label.
    const tick=this.phase==='queue'&&tickets.has(this)?0:this.tick;
    return {t:'state',phase:this.phase,round:this.phase==='end'?this.round:undefined,arena:this.op?.arena?this.op.map:undefined,mission:this.op?.title,next:this.next?.title,brief:this.next?.brief??this.op?.brief,winner:this.winner,reason:this.reason,queueTicks:this.phase==='queue'?this.queueTicks:undefined,mode:this.mode,tick,target:this.target,
      score:this.score,shades:this.shades,players:this.online.map(p=>[p.id,+p.x.toFixed(2),+p.z.toFixed(2),
        +p.yaw.toFixed(2),p.team,p.cool,p.pulse,p.stun,p.y===null?null:+p.y.toFixed(2),p.emote,...(p.work&&Date.now()-p.poseTime<1000?[p.work]:[])])};
  }
}
