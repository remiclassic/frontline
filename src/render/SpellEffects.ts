import {Vector3} from 'three/webgpu';
import type {PowerArt} from './PowerArt';

/** Field powers use one drawing routine in combat, on the range and in the gallery. */
export const fieldSpells={
  veil:{name:'Veil',preset:'Smoke vortex',duration:6,hint:'Hide from soldiers beyond 12 m. Shooting or throwing breaks cover.'},
  spring:{name:'Spring Step',preset:'Buff',duration:8,hint:'Jump with 25% more takeoff speed for 8s. Air jumps and vaults stay unchanged.'},
  recall:{name:'Hearth Recall',preset:'Teleport',duration:5,hint:'Return to HQ from at least 15 m away. Bank cargo first. Full stamina for 5s.'},
  grapple:{name:'Windline',preset:'Sparks white',duration:4,hint:'Reel toward a clear point up to 16 m ahead. Move 10% faster for 4s.'},
  sentry:{name:'Acorn Sentry',preset:'Crystal effect green',duration:9,hint:'Plant a turret. It hits one visible soldier within 18 m for 12 damage each second.'},
  bulwark:{name:'Amber Barricade',preset:'Magic shield yellow',duration:8,hint:'Block half of incoming damage within 5 m. Allies share 60 shield points.'},
  rally:{name:'Dawn Banner',preset:'Star aura',duration:9,hint:'Clear suppression and restore 25% stamina per second to squadmates within 10 m.'},
  tracker:{name:'Trailseeker',preset:'Plexus',duration:12,hint:'Locate up to four beasts within 90 m. Refresh their positions every 2s.'},
  jammer:{name:'Static Bloom',preset:'Debuff',duration:4,hint:'Interrupt nearby infantry and suspend attacks within 12 m for 4s.'},
  cache:{name:'Waystation',preset:'Sparks yellow',duration:12,hint:'Restore 30% of maximum ammo reserves once per ally within 5 m.'},
} as const;
export type FieldSpell=keyof typeof fieldSpells;
export type FieldName=typeof fieldSpells[FieldSpell]['name'];

export type SpellName=FieldName|'Scorch'|'Frost'|'Roots'|'Mending'|'Shock'|'Echo'|'Bramble Ward';

const {sin,cos,PI}=Math;
const tau=2*PI;
const clamp=(n:number)=>Math.min(1,Math.max(0,n));
function ease(n:number){
  const x=clamp(n);
  return x*x*(3-2*x);
}
function polar(v:Vector3,a:number,r:number,y:number){
  return v.set(cos(a)*r,y,sin(a)*r);
}

// Every pose depends only on the playhead, including the particle trajectories.
export class SpellEffects {
  constructor(private art:PowerArt){}
  private a=new Vector3();
  private b=new Vector3();
  private c=new Vector3();
  private d=new Vector3();
  private tip=new Vector3();
  draw(name:SpellName,t:number,origin:Vector3,radius=1,height=1,opacity=1,shield=1){
    this.art.place(origin,radius,height,opacity);
    switch(name){
      case 'Scorch':this.fire(t);break;
      case 'Frost':this.ice(t);break;
      case 'Roots':this.weave(t,false);break;
      case 'Mending':this.weave(t,true);break;
      case 'Shock':this.shock(t);break;
      case 'Echo':this.echo(t);break;
      case 'Bramble Ward':this.ward(t,clamp(shield));break;
      default:this.field(name,t,shield);
    }
    this.art.place();
  }

