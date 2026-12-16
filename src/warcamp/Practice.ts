import { sight, reaction } from '../ui/Reticle';
import { moduleElement } from '../loot/Finish';
import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import { WEAPONS } from '../config';
import { buildStats, weaponStats } from '../loot/Build';
import { readProfile } from '../loot/Store';
import { WEAPON_SLOTS } from '../loot/Types';
import { savedKit, saveKit, setKitItem } from '../core/Kits';
import { arsenal, arsenalItem, familyIds } from '../core/Arsenal';
import { GeoAcc, release, sharedMat, UNIT } from '../world/Geo';
import { RangeBook, relayLeg, games, positions, bonuses, type Stance, type GameId } from './RangeBook';
import { button, grid } from './Guide';
import { site } from './Places';
import type { Walker } from './Walker';

const entrance = site('training');
const recordsKey = 'frontline.warcamp.practice.v1';
const ground = 4, radius = .93, duration = 30;
const course = [[-42,-13],[-47,-18],[-42,-23],[-46,-29],[-39,-31],[-36.5,-25],[-39,-19],[-36.5,-14],[-42,-10]];
const posts = [[-42,-18],[-46,-23],[-42,-28],[-39,-24],[-36,-19],[-39,-14]];
const brass = 0xe5a744, red = 0xb93424, timber = 0x623521, pine = 0xa36235, ivory = 0xffecd2;

function records() {
  try {
    const r = JSON.parse(localStorage.getItem(recordsKey) || '{}');
    if (Number.isSafeInteger(r.score) && r.score >= 0 && r.score < 1e5 &&
        Number.isFinite(r.race) && r.race >= 0) return {score: Number(r.score), race: Number(r.race)};
  } catch { /* Storage unavailable or an interrupted save. */ }
  return {score: 0, race: 0};
}

function disc(moving:boolean) {
  const a = new GeoAcc();
  const accent = moving ? 0x257571 : red;
  const rings = [timber,brass,ivory,accent,ivory,accent,brass];
  for (const [i,size] of [2,1.9,1.76,1.43,1.07,.72,.38].entries()) {
    a.prim(UNIT.cyl16,0,0,.022*i,size,.17,size,rings[i],Math.PI/2);
  }
  return a.build();
}

function backstop() {
  const a = new GeoAcc();
  for (let i = 0; i < 32; i++) {
    const x = -49.75 + i*.5, h = 4 + .13*Math.cos(i) + 2*Math.sin(Math.PI*i/31);
    a.box(x,h/2,-33.7,.49,h,.31,[timber,0x80432b,0x713c26][i%3]);
    a.prim(UNIT.cone4,x,h+.24,-33.7,.6,.5,.5,pine,0,Math.PI/4);
  }
  for (const y of [.4,2.8]) a.box(-42,y,-33.5,15.98,.26,.26,pine);
  return a.build();
}

function crown(){
  const a=new GeoAcc(),gold=new THREE.Color(2.5,1.6,.12);
  for(let j=0;j<24;j++){
    const r=j*Math.PI/12;
    a.box(Math.sin(r)*1.14,Math.cos(r)*1.14,.12,.22,.12,.07,gold,0,0,-r);
  }
  for(const i of [-1,0,1])a.box(.22*i,1.5-.08*Math.abs(i),.12,.18,.27,.08,gold,0,0,.78);
  return a.build();
}

function bench(){
  const a=new GeoAcc();
  a.box(-42,.49,-7.86,5,.98,.34,timber);
  a.box(-42,.99,-7.86,5.1,.07,.42,pine);
  for(let i=-2;i<=2;i++)a.box(-42+i,.99,-7.86,.07,.08,.44,brass);
  a.box(-42,1.035,-7.86,.76,.06,.39,0x346253);
  return a.build();
}

