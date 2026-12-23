// Headless transport fixture only. Never imported into the playable game.
import {EventBus} from '../../src/core/Events';

import {catalog,type Trait,type Kind} from '../../src/living/Traits';
export type Point={x:number,z:number};
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const bound=(x:number)=>Math.max(-10,Math.min(10,x));
const cell=(x:number,z:number)=>Math.floor(x/4)+32*Math.floor(z/4);
export function body(kind:Kind,x:number,z:number,id:number){
  return {id,kind,x,z,hx:x,hz:z,y:0,vx:0,vz:0,vy:0,owner:'',mode:'idle',until:0,
    tx:x,tz:z,fire:0,swing:0,trust:0,hidden:kind==='soil',used:false,traits:[...catalog[kind]] as Trait[]};
}
export type Body=ReturnType<typeof body>;
export function captain(x=0,z=5){
  return {x,z,tx:x,tz:z,seq:0,next:0,hand:0,scrap:0,herb:0,berry:0,meal:'',ornament:false,mech:false};
}
export type Player=ReturnType<typeof captain>;
export type Intent={seq:number,action:'walk'|'use'|'throw',id?:number,x?:number,z?:number};
export const yard:[Kind,number,number][]=[
  ['rock',-1,4],['pot',1,4],['bell',0,-1],['sentry',-4,-3],['hare',2,-2],['soil',2,-2],
  ['crate',-5,3],['barrel',-7,2],['machine',-7,-1],['tree',-7,-5],['hive',-5,-6],
  ['lantern',5,-5],['grass',4,-4],['grass',4,-3],['grass',5,-3],['grass',6,-3],
  ['herb',5,2],['berry',7,2],['kettle',6,4],['mill',0,-7],['boulder',-4,6],['plate',-7,6]
];
export class Field {
  events=new EventBus();
  objects:Body[]=[];
  players=new Map<string,Player>();
  disabled=new Set<Kind>();
  rain=false;
  hour=13;
  tick=0;
  active=0;
  burning=0;
  private buckets=new Map<number,Set<Body>>();
  private carry=0;
  private limit:number;
  constructor(mobile=false){
    this.limit=mobile?96:320;
    this.events.on('noise',({x,z,radius,danger})=>{
      this.near({x,z},radius,b=>{
        if(!b.traits.includes('agent'))return;
        const flee=danger||b.traits.includes('wild');
        if(b.mode==='flee'&&!flee)return;
        b.mode=flee?'flee':'investigate';b.until=this.tick+80;
        b.tx=flee?bound(b.x+Math.sign(b.x-x||1)*4):x;
        b.tz=flee?bound(b.z+Math.sign(b.z-z||1)*3):z;
        if(b.kind==='hare')this.reveal(b);
      });
    });
  }
  private reveal(b:Body){
    this.near(b,1.8,q=>{
      if(q.traits.includes('diggable')&&q.hidden){
        q.hidden=false;this.events.emit('notice','A hare exposed loose soil.');
      }
    });
  }
  spawn(kind:Kind,x:number,z:number){
    if(this.objects.length>=this.limit||!Object.hasOwn(catalog,kind)||!Number.isFinite(x+z))return;
    const b=body(kind,bound(x),bound(z),this.objects.length+1);
    this.objects.push(b);this.index(b);return b;
  }
  private index(b:Body){
    const key=cell(b.x,b.z);
    if(!this.buckets.has(key))this.buckets.set(key,new Set());
    this.buckets.get(key)!.add(b);
  }
  private move(b:Body,x:number,z:number){
    const old=cell(b.x,b.z);
    b.x=bound(x);b.z=bound(z);
    if(cell(b.x,b.z)!==old){this.buckets.get(old)?.delete(b);this.index(b);}
  }
  near(p:Point,r:number,visit:(b:Body)=>void){
    for(let i=Math.floor((p.x-r)/4);i<=Math.floor((p.x+r)/4);i++)
      for(let j=Math.floor((p.z-r)/4);j<=Math.floor((p.z+r)/4);j++){
        const set=this.buckets.get(i+32*j);
        if(set)for(const b of set)if(!b.used&&!b.owner&&!this.disabled.has(b.kind)&&dist(p,b)<=r)visit(b);
      }
  }
  noise(p:Point,radius:number,danger=false){
    this.events.emit('noise',{x:p.x,z:p.z,radius,danger});
  }
  ignite(b:Body){
    if(!this.rain&&!b.fire&&b.traits.includes('flammable')&&this.burning<12){
      b.fire=this.tick+90;this.burning++;this.noise(b,4,true);
    }
  }
  private consume(b:Body){
    b.used=true;
    if(b.fire){b.fire=0;this.burning--;}
  }
  private impact(b:Body,p:Point){
    if(b.used)return;
    if(b.traits.includes('noisy'))this.noise(b,b.kind==='bell'?12:7);
    if(b.traits.includes('hanging'))b.swing=1;
    if(b.kind==='hive'){this.noise(b,6,true);this.events.emit('notice','Bees! The sentry is fleeing.');}
    if(b.kind==='lantern'){
      b.mode=b.mode==='lit'||this.rain?'idle':'lit';
      if(b.mode==='lit')this.near(b,1.65,q=>this.ignite(q));
    }
    if(b.traits.includes('breakable')){
      this.consume(b);
      if(b.kind!=='pot')for(let i=0;i<3;i++){
        const q=this.spawn('scrap',b.x,b.z);
        if(q){q.vx=Math.cos(i*2.1)*2;q.vz=Math.sin(i*2.1)*2;q.vy=3;q.y=.5;}
      }
    }else if(b.traits.includes('movable')){
      const k=(b.kind==='boulder'?3:6)/Math.max(.2,dist(b,p));
      b.vx=(b.x-p.x)*k;b.vz=(b.z-p.z)*k;
    }
    this.events.emit('impact',b);
  }
  // Caller supplies the identity from the authenticated seat, never from the packet.
  command(seat:string,c:Intent){
    const p=this.players.get(seat);
    if(!p||!c||!Number.isSafeInteger(c.seq)||c.seq<=p.seq||p.next>this.tick)return false;
    p.seq=c.seq;
    if(c.action==='walk'||c.action==='throw'){
      const x=c.x!,z=c.z!;
      if(!Number.isFinite(x)||!Number.isFinite(z)||Math.max(Math.abs(x),Math.abs(z))>10)return false;
      if(c.action==='walk'){p.tx=x;p.tz=z;return true;}
      const b=this.objects[p.hand-1];
      if(!b||b.owner!==seat||dist(p,{x,z})>9||this.disabled.has(b.kind))return false;
      b.owner='';p.hand=0;this.move(b,p.x,p.z);
      b.y=1.2;b.vy=3.85;b.vx=x-p.x;b.vz=z-p.z;b.mode='air';p.next=this.tick+4;
      return true;
    }
    if(c.action!=='use'||!Number.isSafeInteger(c.id))return false;
    const b=this.objects[c.id!-1];
    if(!b||b.used||b.owner||b.hidden||b.y>0||this.disabled.has(b.kind)||dist(p,b)>2.35||p.hand)return false;
    const has=(t:Trait)=>b.traits.includes(t);
    if(has('throwable')){b.owner=seat;p.hand=b.id;b.vx=b.vz=0;}
    else if(has('diggable')){this.consume(b);p.ornament=true;this.events.emit('notice','Recovered a brass hare for the cockpit.');}
    else if(has('repairable')){
      if(p.scrap<2||b.mode==='fixed')return false;
      p.scrap-=2;b.mode='fixed';p.mech=true;
    }else if(b.kind==='scrap'){p.scrap++;this.consume(b);}
    else if(b.kind==='hare'){
      if(!p.berry)return false;
      p.berry--;b.trust++;b.mode='eat';b.until=this.tick+40;b.tx=b.x;b.tz=b.z;
      this.reveal(b);
    }else if(b.kind==='kettle'){
      if(!p.herb&&!p.berry)return false;
      p.meal=p.herb&&p.berry?'Fleetfoot stew':p.herb?'Sorrel tea':'Berry broth';
      if(p.herb)p.herb--;if(p.berry)p.berry--;
      this.events.emit('notice',p.meal);
    }else if(has('harvestable')){
      if(b.kind==='tree'){
        this.noise(b,8);b.mode='fall';b.until=this.tick+24;
        b.traits=b.traits.filter(t=>t!=='harvestable');
      }else{
        if(b.kind==='berry')p.berry++;else p.herb++;
        this.consume(b);
      }
    }else if(b.kind==='mill')b.mode=b.mode==='spin'?'idle':'spin';
    else if(has('movable')||has('breakable')||has('hanging'))this.impact(b,p);
    else return false;
    p.next=this.tick+4;return true;
  }
  private brain(b:Body,p:Player){
    if(this.rain){b.mode='shelter';b.tx=0;b.tz=-7;b.until=this.tick+5;}
    else if(b.until<=this.tick){
      const phase=Math.floor(this.tick/120)%4;
      b.mode=this.hour<6||this.hour>=21?'sleep':b.trust?'follow':phase===1?'gather':phase===2?'eat':'patrol';
      b.tx=b.mode==='follow'?p.x:b.hx+(b.mode==='patrol'?(phase?1:-1):0);
      b.tz=b.mode==='follow'?p.z:b.hz;
      if(b.mode==='gather')this.near(b,5,q=>{if(q.traits.includes('edible')){b.tx=q.x;b.tz=q.z;}});
    }
    const d=dist(b,{x:b.tx,z:b.tz});
    const k=Math.min(1,(b.mode==='flee'?.92:.38)/Math.max(.01,d));
    if(d>(b.mode==='follow'?1:.08))this.move(b,b.x+(b.tx-b.x)*k,b.z+(b.tz-b.z)*k);
  }
  advance(seconds:number){
    this.carry+=Math.min(.25,seconds);
    while(this.carry>=.049999){this.carry-=.05;this.step();}
  }
  step(){
    this.tick++;this.active=0;
    for(const p of this.players.values()){
      const d=Math.hypot(p.tx-p.x,p.tz-p.z);
      if(d>.01){
        const k=Math.min(1,(p.mech?.32:p.meal==='Fleetfoot stew'?.27:.2)/d);
        p.x+=(p.tx-p.x)*k;p.z+=(p.tz-p.z)*k;
        if(this.tick%3===0)this.events.emit('track',{x:p.x,z:p.z,mech:p.mech});
        this.near(p,p.mech?2:1,b=>{if(b.traits.includes('vegetation'))b.swing=1;});
      }
    }
    for(const b of this.objects){
      if(b.used||b.owner)continue;
      if(this.disabled.has(b.kind)){
        if(b.fire){this.burning--;b.fire=0;}
        continue;
      }
      if(this.rain&&b.mode==='lit')b.mode='idle';
      if(b.fire){
        if(this.rain){this.burning--;b.fire=0;}
        else if(this.tick>=b.fire){this.consume(b);continue;}
        else if(b.fire-this.tick===66)this.near(b,1.45,q=>this.ignite(q));
      }
      if(b.mode==='fall'&&this.tick>=b.until){
        this.consume(b);this.spawn('log',b.x,b.z+1.3);
        this.near({x:b.x,z:b.z+2},1,q=>{if(q.traits.includes('breakable'))this.impact(q,b);});
      }
      if(b.swing>0)b.swing=Math.max(0,b.swing-.025);
      if(b.traits.includes('agent')&&this.tick%4===0){
        let closest:Player|undefined,range=18;
        for(const p of this.players.values())if(dist(p,b)<range){closest=p;range=dist(p,b);}
        if(closest)this.brain(b,closest);
      }
      if(!b.vx&&!b.vz&&!b.y&&!b.vy)continue;
      this.active++;
      this.move(b,b.x+b.vx*.05,b.z+b.vz*.05);
      if(b.y>0||b.vy){
        b.vy-=.49;b.y=Math.max(0,b.y+b.vy*.05);
        if(!b.y){
          b.vy=0;
          if(b.mode==='air'){
            b.mode='idle';b.vx=b.vz=0;
            this.near(b,1,q=>{if(q!==b&&!q.hidden&&q.y===0&&(q.traits.includes('hanging')||q.traits.includes('breakable')||q.traits.includes('movable')))this.impact(q,b);});
            this.impact(b,b);
          }
        }
      }else {
        b.vx*=.90;b.vz*=.90;
        if(Math.hypot(b.vx,b.vz)<.08)b.vx=b.vz=0;
        if(b.kind==='boulder')this.near(b,.72,q=>{
          if(q.kind==='plate'&&q.mode!=='open'){
            const cache=this.spawn('soil',q.x+1,q.z);
            if(!cache)return;
            q.mode='open';cache.hidden=false;
            this.events.emit('notice','The stone plate opened a cache.');
          }
        });
      }
    }
  }
  save(){
    return structuredClone({mobile:this.limit===96,objects:this.objects,players:[...this.players],tick:this.tick,rain:this.rain,hour:this.hour,disabled:[...this.disabled]});
  }
  static restore(s:ReturnType<Field['save']>){
    const f=new Field(s.mobile);
    f.objects=structuredClone(s.objects);f.players=new Map(structuredClone(s.players));
    f.tick=s.tick;f.hour=s.hour;f.rain=s.rain;f.disabled=new Set(s.disabled);
    for(const b of f.objects){f.index(b);if(b.fire)f.burning++;}
    return f;
  }
}
