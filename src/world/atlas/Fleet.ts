import { Color, Mesh, type Group } from 'three/webgpu';
import { worldMat } from '../../render/Look';
import { quad } from '../../render/creatures/Sculpt';
import { hash2 } from '../../core/math';
import { limb } from '../Botany';
import { cascade } from '../Orchard';
import { MAT_WOOD, type Collider, type ColliderWorld } from '../Colliders';
import type { DynamicWorld } from '../Dynamic';
import { GeoAcc, UNIT } from '../Geo';
import type { MapDef } from '../MapDef';
import type { NavGrid } from '../NavGrid';
import type { WonderSite } from '../Wonders';

const hull=0x513234,timber=0x80503d,oak=0xa97348,brass=0xefac44,banner=0x8a2739,canvas=0xffe4bd;
const light=new Color(1.86,.83,.18),sides=[-1,1];
const decks=new WeakMap<ColliderWorld,Collider[]>();
function swell(i:number,seconds:number){
  return .51*Math.sin(seconds*(.28+.02*(i%9))+i*1.5)+.49*Math.sin(seconds*Math.PI/65);
}
export function stepFleet(col:ColliderWorld,seconds:number){
  decks.get(col)?.forEach((c,i)=>{
    c.y1=1.77+swell(i,seconds);c.y0=c.y1-4.27;
  });
}

export function fleet(base:MapDef):MapDef{
  return {...base,id:'lanternfleet',name:'Lantern Fleet',biome:'Wreckers Coast',size:1800,
    description:'Take a boat or follow the memorial piers to the ceremonial flagship. Every lantern marks a missing passenger.',
    terrain:{seed:9117,base:1.58,amp:2.1,detail:.35,freq:.004,border:75,siteMin:2,siteMax:2,
      coast:{z0:6,z1:32},hills:[{x:-156,z:-161,r:74,h:84},{x:72,z:-186,r:109,h:92},{x:320,z:-155,r:75,h:56}]},
    water:{color:0x104d59,opacity:.9},weather:{allowed:['clear','fog','rain','overcast'],default:'clear',time:'sunset',precip:'rain'},
    lighting:{sun:0xffab7a,sky:0xa3aed4,fog:.78,exposure:1.05},
    hq:[{x:-416,z:-47},{x:416,z:-47}],objectives:[
      {id:'A',name:'Evacuation Fleet',x:-248,z:-5,r:24,site:'harbour'},
      {id:'B',name:'Floating Market',x:-86,z:1,r:22,site:'harbour'},
      {id:'C',name:'Ceremonial Flagship',x:0,z:70,r:20,site:'radio'},
      {id:'D',name:'Cliffside Lighthouse',x:102,z:-45,r:24,site:'harbour',raise:7},
      {id:'E',name:'Coastal Harbour',x:248,z:-5,r:24,site:'harbour'}],
    roads:[[[-416,-47],[-248,-5],[-86,1],[0,-21],[102,-45],[248,-5],[416,-47]],
      [[-270,-12],[-168,-73],[-53,-54],[141,-78],[269,-12]]],
    props:[{k:'lighthouse',x:109,z:-55},{k:'crane',x:241,z:-14},{k:'crane',x:-238,z:-12},
      {k:'house',x:-98,z:-12,w:11,d:9},{k:'house',x:-76,z:-12,w:12,d:8}],
    fields:[],trenches:[],groves:[{x:0,z:32,r:95,clear:true}],koth:2,
    vegetation:{...base.vegetation,treeA:'broad',treeB:'pine',forest:.74,lone:.002,bushes:360,grass:2200,rocks:170},
    buildings:{walls:[0xc69e72,0xb47854,0xceba91],roofs:[banner,0x2b5a61,hull]},
    vehicles:['boat','rover','truck'],spawns:sides.map(s=>({team:s<0?0:1,type:'boat',x:s*275,z:61,yaw:Math.PI})),
    modes:['conquest','invasion','sandbox']};
}