function range() {
  const a = new GeoAcc();
  for (const side of [-1,1]) {
    const x = -42+side*6.7;
    a.box(x,2.3,-28,.34,4.6,.34,timber);
    a.box(x,4.5,-28,.46,.22,.46,brass);
    a.box(x,5.25,-28,.09,1.5,.09,timber);
    a.box(x-side*.59,5.51,-28,1.12,.76,.05,red);
    a.box(x-side*.58,5.51,-27.96,.39,.39,.05,brass,0,0,Math.PI/4);
    for (let j = 0; j < 5; j++) {
      const z = -12 - j*4;
      a.box(x,.29,z,.2,.84,.2,timber).box(x,.64,z,.23,.15,.23,brass);
      if (j) a.box(x,.35,z+2,.12,.16,4,timber);
    }
  }
  a.box(-42,3.5,-28,13.4,.19,.26,timber).box(-42,3.5,-27.84,13.4,.06,.06,brass);
  for (const x of [-46,-42,-38]) {
    a.box(x,.91,-21,.27,1.82,.25,timber).box(x,.18,-21,1.25,.36,.88,pine);
    for (const s of [-1,1]) a.box(x+s*.28,.57,-21,.16,1.05,.2,timber,0,0,.55*s);
  }
  return a.build();
}

function slalom() {
  const a = new GeoAcc();
  for (const [x,z] of posts) {
    a.prim(UNIT.cyl,x,.59,z,1.25,1.18,1.25,pine);
    for (const y of [.14,.91]) a.prim(UNIT.cyl,x,y,z,1.32,.13,1.32,timber);
    a.prim(UNIT.cyl,x,1.19,z,1.2,.06,1.2,red);
    a.box(x,1.91,z,.09,1.5,.09,timber).box(x+.39,2.35,z,.78,.55,.05,red);
  }
  for (const [i,[x,z]] of course.entries()) {
    const [nx,nz] = course[i+1] ?? [x,z];
    const d = Math.hypot(nx-x,nz-z);
    for (let j=1;j<d-1;j+=1.25) a.box(x+(nx-x)*j/d,.045,z+(nz-z)*j/d,.17,.05,.5,ivory,0,Math.atan2(nx-x,nz-z));
    a.prim(UNIT.cyl16,x,.025,z,2.78,.05,2.78,timber);
    a.prim(UNIT.cyl16,x,.055,z,2.6,.04,2.6,pine);
  }
  return a.build();
}

function gate() {
  const a = new GeoAcc(), gold = new THREE.Color(2.1,1.23,.2);
  for (const side of [-1,1]) {
    a.box(side*1.45,1.48,0,.14,3,.16,brass);
    a.box(side*1.45,2.5,0,.22,1,.25,gold);
    a.box(side*.28,2.36,0,.18,.96,.17,gold,0,0,-side*.76);
  }
  a.box(0,3,0,3.1,.22,.26,brass);
  a.prim(UNIT.cyl16,0,.09,0,2.71,.05,2.71,gold);
  return a.build();
}

/** The range only tests five virtual discs. Nothing enters a Match or touches a Soldier. */
export class Practice {
  private readonly root = new THREE.Group();
  private readonly rack = new THREE.Group();
  private readonly course = new THREE.Mesh(slalom(),sharedMat);
  private readonly gate = new THREE.Mesh(gate(),sharedMat);
  private readonly direction = new THREE.Vector3();
  private readonly shotOrigin = new THREE.Vector3();
  private readonly shotEnd = new THREE.Vector3();
  private readonly discs = [-46,-42,-38,-45,-39].map((x,i) => ({
    x, home:x, moving:i>=3, down:0, face:new THREE.Mesh(disc(i>=3),sharedMat)
  }));
  private readonly impact = document.createElement('div');
  private readonly reticle = document.createElement('div');
  private readonly frame=new THREE.Mesh(range(),sharedMat);
  private mode: GameId | '' = '';
  private best = records();
  private previous?: { item:string; first:boolean };
  private time = 0;
  private started = false;
  private score = 0;
  private shots = 0;
  private hits = 0;
  private cooldown = 0;
  private result = '';
  private current = 0;
  private flash = 0;

  constructor(private game:Game, private walker:Walker, private onKitChanged?:()=>void) {
    this.root.position.y = ground;
    this.root.add(this.rack,this.course,this.gate,new THREE.Mesh(backstop(),sharedMat));
    this.rack.add(this.frame,this.wall);
    this.wall.visible=false;
    for (const d of this.discs) {
      d.face.position.set(d.x,d.moving?3.5:1.66,d.moving?-27.47:-20.71);
      this.rack.add(d.face);
    }
    this.course.visible = this.gate.visible = false;
    game.gr.scene.add(this.root);
    this.reticle.style.cssText = 'position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none;z-index:6';
    this.reticle.hidden = true;
    document.body.append(this.reticle);
  }

