import {stamp} from '../BotanicalStamps';
import { Color, ExtrudeGeometry, Shape } from 'three/webgpu';
import type { MapDef, Prop } from '../MapDef';
import { curtain } from '../maps/curtain';
import { MAT_WOOD, MAT_STONE } from '../Colliders';
import { UNIT, GeoAcc } from '../Geo';
import { evergreen } from '../Conifer';
import type { buildSunspire } from '../Sunspire';
import { smoothstep, lerp, clamp } from '../../core/math';

// The stair run and the two bypasses are cut into the same elevation field.
// Keep the hall, each landing and the side lodges level, including thresholds.
export function oathstoneHeight(x:number,z:number,base:number){
  const lateral=Math.abs(z);
  if(x<=61||x>=245||lateral>=176)return base;
  const rise=(from:number,to:number)=>clamp((x-from)/(to-from),0,1);
  let y=8+6*rise(105,117.5)+7*rise(122.5,137.5)+7.5*rise(142.5,157.5);
  const flanks=smoothstep(11,27,lateral);
  const terrace=8+8*rise(88,107.5)+7*rise(125,137.5)+5.5*rise(155,162.5);
  y=lerp(y,terrace,flanks);
  // A low frozen tributary below the timber span. The spine between the
  // abutments carries the path graph all the way across the ice cut.
  const cut=smoothstep(13,5,Math.abs(x-95))*smoothstep(3,10,lateral);
  y=lerp(y,.14,cut);
  const mask=smoothstep(61,82,x)*smoothstep(245,195,x)*smoothstep(104,62,lateral);
  const crest=100+14*Math.sin(x*.048)+8*Math.cos((x+z)*.064);
  const buttress=1-smoothstep(13,62,Math.abs(lateral-crest));
  const fold=17*Math.sin(.107*x+.061*z)+8*Math.sin(.19*x-.13*z)+3*Math.cos(.52*x+.19*z);
  const ridge=buttress*smoothstep(61,97,x)*smoothstep(245,197,x)*smoothstep(62,81,lateral)*
    smoothstep(176,146,lateral)*(50+fold);
  return lerp(base,y,mask)+ridge;
}

export function oathstone(base:MapDef):MapDef {
  const props:Prop[]=[];
  const roads=[[[-262,0],[-176,0],[-133,0],[-89,-15],[-58,-15],[-45,9],[0,9],
    [42,0],[86,0],[135,0],[177,0],[262,0]]];
  for(const [x,z,side] of [[-26,9,-1],[59,0,1]]){
    const breach=curtain(props,x,z,side,300,2);
    roads.push([[x-28,z],[x-17,breach],[x+9,breach],[x+23,z]]);
  }
  for(const s of [-1,1]){
    props.push({k:'tower',x:75,z:s*27},
      {k:'chalet',x:-144,z:s*56},{k:'crates',x:-94,z:-15+s*8,s:4},
      {k:'depotcrate',x:9,z:9+s*11},{k:'aidpost',x:86,z:s*37});
  }
  return {...base,id:'oathstone',name:'Oathstone Hall',size:600,season:'Winter',
    description:'Cross the frozen river and climb the timber terraces to the ancestral hall. Two clans tell different stories of the same evacuation.',
    terrain:{...base.terrain,seed:1841,base:7,amp:7,detail:.55,siteMin:7,siteMax:7,
      river:{x:-176,a1:10,f1:.015,a2:6,f2:.01,p2:0,ford:-95},border:126,
      hills:[{x:152,z:0,h:14,r:123},{x:165,z:-104,h:52,r:62},{x:81,z:130,h:52,r:58},
        {x:-67,z:-143,h:53,r:77},{x:259,z:125,h:67,r:88}]},
    objectives:[
      {id:'A',name:'Frozen Crossing',x:-176,z:0,r:18,site:'bridge'},
      {id:'B',name:'Timber Village',x:-89,z:-15,r:19,site:'village'},
      {id:'C',name:'Clan Courtyard',x:0,z:9,r:19,site:'court',raise:3},
      {id:'D',name:'Mountain Gate',x:86,z:0,r:19,site:'court',raise:1},
      {id:'E',name:'Oathstone Hall',x:177,z:0,r:12,site:'court',raise:21.5}],
    roads,props,groves:roads[0].map(([x,z])=>({x,z,r:36,clear:true})),
    lighting:{...base.lighting,sun:0xffd599,snow:.86},
    weather:{...base.weather,time:'sunset',default:'clear'},
    modes:['siege','conquest','sandbox']};
}

const wood=0x673722, bark=0x41202a, pine=0x995130, gold=0xf5b64a, red=0xa3253d;
const stone=0x68697b, snow=0xf5f2fa, glow=new Color(2.24,.83,.18);
const signs=[-1,1];

