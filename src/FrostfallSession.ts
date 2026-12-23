import type { Game } from './Game';
import type { Match } from './sim/Match';
import type { Soldier } from './sim/Soldier';
import type { WildBeast, WildCue } from './sim/WildDirector';
import { WildView } from './render/WildView';
import { FrostfallView } from './render/FrostfallView';
import { frostSites, frostExits } from './world/Frostfall';
import { FROST_CAPACITY, type Frostfall, type FrostItem, type FrostPos } from './core/Frostfall';
import { districtName, flatDistance, frostCourier, FrostEscape, frostTarget, frostWeather, levelName, points, underCover, viaRamp } from './sim/FrostRoute';
import { keyName } from './core/Bindings';
import { FrostExploration } from './FrostExploration';
import {watchTime,afterDark} from './sim/FrostTime';
import {NIGHT_PAY} from './core/Frostfall';
import {letters} from './core/FrostPost';
import { insulation,loadKg,mass,comfortable } from './core/FrostLife';

export const packValue=(bag:FrostItem[])=>bag.reduce((n,i)=>n+i.value,0);
const hit=(p:FrostPos,q:FrostPos)=>Math.abs(p.y-q.y)<1.5&&flatDistance(p,q)<3.4;

export class FrostfallSession {
  private view:FrostfallView;
  private beasts:WildView;
  readonly city:FrostExploration;
  private readonly hud=document.createElement('div');
  private readonly arrow=document.createElement('i');
  private readonly label=document.createElement('b');
  private readonly status=document.createElement('span');
  private readonly chase=document.createElement('div');
  private readonly phase=document.createElement('strong');
  private readonly warning=document.createElement('small');
  private readonly countdown=document.createElement('div');
  private phaseKey='';
  private watchSeen=-1;
  private watchMarks=0;
  private atNight?:boolean;
  private inEarshot=false;
  private afraid=false;
  private lagging=false;
  private readonly speech=document.createElement('aside');
  private readonly speaker=document.createElement('strong');
  private readonly line=document.createElement('div');
  private speechUntil=0;
  private readonly prior;
  private readonly base;
  private distance=0;
  private nextSave=15;
  private nextTheft=25;
  private displayedAt=-1;
  private weather='';
  private district='';
  private preview?:FrostItem;
  private readonly pagehide=()=>this.save();
  private readonly escape=new FrostEscape();
  private delivered=false;
  exposure=0;
  waypoint='';
  error='';
  constructor(private g:Game,private m:Match,readonly ledger:Frostfall){
    this.base=ledger.run!.checkpoint;
    this.waypoint=this.base?.waypoint??'';
    const elapsed=this.base?.time??0;
    this.nextTheft=elapsed<25?25-elapsed:20-(elapsed-25)%20;
    this.exposure=this.base?.exposure??0;
    this.prior=m.player.pos.clone();
    this.view=new FrostfallView(g.gr.scene,g,m);
    this.city=new FrostExploration(this,g,m,this.view);
    this.beasts=new WildView(g,m);
    this.hud.id='ffHud';
    this.hud.append(this.arrow,this.label,this.status);
    this.chase.id='ffChase';this.chase.hidden=true;
    this.chase.append(this.phase,this.warning,this.countdown);
    document.getElementById('hud')!.appendChild(this.chase);
    this.watchMarks=m.frostfall!.night.survived.length;
    this.speech.id='ffWhisper';this.speech.hidden=true;
    this.speech.append(this.speaker,this.line);
    document.getElementById('hud')!.appendChild(this.hud);
    document.getElementById('hud')!.appendChild(this.speech);
    g.pc!.frostUse=pressed=>this.interact(pressed);
    window.addEventListener('pagehide',this.pagehide);
    m.ev.on('matchEnd',()=>this.finish());
    m.ev.on('frostHarvest',({id})=>{
      if(!m.over&&m.player.state==='alive')this.feedback(this.ledger.harvest(id));
    });
    m.ev.on('nightLunge',(s:Soldier)=>{
      g.audio.zombieCall(s.zombie,s.pos);
      if(s.ai?.target===m.player)g.access.caption('claws',s.name+' lunges',s.pos.x,s.pos.z);
    });
    m.ev.on('frostCue',({cue,beast:b}:{cue:WildCue;beast:WildBeast})=>{
      const p=b.pos;
      if(p.distanceTo(m.player.pos)>130)return;
      if(cue==='strike'||cue==='break')g.audio.play('thud','sfx',.8,.7,p.x,p.y,p.z,14,95);
      else if(b.id==='frostfang')g.audio.beast(b.id,p,cue==='fall');
      else g.audio.chitter(p,cue==='swarm',b.heavy,cue==='fall');
      if(cue!=='strike')g.access.caption('wildCall',b.name+(cue==='fall'?' fell':' calls'),p.x,p.z);
    });
  }
  speak(who:string,text:string){
    this.speechUntil=this.m.time+Math.max(6,Math.min(13,text.length/18));
    this.speaker.textContent=who;
    this.line.textContent=text;
    this.speech.setAttribute('aria-live','polite');
    this.speech.hidden=false;
  }
  get stats(){
    return {time:(this.base?.time??0)+this.m.time,distance:(this.base?.distance??0)+this.distance,
      kills:(this.base?.kills??0)+this.m.player.kills};
  }
  get climate(){
    return this.city.director.climate(frostWeather(this.g.settings.data.dynWeather?this.stats.time:60,this.ledger.state.runs));
  }
  get grounded(){return this.climate.name==='Whiteout'||!!this.city.director.closed(1);}
  get sheltered(){return underCover(this.m.player.pos);}
  get position(){return this.m.player.pos;}
  get escort(){return this.m.frostfall!.escort;}
  get passenger(){
    const e=this.escort;
    if(e?.following)return {...e.pos,id:'passenger',name:e.rescue.person};
  }
  light(){this.g.ui.note(this.city.act({kind:'lamp'}).message);}
  get contact(){
    const m=this.m,p=m.player;
    if(m.over||p.state!=='alive'||this.escape.index>=0)return;
    const c=this.city.flight.contact(p.pos);
    return c&&m.reachableSupply(p,c.x,c.y,c.z,2.5)<Infinity?c:undefined;
  }
  exchange(id:string,action:'collect'|'deliver'){
    if(this.contact?.id!==id)return {ok:false,message:'Speak to this resident in person.'};
    const result=this.ledger.post(id,action);
    if(result.ok){
      if(action==='collect')this.waypoint=letters[id].to;
      else if(this.waypoint===id)this.waypoint='';
      this.g.audio.pack();
      this.save();
    }
    return result;
  }
  get target(){
    const options=points(this.ledger.state);
    const passenger=this.passenger;
    if(passenger&&(this.waypoint==='passenger'||this.lagging&&!this.waypoint))return passenger;
    const extra=this.waypoint&&this.city.tracks.find(q=>q.id===this.waypoint);
    if(extra)return extra;
    return frostTarget(options.filter(q=>!q.id.startsWith('exit')||!this.city.director.closed(Number(q.id.slice(4)))),
      this.m.player.pos,this.waypoint,this.ledger.target(),this.grounded);
  }
  arrive(){
    const p=this.m.player;
    if(this.base)p.hp=Math.min(100,this.base.hp);
    this.prior.copy(p.pos);
    this.weather=this.climate.name;
    this.g.shiftWeather(this.climate.sky);
    this.district=districtName(p.pos);
    this.g.ui.toast(this.base?'Expedition resumed':this.ledger.run!.entry,this.ledger.objective(),'f',3);
  }
  private feedback(result:{ok:boolean;message:string}){
    if(result.ok){
      this.g.audio.pack();
      this.save();
    }
    this.g.ui.note(result.message);
    this.displayedAt=-1;
  }
  private interact(pressed:boolean){
    const {ledger:l,m,g}=this,p=m.player.pos,run=l.run;
    if(m.over||!run||this.escape.index>=0||m.player.state!=='alive')return '';
    const near=(q:FrostPos)=>hit(p,q)&&m.reachableSupply(m.player,q.x,q.y,q.z,3.4)<Infinity;
    const death=l.state.death;
    const i=this.escape.nearby(p);
    const escort=this.escort;
    if(escort?.canJoin){
      const q=escort.rescue;
      if(pressed){
        const result=l.recruit(q.id,p);
        if(result.ok&&escort.join()){
          this.waypoint='';
          this.speak(q.person+' · '+q.role,q.detail);
          g.audio.frontierCall('signal');
          this.save();
        }else g.ui.note(result.message);
      }
      return '[E] Escort '+q.person+' to the New Lands';
    }
    if(death&&near(death)&&(run.bag.length<FROST_CAPACITY||i<0)){
      if(pressed){
        this.feedback(l.recover());
        if(!l.state.death&&this.waypoint==='death')this.waypoint='';
      }
      return '[E] Recover lost pack · '+death.items.length+' left';
    }
    if(near(frostCourier)){
      if(run.secured.length)return 'Courier dispatched · '+run.secured[0].name;
      if(!run.bag.length)return 'Yard courier · Bring back one find to secure it';
      const best=run.bag.reduce((a,b)=>a.value>=b.value?a:b);
      if(pressed)this.feedback(l.deposit());
      return '[E] Secure '+best.name+' · One delivery per trip';
    }
    if(i>=0){
      const exit=frostExits[i];
      const closed=this.city.director.closed(i);
      if(closed)return closed;
      if(i===1&&this.grounded)return 'Whiteout · Airlift grounded';
      if(escort&&!escort.following){
        if(pressed)this.waypoint='';
        return '[E] Locate '+escort.rescue.person+' before leaving';
      }
      if(escort&&!escort.inside(exit,exit.route.radius+2))
        return 'Wait for '+escort.rescue.person+' · '+Math.ceil(escort.distance)+' m away';
      if(pressed&&this.escape.call(p,this.grounded)){
        if(i!==2){
          m.frostfall!.alert(exit.x,exit.z);
          g.audio.frontierCall('signal');
        }else g.audio.play('clack','sfx',.75,.8);
        g.ui.toast(exit.name,i===2?'Stay inside the ring':'Hold the ring · Hostiles alerted','f',2);
      }
      return '[E] '+['Call convoy','Call airlift','Leave quietly','Ring Last Bell'][i]+
        (escort?' with '+escort.rescue.person:'')+' · Hold '+exit.route.delay+'s';
    }
    const site=frostSites.find(s=>!run.opened.includes(s.id)&&near(s));
    const event=this.city.director.active;
    if(!event||!near(event)&&!(event.alternative&&near(event.alternative))){
      const prompt=this.city.indoorPrompt(pressed,site?flatDistance(p,site):Infinity);
      if(prompt)return prompt;
    }
    if(!site){
      const c=this.contact;
      if(!c)return this.city.use(pressed,near);
      const sender=l.state.post?.carrying;
      const delivering=sender&&letters[sender].to===c.id;
      // Timed calls and fixtures retain priority at a shared threshold.
      // Step up to the resident to speak, or explicitly track them.
      const event=this.city.director.active;
      if(event&&near(event)||(!delivering&&this.waypoint!==c.id&&flatDistance(p,c)>1.2)){
        const prompt=this.city.use(pressed,near);
        if(prompt)return prompt;
      }
      if(pressed)queueMicrotask(()=>{
        if(g.state!=='playing'||g.frost!==this||this.contact?.id!==c.id)return;
        this.city.request='people';
        g.audio.murmurs(c.x,c.y+1,c.z);
        g.pause();
        g.ui.openModal('frostChart');
      });
      return '[E] '+(delivering?'Deliver letter to ':'Talk to ')+c.name+' · '+c.role;
    }
    if(this.preview?.id!==run.id+'-'+site.id)this.preview=l.preview(site.id);
    if(!this.preview)return '';
    const item=this.preview;
    if(pressed){
      const result=l.loot(site.id);
      if(result.ok){
        if(this.waypoint===site.id)this.waypoint='';
        if(item.note)g.ui.toast(site.name,item.note,'f',5);
        g.actionEffects.reward(site.x,site.y,site.z,item.rarity>=3?0xfdb45c:0x87eafa,1.1,g.settings.data.reducedMotion);
      }
      this.feedback(result);
    }
    return '[E] Search · '+item.name+' · '+item.value+' · '+mass(item)+' kg';
  }
  step(dt:number){
    const {m,g,ledger:l,escape:e}=this,p=m.player;
    if(m.over||!l.run)return;
    this.city.update(dt);
    this.distance+=p.pos.distanceTo(this.prior);
    this.prior.copy(p.pos);
    // The district boundary is an ordinary street. Debounce short steps
    // across its centre line without unloading either side of the crossing.
    if(Math.abs(p.pos.z+100)>3&&Math.abs(p.pos.x+184)>2&&this.district!==districtName(p.pos)){
      this.district=districtName(p.pos);
      g.ui.toast(this.district,p.pos.x< -184?'Watch the rooftops · The garage ramp lies south':p.pos.z< -100?'Rival crews ahead · Shelter at Bellflower House':'Lantern Yard lies to the south','f',3);
    }
    const climate=this.climate;
    if(this.weather!==climate.name){
      this.weather=climate.name;
      g.shiftWeather(climate.sky);
      if(this.grounded||climate.name==='Storm warning'){
        g.audio.frontierCall('signal');
        g.ui.toast(this.weather,this.grounded?'Airfield closed · Find shelter indoors':'Whiteout in 20s · Use the convoy or the tracks','e');
      }else g.ui.note(this.weather+' · See the map for open routes');
    }
    const safe=m.frostfall!.safe(p.pos);
    const ambient=climate.cold+g.gr.look.night.value*.35;
    const cold=safe?-10:this.sheltered?-4:ambient>0?ambient*insulation(this.city.town,(l.run.field?.meal??0)>this.stats.time):ambient;
    // Hollow hearing stays constant, but their night vision improves after dark.
    const night=Number.isFinite(g.gr.hour)?afterDark(g.gr.hour):g.gr.look.night.value>.55;
    m.battle.time=night?'night':'morning';
    m.frostfall!.night.enabled=night;
    this.watch(night);
    if(this.escort)this.checkEscort();
    const wasCold=this.exposure>=75;
    this.exposure=Math.max(0,Math.min(100,this.exposure+dt*cold));
    if(this.exposure>=75){
      if(!wasCold)g.ui.note('Freezing · Warm up inside a building');
      p.stamina=Math.min(p.stamina,.48);
      if(this.exposure>=100&&p.hp>25)p.hp=Math.max(25,p.hp-2*dt);
    }
    const remaining=Math.ceil(e.remaining);
    const passenger=this.escort,exit=frostExits[e.index];
    const separated=exit&&passenger&&!passenger.inside(exit,exit.route.radius+2);
    const outcome=e.step(p.pos,dt,p.state==='alive'&&!separated);
    if(outcome==='extracted')m.frostfall!.extract();
    else if(outcome==='cancelled')g.ui.note(separated?'Wait for '+passenger!.rescue.person+' in the ring':'Extraction cancelled · Stay inside the ring');
    else if(e.index>=0&&remaining<=4&&Math.ceil(e.remaining)<remaining)g.audio.frontierCall('tick');
    if(m.time>=this.nextTheft){
      const d=l.state.death;
      if(d&&m.frostfall!.scavenger(d)&&l.scavenge().ok)g.ui.note('An Ashborn patrol raided your lost pack');
      this.nextTheft=m.time+20;
    }
    if(m.time>=this.nextSave)this.save();
  }
  private checkEscort(){
    const e=this.escort!,q=e.rescue;
    if(!e.following){
      if(!this.inEarshot&&e.distance<18&&Math.abs(this.position.y-e.pos.y)<2){
        this.inEarshot=true;
        this.g.audio.play('clack','amb',.83,.81,e.pos.x,e.pos.y+1,e.pos.z,16,32);
        this.g.access.caption('wildCall','A knock from inside '+q.building,e.pos.x,e.pos.z);
        this.speak(q.building+' · Ground floor',q.clue);
      }
      return;
    }
    if(e.phase==='frightened'&&!this.afraid){
      this.g.ui.note(q.person+' ducked for cover · Slow down');
    }
    this.afraid=e.phase==='frightened';
    if(e.distance>12&&!this.lagging){
      this.lagging=true;
      this.g.ui.note('Hold up · '+q.person+' is falling behind');
    }else if(e.distance<4){
      this.lagging=false;
      if(this.waypoint==='passenger')this.waypoint='';
    }
  }
  private watch(night:boolean){
    const {m,g}=this,hunt=m.frostfall!.night,a=hunt.active;
    if(this.atNight!==night){
      if(this.atNight!==undefined){
        g.ui.toast(night?'Nightfall':'First light',night?'Patrols on the move · Watch the streets':'The night patrols are breaking up','f',4);
        g.audio.play('bronze','amb',.5,night?.53:.92);
      }
      this.atNight=night;
    }
    const key=a?a.district+a.stage:'';
    if(this.phaseKey!==key){
      this.phaseKey=key;
      if(a?.stage==='warning'){
        // The warning comes from the approaching group. Keep the prompt
        // available for players with audio off or captions disabled.
        if(a.district==='hollow'){
          g.audio.whistle();
          g.audio.play('hinge','amb',.43,1.42,a.x,a.y+1,a.z,42,128,.48);
        }else if(a.district==='mile')g.audio.radio(1.25);
        else g.audio.play('glass','amb',.78,.66,a.x,a.y+1,a.z,37,132);
        g.access.caption('wildCall',a.warning,a.x,a.z);
      }else if(a?.stage==='pursuit'){
        g.audio.play('bronze','sfx',.55,.46);
      }else if(a?.stage==='search')g.audio.play('clack','amb',.4,.52,a.x,a.y+1,a.z,15,84);
    }
    const last=hunt.last;
    if(last&&last.at>this.watchSeen){
      this.watchSeen=last.at;
      const earned=hunt.survived.length>this.watchMarks;
      this.watchMarks=hunt.survived.length;
      if(earned){
        g.audio.frontierCall('signal');
        g.ui.toast('Pursuit escaped','+'+NIGHT_PAY+' cr · Extract to collect '+this.watchMarks*NIGHT_PAY+' credits','f',4);
        this.save();
      }else if(last.reason==='evaded')g.ui.note('Ambush avoided · The street is quiet');
      else if(last.reason==='shelter')g.ui.note('Protected · The patrol broke off');
      else if(last.reason==='survived')g.ui.note('Lost the patrol · District already counted');
    }
  }
  private drawWatch(){
    const a=this.m.frostfall!.night.active;
    this.chase.hidden=!a;
    if(!a)return;
    const p=this.position,dir=Math.atan2(a.x-p.x,p.z-a.z)+(this.g.pc?.yaw??0);
    const relative=['Ahead','Ahead right','Right','Behind right','Behind','Behind left','Left','Ahead left'][(Math.round(dir*4/Math.PI)%8+8)%8];
    const secs=Math.max(0,a.until-this.m.time),warning=a.stage==='warning';
    this.chase.dataset.stage=a.stage;
    this.phase.textContent=(warning?'Ambush':a.stage==='search'?'Searching':'Pursuit')+' · '+a.name+' · '+relative;
    this.warning.textContent=warning?a.warning+' · '+Math.ceil(secs)+'s':a.stage==='search'?'Stay out of sight · '+Math.ceil(secs)+'s':'Break contact or reach a shelter';
    const duration=warning?(a.district==='outer'?4:5):a.stage==='search'?8:21;
    this.countdown.style.transform='scaleX('+Math.min(1,secs/duration)+')';
  }
  save(){
    const {m,ledger}=this,p=m.player;
    if(m.over||p.state!=='alive'||!ledger.run||!p.spawnCount)return;
    const result=ledger.checkpoint(p.pos,this.stats,p.hp,this.exposure,m.frostfall!.snapshot(),this.waypoint||undefined,this.city.progress);
    if(result.ok)this.city.events.length=0;
    this.error=result.ok?'':result.message;
    if(this.error)this.g.ui.note('Checkpoint failed · '+this.error);
    this.nextSave=m.time+15;
  }
  finish(){
    if(!this.m.over||this.delivered)return;
    const {m,ledger}=this,p=m.player.pos;
    const y=Math.max(m.terrain.heightAt(p.x,p.z),m.col.groundTop(p.x,p.z,p.y));
    const escort=this.escort;
    const rescue=escort?.following?{...escort.pos,id:escort.rescue.id}:undefined;
    const result=ledger.finish(m.winner===m.player.team?'extracted':'dead',{x:p.x,y,z:p.z},this.stats,{...this.city.progress,rescue});
    this.delivered=result.ok;
    this.error=result.ok?'':result.message;
  }
  draw(dt:number){
    const {m,g,ledger:l,escape:e}=this,p=m.player.pos,r=l.run;
    this.beasts.update(dt);
    if(m.over||!r){this.chase.hidden=this.speech.hidden=this.hud.hidden=true;return;}
    if(!this.speech.hidden&&m.time>=this.speechUntil)this.speech.hidden=true;
    this.city.draw();
    if(m.time-this.displayedAt<.032)return;
    this.displayedAt=m.time;
    this.drawWatch();
    const target=this.target;
    this.view.draw(l.state,e,m.time,!g.settings.data.reducedMotion,this.grounded,target);
    const ramp=viaRamp(p,target);
    const guide=ramp??target;
    const bearing=Math.atan2(guide.x-p.x,p.z-guide.z)+(g.pc?.yaw??0);
    this.arrow.style.transform='rotate('+bearing+'rad)';
    const safe=m.frostfall!.shelter(p);
    const crack=this.city.breach.warning;
    const danger=crack&&!safe&&this.city.breach.inside(p);
    this.hud.classList.toggle('warning',!!danger||this.exposure>=75||this.grounded);
    this.hud.classList.toggle('protected',!!safe);
    const escort=this.escort;
    this.label.textContent=e.index>=0?frostExits[e.index].name+' · '+(escort?'Stay together':'Stay inside')+' · '+Math.ceil(e.remaining)+'s':
      target.id==='passenger'?'Regroup with '+target.name+' · '+Math.ceil(escort!.distance)+' m':
      escort&&target.id===escort.rescue.id?'Find '+escort.rescue.person+' · '+(ramp?'via '+ramp.name:escort.rescue.building)+' · '+Math.ceil(flatDistance(p,guide))+' m':
      target.name+(ramp?' · via '+ramp.name:target.id.startsWith('qs-')?'':' · '+levelName(target))+' · '+Math.round(flatDistance(p,guide))+' m';
    const mapKey=g.touch?'Map':(g.input.padActive?'View':keyName(g.settings.data.binds.KeyM??'KeyM'))+' map';
    const call=this.city.director.active;
    const timeLeft=call?Math.max(0,Math.ceil(call.until-m.time)):0;
    this.status.textContent=this.error?'Save failed · '+this.error:
      (this.atNight?'☾ '+watchTime(g.gr.hour)+' · ':'')+(safe?safe.name+' · Protected':this.weather+' '+Math.floor(this.exposure)+'% cold')+'   /   Pack '+r.bag.length+'/'+FROST_CAPACITY+
      (escort?.following?'   /   '+escort.rescue.person+' · '+(this.afraid?'Hiding':this.lagging?'Wait':Math.round(escort.distance)+' m'):
      ' · '+(loadKg(r)>comfortable(this.city.town)?'Heavy ':'' )+loadKg(r)+' kg'+(r.field?.lamp?' · Lit':'')+'   /   '+mapKey)+
      (crack?'\n'+(danger?'Ceiling falling · Move 4 m':'Clear of debris · Stay back')+' · '+Math.ceil(crack.remaining)+'s':
       call?'\n◉ '+call.name+' · '+timeLeft+'s':l.state.post?.carrying?' · ✉':'');
  }
  pins(ctx:CanvasRenderingContext2D,X:(x:number)=>number,Z:(z:number)=>number,size:number){
    const {ledger:l}=this,target=this.target;
    ctx.save();
    const pins=points(l.state);
    const passenger=this.passenger;
    if(passenger)pins.push(passenger);
    if(!pins.some(q=>q.id===target.id))pins.push(target);
    for(const point of pins){
      const id=point.id,goal=id===target.id,exit=id.startsWith('exit'),lost=id==='death',home=id==='yard';
      if(!goal&&!exit&&!lost&&!home&&l.run?.opened.includes(id))continue;
      const clamp=(n:number)=>goal?Math.max(6,Math.min(n,size-6)):n;
      const x=clamp(X(point.x)),z=clamp(Z(point.z));
      ctx.fillStyle=id==='passenger'?'#a3ffe9':goal?'#ffd06d':lost?'#ff8673':exit||home?'#69ffcc':'#80dbff';
      ctx.strokeStyle='#0b1928';
      ctx.lineWidth=1.4;
      ctx.beginPath();
      if(exit||lost||goal||home||id==='passenger')ctx.arc(x,z,goal?5:4,0,2*Math.PI);
      else ctx.rect(x-2,z-2,4,4);
      ctx.fill();ctx.stroke();
    }
    ctx.restore();
  }
  dispose(){
    window.removeEventListener('pagehide',this.pagehide);
    this.hud.remove();
    this.chase.remove();
    this.speech.remove();
    this.city.dispose();
    this.view.dispose();
    this.beasts.dispose();
  }
}