  private readonly book=new RangeBook();
  private readonly marker=new THREE.Mesh(crown(),sharedMat);
  private marked=-1;
  private lane=0;
  private uiState='';
  get melee(){return this.aiming&&arsenalItem(this.walker.item)?.family==='melee';}
  updateControls(bar:HTMLElement){
    const w=this.walker, goal=this.mode==='relay'&&!this.result?relayLeg(this.leg).stance:'';
    const state=[this.mode,w.rangePose,this.melee,this.zoom,goal,this.lane,!!this.result].join('/');
    if(this.uiState===state)return;
    this.uiState=state;
    for(const b of bar.querySelectorAll<HTMLButtonElement>('button')){
      const key=b.dataset.camp;
      const wall=key==='pose:KeyB', low=key==='pose:KeyZ';
      const pose=wall?'wall':low?'prone':'';
      const focus=key==='pose:KeyF';
      if(wall||low||focus){
        b.hidden=!!this.melee||!!this.result;
        const pressed=focus?this.zoom:w.rangePose===pose;
        b.classList.toggle('sel',pressed);
        b.setAttribute('aria-pressed',String(pressed));
        b.classList.toggle('needed',!!goal&&!focus&&!pressed&&(goal===pose||goal==='standing'&&w.rangePose===pose));
      }
      if(key==='pose:KeyL'){
        b.hidden=this.mode!=='free'||!!this.melee;
        b.textContent=['Lane · Auto','Lane · Near','Lane · Far'][this.lane]+(this.game.touch?'':this.game.input.padActive?' · RS':' · L');
      }
      if(key==='cycle')b.hidden=!!this.result||this.mode==='relay'||this.mode==='tour';
      if(key==='pose:KeyR')b.hidden=!this.result;
      if(key==='pose:KeyK')b.hidden=this.mode!=='free';
    }
  }
  private readonly wall=new THREE.Mesh(bench(),sharedMat);
  private borrowed='';
  private clock=0;
  private leg=0;
  private done=new Set<string>();
  private streak=0;
  private rounds=0;
  private activeDef=WEAPONS.rifle;
  private weakpoint=0;
  private refill=0;
  private feedback='';
  private feedbackTime=0;
  private zoom=false;
  private warning=false;
  touchHeld=false;