  // Angular forks snap to new paths in short steps. The mark outlasts the discharge.
  private shock(t:number){
    const {art,a,b,c}=this,step=Math.floor(t*15);
    const surge=1-ease((t-.24)/.85),fade=1-ease((t-3.6)/.4);
    if(surge>0){
      art.tone(0x228bff);
      art.halo(a.set(0,.93,0),2.2,2.7,surge);
      for(let i=0;i<9;i++){
        const angle=i*2.4+step*.27;
        a.set(0,.95,0);
        for(let j=1;j<=8;j++){
          const u=j/8,k=i*43+j*19+step*17;
          polar(b,angle+.25*sin(k*2),u*(.62+.37*sin(i*4)),.95+u*cos(i*4)+.15*sin(k));
          art.tone(0x457bff);
          art.beam(a,b,.048,.035,.77*surge);
          art.tone(0xc1ffff,1.6);
          art.beam(a,b,.014,.01,surge);
          if(j===5||j===7){
            polar(c,angle+.48*cos(k),.92*u,b.y+.25*cos(k));
            art.beam(b,c,.014,.002,surge);
          }
          a.copy(b);
        }
        art.glint(b,.095,surge);
      }
    }
    art.tone(0x53eaff,1.5);
    const y=2.01+.05*sin(t*5);
    for(const side of [-1,1]){
      a.set(0,y-.14,0);
      b.copy(a).addScaledVector(art.right,side*.17);b.y=y;
      c.set(0,y+.14,0);
      art.beam(a,b,.025,.02,fade);
      art.beam(b,c,.02,.012,fade);
    }
    art.glint(a.set(0,y,0),.08,fade);
  }

  private echo(t:number){
    const {art,a,b,c}=this;
    const phase=(t%1.5)/1.5;
    for(let i=0;i<3;i++){
      const u=(phase+i/3)%1;
      art.tone(i===0?0xd3faff:0x47bfff,1.4);
      art.ring(a.set(0,.035,0),.16+u*1.15,.06,.87*(1-u),0,32);
    }
    // Opposing sweeps make a bell-shaped outline around each revealed contact.
    for(let side=0;side<2;side++){
      const angle=t*3.1+side*PI;
      for(let j=0;j<=36;j++){
        const u=j/36,h=u*1.76;
        polar(b,angle+u*2.7,.78-.4*Math.sin(u*PI*.67),h+.07);
        if(j){
          art.tone(0x57caff,1.35);
          art.beam(a,b,.021,.016,.7);
          if(j%4===0){
            polar(c,angle+u*2.7-.5,.78-.4*sin(u*PI*.67),h+.07);
            art.beam(b,c,.014,.002,.72);
          }
        }
        a.copy(b);
      }
    }
    art.tone(0x94edff,1.6);
    for(let i=0;i<3;i++){
      const u=(phase+i*.105)%1,h=.12+u*1.65;
      const radius=.85-.4*u;
      art.tone(i?0x2b9aff:0xb8ffff,1.6);
      art.ring(a.set(0,h,0),radius,.075,sin(PI*u)*(1-i*.23),.08,32);
      if(!i){
        art.halo(a,1.9,.62,.55*sin(PI*u));
        for(let j=0;j<6;j++)art.glint(polar(b,j*tau/6+t*3,radius,h),.072,sin(PI*u));
      }
    }
    art.tone(0x94edff,1.6);
    art.ring(a.set(0,1.91,0),.38,.052,.9,-.18,24);
    art.glint(a.set(0,1.91,0),.19,.95);
    art.halo(a,1.15,.76,.63);
  }

  private ward(t:number,shield:number){
    const {art,a,b,c,d,tip}=this;
    const grow=ease(t/.44),r=.85+.18*(1-grow),strength=.25+.75*shield;
    art.tone(0x9d55ff);
    art.ring(a.set(0,.04,0),1.08,.095,strength);
    art.halo(a.set(0,.82,0),2.6,2.5,.42*strength);
    for(let i=0;i<7;i++){
      const angle=i*tau/7+t*.36;
      const y=.14+grow*(.92+.07*sin(t*3+i));
      polar(a,angle,r+.14,y);
      polar(b,angle-.39,r,y-.04);
      polar(c,angle+.39,r,y-.04);
      polar(d,angle,r,y-.78*grow);
      polar(tip,angle,r+.1,y+.72*grow);
      const facing=cos(angle)*art.forward.x+sin(angle)*art.forward.z;
      const alpha=strength*(facing<-.36?.38:.85);
      for(const edge of [b,c]){
        art.tone(edge===b?0x7847db:0xb483ff);
        art.triangle(a,edge,d,.52*alpha);
        art.triangle(a,tip,edge,.35*alpha);
        art.tone(0xe6aeff,1.3);
        art.beam(d,edge,.015,.027,alpha);
        art.beam(edge,tip,.027,.006,alpha);
      }
      art.tone(0xffd680);
      art.beam(d,a,.013,.027,alpha);
      art.beam(a,tip,.027,.001,alpha);
      art.glint(tip,.115,alpha);
      // Thorns wind in opposite directions around the shield.
      for(const sign of [-1,1]){
        for(let j=0;j<=12;j++){
          const u=j/12,az=angle+u*tau/7;
          polar(c,az,r+.11,y+sign*.38*grow*cos(u*PI));
          if(j){
            art.tone(0xb06eff,1.35);
            art.beam(b,c,.034,.027,alpha);
            if(j===5||j===9){
              polar(d,az+.08,r+.36,c.y+.16*grow);
              art.tone(0xffdb95);
              art.triangle(b,c,d,alpha);
            }
          }
          b.copy(c);
        }
      }
    }
  }

