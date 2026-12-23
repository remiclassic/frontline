import * as T from 'three/webgpu';
import type { Game } from './Game';
import type { Match } from './sim/Match';
import type { Soldier } from './sim/Soldier';
import type { SovereignFight, SovereignCast } from './sim/SovereignFight';
import { mulberry32 } from './core/math';
import type { nightTrials } from './core/HollowNight';
import { NightRelics } from './render/NightRelics';
import { NightFortView } from './render/NightForts';
import { CrownEffects } from './render/CrownEffects';
import { NightFieldView } from './render/NightFieldView';
import { SovereignMagic } from './render/SovereignMagic';
import { release } from './world/Geo';

const cyan=0x7befff, amber=0xffb848;

/** A single translucent sky plane. The silhouette stays behind the rooftops
 * and the glow fades with the last stars when the gate opens. */
function harvestMoon() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=768;
  const c=canvas.getContext('2d')!, random=mulberry32(114);
  c.translate(384,384);
  const halo=c.createRadialGradient(0,0,110,0,0,384);
  halo.addColorStop(0,'#c0ffe1ad');halo.addColorStop(.23,'#8ce7d646');halo.addColorStop(1,'#90eaff00');
  c.fillStyle=halo;c.fillRect(-384,-384,768,768);
  c.save();
  c.beginPath();c.arc(0,0,120,0,Math.PI*2);c.clip();
  const disc=c.createLinearGradient(0,-120,0,120);
  disc.addColorStop(0,'#ffffe4');disc.addColorStop(1,'#91c6c7');
  c.fillStyle=disc;c.fillRect(-120,-120,240,240);
  for(let i=0;i<75;i++) {
    const a=random()*Math.PI*2,d=124*Math.sqrt(random());
    c.beginPath();c.arc(d*Math.cos(a),d*Math.sin(a),2+random()**3*21,0,Math.PI*2);
    c.fillStyle=i%3?'#62898922':'#fffadd44';c.fill();
  }
  c.restore();
  for(let i=0;i<19;i++) {
    const x=random()*280-140,y=random()*185-68;
    c.beginPath();c.moveTo(x-120,y+6);c.lineTo(x+122,y-7);c.lineTo(x+30,y+random()*9);
    c.fillStyle='#18284125';c.fill();
  }
  for(let i=0;i<9;i++) {
    c.save();
    c.translate(-180+i*34,65-i*10+random()*50);
    c.rotate(random()-.54);
    const s=.52+random()*.73;c.scale(s,s);
    c.fillStyle='#102337';
    c.fill(new Path2D('M-14 -5 Q-7 -6 0 1 Q7 -8 16 -5 Q6 -3 1 5 Q-3 0 -14 -5Z'));
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(810,810),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,fog:false,toneMapped:false}));
}

/** The ring follows street level, including on pitched roads. All geometry
 * and materials here are local to a run and are reused after each clear. */
function beacon(radius:number,color:number,gate=false) {
  const group=new T.Group();
  const light=new T.MeshBasicMaterial({color,fog:false,toneMapped:false,side:T.DoubleSide});
  const ring=new T.Mesh(new T.RingGeometry(radius-.095,radius,80),light);
  ring.rotation.x=-Math.PI/2;
  group.add(ring);
  const beam=new T.Mesh(new T.CylinderGeometry(gate?.32:.08,gate?1.7:.5,gate?36:2.2,12,1,true),
    new T.MeshBasicMaterial({color,transparent:true,opacity:.18,blending:T.AdditiveBlending,depthWrite:false}));
  beam.position.y=gate?18:1.1;
  group.add(beam);
  const crest=new T.Group();
  const shard=new T.Mesh(new T.OctahedronGeometry(gate?.42:.2),light);
  shard.scale.y=1.7;
  crest.add(shard);
  const halo=new T.Mesh(new T.TorusGeometry(gate?.88:.4,.025,5,30),light);
  crest.add(halo);
  group.add(crest);
  if (gate) {
    const arc=new T.Mesh(new T.TorusGeometry(3,.12,6,48,Math.PI),
      new T.MeshStandardMaterial({color:0xd59941,emissive:0xa35410}));
    group.add(arc);
    for (const x of [-3,3]) {
      const tower=new T.Mesh(new T.OctahedronGeometry(.34),light);
      tower.position.set(x,1,0);tower.scale.y=4;
      group.add(tower);
    }
  }
  group.visible=false;
  return {group,show(g:Game,time:number,pos?:T.Vector3) {
    group.visible=!!pos;
    if (!pos) return;
    if (!group.position.equals(pos)) {
      group.position.copy(pos);
      const a=ring.geometry.attributes.position;
      for (let i=0;i<a.count;i++) {
        const y=g.terrain.heightAt(pos.x+a.getX(i),pos.z-a.getY(i));
        a.setZ(i,y-pos.y+.12);
      }
      a.needsUpdate=true;
    }
    const phase=g.settings.data.reducedMotion?0:time;
    crest.position.y=(gate?3.5:1.25)+Math.sin(phase*3)*.09;
    crest.quaternion.copy(g.gr.camera.quaternion);
    shard.rotation.y=phase*2;
    beam.material.opacity=.19+.04*Math.sin(phase*4);
  }};
}