  get active() { return !!this.mode; }
  get aiming() { return !!this.mode&&this.mode!=='race'; }
  private get choice(){return this.borrowed||savedKit(this.game.choice.cls).slots[0];}
  private get selected(){return this.aiming?this.walker.item:this.choice;}
  panel(){
    const profile=readProfile(), options:string[]=[];
    for (const weapon of WEAPON_SLOTS) {
      const item=profile.items.find(i=>i.id===profile.equipped[weapon]);
      if (!item) continue;
      const def=weaponStats(item,buildStats(profile,{weapon}));
      options.push(button('practice:free:'+item.baseId,item.name,
        'Try '+weapon+' · '+Math.round(def.dmg)+' damage · '+(profile.mods[item.id]?.length??0)+' mods','training'));
    }
    return (options.length?'<p>Free practice uses your equipped locker gear. Timed challenges use standard gear.</p>'+grid(...options):'')+
      this.book.panel(this.best,this.choice);
  }
  picker(){return this.book.picker(this.selected);}
  browse(){this.book.family=arsenalItem(this.selected)!.family;}
  group(id:string){const a=arsenal.find(a=>a.family===id);if(a)this.book.family=a.family;}
  borrow(id:string){
    if(!arsenalItem(id))return;
    this.borrowed=id;
    if(!this.aiming)return;
    if(this.mode==='relay'||this.mode==='tour'||this.result)this.start('free',id);
    else this.select(id,this.mode==='range');
  }
  controls(){
    const pad=this.game.input.padActive, touch=this.game.touch;
    const label=(name:string,key:string,gamepad:string)=>name+(touch?'':' · '+(pad?gamepad:key));
    this.uiState='';
    return '<span></span><div class="range-tools">'+button('pose:KeyR','Retry')+button('pose:KeyL','Lane · Auto')+
      button('rangebook',label('Weapons','I','Y'))+button('cycle',label('Next','2','→'))+button('pose:KeyK',label('Keep','K','LB'))+
      button('pose:KeyB',label('Wall','B','↓'))+button('pose:KeyZ',label('Prone','Z','A'))+
      button('pose:KeyF',label('Focus','F','RB'))+button('trials',label('Challenges','Q','↑'))+button('stop','End')+'</div>';
  }
  showReticle(show:boolean){this.reticle.hidden=!show||!this.aiming||!!this.result;}
  private say(s:string){this.feedback=s;this.feedbackTime=1.15;}
  private setPose(p:Stance){
    const w=this.walker;
    w.rangePose=p;
    this.wall.visible=p==='wall';
    w.pitch=p==='prone'?.085:p==='wall'?.025:0;
  }
  private select(id:string,preserve=false){
    const a=arsenalItem(id)!;
    this.feedbackTime=0;
    this.walker.item=id;
    this.walker.rangeSwing=0;
    this.activeDef=WEAPONS[id];
    this.walker.rangeFinish=undefined;
    this.weakpoint=0;
    if (this.mode==='free') {
      const p=readProfile(), weapon=a.slot==='hunt'?'primary':a.slot;
      const item=p.items.find(i=>i.id===p.equipped[weapon]&&i.baseId===id);
      if (item) {
        const stats=buildStats(p,{weapon});
        this.activeDef=weaponStats(item,stats);
        this.weakpoint=stats.weakpoint;
        const mods=(p.mods[item.id]??[]).map(k=>p.items.find(i=>i.id===k)!.baseId);
        this.walker.rangeFinish={item,mods,moduleElement:moduleElement(p,item)};
      }
    }
    this.rounds=this.activeDef.mag;
    this.refill=0;
    this.zoom=false;
    this.walker.rangeZoom=1;
    this.cooldown=.14;
    if(!preserve)this.clock=0;
    this.marked=this.mode==='relay'?[1,3,0,4,2,0,3,1,2,4,0,1,3][this.leg]:-1;
    this.marker.removeFromParent();
    if(this.marked>=0)this.discs[this.marked].face.add(this.marker);
    const close=a.family==='melee';
    const near=this.lane===1||this.lane===0&&(a.family==='shotgun'||a.family==='launcher');
    const far=this.lane===2;
    if(!close)this.setPose(this.walker.rangePose);
    if(close)this.setPose('standing');
    this.frame.visible=!close&&!near&&!far;
    for(const [i,d] of this.discs.entries()){
      if(!preserve)d.down=d.face.rotation.x=0;
      d.face.visible=true;
      const scale=close?.23:near?.75:far?.85:1;
      d.face.scale.setScalar(scale);
      d.face.position.set(entrance.x+(d.x-entrance.x)*(close?.17:near?.53:1),
        close?(d.moving?2.06:1.62):(d.moving?3.5:1.66),
        close?entrance.z-1.45:near?(d.moving?-15:-13):far?(d.moving?-32:-30):(d.moving?-27.47:-20.71));
      d.home=d.face.position.x;
      if(d.moving)d.face.position.x+=this.offset(close);
    }
    this.game.audio.switchWeapon();
  }

  start(id:string,preview?:string){
    if(!Object.hasOwn(games,id))return;
    this.stop();
    this.mode=id as GameId;
    const w=this.walker;
    this.previous={first:w.first,item:w.item};
    w.teleport(entrance.x,entrance.z,entrance.yaw);
    w.poseFirst(this.aiming);
    this.rack.visible=this.aiming;
    this.course.visible=this.gate.visible=!this.aiming;
    this.time=this.score=this.shots=this.hits=this.cooldown=this.flash=this.current=0;
    this.touchHeld=false;
    this.streak=this.leg=this.feedbackTime=this.lane=0;
    this.started=this.warning=false;
    this.result='';
    this.showReticle(true);
    if(!this.aiming){w.pitch=-.19;this.nextGate();return;}
    this.setPose('standing');
    if(preview&&arsenalItem(preview))this.borrowed=preview;
    this.done=this.book.stamps.size===arsenal.length?new Set():new Set(this.book.stamps);
    const first=id==='relay'?relayLeg(0).item.id:id==='tour'&&this.done.has(this.choice)?this.book.next(this.choice,this.done)!:this.choice;
    this.select(first);
    this.cooldown=0;
  }