  private field(name:FieldName,t:number,charge:number){
    const {art,a,b,c,d,tip}=this;
    const ring=(y:number,r:number,color:number,alpha:number,tilt=0)=>{
      art.tone(color,1.4);
      art.ring(a.set(0,y,0),r,.048,alpha,tilt,32);
    };
    if(name==='Veil'){
      // Smoke folds inward as the cloak closes, with flecks travelling down its seams.
      for(let i=0;i<7;i++){
        let width=0;
        for(let j=0;j<=26;j++){
          const u=j/26,theta=t*.86+i*tau/7+u*3.6+.23*sin(t*2+i+u*7);
          const r=.51+.41*u+.15*cos(i+u*5+t)+.32*(1-ease(t/.6));
          polar(b,theta,r,1.95-1.86*u+.095*sin(i+t*2+u*7));
          const w=.19*sin(PI*u);
          if(j){
            art.tone(i%2?0x183956:0x21564c);
            art.beam(a,b,width,w,.42);
            art.tone(0x76ffd2,1.25);
            art.beam(a,b,width*.062,w*.062,.64);
            if(j%6===0)art.halo(b,.72,.59,.13);
          }
          width=w;a.copy(b);
        }
        const v=(t*.37+i*.37)%1;
        polar(c,i*2.4+t,.77,1.96*(1-v));
        b.copy(c).addScaledVector(art.right,.08);b.y+=.14;
        d.copy(c).addScaledVector(art.right,-.045);d.y+=.1;
        art.triangle(c,b,d,sin(PI*v));
      }
      return;
    }
    if(name==='Spring Step'||name==='Windline'){
      const jump=name==='Spring Step',color=jump?0xffbe39:0x46e7ff;
      // Paired pinions kick upward for takeoff. Windline winds around a longer axis.
      const u=(t*(jump?1.4:1.9))%1;
      ring(.03,.38+u*.84,color,1-u);
      for(const side of [-1,1]){
        for(let i=0;i<6;i++){
          const len=1-i*.117,phase=t*4+.45*i;
          for(let j=0;j<=14;j++){
            const v=j/14,h=v*len;
            if(jump){
              b.copy(art.right).multiplyScalar(side*(.15+h*(.98-.35*h)+i*.075));
              b.y=.05+h*(1.44+.16*sin(phase))+.14*v*v;
              b.z+=.23*sin(v*PI+i*.5);
            }else polar(b,phase+side*1.6+v*4,.27+.54*sin(v*PI),v*1.86);
            if(j){
              const w=.046*sin(PI*v);
              art.tone(color,1.25);art.beam(a,b,w+.004,w,.82);
              art.tone(0xfff6c8);art.beam(a,b,.009,.002,.86);
            }
            a.copy(b);
          }
          art.glint(b,.085,.65+.3*sin(phase));
        }
      }
      return;
    }
    if(name==='Hearth Recall'){
      const open=.35+.65*ease(t/.38),drift=t*.74;
      for(let i=0;i<3;i++)ring(.04+i*.07,(1.19-.17*i)*open,i===1?0xffdd94:0xaf94ff,.92);
      for(let i=0;i<16;i++){
        const theta=tau*i/16+drift,phase=(t*.46+i*.387)%1;
        polar(a,theta,open,.13);
        polar(b,theta,open*(.84+.16*cos(t*4)),1.95);
        art.tone(i%2?0x9478ff:0xffbb63);
        art.beam(a,b,.046,.004,.26);
        c.lerpVectors(a,b,phase);
        art.glint(c,.104,sin(PI*phase));
        if(i%2===0){
          polar(d,theta+.21,open*.85,1.42);
          polar(tip,theta,open*.66,1.93+.18*sin(t*2));
          art.tone(0xffe1ad);
          art.beam(d,tip,.024,.009,.87);
          polar(d,theta-.21,open*.85,1.42);
          art.beam(d,tip,.024,.009,.87);
        }
      }
      art.tone(0xba92ff);art.halo(a.set(0,.88,0),2.3,2.55,.51);
      return;
    }
    if(name==='Amber Barricade'){
      const strength=.22+.78*clamp(charge);
      ring(.03,1,0xffab35,strength);
      for(let i=0;i<12;i++){
        const theta=i*tau/12,step=tau/12;
        polar(a,theta,1,.035);polar(b,theta+step,1,.035);
        polar(c,theta,1,1.32);polar(d,theta+step,1,1.32);
        polar(tip,theta+step/2,1.02,1.65+(i%3===0?.23:0));
        art.tone(0xff8926);
        art.triangle(a,b,c,.12*strength);art.triangle(c,b,d,.19*strength);
        art.triangle(c,d,tip,.27*strength);
        art.tone(0xffda77,1.6);
        art.beam(a,c,.013,.008,.74*strength);
        art.beam(c,tip,.017,.012,strength);art.beam(tip,d,.012,.017,strength);
        if(i%3===0)art.glint(tip,.11,strength);
      }
      return;
    }
    if(name==='Dawn Banner'){
      const cycle=t%1;
      ring(.04,.32+cycle*.94,0xffb544,1-cycle);
      for(let i=0;i<3;i++){
        const y=.32+i*.42+(t*.55)% .42;
        a.set(0,y+.24,0);
        art.tone(i%2?0xffb331:0xffeb99,1.45);
        for(const side of [-1,1]){
          b.copy(a).addScaledVector(art.right,.49*side);b.y-=.24;
          art.beam(a,b,.055,.008,.86);
        }
        art.halo(a,1.1,.52,.39);
      }
      for(let i=0;i<14;i++){
        const v=(t*.51+i*.39)%1;
        art.glint(polar(a,i*2.4,.68+.15*sin(t+i),1.9*v),.079,sin(v*PI));
      }
      return;
    }
    if(name==='Waystation'){
      for(let i=0;i<3;i++){
        const v=(t*.63+i/3)%1;
        ring(.15+v*1.31,.86-.42*v,0x63ffc9,sin(PI*v));
      }
      for(let i=0;i<6;i++){
        const theta=i*tau/6+t;
        const y=.74+.18*sin(t*3+i);
        polar(a,theta,.64,y);polar(b,theta,.64,y+.4);
        art.tone(0x5fffd2);art.beam(a,b,.072,.072,.95);
        c.copy(b);c.y+=.14;art.tone(0xffdc8b);art.beam(b,c,.072,0,1);
        art.halo(a,.48,.73,.45);
      }
      return;
    }
    if(name==='Trailseeker'){
      const phase=(t%2)/2;
      ring(.05,.12+phase*1.2,0x64ffff,1-phase);
      for(let i=0;i<4;i++){
        const theta=i*PI/2+phase*tau;
        polar(a,theta,.98,.16);polar(b,theta,.61,.91);polar(c,theta+.4,.74,.46);
        art.tone(0x48eeff);
        art.triangle(a,b,c,.27);art.beam(a,b,.016,.002,1);
        art.glint(a,.13,1);
        ring(1,.64,0x67dfff,.73,theta);
      }
      art.tone(0xe9ffff);art.glint(a.set(0,1,0),.23,1);
      return;
    }
    if(name==='Static Bloom'){
      const pulse=(t*1.75)%1;
      ring(.08,.3+pulse,0xff58b1,1-pulse);
      for(let i=0;i<10;i++){
        const theta=i*tau/10+t*.61;
        for(let j=0;j<=10;j++){
          const u=j/10;
          polar(b,theta+.14*sin(i*3+j*4+Math.floor(9*t)),.09+u*.91,
            .86+.51*sin(PI*u)+.49*u*cos(i*3+t*3));
          if(j){
            art.tone(0xac2cff);art.beam(a,b,.052,.034,.59);
            art.tone(0xff9ada,1.5);art.beam(a,b,.013,.008,1);
          }
          a.copy(b);
        }
        art.glint(b,.09,.86);
      }
      return;
    }
    // Acorn sentry. A crystal aperture opens into three rotating blades.
    const beat=1-ease((t%1)/.42);
    ring(.05,.89,0xff603c,.85);
    for(let i=0;i<3;i++){
      const theta=t*2+i*tau/3;
      for(let j=0;j<=16;j++){
        const u=j/16;
        polar(b,theta+u*1.62,.58+.23*beat,.82+.67*u);
        if(j){art.tone(0xff6749,1.65);art.beam(a,b,.066*(1-u),.021,.9);}
        a.copy(b);
      }
      art.glint(b,.13,.87);
    }
    art.tone(0xffb84d);art.halo(a.set(0,1.2,0),1.9,1.7,.46+.46*beat);
    art.glint(a,.19+.24*beat,1);
  }

