import {livingEnabled} from '../living/Traits';
import * as THREE from 'three/webgpu';
import { cooldown, gather, loadWorks, type Source } from '../core/Economy';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import { loft, ring, shade } from '../render/creatures/Sculpt';
import { GATHER_SITES, type GatherSite } from './GatherSites';
import type { Game } from '../Game';

const pine=0x245644, amber=0xf9ae38, ivory=0xffe7a6, iron=0x43535c, rust=0xad5936;
const glow=new THREE.Color(3.2,1.68,.27);
const sides=[-1,1];
const harvestColors:Record<Source,number>={wood:0xffce83,ore:0xbbd8ff,herb:0xb8f0a1,fish:0x94ece0,scrap:0xffd4a3};

function grove(base:GeoAcc,full:GeoAcc) {
  // The stump remains after logging. Scalloped skirts overlap in layers.
  const bark=(y:number,r:number)=>ring('y',[0,y,0],r,r,10,{jitter:.17});
  loft(base,[bark(-.07,.77),bark(.18,.53),bark(.65,.43)],(_,n)=>n.z>.35?0x955332:0x5e3326,{capEnd:true});
  for(const [d,y,c] of [[.82,.66,0xffc674],[.59,.669,0xb16935],[.54,.677,0xffcc81],[.27,.686,0xebac5d]])
    base.prim(UNIT.cyl,0,y,0,d,.018,d,c);
  full.prim(UNIT.cyl,0,1.74,0,.69,2.24,.69,0x703925);
  for(let j=0;j<4;j++){
    const y=1.83+j*.63,r=1.34-.204*j;
    const section=(h:number,width:number,ruffle:number)=>ring('y',[0,h,0],width,width,14,{
      rot:j*.51,lift:i=>i%2?ruffle:0,shape:i=>i%2?.79:1,
    });
    const col=[0x245844,0x337152,0x4a8c50,0x89ab49][j];
    loft(full,[section(y-.03,r,.27),section(y+.43,r*.81,.16),section(y+1,r*.24,.05)],
      (_,n)=>shade(col,.98+.22*n.x),{capEnd:[0,y+1.32,0],capStart:[0,y+.14,0]});
  }
  for(const side of sides){
    const x=side*.61;
    base.prim(UNIT.cyl,x,.18,.428,.36,1.24,.36,0x834328,Math.PI/2);
    base.prim(UNIT.cyl,x,.18,1.06,.26,.025,.26,0xffca78,Math.PI/2);
    full.prim(UNIT.ico,x*.57,1.1,.14,.28,.33,.23,amber);
    full.prim(UNIT.ico,x*.44,1.25,.24,.113,.158,.12,ivory);
  }
  return 1.39;
}

function quarry(base:GeoAcc,full:GeoAcc) {
  for(let i=0;i<9;i++){
    const x=Math.sin(i*2.38),z=Math.cos(i*2.38);
    const width=.47+(i%3)*.24;
    base.prim(UNIT.ico,x*.81,.145,z*.62,width,width*.88,width,[0x655856,0x837676,0x58545b][i%3],0,i);
  }
  base.prim(UNIT.ico,0,.433,0,1.75,1.49,1.38,0x463d48,.2,.5);
  for(let i=0;i<8;i++){
    const dir=i*2.38, x=.67*Math.sin(dir),z=.54*Math.cos(dir);
    const peak=i?1.27+.45*Math.sin(i*1.46):2.15;
    const cut=(t:number,r:number)=>ring('y',[i?x*(1+.47*t):.124*t,.47+peak*t,i?z*(1+.24*t):0],r,r,5,{rot:dir});
    const col=[0x43bec5,0xe97e38,0xf9b54b,0x4f93c0][i%4];
    loft(full,[cut(0,.22),cut(.59,.24),cut(.91,.118),cut(1,.02)],
      (_,n)=>n.y>.25?ivory:shade(col,1.1+.32*n.x),{capEnd:true});
  }
  return 2.99;
}

function garden(base:GeoAcc,full:GeoAcc) {
  base.prim(UNIT.ico1,0,.024,0,2.14,.34,1.65,0x774831);
  for(let i=0;i<16;i++){
    const u=i*2.4,x=.86*Math.sin(u),z=.66*Math.cos(u);
    base.prim(UNIT.ico,x,.08,z,.326,.225,.33,i%3?0x897962:0xb19f7f,0,u);
    const h=.47+.23*Math.sin(3.45*i);
    const px=x*.72,pz=z*.75;
    base.prim(UNIT.ico,px,.21,pz,.247,.415,.164,i%2?pine:0x71ac4a,.45,u,.56);
    if(i%3===0){
      full.prim(UNIT.cyl,px,.26,pz,.128,.323,.128,ivory);
      full.prim(UNIT.dome,px,.394,pz,.39,.312,.39,0xc63b2b);
      for(const s of sides)full.prim(UNIT.ico,px+s*.064,.49,pz+.091,.071,.047,.08,ivory);
      continue;
    }
    full.prim(UNIT.cyl,px,.2+h*.5,pz,.045,h,.045,pine);
    for(const s of sides)full.prim(UNIT.ico,px+s*.094,.2+h*.64,pz,.137,.292,.12,0x70b448,0,0,-s*.91);
    const col=[0xf39bae,0xffb427,0xe2c8fc,0xfff7cf][i%4];
    for(let k=0;k<5;k++){
      const theta=k*Math.PI*.4;
      full.prim(UNIT.ico,px+.086*Math.sin(theta),.21+h,pz+.086*Math.cos(theta),.144,.136,.195,col,-.47,theta);
    }
    full.prim(UNIT.ico,px,h+.251,pz,.128,.13,.128,amber);
  }
  return 1.5;
}