  private nextGate() {
    const [x,z] = course[this.current];
    const [px,pz] = course[this.current-1] ?? [entrance.x,entrance.z];
    this.gate.position.set(x,0,z);
    this.gate.rotation.y = Math.atan2(px-x,pz-z);
  }

  key(code:string) {
    if(!this.active)return;
    if(code==='Escape')return this.stop();
    if(!this.aiming)return;
    if(this.result){
      if(code==='KeyR'||code==='Enter')this.start(this.mode);
      return;
    }
    const w=this.walker, a=arsenalItem(w.item)!;
    if(code==='Digit1'||code==='Digit2'||code==='KeyR'){
      if(this.mode==='relay'||this.mode==='tour'){
        this.say('Choose Weapons to leave the challenge');
        return;
      }
      const index=arsenal.indexOf(a);
      return this.borrow(arsenal[(index+(code==='Digit1'?-1:1)+arsenal.length)%arsenal.length].id);
    }
    if((code==='KeyK'||code==='KeyG')&&this.mode==='free'){
      const cls=this.game.choice.cls;
      const kit=setKitItem(cls,savedKit(cls),a.slot,a.id);
      if(!kit)this.say('Sidearm blocked by kit tool · Choose Recommended in Armory');
      else if(!saveKit(cls,kit.id))this.say('Storage unavailable · Kit unchanged');
      else {
        this.onKitChanged?.();
        this.say(a.name+(a.slot==='hunt'?' saved for Beast Hunts':' saved to class kit'));
      }
      this.feedbackTime=3;
      return;
    }
    if((code==='KeyL'||code==='KeyH')&&this.mode==='free'&&a.family!=='melee'){
      this.lane=(this.lane+1)%3;this.select(a.id);return;
    }
    if(!['KeyB','KeyZ','Space','KeyF'].includes(code))return;
    if(a.family==='melee'){this.say('Melee · Standing lane');return;}
    if(code==='KeyF'){this.zoom=!this.zoom;return;}
    const pose=code==='KeyB'?'wall':'prone';
    this.setPose(w.rangePose===pose?'standing':pose);
    this.game.audio.switchWeapon();
  }

  private offset(close:boolean){
    return (close?.21:this.mode==='range'?2.14:1.72)*Math.sin(this.clock*1.45);
  }