export class ZombieSession {
  private readonly forts:NightFortView;
  private readonly crown?:CrownEffects;
  private readonly field:NightFieldView;
  private readonly root=new T.Group();
  private readonly moon=harvestMoon();
  private readonly relics=new NightRelics();
  private readonly ward=beacon(1.9,cyan);
  private readonly flare=beacon(1.9,amber);
  private readonly gate=beacon(6,0xffdb72,true);
  private readonly pulse=new T.Mesh(new T.TorusGeometry(1,.028,5,60),
    new T.MeshBasicMaterial({color:0xbfffea,transparent:true,depthWrite:false}));
  private pulseAt=-99;
  private magic?:SovereignMagic;

  constructor(private g:Game,private m:Match) {
    const {audio,ui,access,effects}=g;
    this.root.name='Hollow Night';
    this.pulse.rotation.x=Math.PI/2;
    this.pulse.visible=false;
    this.root.add(this.ward.group,this.flare.group,this.gate.group,this.pulse,this.moon,this.relics.root);
    g.gr.scene.add(this.root);
    const n=m.zombies!;
    this.forts=new NightFortView(g,m);
    this.field=new NightFieldView(g,m);
    this.root.add(this.field.root);
    if(n.crown)this.crown=new CrownEffects(g,m);
    m.ev.on('nightCarry',(held:boolean)=>{
      audio.play('clack','sfx',.7,.68);
      ui.note(held?'Propane carried · Place it in the path of a pack':'Propane placed · Shoot to ignite');
    });
    m.ev.on('nightFuse',({pos:p})=>audio.play('clack','sfx',1,1.5,p.x,p.y,p.z,8,45));
    m.ev.on('nightDetonate',({pos:p,count})=>{
      effects.explosion(p.x,p.y+.52,p.z,6.2);
      audio.play('boom','sfx',.84,.78,p.x,p.y,p.z,20,96);
      if(count)ui.note('Propane blast · '+count+' slain');
    });
    m.ev.on('nightRelief',()=>ui.note('The pack is thinning · Regroup'));
    m.ev.on('nightAmbush',({name,hint})=>{
      audio.survivalSignal('wave');
      ui.toast(name,hint,'e',2.25);
      access.caption('horde',name);
    });
    m.ev.on('nightHazard',({origin:s,kind})=>{
      audio.zombieCall(s.zombie,s.pos);
      access.caption('hazard',kind==='blight'?'Blight spits':'Goliath prepares to slam',s.pos.x,s.pos.z);
    });
    m.ev.on('nightHazardHit',({kind,pos:p})=>{
      const slam=kind==='slam';
      audio.play(slam?'thud':'glass','sfx',.75,slam?.51:.74,p.x,p.y,p.z,11,65);
      effects.debris(p.x,p.y+.19,p.z,slam?0xf3be84:0x97eb4a,14);
    });
    const chapters=[
      ['The last light','Step into the lantern ring to find the thief'],
      ['A voice in the fog','Silence the Howlers before they rouse the pack'],
      ['The stolen bell','Hunt the crowned Brute with your squad'],
      ['Wake the bell','Stand in the ring for 6 seconds in total'],
      ['The last toll',n.difficulty==='nightmare'?'Clear the streets to face the Grave Sovereign':'Clear the streets to open the Dawn Gate'],
    ];
    m.ev.on('nightWave',(wave:number)=>{
      audio.survivalSignal(wave===n.waves?'final':'wave');
      const [title,goal]=chapters[wave-1];
      ui.toast(title,goal,'n',2.6);
    });
    m.ev.on('nightRage',(s:Soldier)=>{
      audio.zombieCall('scream',s.pos);
      ui.note('Bell Thief enraged · Frenzy for 6 seconds');
    });
    m.ev.on('nightTrial',(trial:typeof nightTrials[number])=>{
      const {x,y,z}=m.player.pos;
      audio.play('bronze','ui',.6,.8+n.completed*.15);
      g.actionEffects.reward(x,y,z,0x80ffdb,1.6,g.settings.data.reducedMotion);
      if(n.completed>n.startPowers)ui.toast(trial.power+' learned',trial.effect,'f');
      else ui.toast(['Lantern lit','Bell reclaimed','Bell awakened'][n.completed-1],
        n.completed+' of 3 trials complete','f',2);
      if(!g.hollow.saved)ui.note('Storage unavailable · Powers last for this visit');
    });
    m.ev.on('nightBreak',()=>audio.survivalSignal('clear'));
    if(n.difficulty==='nightmare')this.bindSovereign();
    m.ev.on('nightEscape',()=>{
      audio.survivalSignal('extract');
      if(n.difficulty==='nightmare')ui.toast('The Sovereign has fallen','Escape through the Dawn Gate · Hold for 4 seconds','f');
      else ui.toast('The Dawn Gate is open','Stay in the gold ring for 4 seconds','f');
    });
    m.ev.on('nightRise',(s:Soldier)=>{
      const p=s.pos;
      effects.debris(p.x,p.y+.25,p.z,0x709575,6);
      effects.accent('ring',p.x,p.y+.09,p.z,.75,0x88daaa,0,1,0);
      if (s.zombie!=='husk'&&s.zombie!=='howler') audio.zombieCall(s.zombie,p);
    });
    m.ev.on('nightLunge',(s:Soldier)=>{
      audio.zombieCall(s.zombie,s.pos);
      if (s.ai?.target===m.player) access.caption('claws',s.name+' lunges',s.pos.x,s.pos.z);
    });
    m.ev.on('nightSwipe',(s:Soldier)=>{
      const {x,y,z}=s.pos;
      const sovereign=n.phase==='boss'&&n.boss?.actor===s;
      const heavy=s.zombie==='brute'||s.zombie==='colossus', reach=sovereign?2.1:heavy?1.45:.9;
      const dx=-Math.sin(s.yaw),dz=-Math.cos(s.yaw);
      effects.accent('slash',x+dx*reach,y+(sovereign?1.52:1.2),z+dz*reach,sovereign?2.05:heavy?1.36:.7,heavy?0xff8864:0xb3eda0,dx,0,dz);
      if (!heavy) return;
      audio.play('thud','sfx',1,.62,x,y,z,12,75);
      effects.debris(x+dx*1.3,y+.25,z+dz*1.3,0xdc8056,14);
    });
    m.ev.on('nightWarning',(s:Soldier)=>{
      audio.zombieCall('howler',s.pos);
      access.caption('howler','Howler drawing breath',s.pos.x,s.pos.z);
    });
    m.ev.on('nightHowl',(s:Soldier)=>{
      audio.zombieCall('scream',s.pos);
      effects.debris(s.pos.x,s.pos.y+1.6,s.pos.z,0xd594ff,16);
      access.caption('frenzy','Howl · the horde speeds up',s.pos.x,s.pos.z);
    });
    const pulse=(s:Soldier)=>{
      this.pulseAt=m.time;
      this.pulse.position.copy(s.pos).y+=.75;
    };
    m.ev.on('nightPulse',(s:Soldier)=>{
      audio.award();
      pulse(s);
      ui.note('Shockwave · Nearby zombies stunned');
    });
    m.ev.on('nightKnell',(s:Soldier)=>{
      pulse(s);
      audio.play('bronze','sfx',.52,1.3,s.pos.x,s.pos.y,s.pos.z,12,72);
    });
    m.ev.on('nightHeart',(s:Soldier)=>{
      pulse(s);
      audio.award();
      ui.toast('Second Heart','Back to 50 HP · Last chance spent','f');
    });
    m.ev.on('wardHit',()=>audio.play('clack','sfx',.65,1.6));
    m.ev.on('nightGift',kind=>{
      const {x,y,z}=m.player.pos;
      g.actionEffects.reward(x,y,z,kind==='ward'?cyan:amber,1.2,g.settings.data.reducedMotion);
      audio.award();
    });
  }