  private fire(t:number){
    const {art,a,b}=this;
    const burst=1-ease(t/.32),heat=1-ease((t-.38)/.96);
    art.tone(0xff5410);
    art.halo(a.set(0,.56,0),2.8,2.7,heat);
    art.ring(a.set(0,.03,0),.23+ease(t/.46),.14,1-ease(t/.7));
    art.tone(0xffed97);
    art.glint(a.set(0,.58,0),.74*burst,burst);
    for(let i=0;i<13;i++){
      const phase=i*2.4, size=.55+.45*sin(i*4)**2;
      const length=ease((t-.012*(i%5))/.3)*size;
      let width=0;
      for(let j=0;j<=26;j++){
        const u=j/26,h=u*length;
        const angle=phase+3.8*h-3*t+.3*sin(11*h-9*t+i);
        const r=(.19+.62*sin(h*PI))*(1-.045*i);
        polar(b,angle,r,.1+1.96*h+.35*(1-heat));
        const w=.16*(1-u)**.72*(.79+.21*sin(18*u-12*t+i))*heat;
        if(j){
          art.tone(u>.6?0xe6320b:0xff6811);
          art.beam(a,b,width,w,.75*heat);
          art.tone(u>.45?0xffac22:0xffec8e);
          art.beam(a,b,width*.46,w*.46,heat);
          if(j%6===0)art.halo(b,w*6,w*7,.33*heat);
        }
        a.copy(b);width=w;
      }
    }
    for(let i=0;i<64;i++){
      const u=clamp((t-(i%9)*.071)/.99),angle=i*2.4;
      const r=u*(.45+.86*sin(i)**2);
      const y=.22+u*(3.7+2*sin(i*7)**2)-3.94*u*u;
      polar(a,angle,r,y);
      polar(b,angle,r*.96,y-.045*(1.2-2*u));
      art.tone(i%3?0xffb031:0xffedb0);
      art.beam(a,b,.011,.002,sin(PI*u));
      art.halo(a,.12,.12,sin(PI*u));
      if(i%2===0){
        const ash=clamp((t-.48-i%7*.05)/.82);
        polar(a,angle+ash,.32+ash*.48,.46+ash*(1.1+.54*sin(i)));
        b.copy(a).addScaledVector(art.right,.026*cos(i+ash*9));
        b.y+=.024;
        art.tone(0xa69b90);
        art.beam(a,b,.013,.004,sin(PI*ash)*.76);
      }
    }
  }