  private tag(){
    const w=this.walker,a=arsenalItem(w.item)!,def=this.activeDef;
    const cam=this.game.gr.camera,dir=cam.getWorldDirection(this.direction);
    const melee=a.family==='melee';
    if(this.mode==='range')this.started=true;
    this.shots++;
    this.cooldown=60/def.rpm;
    w.rangeSwing=.31;
    if(!melee&&--this.rounds===0)this.refill=def.reload;
    if(melee)this.game.audio.play('thud','sfx',.48,1.35);
    else if(a.family==='launcher'||a.family==='hunt')this.game.audio.play('click','sfx',.2,1.45);
    else this.game.audio.shot(def.snd,cam.position.x,cam.position.y,cam.position.z,true);
    const targets=this.discs.filter(d=>!d.down&&dir.z<0).map(d=>{
      const p=d.face.position,k=d.face.scale.x;
      const t=(p.z+.2*k-cam.position.z)/dir.z;
      const delta=Math.hypot(cam.position.x+dir.x*t-p.x,cam.position.y+dir.y*t-p.y-ground);
      return {d,t,dist:delta/k};
    }).sort((a,b)=>a.dist-b.dist);
    const first=targets[0];
    const reach=melee?1.48:a.family==='shotgun'?1.6:radius;
    const strike=first&&first.t>0&&first.dist<=reach&&(!melee||first.t<=def.range)?first:undefined;
    if(!melee){
      const backstop=dir.z<-.08?(-28.4-cam.position.z)/dir.z:25;
      const distance=strike?.t??Math.min(def.range,Math.max(4,backstop),32);
      if(!this.game.gr.viewmodel?.muzzleWorld(this.shotOrigin)){
        this.shotOrigin.copy(cam.position).addScaledVector(dir,.66);
        this.shotOrigin.y-=.16;
      }
      this.shotEnd.copy(cam.position).addScaledVector(dir,distance);
      this.game.effects?.rangeShot(this.shotOrigin,this.shotEnd,!!strike,a.id);
    }else if(strike){
      this.shotEnd.copy(cam.position).addScaledVector(dir,strike.t);
      this.game.effects?.accent('slash',this.shotEnd.x,this.shotEnd.y,this.shotEnd.z,.64,0xffe3a4);
    }
    if(!strike){
      this.streak=0;return;
    }
    if(this.marked>=0&&strike.d!==this.discs[this.marked]){
      this.say('Tag the crowned disc');this.streak=0;return;
    }
    if(this.mode==='relay'&&w.rangePose!==relayLeg(this.leg).stance){
      this.say('Switch to '+positions[relayLeg(this.leg).stance]);return;
    }
    const gold=strike.dist<.19;
    this.game.audio.hit(true,gold);
    this.flash=.18;
    this.hits++;
    this.streak++;
    this.started=true;
    let points=0;
    for(const hit of targets){
      if(hit!==strike&&!(a.family==='launcher'&&hit.d.face.position.distanceTo(strike.d.face.position)<3.8)&&
        !(a.family==='shotgun'&&hit.dist<1.6)&&!(melee&&hit.dist<1.48))continue;
      hit.d.down=2.4;
      points+=bonuses(w.rangePose,hit.d.moving,hit.dist<.19);
    }
    if(a.family==='hunt')points+=5;
    if(this.discs.every(d=>d.down))for(const d of this.discs)d.down=.34;
    this.score+=points;

    if(!this.book.stamp(a.id))this.warning=true;
    if(this.mode==='relay'){
      if(++this.leg===familyIds.length)return this.finish();
      this.select(relayLeg(this.leg).item.id);
    }else if(this.mode==='tour'){
      this.done.add(a.id);
      const next=this.book.next(a.id,this.done);
      if(!next)return this.finish();
      this.select(next);
    }
    const damage=def.dmg*(gold?1+this.weakpoint/100:1);
    const detail=w.rangeFinish?' · '+damage.toFixed(1)+' damage':'';
    this.say((gold?'Bullseye! ':'')+'+'+points+detail+(this.streak>=3?' · '+this.streak+' streak':''));
  }

  private finish() {
    const best=this.best;
    const record=this.mode==='range'?this.score>best.score:this.mode==='race'?!best.race||this.time<best.race:
      this.mode==='relay'&&(!this.book.relay||this.time<this.book.relay);
    this.result=this.mode==='range'?`${this.score} pts · ${this.hits}/${this.shots} hits`:
      (this.mode==='tour'?'98 / 98 complete':games[this.mode as GameId])+' · '+this.time.toFixed(2)+' s';
    if(record){
      if(this.mode==='relay'){this.book.relay=this.time;if(!this.book.save())this.warning=true;}
      else {
        if(this.mode==='range')best.score=this.score;else best.race=this.time;
        try{localStorage.setItem(recordsKey,JSON.stringify(best));}catch{this.warning=true;}
      }
      this.result+=' · Personal best';
    }
    this.time=0;
    this.reticle.hidden=true;
    this.gate.visible=false;
    this.game.audio.award();
  }