function lantern(a:GeoAcc,x:number,y:number,z:number){
  a.prim(UNIT.cyl,x,y,z,.48,.72,.48,light)
    .prim(UNIT.cyl,x,y+.36,z,.58,.12,.58,hull)
    .prim(UNIT.cyl,x,y-.36,z,.58,.12,.58,hull)
    .prim(UNIT.cone,x,y+.49,z,.55,.23,.55,brass)
    .prim(UNIT.cyl,x,y,z,.52,.032,.52,timber);
  for(const s of sides)a.box(x+.2*s,y,z,.038,.76,.39,hull);
}

function rig(a:GeoAcc,x:number,y:number,z:number,height:number){
  a.prim(UNIT.cyl,x,y+height*.5,z,.55,height,.55,hull)
    .box(x+1.9,y+height-.73,z,3.75,1.5,.16,banner)
    .prim(UNIT.cyl,x,y+height,z,.8,.36,.8,brass);
  for(const side of sides){
    limb(a,[x+5.4*side,y,z],[x,y+height*.9,z],.055,.045,timber);
    limb(a,[x,y,z+6*side],[x,y+height*.9,z],.055,.045,timber);
  }
  for(let i=0;i<3;i++){
    const top=y+height*(.47+i*.19),r=7-i;
    a.box(x,top,z,r*2,.25,.26,timber);
    for(let j=-5;j<5;j++){
      const u=x+r*j/5,v=x+r*(j+1)/5,dy=top-1.52*(1-j*j/25);
      limb(a,[u,dy,z],[v,top-1.52*(1-(j+1)**2/25),z],.054,.054,hull);
      if(j%2===0)lantern(a,u,dy-.47,z);
    }
    for(let k=-3;k<=3;k++)a.prim(UNIT.ico,x+k*r*.25,top-.16,z,r*.43,.91,.87,canvas);
    if(i===2||height>25){
      for(let j=0;j<8;j++){
        const u=x-r+j*r/4,v=u+r/4,lo=top-height*.138;
        const sag=(p:number)=>1.8*(1-((p-x)/r)**2);
        quad(a,[u,top,z],[u,lo,z+sag(u)],[v,lo,z+sag(v)],[v,top,z],j%2?canvas:0xf0c994);
        quad(a,[v,top,z],[v,lo,z+sag(v)],[u,lo,z+sag(u)],[u,top,z],canvas);
      }
    }
  }
}