  private ice(t:number){
    const {art,a,b,d,tip}=this;
    const shatter=clamp((t-2)/.4),fade=1-shatter**2;
    art.tone(0x78eaff);
    art.halo(a.set(0,.28,0),2.8,1.5,fade*(.6+.4*cos(6*t)));
    art.glint(a.set(0,.58,0),.65,1-ease(t/.25));
    for(let i=0;i<16;i++){
      const angle=i*2.4, size=.5+.5*cos(i*5)**2;
      const delay=(i%7)*.043;
      const grow=ease((t-.1-delay)/.32);
      const r=.24+.65*(i%5)/5;
      art.tone(0xbdfaff);
      a.set(0,.018,0);
      for(let j=1;j<=6;j++){
        polar(b,angle+.105*sin(j*4+i),j*.2*ease((t-delay)/.17),.018);
        art.beam(a,b,.016,.008,fade);
        a.copy(b);
      }
      if(!grow)continue;
      const h=(1.91-r)*size*grow;
      const lift=Math.max(0,shatter*(2.6*size-2.55*shatter));
      const radius=r+shatter*.62;
      const intact=1-ease(shatter*3);
      const w=.19*size*grow*intact;
      polar(tip,angle,radius+.22+shatter*.54,lift+h*(1-shatter));
      polar(d,angle,radius,lift);
      for(let k=0;k<5;k++){
        const face=angle+k*tau/5;
        polar(a,face,w,h*.61*(1-shatter)).add(d);
        polar(b,face+tau/5,w,h*.61*(1-shatter)).add(d);
        art.tone([0x479acb,0x72d7ff,0xc8ffff,0x3378bc,0x92ecff][k]);
        art.triangle(a,b,d,.77*fade);
        art.tone(k%2?0x9deaff:0xecffff);
        art.triangle(a,b,tip,.86*fade);
        art.beam(a,tip,.007,.002,fade*intact);
      }
      art.glint(tip,.11,fade*(.5+.5*sin(i+7*t)+ease((t-1.8)/.2)*intact));
      for(let j=0;j<3;j++){
        const u=shatter*(1+j*.16);
        const spin=i+u*8,scale=(1-intact)*fade*size;
        polar(a,angle+u*.65*(j-1),r+u*.77,h*(.25+j*.29)+u*(1.8-.23*j)-1.45*u*u);
        b.copy(a).addScaledVector(art.right,.12*scale*cos(spin));
        b.y+=.12*scale*sin(spin);
        tip.copy(a).addScaledVector(art.right,-.23*scale*sin(spin));
        tip.y+=.23*scale*cos(spin);
        art.tone(j===1?0x72d7ff:0xd6ffff);
        art.triangle(a,b,tip,fade);
        art.glint(a,.066,sin(PI*shatter));
      }
    }
  }

