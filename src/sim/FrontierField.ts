import { Vector3 } from 'three/webgpu';
import { GOODS, type Good } from '../core/FrontierGoods';
import { HQ, MAP_HALF, MAP, WATER_Y } from '../world/Layout';
import type { Match } from './Match';
import type { EXITS, FrontierOrder } from './FrontierRules';

export interface FrontierExit {
  id:number; pos:Vector3; team:number; kind:keyof typeof EXITS; radius:number;
  active:boolean; progress:number; contested:boolean;
}
export interface FrontierSite {
  id:number; pos:Vector3; kind:'deposit'|'nest'|'ruin'|'salvage'|'drop'|'beast';
  good:Good; count:number; color:number;
  /** Empty seams can be replenished. Dropped items are always finite. */
  yield:number; refresh:number; until:number;
}
const seams:Good[]=['timber','iron','parts','herbs','ore','supplies','crystal','amber','pearl','silk','crystal','relic'];
export const distance2=(a:Vector3,b:Vector3)=>(a.x-b.x)**2+(a.z-b.z)**2;

export class FrontierField {
  readonly sites:FrontierSite[]=[];
  readonly exits:FrontierExit[]=[];
  private serial=0;
  constructor(readonly m:Match,readonly order:FrontierOrder,protected rand:()=>number) {
    // Put both starter caches on the departure lane. The rest of the seam
    // pairs have equal yields but independent approaches and sightlines.
    for(const [team,h] of HQ.entries()) {
      const side=h.x<0?-1:1;
      const pad=(kind:FrontierExit['kind'],x:number,z:number,radius:number)=>{
        this.exits.push({id:this.exits.length,team,kind,pos:this.place(x,z,4),radius,
          progress:0,active:kind==='hq'||kind==='airship',contested:false});
      };
      pad('hq',h.x-side*27,h.z+side*25,11);
      const fort=MAP.objectives[team?MAP.objectives.length-1:0];
      if(order.mode==='hold')pad('airship',fort.x,fort.z-12,14);
      else if(order.mode==='leviathan')pad('airship',side*104,196,13);
      else pad('airship',h.x*.52,h.z*.55-side*54,10);
      pad('convoy',h.x*.34,h.z*.3+side*78,12);
      pad('lift',h.x*.19,h.z*.2-side*20,14);
      this.seam('crystal',h.x-side*43,h.z*.85,4);
      this.seam('supplies',h.x-side*56,h.z+side*30,4);
      this.seam('silk',h.x*.64,h.z*.7+side*36,3);
      this.seam('resin',h.x*.29,h.z*.45-side*76,4);
    }
    const ruins=MAP.props.filter(p=>p.k==='ruin');
    const count=order.teamSize>=32?19:14;
    const offset=Math.floor(rand()*seams.length);
    for(let j=0;j<count;j++){
      const key=seams[(j+offset)%seams.length];
      const x=MAP_HALF*(.08+rand()*.6),z=MAP_HALF*(rand()-.5)*1.06;
      const units=key==='relic'?1:3+Math.floor(rand()*3);
      for(let team=0;team<2;team++){
        const side=team?1:-1;
        const p=key==='relic'?ruins.filter(p=>Math.sign(p.x)===side):[];
        const ruin=p[Math.floor(rand()*p.length)];
        this.seam(key,ruin?.x??side*x,ruin?.z??side*z+rand()*18-9,units);
      }
    }
    this.missionSites();
  }

  private missionSites(){
    const mode=this.order.mode;
    if(mode==='leviathan'||this.order.map==='coast'||this.order.map==='dreadmarsh'){
      for(const x of [-72,-35,-12,12,35,72])this.seam('pearl',x,213,5);
    }
    if(this.order.map==='hollowlands'){
      // The high and low routes both offer a relic. The shorter route
      // between the pools puts the carrier within reach of two dens.
      this.seam('relic',-45,-159,2);
      this.seam('relic',30,172,2);
      for(const side of [-1,1])this.seam('silk',side*24,88,4);
    }
    if(mode==='siege')for(const o of MAP.objectives)this.seam('relic',o.x,o.z,2);
    if(mode==='salvage')for(const o of MAP.props)if(o.k==='wreck')this.seam('parts',o.x,o.z,6);
    if(mode==='lost'){
      const camp=MAP.objectives[Math.floor(this.rand()*MAP.objectives.length)];
      for(let i=0;i<7;i++)this.seam(i%2?'herbs':'supplies',camp.x+32*Math.sin(i),camp.z+32*Math.cos(i),6);
    }
    for(const sign of [-1,1]){
      if(mode==='relic'||mode==='royal')this.seam('relic',sign*(40+this.rand()*70),-130,1);
      if(mode==='hold')this.seam('timber',sign*185,36,8);
      for(let i=0;i<4;i++){
        const x=sign*(42+this.rand()*84),z=95-i*65;
        if(mode==='infestation')this.seam(i%2?'resin':'silk',x,z,3);
        if(mode==='crystal')this.seam(i%2?'crystal':'amber',x,z,8);
        if(mode==='salvage')this.seam(i%2?'parts':'ore',x,z,7);
      }
    }
  }