  tick(dt:number) {
    if (!this.active) return '';
    const w = this.walker;
    if (this.result) {
      this.time += dt;
      if((!this.aiming||this.mode==='range')&&this.time>=4){this.stop();return '';}
      return this.result+(this.warning?' · Session only':'')+(this.aiming?' · R to retry':'');
    }
    const distance = Math.hypot(w.x-entrance.x,w.z-entrance.z);
    if (this.aiming ? distance > 3 : (w.x<-51 || w.x>-33 || w.z<-34 || w.z>-5)) {
      this.stop();
      return 'Left the training area';
    }
    if (this.started) this.time += dt;
    if (this.aiming) {
      const input=this.game.input;
      if(this.mode!=='range'||this.started)this.clock+=dt;
      this.flash-=dt;this.cooldown-=dt;this.feedbackTime-=dt;
      if(this.mode==='range'&&this.time>=duration){this.finish();return this.result;}
      const kit=this.activeDef;
      if(this.refill>0){
        this.refill-=dt;
        if(this.refill<=0)this.rounds=kit.mag;
      }
      if(this.cooldown<=0&&this.refill<=0&&(input.btnPressed[0]||(input.buttons[0]||this.touchHeld)&&kit.auto))this.tag();
      if(this.result)return this.result;
      const active=this.activeDef,a=arsenalItem(w.item)!;
      const melee=a.family==='melee';
      const focus=!melee&&(this.zoom||input.buttons[2]);
      w.rangeZoom=focus?Math.min(3,Math.max(1.5,active.zoom)):1;
      for (const d of this.discs) {
        if(d.moving)d.face.position.x=d.home+this.offset(melee);
        d.down=Math.max(0,d.down-dt);
        d.face.rotation.x=Math.min(1,d.down*5)*Math.PI/2;
      }
      sight(this.reticle,w.item,11,w.rangeZoom>1?1:0);
      if(!this.impact.parentNode)this.reticle.append(this.impact);
      reaction(this.impact,'hit',this.flash,this.game.settings.data.reducedMotion);
      const status=this.mode==='range'?(this.started?Math.ceil(duration-this.time)+'s':'30s'):
        this.mode==='relay'?`${this.leg+1}/13 · ${this.time.toFixed(1)}s · Crown + ${positions[relayLeg(this.leg).stance]}`:
        this.mode==='tour'?this.done.size+'/98':this.book.stamps.size+'/98 stamped';
      const supply=melee?'∞':this.refill>0?'Refill '+this.refill.toFixed(1)+'s':this.rounds+'/'+active.mag;
      const tip=this.feedbackTime>0?this.feedback:!this.started?(input.touchMode?'Tap the action button':input.padActive?'RT':'Click')+' to start':this.hits+'/'+this.shots+' hits';
      return `${games[this.mode as GameId]} · ${status}   |   ${active.name} · ${supply} · ${positions[w.rangePose]}   |   ${this.score} pts · ${tip}${this.warning?' · Session only':''}`;
    }
    if (!this.started && distance > .15) this.started = true;
    for (const [x,z] of posts) {
      const d = Math.hypot(w.x-x,w.z-z);
      if (d < 1) {
        w.x = x + (d ? (w.x-x)/d : 1);
        w.z = z + (d ? (w.z-z)/d : 0);
      }
    }
    const p = this.gate.position;
    if (Math.hypot(w.x-p.x,w.z-p.z) < 1.43) {
      this.game.actionEffects?.reward(p.x,ground+.09,p.z,0xffd994,1.45,this.game.settings.data.reducedMotion);
      if (++this.current === course.length) { this.finish(); return this.result; }
      this.nextGate();
      this.game.audio.hit(true,false);
    }
    const bearing = Math.atan2(w.x-p.x,w.z-p.z)-w.yaw;
    const arrow = ['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(bearing*4/Math.PI)%8+8)%8];
    return `${this.started ? this.time.toFixed(2)+' s' : 'Move to start'} · Gate ${this.current+1}/${course.length} · ${arrow} ${Math.round(Math.hypot(w.x-p.x,w.z-p.z))} m`;
  }

  stop() {
    if (!this.previous) return;
    const w = this.walker;
    if (this.mode === 'race') w.teleport(entrance.x,entrance.z,entrance.yaw);
    this.touchHeld=false;
    this.marker.removeFromParent();
    this.setPose('standing');
    w.rangeZoom=1;w.rangeSwing=0;
    w.rangeFinish=undefined;
    this.frame.visible=true;
    w.item = this.previous.item;
    w.poseFirst(this.previous.first);
    this.previous = undefined;
    this.mode = '';
    this.rack.visible = this.reticle.hidden = true;
    this.course.visible = this.gate.visible = false;
    for (const d of this.discs) {
      d.down = d.face.rotation.x = 0;
      d.face.scale.setScalar(1);
      d.face.position.set(d.x,d.moving?3.5:1.66,d.moving?-27.47:-20.71);
    }
  }

  dispose() {
    this.stop();
    this.marker.geometry.dispose();
    this.reticle.remove();
    this.root.removeFromParent();
    this.root.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    release(this.root);
  }
}