// A rack of curved beams and progressively shorter tines, viewed from the valley.
function antlerProfile(){
  const p=new Shape();
  p.moveTo(0,-.16);p.bezierCurveTo(1.75,1.54,4.35,.12,4.35,3.24);
  p.quadraticCurveTo(4,1.8,3.48,1.71);
  for(let j=2;j>=0;j--){
    const u=1.17+j*.94,v=.94+j*.27;
    p.quadraticCurveTo(u+.77,v+1.21,u-.16,v+2.21);
    p.quadraticCurveTo(u+.35,v+1.16,u+.05,v+.18);
    if(j)p.lineTo(u-.53,v-.05);
  }
  p.quadraticCurveTo(.51,.79,0,.26);p.closePath();
  return new ExtrudeGeometry(p,{depth:.16,bevelSize:.032,bevelThickness:.034,bevelSegments:1,curveSegments:6}).translate(0,0,-.08);
}
const antler=antlerProfile();
function rack(a:GeoAcc,x:number,y:number,z:number,k:number){
  for(const side of signs)a.prim(antler,x,y,z,k,k,k,gold,0,side*Math.PI/2,0,.045);
}

export const buildOathstone:typeof buildSunspire=({acc,h,smoke},col,nav)=>{
  const firs=[0,1,2].map(seed=>{
    const tree=new GeoAcc();
    evergreen(tree,'snowpine',1,seed+11);
    return tree;
  });
  function fir(a:GeoAcc,i:number,x:number,y:number,z:number,k:number){
    if(stamp(a,'snowpine',x,y,z,k,i*2.4))return;
    const tree=firs[i];
    for(let j=0;j<tree.pos.length;j+=3){
      a.pos.push(x+tree.pos[j]*k,y+tree.pos[j+1]*k,z+tree.pos[j+2]*k);
      a.nor.push(tree.nor[j],tree.nor[j+1],tree.nor[j+2]);
      a.col.push(tree.col[j],tree.col[j+1],tree.col[j+2]);
    }
  }
  // Beyond the eastern map boundary, three stepped ice shelves frame the hall.
  // The dark basalt beneath the ice extends into the mountain ring.
  for(let tier=0;tier<3;tier++){
    const x=307+tier*10,z=-68-tier*5,top=29+tier*25,a=acc(x,z);
    for(let j=-5;j<=5;j++){
      const v=z+j*8, t=top+Math.max(0,Math.abs(j)-1)*(6+3*Math.cos(j*11));
      a.prim(UNIT.cyl6,x+10,t/2-6,v,21,t+12,15,j%2?0x53617b:0x676b81,0,j*.42);
      a.prim(UNIT.cyl6,x+10,t,v,22,1.8,15,snow,0,j*.42);
    }
    for(let j=-7;j<=7;j++){
      const v=z+j*1.6, drop=31+3*Math.cos(j*7);
      a.box(x,top-drop/2,v,4,drop,1.72,j%3?0x6eb4d9:0xbde5f2);
      a.box(x+5,top+.72,v,14,1.8,1.72,0xbde5f2);
      a.prim(UNIT.cone,x-2,top-5,v,1.8,13+7*Math.cos(j*9),2,snow,Math.PI);
    }
  }
  function lodge(x:number,z:number,l:number,w:number,height:number,role:string){
    const a=acc(x,z), y=h(x,z), royal=role==='hall', front=x-l/2;
    function solid(px:number,pz:number,dx:number,dz:number,top:number,c:number,bottom=-.5){
      a.box(px,y+(bottom+top)/2,pz,dx,top-bottom,dz,c);
      col.addBox(px,pz,dx/2,dz/2,0,y+bottom,y+top,MAT_WOOD);
      if(bottom<=0)nav.blockRect(px,pz,dx/2,dz/2,0);
    }
    const gap=royal?7:3.7;
    if(royal){
      for(let j=0;j<56;j++){
        const u=front+j*.5+.25;
        a.box(u,y+.016,z,.49,.075,w,[wood,0x77432f,0x854c35,0x684137][j%4]);
      }
      a.box(x,y+.067,z,l,.035,4.5,red);
      for(const s of signs){
        a.box(x,y+.09,z+s*2.08,l,.025,.12,gold);
        for(let j=0;j<16;j++){
          const v=z+s*(4.55+.46*j);
          a.box(front-.32,y+3.53,v,.12,7.08,.42,j%2?0x79402d:0x683726);
        }
        for(const v of [1,6.58,7.59])a.box(front-.43,y+v,z+s*8.1,.23,.45,8,bark);
        for(let k=0;k<4;k++){
          const v=z+s*(8.25+k*.72);
          a.box(front-.44,y+4.76,v,.19,2.56,.57,glow);
          for(const t of signs)a.box(front-.56,y+4.76+t*.54,v,.08,.11,.68,bark);
        }
        for(const v of [5.25,11.18]){
          a.box(front-.56,y+4,z+s*v,.56,8,.56,pine);
          for(let j=0;j<4;j++)a.box(front-.88,y+1.38+j*1.65,z+s*v,.13,.49,.49,gold,.785);
        }
      }
      for(const u of [-9,0,9]){
        a.box(x+u,y+6.82,z,.36,.47,13,bark);
        a.prim(UNIT.cyl16,x+u,y+5.38,z,3.36,.25,3.36,gold);
        for(let j=0;j<10;j++){
          const t=j*Math.PI/5,px=x+u+1.45*Math.sin(t),pz=z+1.45*Math.cos(t);
          a.box(px,y+5.8,pz,.25,.69,.25,glow);
        }
      }
    }
    for(const s of signs){
      const edge=z+s*w/2;
      // Open both ends of the nave and a side door on each flank.
      for(const t of signs){
        solid(x+t*l/2,z+s*(w+gap)/4,.55,(w-gap)/2,height,wood);
        solid(x+t*(l+4)/4,edge,(l-4)/2,.5,height,pine);
      }
      solid(x,edge,4,.5,height,wood,3);
      solid(x+s*l/2,z,.55,gap,height,bark,royal?5:3);
      for(let i=0;i<=4;i++){
        const u=front+l*i/4;
        if(i!==2){
          a.box(u,y+height/2,edge,.73,height+.5,.76,bark);
          for(const v of [.4,height-.5])a.box(u,y+v,edge,.81,.24,.83,gold);
        }
        if(i===4)continue;
        const mid=u+l/8;
        a.box(mid,y+height-.98,edge,l/5,1,.56,glow);
        for(const n of [-1,0,1])a.box(mid+n*l/16,y+height-.98,edge,.1,1.1,.61,bark);
      }
      // Timber scarf joints, stone shoes and hanging clan silks.
      const p=z+s*(gap/2+.5), scale=royal?2:1;
      if(!royal){
        const fx=front-1.53;
        for(let j=0;j<4;j++){
          const offset=(j+.5)*w/9;
          const tall=(w+2.6)*.35-.7*offset;
          a.box(fx-.16,y+height+tall/2,z+s*offset,.21,tall,.19,bark);
          if(j<3)a.box(fx-.09,y+height+tall*.43,z+s*(offset+.48),.18,tall*.51,.62,glow);
        }
        a.box(fx-.29,y+height+.19,z+s*w*.24,.43,.29,w*.52,pine);
        a.box(fx-.39,y+height+1.72,z+s*1.41,.27,.34,4,pine,s*.78);
        a.box(front-.29,y+.6,z+s*(w+gap)/4,.37,.92,(w-gap)/2,stone);
        for(const b of [1.35,2.45,3.5]){
          a.box(x,y+b,edge+s*.29,l,.15,.18,wood);
          a.box(front-.32,y+b,z+s*(w+gap)/4,.16,.14,(w-gap)/2,pine);
        }
      }
      a.box(front-.36,y+height/2,p,.74,height,.74,pine);
      for(const v of [.45,1.22,height-.4])a.box(front-.36,y+v,p,.89,.24,.89,gold);
      const b=z+s*(gap/2+w/7);
      a.box(front-.5,y+height*.61,b,.12,height*.65,scale,red);
      a.box(front-.51,y+height*.94,b,.15,.15,scale*1.27,gold);
      rack(a,front-.6,y+height*.6,b,.1*scale);
      for(const j of signs)a.box(front-.58,y+height*.61,b+j*scale*.45,.05,height*.64,.06,gold);
      a.box(front-.79,y+2.1,p,.42,.73,.42,glow);
      a.prim(UNIT.cone4,front-.79,y+2.64,p,.9,.44,.9,bark,0,Math.PI/4);
      if(royal){
        for(const t of [-9,-3,3,9]){
          const q=z+s*6;
          solid(x+t,q,1.18,1.18,height,bark);
          for(const v of [.55,1,6.6,7.2])a.box(x+t,y+v,q,1.42,.28,1.42,gold);
          for(const r of signs)a.box(x+t+r*1.15,y+height-1.1,q,3.6,.48,.48,pine,0,0,r*.76);
        }
        for(const t of signs)solid(x+t*6,z+s*9,7,1.4,1,pine);
      }else{
        for(const t of signs){
          const u=x+t*l*.28,v=edge-s*1.15;
          solid(u,v,l*.31,1.5,.8,wood);
          if(role==='barracks')a.box(u,y+.91,v,l*.3,.2,1.4,s===1?red:snow);
          if(role==='kitchen')a.prim(UNIT.cyl,u,y+1.12,v,.88,.65,.88,stone);
          if(role==='stable')a.box(u,y+1.16,v,l*.28,.72,1.44,0xd8a751);
          if(role==='workshop')for(let j=0;j<4;j++)a.box(u-.6+j*.4,y+1,v,.3,.4,1,stone);
        }
      }
    }
    for(let i=0;i<(royal?3:1);i++){
      const span=w+2.6-i*6, depth=l+3-i*3, rise=span*.35, level=y+height+i*4.5;
      a.prim(UNIT.prism,x,level+rise/2,z,span,rise,depth,wood,0,Math.PI/2);
      for(const s of signs){
        const slope=s*Math.atan(.7),len=Math.hypot(span/2,rise);
        a.box(x,level+rise/2+.14,z+s*span/4,depth+.3,.42,len+.3,snow,slope);
        for(const t of signs){
          const u=x+t*(depth/2+.22);
          a.box(u,level+rise/2,z+s*span/4,.48,.7,len+1.55,pine,slope);
          a.box(u+t*.25,level+rise/2,z+s*span/4,.07,.16,len+1.6,gold,slope);
        }
        a.box(x,level,z+s*span/2,depth+.88,.5,.52,bark);
        const eave=s*span/2;
        for(let j=0;j<7;j++){
          const u=x+depth*(j/6-.5);
          a.box(u,level-.23,z+eave,.29,.33,1.14,wood);
          a.box(u,level-.68,z+eave-s*.63,.27,.26,1.94,pine,-s*.68);
          if(j%2===0)a.prim(UNIT.cone,u,level-.81,z+eave+s*.55,.14,1.32,.22,0xb1daf0,Math.PI);
        }
        for(const u of [x-depth/2,x+depth/2]){
          a.box(u,level+.27,z+eave+s*.56,.39,.39,2.17,gold,-s*.86);
          a.prim(UNIT.ico,u,level+1,z+eave+s*1.29,.57,.72,.48,gold);
        }
        if(royal&&i===0){
          const fx=x-depth/2;
          // A carved central knot and brass rosettes under the snow line.
          for(let j=0;j<18;j++){
            const v=.83+j*.67;
            a.prim(UNIT.ico1,fx-.45,level+rise-.7*v-.5,z+s*v,.27,.4,.4,j%3?gold:red);
            for(const t of signs)a.box(fx-.53,level+rise-.7*v-.47,z+s*v,.13,.11,.59,pine,t*.64);
          }
          for(let j=0;j<3;j++)for(const t of signs){
            a.box(fx-.57,level+3.22+j*1.21+t*.31,s*.34,.17,.11,.94,gold,.77*t*s);
          }
          for(let j=0;j<6;j++){
            const v=z+s*(3.9+j*1.43);
            a.prim(UNIT.cone,fx-.32,level-.21,v,.26,.74+j%3*.31,.28,0xd3f2ff,Math.PI);
          }
          for(let j=0;j<19;j++){
            const v=(j+.5)*.64, high=rise-.7*v;
            a.box(fx-.06,level+high/2,z+s*v,.14,high,.6,j%2?wood:0x7f442b);
            if(j>=4&&j<=12)a.box(fx-.17,level+high*.42,z+s*v,.16,high*.57,.44,glow);
          }
          for(const t of [1,2,3])a.box(fx-.29,level+t,z+s*(6.25-t*.69),.24,.18,12.5-t*1.38,bark);
          a.box(fx-.35,level+rise/2-.94,z+s*span/4,.27,.31,len-2,pine,slope);
          for(const t of [-1,1])
            a.box(fx-.54,level+4.32+t*1.45,z+s*.81,.28,.24,3.48,gold,s*t*1.065);
        }
      }
      a.box(x,level+rise+.32,z,depth+1,.52,.54,gold);
      if(i===2||role==='workshop')rack(a,x-depth/2-.48,level+rise,z,royal?1.46:.61);
    }
    col.addBox(x,z,l/2+1,w/2+1,0,y+height,y+height+1,MAT_WOOD);
    if(royal){
      // The shrine threshold and gable repeat the carved gate in miniature.
      for(const s of signs){
        a.box(front-1.43,y+6.12,z+s*2.23,3.13,.41,5.44,pine,s*.51);
        a.box(front-1.43,y+6.39,z+s*2.23,3.19,.19,5.49,snow,s*.51);
        a.box(front-3.07,y+6.14,z+s*2.23,.19,.32,5.68,gold,s*.51);
        solid(front-2.54,z+s*4,.55,.55,5.12,bark);
        for(const v of [.31,1.13,4.51])a.box(front-2.54,y+v,z+s*4,.72,.28,.72,gold);
        a.box(front-2.62,y+4.1,z+s*3.25,.31,.44,2.7,pine,s*.78);
        for(const k of [-9,-3,3,9]){
          const v=z+s*6;
          for(let i=0;i<4;i++)for(const t of signs){
            a.box(x+k-.65,y+2.3+i*1.04+t*.24,v,.16,.11,.79,gold,t*.69);
          }
          a.box(x+k,y+3.7,v-s*.72,.42,.96,.39,glow);
        }
        for(let k=0;k<7;k++){
          const u=x+k*3.65-11;
          a.prim(UNIT.cyl,u,y+3.56,z+s*11.6,2.1,.29,2.1,k%2?red:pine,Math.PI/2);
          a.prim(UNIT.ico,u,y+3.56,z+s*11.36,.67,.67,.52,gold);
        }
      }
      solid(x+9,z+3.9,2.5,2.6,1,gold);
      solid(x+10,z+3.9,.52,2.6,4,red);
      rack(a,x+9.7,y+3.5,z+3.9,.52);
    }else if(role==='kitchen'||role==='workshop'){
      a.box(x+3,y+height+2,z+2,1.3,6,1.3,stone);
      smoke(x+3,y+height+5,z+2,'chimney');
    }
  }
  const granite=0x938680,iron=0x35303b,bronze=0xb26929;
  function pier(x:number,z:number,base:number,top:number,w:number){
    const a=acc(x,z);
    a.box(x,(base+top)/2,z,w,top-base,w,stone);
    for(const [v,k] of [[base+.4,1.2],[top-.58,1.13],[top,1.28]])a.box(x,v,z,w*k,.4,w*k,granite);
    a.box(x,top+.25,z,w*1.28,.15,w*1.28,snow);
    if(w>3)for(let j=0;j<9;j++){
      const v=base+1+j*1.23;
      a.box(x,v,z,w+.12,.069,w+.12,iron);
      a.box(x-w*.5,v+.59,z+(j%2?.57:-.57),.19,1.12,1.37,j%3?0x756e72:0x83797c);
    }
    col.addBox(x,z,w/2,w/2,0,base,top+.33,MAT_STONE);
    nav.blockRect(x,z,w/2,w/2,0);
  }
  function beacon(x:number,z:number,y:number,k:number){
    const a=acc(x,z);
    a.prim(UNIT.cyl,x,y+.52*k,z,1.4*k,1.05*k,1.4*k,stone);
    a.prim(UNIT.cyl,x,y+1.14*k,z,1.86*k,.28*k,1.86*k,iron);
    a.prim(UNIT.cyl,x,y+1.62*k,z,1.4*k,.76*k,1.4*k,glow);
    for(let j=0;j<8;j++){
      const t=j*Math.PI/4;
      a.box(x+.85*k*Math.cos(t),y+1.61*k,z+.85*k*Math.sin(t),.12*k,1.14*k,.13*k,iron);
    }
    a.prim(UNIT.cyl,x,y+1.94*k,z,1.91*k,.16*k,1.91*k,bronze);
    for(const t of [-1,0,1])a.prim(UNIT.cone,x+t*.38*k,y+2.21*k,z,.74*k,(1.48-.58*Math.abs(t))*k,.72*k,glow,.18*t);
  }
  function banner(x:number,z:number,y:number,len:number,width:number){
    const a=acc(x,z);
    a.box(x,y,z,.25,.28,width+.65,bronze);
    a.box(x,y-len/2,z,.11,len,width,red);
    for(const t of signs){
      a.box(x-.09,y-len/2,z+t*width*.45,.06,len,.061,gold);
      a.box(x-.09,y-len+.24,z+t*width*.22,.07,.08,width*.49,gold,t*.38);
    }
    rack(a,x-.14,y-len*.53,z,width*.097);
  }
  // A framed portal above the frozen stream. The side courts provide
  // alternate approaches beyond the destructible mountain gate below.
  const portal=acc(120,0);
  for(const s of signs){
    pier(120,s*6,11,23,3.6);
    pier(120,s*16.5,11,23,3.3);
    beacon(120,s*16.5,23.24,1.2);
    for(let j=0;j<7;j++){
      for(let k=0;k<4;k++){
          if(j>=2&&j<=4&&k>=2)continue;
          const n=(j*5+k*11)%7;
        portal.box(120,11.5+j*1.49,s*(8.35+1.77*k),2.5+.043*n,1.45,1.73,
          [0x696171,0x6d6d7d,0x806f70,0x84787a][n%4]);
      }
    }
      col.addBox(120,s*9.24,1.25,1.77,0,11,22,MAT_STONE);
      col.addBox(120,s*12.78,1.25,1.77,0,18.2,22,MAT_STONE);
      nav.blockRect(120,s*9.24,1.25,1.77,0);
      for(const t of signs){
        portal.box(118.43,16.16,s*(12.75+t*1.73),.52,4.74,.32,pine);
        portal.box(118.42,17.42,s*(12.75+t*1.17),.48,.29,1.76,wood,-.76*t*s);
      }
      portal.box(118.41,18.39,s*12.75,.72,.61,4.22,wood);
      portal.box(118.41,18.77,s*12.75,.89,.16,4.32,snow);
    for(const v of [21.5,22.5,23.7])portal.box(120,v,s*11,3,.27,8,wood);
    for(let j=0;j<7;j++)portal.box(118.66,22.7,s*(8+j),.3,2,.32,pine);
      banner(118.1,s*9.41,23.76,7,2.4);
    for(let j=0;j<3;j++)for(const t of signs)for(const r of signs)
      portal.box(118.12,15.68+j*2.4+t*.57,s*6+r*.49,.15,.19,1.56,bronze,-t*r*.86);
    portal.box(118,20.87,2.65*s,.74,.61,6.74,pine,.66*s);
    portal.box(117.58,20.87,2.65*s,.1,.22,6.74,gold,.66*s);
  }
  portal.box(120,22,0,4.2,2.35,9,bark);
  portal.box(120,23.22,0,4.62,.36,12,snow);
  col.addBox(120,0,2,4.4,0,20.83,23.46,MAT_WOOD);
  rack(portal,117.5,23,0,1.15);
  portal.prim(UNIT.ico,117.5,22.16,0,.92,2.05,1.62,0xf5d2a3);
  portal.prim(UNIT.cone,117.5,20.99,0,1.4,2.39,1.37,0xf5d2a3,Math.PI);
  // Shelf outcrops continue below the eaves. Leave the outer alleys clear
  // beside each row of houses.
  for(const s of signs){
    // Two frozen falls below the stables run over fractured terraces.
    for(let i=0;i<22;i++){
      const z=s*(24+i*1.36),x=104.2+1.46*Math.cos(i*1.8),p=acc(x,z);
      const cap=h(x,z)+1.21+.97*Math.sin(i*1.8);
      p.prim(UNIT.ico1,x,cap*.47,z,6,cap*1.28,5.83,i%2?0x746a74:stone,.13,i*.37);
      p.prim(UNIT.ico1,x,cap,z,5.85,2.4,5.06,snow,.05,i);
      if(i%12>5)continue;
      for(let j=-2;j<=2;j++){
        const u=x-2.24-.31*Math.cos(j),w=z+j*.32;
        p.prim(UNIT.cyl6,u,cap*.59,w,.91,cap*.89,.69,j%2?0xb0d6ed:0x89bde6,0,0,-.12);
        p.prim(UNIT.cone,u-.18,cap-1.8,w,.61,4.1+1.7*Math.sin(i+j),.81,snow,Math.PI);
        p.prim(UNIT.ico,u-.82,cap*.15,w,3.18,2.7,2.38,0xdbecff);
      }
    }
    for(const [x,v,k] of [[110,22,3.8],[109,26,2.2],[127,30,2.1],[132,18,2.4],
      [138,22,2.6],[143,19,1.7],[152,15,1.7],[157,35,2.2],[158,40,3],[189,17,4.2],
      [75,16,1.3],[83,28,2.1],[186,36,4.9],[132,50,3.1],[129,61,4.5]]){
      const z=s*v,p=acc(x,z),y=h(x,z),f=1+Math.sin(x+z)*.25;
      for(let j=0;j<6;j++){
        const u=x+Math.sin(j*2.4)*k,w=z+k*Math.cos(j*2.4);
        const t=h(u,w)+k*(1+Math.cos(j+x)*.4);
        const foot=Math.min(h(u-k,w-k),h(u+k,w+k),h(u,w))-k*2;
        p.prim(UNIT.ico1,u,(t+foot)/2,w,k*2.18,t-foot,k*2.25,j%2?stone:granite,.16,j*.44);
        p.prim(UNIT.ico,u,t-k*.27,w,k*1.77,k*.79,k*1.78,snow,.13,j*.44);
      }
      const size=k*.42*f;
      fir(p,x%3,x,y+.36*k,z,size);
      fir(p,(x+1)%3,x+k*.81,y+.1*k,z+k,size*.67);
      col.addBox(x,z,k*1.38,k*1.37,0,y-k*3,y+2*k);
      nav.blockRect(x,z,k*1.4,k*1.4,0);
    }
    for(let j=0;j<12;j++){
      const x=99+j*9,z=s*(73+6*Math.cos(j*2.3)),p=acc(x,z),top=34+18*Math.sin(j*.54)+j*2;
      p.prim(UNIT.cyl6,x,top/2,z,15,top,18,stone,0,j*.37);
      p.prim(UNIT.cyl6,x,top,z,15.33,1,18.15,snow,0,j*.37);
      if(j%3===2)for(let k=-2;k<=2;k++){
        const v=z-s*7,drop=top*.7+k;
        p.box(x+k,top-drop/2,v,1.11,drop,3,k%2?0xbde9fc:0x97cce7);
        p.prim(UNIT.cone,x+k,top-4,v-s*1.4,1.54,9+k,1.37,snow,Math.PI);
      }
      col.addBox(x,z,7.2,7.8,0,-1,top);
      nav.blockRect(x,z,7.2,7.8,0);
    }
  }
  // Sparse distant pines crown the higher ridge.
  for(const sign of signs){
    for(let j=0;j<25;j++){
      const x=84+j*5.25,z=sign*(79+7*Math.sin(j*.56)),v=h(x,z),p=acc(x,z);
      const k=4+2*Math.sin(j*1.05);
      p.prim(UNIT.ico1,x,v-2,z,k*2.2,25,k*2,0x555367,.08,j);
      p.prim(UNIT.ico1,x,v+7,z,k*1.94,6,k*1.62,snow,.2,j);
      if(j%2===1)for(let tier=0;tier<5;tier++){
        const span=4.9-tier*.72;
        p.prim(UNIT.cone,x,v+10+tier*1.39,z,span,4.4,span,0x183c40,0,j);
        p.prim(UNIT.cone,x,v+10.44+tier*1.39,z,span*.89,4.3,span*.89,snow,0,j);
      }
    }
    for(let j=0;j<17;j++){
      const x=77+Math.sin(2.41*j)*3.4,z=sign*(7+j*1.22),v=h(x,z),p=acc(x,z);
      p.prim(UNIT.ico1,x,v-.41,z,3.31,1.65,2.74,snow,.1,j);
      for(let r=-2;r<=2;r++){
        const t=1+.43*Math.sin(3.16*j+r);
        p.prim(UNIT.cyl6,x+.22*r,v+.63,z,.066,1.4*t,.066,bark,0,0,-.36*r);
        for(let n=0;n<4;n++)p.prim(UNIT.ico,x+r*.42+.13*Math.sin(n),v+.77+t*.38+.12*Math.cos(n),z+.11*Math.sin(n+j),.17,.16,.17,n===1?0xff9261:red);
      }
    }
  }
  // Each baggage sledge has a stamped register. Walkers left their worn
  // boots on the bench outside the clan courtyard.
  for(const [x,z] of [[-86,-20],[-91,-10],[80,-29]]){
    const y=h(x,z),p=acc(x,z);
    for(const s of signs){
      p.box(x,y+.24,z+s*.71,3.7,.19,.15,bark);
      p.box(x-1.96,y+.52,z+s*.71,.96,.19,.15,bark,0,0,-.79);
      p.box(x,y+.66,z+s*.71,3.52,.21,.19,pine);
      for(const t of signs)p.box(x+t*1.34,y+.59,z+s*.71,.2,.96,.2,wood);
    }
    p.box(x,y+.78,z,3.36,.22,1.49,pine);
    p.box(x,y+1.27,z,2.81,.8,1.25,wood);
    for(const u of [-1,0,1])p.box(x+u,y+1.29,z,.13,.88,1.32,bronze);
    p.box(x+.53,y+1.73,z,.71,.061,.64,0xffedc3);
    p.prim(UNIT.cyl,x+.71,y+1.78,z+.16,.18,.044,.18,red);
    col.addBox(x,z,1.84,.78,0,y,y+1.72,MAT_WOOD);
    nav.blockRect(x,z,1.84,.78,0);
  }
  const bench=acc(2,4),by=h(2,4);
  bench.box(2,by+.59,4,3.25,.23,1,wood);
  for(const s of signs){
    bench.box(2+s*1.35,by+.25,4,.24,.58,.92,bark);
    for(const t of signs){
      const x=2+s*.71+t*.15;
      bench.box(x,by+.83,4,.23,.26,.46,bark);
      bench.box(x,by+1.08,3.9,.24,.32,.26,wood);
      bench.box(x,by+1.24,3.9,.27,.06,.28,0xc2a084);
    }
  }
  col.addBox(2,4,1.63,.5,0,by,by+.71,MAT_WOOD);
  nav.blockRect(2,4,1.63,.5,0);
  // High clan walks cross the water upstream and downstream. The 12 m
  // spacing from the main avenue gives either flank a separate way through.
  for(const side of signs){
    const z=side*12,walk=acc(96,z);
    for(let j=0;j<72;j++){
      const x=82.25+j*.5,v=8+.0875*(j+1);
      walk.box(x,v-.14,z,.5,.28,3.84,j%6?pine:wood);
      col.addBox(x,z,.25,1.92,0,v-.28,v,MAT_WOOD);
      for(const t of signs){
        const w=z+1.85*t;
        walk.box(x,v-.46,w,.52,.48,.28,bark);
        walk.box(x,v+1.16,w,.53,.19,.23,wood,0,0,.173);
        walk.box(x,v+1.28,w,.53,.06,.25,snow,0,0,.173);
        col.addBox(x,w,.25,.12,0,v,v+1.24,MAT_WOOD);
        if(j%4===0){
          walk.box(x,v+.49,w,.25,1.58,.27,pine);
          walk.box(x,v+1.21,w,.33,.19,.35,bronze);
          walk.prim(UNIT.ico,x,v+1.43,w,.48,.21,.55,snow);
        }
        if(j%16===8){
          pier(x,w,.05,v+.12,.92);
          if(t===side){
            walk.box(x,v+2.01,w,.26,4,.26,wood);
            banner(x-.16,w,v+3.62,2.25,1.22);
            rack(walk,x,v+4,w,.28);
          }
        }
      }
    }
    for(let i=0;i<19;i++){
      const x=95+4.4*Math.sin(i*1.8),w=side*(8+i*2.5),v=h(x,w);
      const k=1+.52*Math.sin(i*12);
      walk.prim(UNIT.ico1,x,v-.04,w,2.18*k,1.32*k,2.5*k,i%2?stone:granite);
      walk.prim(UNIT.ico1,x,v+.34*k,w,2*k,.62*k,2.49*k,snow);
      walk.prim(UNIT.ico,94,.31,w,7.7,.15,4.8,i%2?0x92bfc9:0x8eb2c7);
      for(let j=-1;j<=1;j++)walk.prim(UNIT.ico,95+j*1.72,.44,w,.95,.2,1.8,0xd4efff,.06,i+j);
    }
  }
  const deck=acc(95,0);
  for(let j=0;j<40;j++)deck.box(85.25+j*.5,8.026,0,.484,.125,8.6,j%2?wood:pine);
  for(const s of signs){
    const z=s*4.18;
    deck.box(95,7.74,z,20,.75,.51,bark);
    for(const y of [8.53,9.21])deck.box(95,y,z,20,.21,.21,pine);
    col.addBox(95,z,10,.18,0,6.9,9.34,MAT_WOOD);
    nav.blockRect(95,z,10,.18,0);
    for(let j=0;j<=4;j++){
      const x=85+j*5;
      pier(x,z,.15,9.41,.81);
      if(j===0||j===4)beacon(x,z,9.7,.72);
      else if(j===2){
        deck.box(x,11.86,z,.34,4.84,.34,wood);
        rack(deck,x,14.18,z,.48);
        banner(x-.24,z,13.8,3.25,1.61);
      }
      if(j===4)continue;
      for(const t of signs){
        deck.box(x+2.5,8.84,z,4.6,.13,.17,bronze,0,0,t*.15);
        deck.box(x+2.51+t*1.34,6.76,z,3.48,.34,.43,wood,0,0,-t*.65);
      }
    }
    for(const x of [137.5,157.5]){
      for(let j=0;j<8;j++){
        const z=s*(6+j*3.25),p=acc(x,z),top=h(x,z);
        if(j===2)continue;
        p.box(x,top-1.6,z,2,3.35,3.29,j%2?stone:granite);
        p.box(x,top+.06,z,2.2,.22,3.35,snow);
        p.box(x,top+.84,z,.36,1.55,.36,bark);
        for(const r of [.67,1.4])p.box(x,top+r,z,.24,.21,3.35,pine);
        col.addBox(x,z,.17,1.61,0,top-.39,top+1.49,MAT_WOOD);
        nav.blockRect(x,z,.17,1.61,0);
        if(j%3===0){
          pier(x,z,top-2,top+1.5,1.1);
          beacon(x,z,top+1.78,.74);
        }
      }
    }
    for(const [from,to] of [[105,117.5],[122.5,137.5],[142.5,157.5]]){
      for(let u=from;u<to;u+=.5){
        const p=acc(u,0),v=h(u+.5,0);
        p.box(u+.25,v-.13,s*1.85,.504,.38,3.7,u%1?snow:granite);
        if((u-from)%2.5===0)p.box(u,v+.48,s*3.83,.31,1.44,.32,wood);
      }
      const dy=h(to,0)-h(from,0);
      acc(from,0).box((from+to)/2,h(from,0)+dy/2+1.3,s*3.83,Math.hypot(to-from,dy),.21,.29,pine,0,0,Math.atan2(dy,to-from));
    }
  }
  lodge(177,0,28,24,8,'hall');
  lodge(-98,-32,14,10,4,'stable');
  lodge(-79,-31,15,11,5,'workshop');
  lodge(-92,3,17,12,4.8,'kitchen');
  rack(acc(59,0),58,h(59,0)+8.1,0,1);
  for(const s of signs){
    lodge(1,9+s*23,21,13,5.8,'barracks');
    lodge(173,s*25,17,11,6,'workshop');
    lodge(146,s*33,13,12,6.2,'barracks');
    lodge(116,s*36,14,12,5.25,'stable');
    lodge(116,s*53,15,11,4.76,'workshop');
    lodge(147,s*52,14,11,6.2,'kitchen');
    for(const u of [-154,-110,17,73,122,156]){
      const v=s*6+(u===17?9:u===-110?-15:0),y=h(u,v),a=acc(u,v);
      a.prim(UNIT.cyl,u,y+.8,v,1.4,2.1,1.4,stone);
      a.prim(UNIT.cyl,u,y+1.91,v,1.8,.44,1.8,bark);
      for(const t of [-1,0,1])a.prim(UNIT.cone,u+t*.38,y+2.56,v,.74,1.5-.6*Math.abs(t),.72,glow,.18*t);
      col.addBox(u,v,.72,.72,0,y,y+2.12,MAT_STONE);
      nav.blockRect(u,v,.72,.72,0);
    }
  }
};