  private bindSovereign(){
    const {g,m}=this,{audio,access,ui}=g;
    const flare=(boss:SovereignFight,color:number,size:number)=>{
      const {x,y,z}=boss.actor.pos;
      g.actionEffects.reward(x,y+.75,z,color,size,g.settings.data.reducedMotion);
    };
    m.ev.on('sovereignRise',(b:SovereignFight)=>{
      if(!this.magic){
        this.magic=new SovereignMagic();
        this.root.add(this.magic.root);
      }
      const p=b.actor.pos;
      audio.play('bronze','sfx',.73,.35,p.x,p.y,p.z,42,120);
      audio.zombieCall('scream',p);
      access.caption('sovereign','A crown rises from the ground',p.x,p.z);
      flare(b,0xff8832,2.7);
      ui.toast('Grave Sovereign','Defeat him to open the Dawn Gate','e',1.75);
    });
    m.ev.on('sovereignCast',(c:SovereignCast)=>{
      const {x,y,z}=m.zombies!.boss!.actor.pos;
      // The spells use different intervals of the same bell as the trials.
      const [a,b]=c.kind==='cinder'?[1.5,1]:c.kind==='crown'?[.5,.5]:[.67,1.33];
      audio.play('bronze','sfx',.72,a,x,y,z,43,130);
      audio.play('bronze','sfx',.6,b,x,y,z,43,130,.25);
      access.caption('spell',c.kind==='cinder'?'Cinderfall · Leave the fire':
        c.kind==='crown'?'Hollow Crown · Leave the red ring':'Grave Call · Interrupt the summons',x,z);
    });
    m.ev.on('sovereignImpact',(c:SovereignCast)=>{
      this.magic?.impact(c,m.time);
      const site=c.sites[0];
      if(!site)return;
      const {x,y,z}=site;
      if(c.kind==='summon')audio.zombieCall('howler',site);
      else audio.play('boom','sfx',.79,c.kind==='crown'?.68:1.24,x,y,z,28,120);
    });
    m.ev.on('sovereignBreak',(b:SovereignFight)=>{
      const {x,y,z}=b.actor.pos;
      audio.play('glass','sfx',.9,.69,x,y+1.7,z,36,104);
      audio.play('bronze','ui',.46,1.5);
      flare(b,0x87ffe0,1.85);
      ui.note('Grave Call broken · Squad reloaded');
    });
    m.ev.on('sovereignRage',(b:SovereignFight)=>{
      audio.zombieCall('scream',b.actor.pos);
      flare(b,0xff284d,2.4);
      ui.note('The Sovereign rages · Faster spells');
    });
    m.ev.on('sovereignFall',(b:SovereignFight)=>{
      const {x,y,z}=b.actor.pos;
      audio.play('thud','sfx',1,.45,x,y,z,34,112);
      audio.play('glass','sfx',.8,.53,x,y+2,z,34,112);
      flare(b,0xffda72,2.8);
    });
  }