function traps(base:GeoAcc,full:GeoAcc) {
  // A woven creel hooks over the handrail, clear of the bridge deck.
  const hoop=(y:number,r:number)=>ring('y',[0,y,-.49],r,r*.73,12);
  loft(base,[hoop(.36,.36),hoop(.61,.496),hoop(1.06,.424)],0x985530,{capStart:true});
  for(let j=0;j<7;j++){
    const y=.382+j*.107,r=.516-.15*Math.abs(j-2)*.18;
    loft(base,[hoop(y,r),hoop(y+.069,r)],j===6?ivory:0xd8904a);
  }
  for(const side of sides){
    base.box(side*.242,1.117,-.396,.076,.443,.062,0xb58045);
    base.box(side*.242,1.313,-.378,.094,.085,.41,ivory);
    const x=side*.169;
    full.prim(UNIT.ico,x,1.096,-.524,.248,.83,.188,side>0?0x52c1bc:0xf99557,0,0,-side*.44);
    full.prim(UNIT.ico,x,1.083,-.486,.223,.714,.167,ivory,0,0,-side*.44);
    full.prim(UNIT.ico,x*1.63,1.326,-.444,.055,.069,.045,0x252c36);
    full.prim(UNIT.ico,side*.76,1.16,-.313,.213,.34,.23,0xe75d36);
    full.prim(UNIT.cyl,side*.76,1.16,-.313,.189,.068,.193,ivory);
    // Loop of twine from the bridge to the submerged trap.
    base.box(side*.76,.083,-.565,.026,2.4,.027,ivory,.19);
    full.prim(UNIT.ico,side*.76,-2.09,-.987,.27,.34,.27,amber);
    full.prim(UNIT.cyl,side*.76,-1.864,-.987,.039,.21,.039,ivory);
  }
  return 1.96;
}

function yard(base:GeoAcc,full:GeoAcc) {
  for(let j=-2;j<=2;j++)base.box(0,.078,.28*j,1.976,.17,.236,0x824b2f);
  for(const side of sides)base.box(side*.715,.184,0,.16,.117,1.389,0xb8773d);
  for(let j=0;j<4;j++){
    const x=Math.sin(j*2.41)*.38;
    base.box(x,.292+j*.094,-.179,1.32,.079,.525,j%2?rust:iron,0,j*.38);
  }
  // Salvaged axle, tyre, toothed brass wheels and a copper coil.
  const axle=(a:GeoAcc,x:number,y:number,z:number,d:number,depth:number,color:number)=>
    a.prim(UNIT.cyl16,x,y,z,d,depth,d,color,Math.PI/2);
  axle(full,-.407,.856,-.067,1.243,.414,0x262831);
  axle(full,-.407,.856,.135,.799,.094,0xb6bcc2);
  axle(full,-.407,.856,.189,.534,.064,iron);
  axle(full,-.407,.856,.272,.199,.248,rust);
  for(const [x,y,z,d] of [[.36,.762,.284,.78],[-.171,.521,.5,.43],[.643,1.247,.063,.4]]){
    for(let j=0;j<12;j++){
      const t=j*Math.PI/6;
      full.box(x+d*.502*Math.sin(t),y+d*.502*Math.cos(t),z,d*.139,d*.185,.147,0xc4863a,0,0,-t);
    }
    axle(full,x,y,z,d,.158,amber);
    axle(full,x,y,z+.087,d*.65,.025,rust);
    axle(full,x,y,z+.117,d*.34,.092,iron);
  }
  for(let j=0;j<7;j++)full.prim(UNIT.cyl,.28,.56+.113*j,-.31,.478,.087,.478,0xdc7140);
  return 1.925;
}

const shapes={wood:grove,ore:quarry,herb:garden,fish:traps,scrap:yard};
export function gatherShape(source:Source){
  const base=new GeoAcc(),full=new GeoAcc();
  const height=shapes[source](base,full);
  return {height,base:base.build(),full:full.build()};
}

/** The vein, canopy or catch vanishes while a site replenishes. All sites
 * share one set of geometry per resource and one small airborne marker. */