  /** Follow a spiral out to open, navigable ground. Search wider for a full
   * landing zone than a satchel, and never force a pickup into deep water. */
  protected place(x:number,z:number,size:number) {
    const {terrain,col,nav}=this.m;
    const step=size<1?1:2.8;
    for(let i=0;i<840;i++){
      // Wrecks can be well offshore. After the dense local search, spread
      // samples out to reach the nearest beach or dry bank.
      const a=i*2.39996,d=i<480?step*Math.sqrt(i):step*22+(i-480)*.36;
      const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;
      if(Math.max(Math.abs(u),Math.abs(v))>MAP_HALF-12||nav.isBlocked(u,v))continue;
      const y=terrain.heightAt(u,v);
      if(y<WATER_Y+.3||col.resolveCircle({x:u,z:v},i<105?size:.8,y,3,.3))continue;
      const pos=new Vector3(u,y,v);
      if(size>=1 && (this.exits.some(e=>distance2(pos,e.pos)<(e.radius+8)**2)||
          this.sites.some(q=>distance2(pos,q.pos)<12**2)))continue;
      return pos;
    }
    const [u,v]=nav.nearestFree(x,z);
    return new Vector3(u,terrain.heightAt(u,v),v);
  }

  protected seam(key:Good,x:number,z:number,count:number) {
    const kind=key==='silk'||key==='resin'?'nest':key==='relic'||key==='pearl'?'ruin':
      key==='parts'||key==='supplies'?'salvage':'deposit';
    return this.addSite(kind,key,this.place(x,z,1.4),count);
  }
  private addSite(kind:FrontierSite['kind'],good:Good,pos:Vector3,count:number,until=Infinity) {
    const site={id:++this.serial,kind,good,pos,count,color:GOODS[good].color,yield:count,refresh:Infinity,until};
    this.sites.push(site);
    return site;
  }
  protected dropAt(pos:Vector3,good:Good,count:number,beast=false){
    if(count<=0)return;
    const kind=beast?'beast':'drop';
    const pile=this.sites.find(q=>q.kind===kind&&q.good===good&&q.count&&distance2(q.pos,pos)<25);
    const until=this.m.time+(good==='heart'||good==='relic'?360:beast?90:150);
    if(pile){pile.count+=count;pile.until=until;return;}
    this.addSite(kind,good,this.place(pos.x,pos.z,.65),count,until);
  }

  protected refreshField(phase:number){
    const t=this.m.time;
    for(const e of this.exits){
      // A scheduled closure never cancels a delivery already in progress.
      e.active=e.kind==='hq'||phase===4||e.progress>0||
        (e.kind==='airship'&&(this.order.mode==='hold'||this.order.mode==='leviathan'))||
        (e.kind==='airship'?phase<=1:e.kind==='convoy'?phase===1||phase===2:phase>=2);
    }
    for(let i=this.sites.length-1;i>=0;i--){
      const q=this.sites[i];
      if(Number.isFinite(q.until)){
        if(!q.count||q.until<=t){q.count=0;this.sites.splice(i,1);}
      }else if(!q.count){
        if(this.order.mode==='infestation'&&q.kind==='nest')continue;
        if(q.refresh===Infinity)q.refresh=t+((q.good==='relic'?165:70)+this.order.difficulty*7);
        if(q.refresh<=t && phase<4){q.count=q.yield;q.refresh=Infinity;}
      }
    }
  }

  exitFor(team:number,pos:Vector3){
    let best=this.exits[team*4],d=Infinity;
    for(const e of this.exits)if(e.active&&e.team===team){
      const score=distance2(pos,e.pos);
      if(score<d){d=score;best=e;}
    }
    return best;
  }
  atExit(team:number,pos:Vector3){
    const e=this.exitFor(team,pos);
    return distance2(e.pos,pos)<=e.radius**2 && Math.abs(e.pos.y-pos.y)<5 ? e:null;
  }
}