export function buildFleet({acc,h}:Omit<WonderSite,'vista'>,col:ColliderWorld,nav:NavGrid,_dyn:DynamicWorld,group:Group){
  function anchor(a:GeoAcc,x:number,y:number,z:number){
    a.box(x,y,z,.14,3.31,.18,brass).box(x,y+.82,z,.14,.17,1.72,brass);
    for(const s of sides){
      limb(a,[x,y-1.46,z],[x,y-.83,z+1.3*s],.11,.11,brass);
      limb(a,[x,y-.83,z+s*1.3],[x,y-.18,z+s*1.51],.14,.08,brass);
    }
  }
  // Lanterns on the cliff trace the steps from the customs quay to
  // the archivist's high lookout, visible behind the floating market.
  for(let i=0;i<21;i++){
    const x=-55+i*6,z=-39-11*Math.cos(i*.61),a=acc(x,z),y=h(x,z),height=18+37*hash2(i,24);
    a.prim(UNIT.cyl6,x,y+.39*height,z,18,1.16*height,20,i%2?0x696576:0x55525f,.1,i)
      .prim(UNIT.ico,x,y+.95*height,z,18,5,16,0x596239);
    col.addBox(x,z,7,7,0,y-4,y+height);
    nav.blockRect(x,z,7,7,0);
    if(i%5===2){
      a.prim(UNIT.cyl,x,y+height+4,z,4,9,4,canvas).prim(UNIT.cone,x,y+height+11,z,7,5,7,banner)
        .prim(UNIT.cyl,x,y+height+8,z,4.25,2,4.25,light);
    }
    if(i%6===0){
      for(let j=0;j<9;j++)a.box(x+j*.62,y+height*.43,z+9.8,.74,height*.88,1.3,j%2?0x76aabe:0xafdaee,.04);
    }
  }
  // Boarding routes stay at quay height. The outer fleet moves independently.
  function pier(x:number,z:number,length:number,across=false){
    for(let n=0;n<length;n++){
      const u=x+(across?n:0),v=z+(across?0:n),a=acc(u,v);
      a.box(u,1.88,v,across?.98:5,.36,across?5:.98,n%2?oak:timber);
      if(n%8===0)for(const s of sides){
        const p=u+(across?0:s*2.46),q=v+(across?s*2.46:0);
        a.prim(UNIT.cyl,p,-.52,q,.45,7.9,.45,hull).prim(UNIT.cyl,p,3.19,q,.57,.31,.57,oak);
        if(n%16===0)lantern(a,p,3.94,q);
        else if(across&&n>0){
          a.box(p,2.05,q,.11,1.96,1.47,banner);
          a.box(p,2.31,q,.15,.59,.59,brass,Math.PI/4);
        }
        if(n+8<length){
          const dx=across?4:0,dz=across?0:4;
          limb(a,[p,3.09,q],[p+dx,2.67,q+dz],.07,.07,oak);
          limb(a,[p+dx,2.67,q+dz],[p+2*dx,3.09,q+2*dz],.07,.07,oak);
        }
        col.addBox(p,q,.22,.22,0,-4,3.4,MAT_WOOD);
      }
    }
    col.addBox(x+(across?(length-1)/2:0),z+(across?0:(length-1)/2),across?length/2:2.5,across?2.5:length/2,0,1.7,2.06,MAT_WOOD);
  }
  for(const x of [-248,-86,0,86,248])pier(x,-5,x===0?55:76);
  pier(-86,67,74,true);pier(13,67,74,true);
  // The pilots' quay connects the landing road with the produce stalls.
  // Leave the outer edge of the lower dock free for boats to moor.
  pier(-86,84,68,true);
  pier(-86,71,14);pier(-18,70,14);pier(-59,70,14);
  for(let i=0;i<6;i++){
    const x=-75+i*10,z=84,a=acc(x,z);
    for(const side of sides){
      const v=z+side*2.31;
      a.box(x,1.57,v,10,.4,.38,hull);
      limb(a,[x-3,1.58,v],[x+3,-.29,v],.18,.21,timber);
      limb(a,[x+3,1.58,v],[x-3,-.29,v],.18,.21,timber);
      for(let j=0;j<7;j++)a.box(x+j*.63,2.066,v-side*.48,.068,.02,.069,brass);
    }
  }
  for(const x of [-64,-39,-21]){
    const z=x===-21?111:94,a=acc(x,z);
    a.box(x,.26,z,7,.83,2.6,timber).box(x,.7,z,7.1,.15,2.66,oak);
    col.addBox(x,z,3.55,1.33,0,-.34,.77,MAT_WOOD);
    for(const s of sides){
      a.box(x,.91,z+s*1.26,7.11,.42,.18,hull)
        .box(x+3.58*s,.66,z,1.23,.87,2.42,timber,0,0,s*.36);
      a.box(x+1.66*s,.98,z,.76,.26,2.49,oak);
      a.prim(UNIT.cyl,x+s*2.9,1.13,z,.81,.94,.84,oak)
        .prim(UNIT.cyl,x+s*2.9,1.38,z,.87,.13,.87,hull);
    }
    lantern(a,x-2.8,2.04,z);
  }
  for(const x of [-78,-70,-63,-49,-36,-25]){
    const a=acc(x,84);
    for(const s of sides){
      const z=84+s*2.13;
      a.box(x,3.81,z,.24,4.23,.23,hull).box(x,5.95,z,1.85,.18,.25,oak);
      lantern(a,x+.68,5.27,z);
      for(let i=0;i<4;i++)a.prim(UNIT.cyl,x,2.26+i*.09,z,.42,.07,.42,0xcaa26f);
      if(x%3){
        const u=x+2.06;
        a.box(u,2.62,z,1.6,1.15,1.18,oak);
        for(const t of sides){
          a.box(u+t*.69,2.62,z,.13,1.27,1.27,hull)
            .box(u,2.62+t*.54,z,1.6,.13,1.27,hull);
          limb(a,[u-.68,2.16,z+t*.6],[u+.68,3.11,z+t*.6],.09,.09,timber);
        }
        col.addBox(u,z,.8,.59,0,2,3.24,MAT_WOOD);
      }
    }
  }
  // Broad companionways come right down to the water on the outside
  // of the market. Their shallow steps work for swimmers too.
  for(const s of sides){
    const x=s<0?-55:86,a=acc(x,75);
    for(let j=0;j<11;j++){
      const y=2.06-.215*j,z=(s<0?86.88:70.88)+.76*j;
      a.box(x,y-.16,z,4,.32,.75,j%2?timber:oak);
      col.addBox(x,z,2,.38,0,y-.32,y,MAT_WOOD);
    }
  }
  for(let j=0;j<15;j++){
    const x=-70+j*6,z=20+Math.cos(j*.45)*7,a=acc(x,z);
    const peak=22+20*hash2(j,97);
    a.prim(UNIT.cyl6,x,peak*.33,z,13,peak*1.32,18,j%2?0x626574:0x565461,.08,j*.86)
      .prim(UNIT.ico,x,peak,z,15,4.6,16,0x61733b);
    col.addBox(x,z,5,8,0,-6,peak);nav.blockRect(x,z,5,8,0);
    for(let k=0;k<5;k++){
      const top=peak*(.7+.26*hash2(k,j)),v=z+7+k;
      a.prim(UNIT.ico,x+k-2,top*.46,v,7,top*1.25,8,k%2?0x5e5961:0x77747a,.08,k)
        .prim(UNIT.ico,x+k-2,top,v,6,3,6,0x658043);
      if(k%2===0)a.prim(UNIT.cyl6,x+k-2,top+2.5,v,.55,6,.54,hull)
        .prim(UNIT.ico,x+k-2,top+5,v,5,4,5,0x547134);
    }
    if(j===7||j===10)for(let k=0;k<9;k++){
      const u=x+k*.49,v=z+13.3,y=peak*.79;
      a.box(u,y*.46,v,.6,y*1.08,1.4,k%3?0x64b5c2:0xb8ebf3,.068)
        .prim(UNIT.ico,u,.35,v+1.35,2,1.6,3.8,0xcfecf2);
    }
    if(j===6){
      a.prim(UNIT.cyl,x,peak+9,z,6,17,6,canvas)
        .prim(UNIT.cyl16,x,peak+17,z,8,.6,8,hull)
        .prim(UNIT.cyl,x,peak+19,z,5,3.8,5,light)
        .prim(UNIT.cone,x,peak+23,z,9,5,9,0x295260);
      for(let k=0;k<10;k++)a.prim(UNIT.cyl,x,peak+2+1.48*k,z,6.22,.28,6.22,timber);
    }
  }
  for(let j=0;j<5;j++){
    const x=-74+j*10,z=47+Math.sin(j)*4,a=acc(x,z),y=2+j%2*3;
    a.box(x,y*.5,z,9,y,9,hull).box(x,y+3.4,z,8,6.8,8,timber)
      .prim(UNIT.prism,x,y+8.56,z,10,3.64,10,j%2?banner:0x25565c);
    col.addBox(x,z,4.5,4.5,0,-4,y+7,MAT_WOOD);
    nav.blockRect(x,z,4.5,4.5,0);
    for(const s of sides){
      for(let k=-1;k<=1;k++){
        a.box(x+k*2.55,y+3.4+s*1.62,z,1.94,2.16,8.21,hull)
          .box(x+k*2.55,y+3.4+s*1.62,z,1.59,1.91,8.36,light)
          .box(x+k*2.55,y+3.4+s*1.62,z,.11,2,8.52,timber);
      }
      a.box(x,y+3.44+s*3.21,z,9,.36,9,hull);
      lantern(a,x+s*3.91,y+3,z+4.68);
    }
    cascade(a,x,y+3.58,z+4.52,8,0,1.22,'apple');
  }

  function vessel(x:number,z:number,flagship:boolean){
    const a=acc(x,z),width=flagship?26:13,len=flagship?52:31;
    a.box(x,-.45,z,width,4.52,len,hull).box(x,1.88,z,width+.35,.32,len+.35,timber);
    col.addBox(x,z,width/2,len/2,0,-3,2.04,MAT_WOOD);
    for(const s of sides){
      const edge=x+s*width*.5;
      a.box(edge,1.44,z,.25,.34,len,brass);
      for(let i=1;i<len;i+=3){
        const v=z-len/2+i;
        a.box(edge,.66,v,.33,.57,1.43,light);
        if(Math.abs(v-67)<3||!flagship&&Math.abs(v-z)<3)continue;
        a.box(edge,2.65,v,.22,1.46,.24,hull).box(edge,3.3,v,.16,.16,3,brass);
        col.addBox(edge,v,.14,1.48,0,2,3.4,MAT_WOOD);
      }
    }
    for(const t of (flagship?[-15,1,15]:[-7,7])){
      const u=flagship&&t===1?x-4:x;
      rig(a,u,2,z+t,flagship?36-Math.abs(t)*.41:18);
      col.addBox(u,z+t,.31,.31,0,2,flagship?33:20,MAT_WOOD);
      nav.blockRect(u,z+t,.35,.35,0);
    }
    if(flagship){
      // Deck skirts conceal the terrain pad used by the objective.
      for(const s of sides){
        const u=17*s;
        // A pair of low pilots' launches berth below the stern galleries.
        // The steps meet the outer walk, bypassing the crowded market.
        for(let k=0;k<10;k++){
          const y=2.04-.18*(k+1),q=z+16.84+k*.68;
          a.box(u,y-.13,q,3.48,.26,.658,k%3?oak:timber);
          col.addBox(u,q,1.74,.34,0,y-.26,y,MAT_WOOD);
        }
        a.box(u,-.17,z+25.8,5.4,.8,5.1,hull);
        col.addBox(u,z+25.8,2.7,2.55,0,-.57,.23,MAT_WOOD);
        for(let j=-4;j<=4;j++)a.box(u+.59*j,.24,z+25.8,.57,.09,5.16,j%2?oak:timber);
        for(const d of sides){
          const p=u+2.39*d;
          a.prim(UNIT.cyl,p,.22,z+27.86,.39,4.47,.39,hull);
          lantern(a,p,2.81,z+27.86);
          col.addCyl(p,z+27.86,.2,-2,2.56,MAT_WOOD);
          limb(a,[u+d*1.61,3.01,z+16.5],[u+d*1.61,1.17,z+23.47],.082,.082,brass);
          for(let j=0;j<4;j++){
            const q=z+16.58+2.28*j;
            a.box(u+d*1.61,2.41-.61*j,q,.16,1.34,.18,hull);
          }
        }
        a.box(u,1.75,z,8.4,.51,33,hull);
        col.addBox(u,z,4.2,16.5,0,1.48,2.01,MAT_WOOD);
        for(let j=0;j<33;j++){
          a.box(u,2,z-16+j,8.42,.11,.98,j%2?oak:timber);
          if(j%3===0)a.box(21*s,0,z-16+j,.38,6,.43,hull)
            .box(21*s,2.79,z-16+j,.45,.27,.48,brass);
        }
      }
      // Pendant lamps span the ceremonial approach. Each line sags towards the middle.
      for(const side of sides){
        for(const end of sides){
          const row=z+end*18;
          for(let i=0;i<16;i++){
            const at=(j:number):[number,number,number]=>[x+side*(13+2*j),19-8*j/16-4*Math.sin(Math.PI*j/16),row+(69.2-row)*j/16];
            const [u,y,w]=at(i);
            limb(a,at(i),at(i+1),.074,.074,timber);
            lantern(a,u,y-.46,w);
          }
        }
        const u=x+side*45;
        a.prim(UNIT.cyl,u,6,69.2,.45,10,.45,hull);
        for(const end of sides)limb(a,[u,11,69.2],[u,5.5,67+end*2.2],.08,.08,oak);
        col.addCyl(u,69.2,.25,2,11,MAT_WOOD);
      }
      // The main deck passes through a colonnade. Both gangways and
      // the north boarding route remain open under the lantern galleries.
      for(const s of sides){
        const u=x+11*s;
        for(let j=0;j<9;j++){
          const v=z-22+j*5.36;
          a.box(u,6.22,v,.61,8.7,.61,hull).box(u,6.34,v,.92,.51,.92,brass);
          a.box(x+13.67*s,8.96,v,.38,8.1,.32,oak)
            .box(x+13.74*s,8.96,v,.37,1.18,1.18,brass,Math.PI/4);
          if(Math.abs(v-67)>5){
            a.box(u,3.34,v,4.36,3.76,5.39,hull)
              .box(x+13.21*s,3.68,v,.17,1.04,2.4,oak)
              .box(x+13.31*s,3.68,v,.14,.81,1.93,light);
            col.addBox(u,v,2.18,2.69,0,1.26,5.22,MAT_WOOD);
            nav.blockRect(u,v,2.18,2.69,0);
          }
          col.addBox(u,v,.31,.31,0,2,10.5,MAT_WOOD);
          nav.blockRect(u,v,.31,.31,0);
          lantern(a,u+s*.45,5.44,v);
        }
        for(let j=0;j<2;j++){
          const y=7+j*4;
          a.box(u,y,z,5,3.9,48,hull).box(u,y+1.96,z,5.64,.39,48.47,brass);
          col.addBox(u,z,2.5,24,0,y-1.95,y+2.16,MAT_WOOD);
          for(let k=-10;k<=10;k++){
            const q=z+2.2*k;
            a.box(u,y,q,5.17,2.06,1.37,oak)
              .box(u,y,q,5.27,1.67,1.11,light)
              .box(u,y,q,5.36,.11,1.27,timber)
              .box(u,y,q,5.37,1.86,.09,timber);
          }
        }
        for(const t of sides){
          const q=z+21*t;
          a.box(u,15,q,5.4,5.1,5.6,timber).box(u,16.8,q,5.71,1.91,5.95,light)
            .prim(UNIT.cone4,u,20,q,9.11,5,9.11,0x30595a,0,Math.PI/4);
          a.box(x+13.97*s,9.74,q,.27,8.59,4.91,banner);
          anchor(a,x+14.22*s,10,q);
          limb(a,[x+12.8*s,13.5,q],[x,31,z+t*15],.08,.06,hull);
          for(let i=0;i<8;i++){
            const p=i/8,d=1-p,dx=x+s*12.8*d,y=13.5+17.5*p,v=q*d+(z+t*15)*p;
            if(i%2===0)lantern(a,dx,y-.43,v);
          }
          const end=z+26*t;
          for(let j=0;j<8;j++){
            const d=j/8,edge=13*(1-d);
            a.box(x+s*edge*.5,3.58+1.9*d,end+t*(j+.43),edge+.4,3.97,1.14,hull);
            a.box(x+s*edge,4.35+1.3*d,end+t*j,.41,.21,1.21,brass);
          }
          quad(a,[x+s*13,1.6,end],[x+s*13,5.3,end],[x,6.7,end+t*9],[x,-.5,end+t*5],hull);
          quad(a,[x,-.5,end+t*5],[x,6.7,end+t*9],[x+s*13,5.3,end],[x+s*13,1.6,end],hull);
          limb(a,[x+s*13,5.3,end],[x,6.7,end+t*9],.2,.2,brass);
          limb(a,[x,6.7,end+t*9],[x,15,end+t*11],.42,.22,brass);
        }
        // Boarded eaves, side bays and hanging silk break the long gallery facade.
        for(let j=-3;j<=3;j++){
          const q=z+j*4.95,u=x+s*14;
          a.box(u,13.7,q,3,.29,4.95,j%2?0x165059:banner,0,0,-s*.35);
          a.box(u+1.39*s,13.27,q,.28,.32,4.95,brass);
          if(j%2){
            a.box(u,10.75,q,.23,5.15,1.53,banner);
            a.box(u+.15*s,11.6,q,.16,.91,.91,brass,Math.PI/4);
          }
          lantern(a,u+s,12.42,q+1.86);
        }
        a.box(x+13.78*s,5.25,z,.49,.4,48.18,brass)
          .box(x+13.79*s,13.37,z,.56,.54,48.21,timber);
        for(let j=-7;j<=7;j++){
          const v=z+j*3;
          limb(a,[x+s*13.88,5.24,v],[x+s*11.52,1.52,v],.18,.26,oak);
          a.box(x+s*13.74,8.91,v,.64,.22,2.99,brass);
          if(j%2===0){
            const u=x+13.86*s;
            a.box(u,14.66,v,.26,2.72,.23,timber);
            lantern(a,u,16.34,v);
          }
        }
        for(let k=-7;k<=7;k++){
          const t=k/7;
          const y=15.7+2.3*t*t;
          if(k<7)limb(a,[x+13*s,y,z+t*20],[x+13*s,15.7+2.3*((k+1)/7)**2,z+(k+1)/7*20],.071,.071,hull);
          lantern(a,x+13*s,y-.52,z+t*20);
          if(k%2===0)a.box(x+s*12.96,y-1.42,z+t*20,.16,2.84,.16,timber);
        }
        // Two sloped companionways rise over the gangway to the pilot's gallery.
        const lane=x+s*6.42;
        for(let j=0;j<40;j++){
          const q=z+14-j*.57,y=2.04+(13.16-2.04)*(j+1)/40;
          a.box(lane,y-.11,q,3.69,.22,.562,j%3?oak:timber)
            .box(lane,y-.04,q+.24,3.71,.09,.087,brass);
          col.addBox(lane,q,1.84,.285,0,y-.22,y,MAT_WOOD);
          if(j%5===0){
            a.box(lane-1.79*s,y+.57,q,.16,1.51,.18,hull);
            limb(a,[lane-1.79*s,y+1.26,q],[lane-1.79*s,y+2.65,q-2.85],.074,.074,oak);
          }
        }
        for(const d of sides)limb(a,[lane+d*1.66,2.09,z+14],[lane+d*1.66,12.94,z-8.6],.18,.18,hull);
        a.box(lane,12.92,z-11.56,4.2,.48,6.21,timber);
        col.addBox(lane,z-11.56,2.1,3.1,0,12.68,13.16,MAT_WOOD);
        for(let j=-17;j<=17;j++){
          a.box(u,13.17,z+j,4.99,.04,.93,j%3?oak:timber);
          a.box(u+2.37*s,13.72,z+j,.15,1.25,.16,hull);
        }
        a.box(u+2.51*s,14.32,z,.28,.24,44,brass);
      }
      a.box(x,12.92,z-11.6,9,.48,4.41,timber);
      col.addBox(x,z-11.6,4.5,2.2,0,12.68,13.16,MAT_WOOD);
      for(const t of sides){
        for(let i=-4;i<=4;i++)a.box(x+i,13.76,z-11.6+t*2.12,.13,1.31,.18,oak);
        a.box(x,14.42,z-11.6+t*2.12,9.11,.16,.21,brass);
      }
      // Carved stern galleries flank the ship's raised beak.
      for(const side of sides){
        const p=x+side*5.26,q=z+27;
        a.box(p,7.11,q,8.73,5.17,4.78,hull)
          .box(p,9.81,q,9.26,.32,5.37,brass);
        col.addBox(p,q,4.36,2.39,0,4.52,9.97,MAT_WOOD);
        for(let j=-2;j<=2;j++){
          const u=p+j*1.53;
          a.box(u,7.82,q+2.46,1.16,2.12,.19,light)
           .box(u,7.82,q+2.61,.12,2.32,.14,timber)
           .box(u,7.82,q+2.61,1.28,.14,.14,timber);
          limb(a,[u,5.55,q+2.3],[u,1,q-1],.23,.31,brass);
        }
        for(let j=0;j<5;j++){
          const v=q-2+j*1.04;
          a.box(p+4.39*side,7.81,v,.21,2.09,.73,light);
        }
        limb(a,[p,10,q],[x,14,z+35],.21,.16,brass);
        lantern(a,p,10.6,q);
        for(let j=0;j<5;j++){
          const theta=j*.6283+(side>0?Math.PI:0);
          a.box(1.84*Math.cos(theta),15.5+1.84*Math.sin(theta),z+37,1.27,.32,.35,brass,0,0,theta+1.57);
          const u=side*(j+1)*1.48;
          limb(a,[u,10,q+2],[0,14.2-j*.45,z+36],.25,.33,brass);
          limb(a,[u,10,q+2],[0,14-j*.45,z+36],.63,.04,canvas);
        }
      }
      a.box(x,5,z+21,19,6,8,hull).box(x,8,z+21,20,.57,8.82,brass)
        .box(x,9.72,z+21,14,3.28,7.2,banner).prim(UNIT.prism,x,12.5,z+21,16,2.8,9,hull);
      col.addBox(x,z+21,9.5,4,0,2,11.5,MAT_WOOD);
      nav.blockRect(x,z+21,9.5,4,0);
      for(let i=-5;i<=5;i++)a.box(x+i*1.58,5.35,z+17,.94,2.36,.18,light);
    }
  }
  vessel(0,70,true);
  for(const s of sides){
    vessel(s*95,55,false);
    vessel(s*257,55,false);
    for(let j=0;j<4;j++){
      const x=s*(37+12*j),a=acc(x,67);
      a.box(x,5.2,67,8,.28,5.77,j%2?banner:canvas);
      for(const t of sides){
        a.box(x,3.62,67+2.2*t,.21,3.25,.21,timber);
        lantern(a,x,4.42,67+1.91*t);
        a.box(x,5.41,67+t*1.48,8.42,.17,3.38,j%2?banner:canvas,t*.27);
        for(const u of sides){
          a.box(x+3.57*u,3.59,67+t*2.25,.16,3.28,.16,hull);
          limb(a,[x+3.57*u,4.01,67+t*2.25],[x+2.46*u,5.14,67+t*2.25],.1,.1,timber);
        }
        if(j%2===0){
          a.box(x,1.9,67+t*4.42,9,.29,4.2,timber)
            .box(x,2.71,67+t*3.51,5.68,1.33,1.32,hull);
          col.addBox(x,67+t*4.42,4.5,2.1,0,1.72,2.04,MAT_WOOD);
          col.addBox(x,67+t*3.51,2.84,.66,0,2.04,3.38,MAT_WOOD);
          for(let i=-2;i<=2;i++)a.prim(UNIT.ico,x+i,3.51,67+t*3.51,1,.89,.97,i%2?0xd57832:0xd4b155);
        }
      }
    }
  }
  const fleet:Mesh[]=[],moving:Collider[]=[];
  decks.set(col,moving);
  for(let row=0;row<3;row++){
    for(let j=-7;j<=7;j++){
      const a=new GeoAcc();
      const x=j*45+hash2(row,j)*19,z=145+row*75+hash2(j,row)*28;
      a.box(x,-.55,z,12,4,30,hull).box(x,1.57,z,12.38,.4,30.5,oak);
      rig(a,x,1.77,z,20+hash2(j,row,9)*12);
      for(const s of sides){
        a.box(x+s*6,2.11,z,.28,.89,29,timber);
        for(let k=-3;k<=3;k++)lantern(a,x+s*6,2.97,z+k*4);
        for(const end of sides){
          const v=z+15*end;
          limb(a,[x+6*s,2,v],[x,4.5,v+end*8],.25,.25,brass);
          quad(a,[x+s*6,2,v],[x+s*6,-1,v],[x,-1,v+end*5],[x,4.5,v+end*8],hull);
        }
      }
      a.box(x,3.12,z-9,10,3,8,timber).box(x,4.86,z-9,11,.4,9,banner);
      for(let k=-2;k<=2;k++)a.box(x+1.7*k,3.5,z-9,1.03,1.2,8.05,light);
      moving.push(col.addBox(x,z,6,15,0,-2.5,1.77,MAT_WOOD));
      const mesh=new Mesh(a.build(),worldMat);
      group.add(mesh);fleet.push(mesh);
    }
  }
  stepFleet(col,0);
  return (seconds:number)=>{
    for(let i=0;i<fleet.length;i++){
      fleet[i].position.y=swell(i,seconds);
    }
  };
}