export class Gathering {
  private root=new THREE.Group();
  private shapes=new Map<Source,ReturnType<typeof gatherShape>>();
  private stamp=new GeoAcc().prim(UNIT.ico,0,0,0,.192,.308,.192,glow)
    .box(0,0,0,.49,.027,.027,ivory).box(0,0,0,.027,.562,.027,ivory).build();
  private posts;
  private living=livingEnabled();
  private time=0;
  private check=0;
  constructor(private g:Game){
    this.posts=GATHER_SITES.map(p=>{
      if(!this.shapes.has(p.source))this.shapes.set(p.source,gatherShape(p.source));
      const shape=this.shapes.get(p.source)!;
      const group=new THREE.Group(),full=new THREE.Mesh(shape.full,sharedMat),base=new THREE.Mesh(shape.base,sharedMat);
      const mark=new THREE.Mesh(this.stamp,sharedMat);
      full.castShadow=base.castShadow=base.receiveShadow=full.receiveShadow=true;
      group.add(base,full,mark);
      group.position.set(p.cx,p.deck??g.terrain.heightAt(p.cx,p.cz),p.cz);
      group.rotation.y=p.yaw;
      group.name=p.name+' · '+p.key;
      this.root.add(group);
      return {p,full,mark,height:shape.height,fall:0,left:0,pulse:0};
    });
    g.gr.scene.add(this.root);
    this.tick(0);
  }
  use(p:GatherSite,harvested?:()=>void){
    const post=this.posts.find(q=>q.p===p)!;
    const left=cooldown(p.key);
    if(left>0)return p.name+' · Ready in '+Math.ceil(left)+' s';
    const message=gather(p.source,p.key);
    post.left=cooldown(p.key);
    if(post.left>0){
      if(this.living&&p.source==='wood'){
        const y=post.full.parent!.position.y+1;
        this.g.audio.propImpact('pine',p.cx,y,p.cz,8,false);
        this.g.effects?.propImpact('pine',p.cx,y,p.cz,2,1,false);
        if(this.g.settings.data.reducedMotion)this.g.camp?.fieldLab?.timber(p.cx,p.cz,-Math.sin(p.yaw),-Math.cos(p.yaw));
      }
      if(this.living&&p.source==='wood'&&!this.g.settings.data.reducedMotion)post.fall=1.65;
      post.pulse=.58;
      this.g.audio.award();
      this.g.cues?.noise(p.cx,p.cz,p.source==='herb'?4:12);
      const floor=p.deck??this.g.terrain.heightAt(p.cx,p.cz);
      this.g.actionEffects?.reward(p.cx,floor+post.height*.42,p.cz,harvestColors[p.source],1.05,this.g.settings.data.reducedMotion);
      harvested?.();
    }
    return message;
  }
  label(p:GatherSite){
    const {left}=this.posts.find(q=>q.p===p)!;
    return left>0?p.name+' · '+Math.ceil(left)+' s':p.verb+' · '+p.name;
  }
  tick(dt:number){
    this.time+=dt;
    this.check-=dt;
    const motion=!this.g.settings.data.reducedMotion;
    const data=this.check<=0?loadWorks():undefined;
    const now=data?Date.now():0;
    for(const q of this.posts){
      if(data)q.left=cooldown(q.p.key,now,data);
      if(q.p.source==='herb')this.g.cues?.bloom(q.p.key,q.p.cx,q.mark.parent!.position.y+q.height,q.p.cz,!q.left);
      q.pulse=motion?Math.max(0,q.pulse-dt):0;
      q.full.visible=!q.left||q.pulse>.33;
      q.full.scale.setScalar(q.pulse>.33?(q.pulse-.33)*4:1);
      if(q.fall>0){
        q.fall=motion?Math.max(0,q.fall-dt):0;
        const angle=Math.min(1,(1.65-q.fall)/1.32)**2*1.49;
        // Rotate around the cut above the stump, away from the approach.
        q.full.rotation.x=q.fall?-angle:0;
        q.full.position.set(0,q.fall?.66*(1-Math.cos(angle)):0,q.fall?.66*Math.sin(angle):0);
        q.full.visible=q.fall>0;
        q.full.scale.setScalar(Math.min(1,q.fall/.28));
        if(!q.fall)this.g.cues.noise(q.p.cx,q.p.cz,13);
        if(q.fall>0&&q.fall<=.33&&q.fall+dt>.33){
          const {cx,cz,yaw}=q.p;
          this.g.camp?.fieldLab?.timber(cx,cz,-Math.sin(yaw),-Math.cos(yaw));
        }
      }
      q.mark.visible=!q.left||q.pulse>0;
      if(!q.mark.visible)continue;
      const t=motion?this.time*2.9+q.p.x:0;
      q.mark.position.set(0,q.height+.089*Math.sin(t)+(q.pulse?(.58-q.pulse)*1.41:0),q.p.source==='wood'?.81:0);
      q.mark.scale.setScalar(q.pulse?Math.min(1,q.pulse*3):1);
      q.mark.rotation.y=t*.54;
    }
    if(this.check<=0)this.check=.8;
  }
  dispose(){
    for(const q of this.posts)this.g.cues?.blooms.delete(q.p.key);
    this.root.removeFromParent();
    release(this.root);
    this.stamp.dispose();
    for(const s of this.shapes.values()){s.base.dispose();s.full.dispose();}
  }
}