  private weave(t:number,heal:boolean){
    const {art,a,b,c}=this;
    const rise=ease(t/.86),release=ease((t-1.68)/.72),fade=1-release;
    const pulse=.5+.5*cos(t*8);
    art.tone(heal?0x37ffbf:0xff8421);
    art.halo(a.set(0,.58,0),2.3,2.5,fade*(.45+.28*pulse));
    for(let i=0;i<2;i++){
      art.ring(a.set(0,.032+i*.015,0),(.95+i*.17)*ease(t/.42),.036,.85*fade);
    }
    for(let i=0;i<8;i++){
      const phase=i*tau/8,sign=heal&&i%2?-1:1;
      const length=ease((t-i*.034)/.91)*(heal?1:fade);
      let width=0;
      for(let j=0;j<=42;j++){
        const u=j/42,v=u*length;
        const angle=phase+sign*(v*5.8+t*(heal?1.6:.31));
        const radius=heal
          ?(.92-.79*v+.14*sin(v*9-t*3+phase))*fade
          :1.13-.7*ease(v*3)-.12*rise+.075*sin(16*v+i)+release*.34;
        polar(b,angle,radius,.047+v*(heal?1.8:1.36+.37*sin(i))+release*(heal?.35:0));
        const w=heal?.016+.009*sin(7*v+t*5+i):.093*(1-u)**.75;
        if(j){
          art.tone(heal?(i%2?0xffca52:0x2afab5):0x743219);
          art.beam(a,b,width,w,fade);
          art.tone(heal?0xfffbd0:0xffac39);
          art.beam(a,b,width*.35,w*.35,fade);
          if(!heal&&j%6===0){
            polar(c,angle+.15,radius+.22*length,b.y+.16*length);
            art.triangle(a,b,c,fade);
            art.beam(b,c,.013,0,fade);
          }
          if(j%7===0)art.glint(b,.067,fade*length*(.52+.48*sin(i+j-t*6)));
        }
        width=w;a.copy(b);
      }
      art.glint(b,.14,fade*length);
    }
    if(heal){
      art.tone(0xffefa9);
      const seal=fade*ease((t-.88)/.36);
      art.glint(a.set(0,1.84+.35*release,0),.24+.11*pulse,seal);
      art.halo(a,1.2,1.2,seal);
    }
  }
}