  update() {
    const {g,m}=this,n=m.zombies!;
    this.forts.update();
    this.field.update();
    this.crown?.update();
    const eye=g.gr.camera.position;
    this.moon.position.set(385,310,-1540).add(eye);
    this.moon.lookAt(eye);
    this.moon.material.opacity=.9*g.gr.look.night.value;
    if(this.magic){
      this.moon.material.color.setHex(n.phase==='boss'?(n.boss?.enraged?0xff6040:0xffae72):0xffffff);
      this.magic.update(g.terrain,m.time,g.settings.data.reducedMotion,n.phase==='boss'?n.boss?.cast:undefined);
    }
    this.relics.update(g.terrain,m.time,g.settings.data.reducedMotion,n.target);
    this.ward.show(g,m.time,n.gifts.find(a=>a.kind==='ward')?.pos);
    this.flare.show(g,m.time,n.gifts.find(a=>a.kind==='flare')?.pos);
    this.gate.show(g,m.time,n.phase==='escape'?n.exit:undefined);
    const t=(m.time-this.pulseAt)/.52;
    this.pulse.visible=t<1 && !g.settings.data.reducedMotion;
    if (this.pulse.visible) {
      this.pulse.scale.setScalar(.45+11.55*t);
      this.pulse.material.opacity=1-t;
    }
  }
  dispose() {
    this.crown?.dispose();
    this.forts.dispose();
    this.field.dispose();
    this.root.removeFromParent();
    release(this.root);
    this.moon.material.map?.dispose();
    const materials=new Set<T.Material>();
    this.root.traverse(o=>{
      if (o instanceof T.Mesh) {o.geometry.dispose();materials.add(o.material);}
    });
    for(const mat of materials)mat.dispose();
  }
}
