import { woodland } from '../WoodlandBark';
import { Color, DoubleSide, Mesh, MeshBasicNodeMaterial, type Group, Vector2, Shape, LatheGeometry, ExtrudeGeometry, TorusGeometry } from 'three/webgpu';
import { cameraPosition, max, mix, positionGeometry, vec3 } from 'three/tsl';
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three/webgpu';
import type { MapDef } from '../MapDef';
import type { Match } from '../../sim/Match';
import type { buildSunspire } from '../Sunspire';
import { GeoAcc, UNIT } from '../Geo';

export function hollow(base:MapDef):MapDef {
  return {...base,id:'hollow',name:'Hollow Cathedral',size:700,biome:'Black Marsh',
    description:'Follow the old pilgrimage road past the drowned graves. When the water remembers the cathedral, watch the three bells behind the nave.',
    hq:[{x:-293,z:0},{x:293,z:0}],modes:['survival','conquest','sandbox'],vehicles:[],
    terrain:{seed:517,base:2,amp:3,detail:.34,freq:.01,border:45,siteMin:1,siteMax:1,
      ponds:[{x:2,z:55,r:24,depth:1.04},{x:-110,z:45,r:44,depth:.61},{x:77,z:-45,r:29,depth:.82},
        {x:0,z:-35,r:13,depth:1.7},{x:-218,z:-69,r:81,depth:2},{x:161,z:118,r:58,depth:2}]},
    water:{color:0x0d2c35,opacity:.84},lighting:{sun:0xffd7aa,sky:0xc3e1ff,fog:1.4,exposure:1.1},
    weather:{allowed:['fog','overcast','clear','rain'],default:'fog',time:'morning',precip:'rain'},
    objectives:[{id:'A',name:'Flooded Cemetery',x:-106,z:21,site:'court',r:20},
      {id:'B',name:'Cathedral Nave',x:0,z:0,site:'court',r:15},
      {id:'C',name:'Bell Keeper’s Village',x:119,z:-15,site:'village',r:22}],koth:1,
    roads:[[[-293,0],[-106,21],[-41,0],[0,0],[119,-15],[293,0]],
      [[-106,21],[-56,77],[-20,68],[-11,43],[0,16]],[[119,-15],[54,41],[24,71],[-20,68]]],
    trenches:[],fields:[],groves:[{x:0,z:0,r:49,clear:true},{x:2,z:55,r:32,clear:true}],
    vegetation:{...base.vegetation,treeA:'dead',treeB:'broad',forest:.56,bushes:610,grass:4600,hay:false},
    palette:{...base.palette,grassA:0x435a45,grassB:0x465538,dirt:0x817966,forest:0x273c36,wet:0x203632},
    buildings:{walls:[0x544234,0x756956],roofs:[0x21403c,0x324249]},
    props:[{k:'boat',x:13,z:52},{k:'boat',x:-96,z:42},...[-1,1].flatMap(s=>[
      {k:'house' as const,x:111,z:-15+s*18,w:12,d:9},{k:'house' as const,x:132,z:-15+s*13,w:10,d:7},
      {k:'hut' as const,x:153,z:-15+s*22}])]};
}

const stone=0x687084, chalk=0xc7bca5, dark=0x30384e, bark=0x473839, moss=0x465939;
const cyan=new Color(.044,.62,.91), fire=new Color(2,.8,.28), pink=new Color(.48,.031,.32);
const sides=[-1,1],pi=Math.PI;

// Project the lost facade through the eye onto the water plane. Ordinary depth
// testing masks the shore and passing actors without a second rendering pass.
const memory=new MeshBasicNodeMaterial({vertexColors:true,side:DoubleSide,transparent:true,depthWrite:false,opacity:.35});
const luminousGlass=new MeshBasicNodeMaterial({vertexColors:true});
const eye=max(.01,cameraPosition.y);
const target=vec3(positionGeometry.x,positionGeometry.y.negate(),positionGeometry.z);
// Keep the proxy a few centimetres above the depth-writing water surface.
memory.positionNode=mix(cameraPosition,target,eye.div(eye.add(max(.01,positionGeometry.y)))).add(vec3(0,.065,0));

export function buildHollow(...[site,col,nav,_dyn,group]:[...Parameters<typeof buildSunspire>,Group]){
  const {acc,h}=site, a=acc(0,0), floor=h(0,0);
  const lights=new GeoAcc();
  function pillar(x:number,z:number,height:number,w=2){
    const y=h(x,z),p=acc(x,z);
    p.box(x,y+height/2-.4,z,w,height+.8,w,stone);
    for(const v of [.45,1.1,height-1,height])p.box(x,y+v,z,w+.58,.43,w+.58,chalk);
    p.prim(UNIT.cone4,x,y+height+1.97,z,w*1.45,4,w*1.45,dark,0,pi/4);
    col.addBox(x,z,w*.5,w*.5,0,y-.6,y+height);
    nav.blockRect(x,z,w*.5,w*.5,0);
  }
  function arch(g:GeoAcc,x:number,z:number,start:number,r:number,rise:number,width:number,side=false){
    for(const sign of sides){
      let u=sign*r,v=start;
      for(let j=1;j<=9;j++){
        const t=j/9,p=sign*r*(1-t*t),q=start+rise*t;
        const len=Math.hypot(p-u,q-v),angle=Math.atan2(v-q,p-u);
        if(side)g.box(x,(q+v)/2,z+(p+u)/2,width,len+.12,width,j%2?stone:chalk,Math.atan2(p-u,q-v));
        else g.box(x+(p+u)/2,(q+v)/2,z,len+.12,width,width,j%2?stone:chalk,0,0,-angle);
        u=p;v=q;
      }
    }
  }
  const petal=new Shape();
  petal.moveTo(.72,0);
  petal.bezierCurveTo(1.72,-.12,2.35,-1.48,3.65,0);
  petal.bezierCurveTo(2.35,1.48,1.72,.12,.72,0);
  const glassLeaf=new ExtrudeGeometry(petal,{depth:.1,bevelSize:.015,bevelThickness:.022,bevelSegments:1,curveSegments:9});
  const lead=new TorusGeometry(1,.045,6,36).toNonIndexed();
  function rose(g:GeoAcc,z:number){
    g.prim(UNIT.cyl16,0,21,z,8,.42,8,dark,pi/2);
    for(let j=0;j<16;j++){
      const t=j*pi/8;
      g.prim(glassLeaf,0,21,z+.31,1,.74,1,j%2?pink:cyan,0,0,t);
      g.prim(glassLeaf,0,21,z+.45,.69,.35,1,j%2?cyan:pink,0,0,t);
      g.box(Math.cos(t)*4,21+Math.sin(t)*4,z,1.72,.48,.82,chalk,0,0,t+pi/2);
    }
    for(const r of [.86,3.69,4.29])g.prim(lead,0,21,z+.53,r,r,1,r>4?chalk:dark);
    g.prim(UNIT.ico1,0,21,z+.43,1.62,1.62,.5,cyan);
  }
  for(const s of sides){
    for(let j=-2;j<=2;j++){
      const z=j*9;
      pillar(8*s,z,j===2?25:16+3*Math.cos(j*4+s));
      pillar(15*s,z,8+2*Math.sin(j+s));
      if(j!==2){
        arch(a,s*8,z+4.5,9,4.5,6,1,true);
        if(j!==s)arch(a,s*15,z+4.5,5,4.5,5,.85,true);
      }
    }
    for(let j=0;j<4;j++){
      const u=s*(29+j*10);
      pillar(u,18,9-j,1.32);
      if(j<3)arch(acc(u,18),u+s*5,18,5,5,5,.87);
    }
    for(let j=0;j<5;j++){
      const x=s*(14+j*2),z=18+j*.65;
      a.box(x,14-j*2.9,z,6,1.7,1.75,bark,0,0,-s*.95);
      a.prim(UNIT.ico,x,15-j*2.9,z,3.8,1.8,2.1,moss);
    }
    for(let j=0;j<4;j++){
      const u=s*(6+j*.68);
      a.box(u,5.9,18+j*.4,.67,11,.8,j%2?chalk:stone);
      arch(a,0,18+j*.4,11.4,Math.abs(u),5+j*.64,.72);
    }
    col.addBox(s*6.5,18.7,1,1,0,floor,11);
    nav.blockRect(s*6.5,18.7,1,1,0);
    for(let j=0;j<14;j++){
      const x=s*(5.8+j*.27),z=20+j*.32,v=h(x,z);
      a.prim(UNIT.cyl6,x,v+.38,z,.22,.82,.22,chalk).prim(UNIT.ico,x,v+.9,z,.22,.47,.22,fire);
    }
  }
  arch(a,0,18,17,8,12,1.5);
  arch(a,0,-18,8,8,11,1.36);
  rose(lights,18.62);
  for(let j=-2;j<=1;j++){
    const z=j*9;
    arch(a,0,z,12,8,9,1.04);
    if(j!==0)for(const s of sides){
      a.box(4*s,17,z+4.5,12,.97,9.02,dark,0,0,-s*.82);
      a.box(8*s,12,z+4.5,.7,2.77,9.02,stone);
      for(const u of [1.4,3.5,6.1])a.box(s*u,21.66-u*1.09,z+4.5,.34,.56,9.12,chalk);
    }
  }
  for(let j=-5;j<=5;j++){
    const top=17-.28*j*j;
    a.box(j*1.1,(top+3)/2,-18,1.16,top-3,.84,dark);
    for(let n=4;n<top-.1;n+=1){
      lights.box(j*1.1,n+.47,-17.52,.89,.936,.22,(n+Math.abs(j))%5?cyan:pink);
    }
    for(let v=4;v<top;v+=2)a.box(j*1.1,v,-17.22,1.18,.13,.32,chalk);
  }
  a.box(0,1.41,-18,13.96,1.9,.99,stone);
  col.addBox(0,-18,7,.51,0,-2,2.42);
  nav.blockRect(0,-18,7,.51,0);
  for(const s of sides){
    for(let j=0;j<8;j++){
      const x=s*(4.3+j*.42);
      for(let n=-4;n<5;n++)lights.box(x,19+n*.89,18.14,.33,.82,.27,(n+j)%3?cyan:pink);
      a.box(x,19.4,18.02,.44,12.1,.34,dark);
    }
    for(let j=0;j<7;j++){
      const x=s*(1+j*1.26),v=29.9-j*1.26;
      a.box(x,v,18,1.51,3,2.36,stone);
      a.prim(UNIT.ico,x,v+1.45,18,2.41,1.02,2.84,moss);
    }
    // Votive figures stand in niches between the arch and the roots.
    const x=10.8*s;
    pillar(x,18,16,2.34);
    a.prim(UNIT.cone,x,7,20,3.41,9,3.09,chalk);
    a.prim(UNIT.ico1,x,10.46,20,1.74,2.55,1.39,chalk);
    a.prim(UNIT.ico,x,10.42,20.58,1.23,1.54,.76,dark);
    a.box(x,2.27,20,3.74,2.54,3.44,stone);
    col.addBox(x,20,1.87,1.79,0,1,11);
    nav.blockRect(x,20,1.87,1.79,0);
    for(const t of sides){
      a.box(x+t*.66,8.64,20.44,.73,2.72,.82,chalk,0,0,-t*.38);
      a.prim(UNIT.ico,x+t*.44,8.08,21.09,.85,.87,.87,chalk);
    }
    lights.prim(UNIT.ico,x,8.64,21.23,1.07,1.25,1.02,cyan);
    for(let k=0;k<4;k++){
      const z=10-k*6;
      a.box(5*s,1.71,z,2.33,.23,.93,bark);
      a.box(5*s,2.14,z+.42,2.37,1.04,.24,bark);
      for(const t of sides)a.box(s*5+t*.88,1.36,z,.23,.91,.8,bark);
      col.addBox(s*5,z,1.21,.5,0,1,2.67);
      nav.blockRect(s*5,z,1.21,.5,0);
      a.prim(UNIT.cyl,s*6.7,2.47,z,.34,3.2,.34,stone);
      a.prim(UNIT.cyl,s*6.7,4.08,z,.95,.38,.95,chalk);
      a.prim(UNIT.ico,s*6.7,4.67,z,.36,.96,.36,fire);
    }
    for(let j=0;j<9;j++){
      const x=s*(4.26+j*.43),z=63+3*Math.sin(j*2.61),u=acc(x,z);
      u.prim(UNIT.cyl6,x,.04,z,.71,.09,.62,moss,0,j);
      if(j%2)lights.prim(UNIT.ico,x,.24,z,.22,.59,.22,cyan);
    }
    const u=acc(s*11,52);
    for(let k=0;k<46;k++){
      const z=33+k,x=s<0?-9:11;
      u.box(x,.47,z,3,.26,.98,k%3?bark:stone);
      if(k%4===0){
        u.prim(UNIT.cyl6,x+s*1.29,.15,z,.34,3.43,.34,bark);
        u.box(x+s*1.29,1.54,z+2,.18,.13,4.19,bark);
      }
    }
    col.addBox(s<0?-9:11,55.5,1.5,23,0,.28,.6);
    for(const z of [31,48,73]){
      const x=(z===73?15:22)*s,y=h(x,z),p=acc(x,z);
      // This pigment is also used for benches and rails. Tint only the trees.
      const trunk=woodland?(s<0?0x685847:0x6e5b46):bark;
      p.prim(UNIT.cyl6,x,y+5,z,2.64,13,2.6,trunk,0,0,-s*.09);
      for(let j=-2;j<=2;j++){
        p.prim(UNIT.cyl6,x+j,y+2,z-1,1.32,7,1.41,woodland?0x534f34:bark,.3,-j*.24,j*.48);
        p.prim(UNIT.cyl6,x+j*1.7,y+10,z+j,1.22,9,1.16,trunk,.31,0,-j*.55);
        p.prim(UNIT.ico1,x+j*3.11,y+13+Math.cos(j),z+j*1.81,9,3.64,8.43,moss);
        for(let k=0;k<4;k++){
          const u=x+j*3.11+k*.79,t=z+j*1.81+2*Math.sin(k*6+j);
          p.prim(UNIT.cone,u,y+11+Math.cos(j),t,.89,3+2*Math.sin(j*4+k),.91,moss,Math.PI);
        }
      }
      col.addBox(x,z,1.26,1.28,0,y-1,y+9);
      nav.blockRect(x,z,1.26,1.28,0);
    }
    for(let k=0;k<8;k++){
      const x=s*(12.5+k*.27),v=14.5-k*1.6;
      a.prim(UNIT.ico,x,v,20,4.38,2.75,3.6,bark);
      a.prim(UNIT.ico,x,v+1.34,21,3.1,1.24,2.21,moss);
      a.prim(UNIT.ico,x,v+1.81,22,.17,.47,.17,fire);
    }
    for(let j=0;j<5;j++){
      const x=s*(3.88+j*.24),z=25+j*1.6;
      a.prim(UNIT.cyl6,x,h(x,z)+.47,z,.56,1.4,.54,stone);
      a.prim(UNIT.ico,x,h(x,z)+1.37,z,.23,.56,.21,fire);
    }
  }
  for(const s of sides){
    for(let j=0;j<6;j++){
      const x=s*(12+j)+1,z=27+j*8,y=h(x,z);
      const p=acc(x,z);
      p.prim(UNIT.cyl6,x,y+1.34,z,.68,3.3,.68,bark);
      p.prim(UNIT.cyl6,x,y+2.94,z,.88,.22,.88,stone);
      (j%2?lights:p).prim(UNIT.ico,x,y+3.37,z,.42,.91,.42,j%2?cyan:fire);
      col.addBox(x,z,.34,.34,0,y,y+3);
    }
    for(let j=0;j<4;j++){
      const x=s*(9+j*.19);
      a.box(x,8,18.69,.56,14,1.26,stone);
      a.box(x,14.7,18.7,.62,.56,1.46,chalk);
    }
    for(let k=0;k<4;k++){
      const z=k*9-13.5;
      a.box(8.3*s,6,z,.27,10,3.8,dark);
      for(let j=-1;j<=1;j++){
        lights.box(8.1*s,6,z+j*1.15,.17,8.8,1,j?cyan:pink);
        for(let v=3;v<=10;v+=2)for(const t of sides)
          a.box(7.91*s,v,z+j*1.15,.22,.14,2.22,dark,t*1.07);
      }
      col.addBox(8.3*s,z,.14,1.9,0,1,11);
      nav.blockRect(8.3*s,z,.14,1.9,0);
    }
  }
  const chimes=[-12,0,12].map(x=>{
    const v=h(x,-13);
    a.box(x,v+2.65,-13,3,.31,.35,bark);
    for(const s of sides)a.box(x+s*1.35,v+1.3,-13,.25,2.65,.33,bark);
    const g=new GeoAcc();
    g.prim(UNIT.cyl6,0,-.75,0,1.1,1.25,1.1,0xb18a58);
    g.prim(UNIT.cyl,0,-1.3,0,1.6,.23,1.6,0xe8b967);
    g.prim(UNIT.ico,0,-1.57,0,.45,.64,.45,cyan);
    const chime=new Mesh(g.build(),luminousGlass);
    chime.position.set(x,v+2.65,-13);
    group.add(chime);
    for(let k=0;k<2+x/12;k++)lights.prim(UNIT.ico,x+(k-(1+x/12)/2)*.52,v+3.08,-13,.32,.51,.32,cyan);
    col.addBox(x,-13,1.5,.24,0,v,v+2.8);
    nav.blockRect(x,-13,1.5,.24,0);
    return chime;
  });
  // Broken belfry, with the main bell still hanging from the oak headstock.
  for(const s of sides)for(const t of sides)pillar(22+s*3.6,12+t*3.6,s===t?31:26,2.18);
  const bronze=new GeoAcc();
  bronze.box(0,0,0,8.6,1,1,bark);
  const bellMould=new LatheGeometry([[0,-.34],[.67,-.37],[1.12,-.63],[1.41,-1.03],
    [1.54,-1.72],[1.63,-2.74],[1.86,-3.69],[2.19,-4.79],[2.67,-5.42],[3.04,-5.73],
    [3.09,-5.93],[3.01,-6.05],[2.72,-6.05],[2.32,-5.51],[1.91,-4.73],[1.38,-2.85],[0,-1.58]]
    .reverse().map(([x,y])=>new Vector2(x,y)),48).toNonIndexed();
  bronze.prim(bellMould,0,0,0,1,1,1,0x946035,0,0,0,.025);
  for(const [r,v] of [[1.54,-1.68],[1.57,-1.91],[2.06,-4.27],[2.19,-4.73],[3.04,-5.78]])
    bronze.prim(lead,0,v,0,r,r,1,0xf7ce82,pi/2);
  bronze.prim(UNIT.ico1,0,-6.54,0,1.2,1.8,1.2,dark);
  for(let j=0;j<18;j++){
    const t=j*pi/9;
    bronze.prim(UNIT.ico,1.85*Math.cos(t),-3.64,1.85*Math.sin(t),.42,1.12,.42,0xffd385);
  }
  const greatBell=new Mesh(bronze.build(),luminousGlass);
  greatBell.name='Linn’s answering bell';
  greatBell.position.set(22,26,12);
  group.add(greatBell);
  for(const s of sides){
    const x=s*10.8;
    arch(a,x,20.64,11,2.25,4.74,.71);
    arch(a,x,20.72,11,1.82,4.04,.42);
    for(const t of sides){
      a.prim(UNIT.cyl,x+2.26*t,6.52,20.65,.68,9.1,.68,chalk);
      for(let k=0;k<4;k++)a.prim(UNIT.cyl,x+2.26*t,3.1+2.55*k,20.65,.93,.27,.93,stone);
    }
    for(let j=0;j<13;j++){
      const v=4+j*1.6;
      a.box(s*8.14,v,18.82,2.3,.27,2.4,j%3?stone:chalk);
      for(const t of sides)a.box(s*8.14+.58*t,v+.77,20.05,.27,1.25,.34,chalk);
    }
    arch(a,22,12+s*3.6,25,3.6,6,1.01);
    arch(a,22+s*3.6,12,25,3.6,6,1.01,true);
  }
  for(let k=0;k<24;k++){
    const t=k*pi/12,c=Math.cos(t),s=Math.sin(t);
    lights.prim(UNIT.ico,3.64*c,21+3.64*s,19.18,.34,.58,.21,k%2?cyan:pink,0,0,t);
    a.box(2.46*c,21+2.46*s,19.21,.11,2.89,.16,dark,0,0,t+pi/2);
  }
  for(let j=0;j<4;j++)for(let k=0;k<7;k++){
    const x=-128+k*7,z=7+j*8,v=h(x,z),p=acc(x,z);
    if(k===3)continue;
    p.box(x,v+.86,z,.91,1.86,.51,stone,0,0,.12*Math.sin(j+k));
    p.box(x,v+1.26,z,1.74,.43,.57,chalk);
    col.addBox(x,z,.49,.28,0,v,v+1.82);
    nav.blockRect(x,z,.49,.28,0);
  }
  // Floating candle flowers follow each jetty. Keep a dark lane down the
  // centre so the reflected rose remains legible.
  for(const side of sides){
    const p=acc(side*9,63);
    for(let i=0;i<39;i++){
      const x=side*(5.7+1.3*Math.sin(i*2.39)),z=39+i*.98;
      p.prim(UNIT.cyl,x,.083,z,.92,.07,.7,i%2?0x859947:0x478963,0,i*1.43);
      if(i%4===1)for(let j=0;j<6;j++){
        const t=j*pi/3;
        lights.prim(UNIT.ico,x+.14*Math.cos(t),.18,z+.14*Math.sin(t),.25,.14,.13,j%2?cyan:chalk,0,-t,.34);
      }
    }
    for(let i=0;i<4;i++){
      const x=side*(side===1?12.27:10.27),z=37+i*12;
      p.box(x,3.31,z,.28,6.72,.27,bark);
      p.box(x+side*.99,6.44,z,2.52,.21,.24,chalk);
      p.box(x+side*1.24,4.61,z,1.76,3.63,.14,0x8e355e);
      p.prim(UNIT.cone4,x+side*1.24,2.32,z,2.28,1.12,.17,0x8e355e,pi);
      lights.box(x+side*1.24,4.7,z+.11,.07,2.3,.06,chalk);
      for(let j=0;j<12;j++){
        const t=j*pi/6;
        lights.box(x+side*1.24+.51*Math.cos(t),4.84+.51*Math.sin(t),z+.13,.08,.28,.09,chalk,0,0,t);
      }
    }
    for(let j=0;j<36;j++){
      const u=side*(14.29+j*.31),v=14-j*.33,w=20+j*.13;
      a.prim(UNIT.ico1,u,v,w,2.84,2.84,3.1,j%3?bark:0x54373d,.34,j*.6);
      a.prim(UNIT.ico,u,v+1.24,w+.17,2.41,1.06,2.56,j%3?moss:0x98ae46);
      a.prim(UNIT.cone,u,v+.29,w+1.42,.56,1.32+2*Math.sin(j)**2,.41,moss,pi);
    }
  }
  const proxy=new GeoAcc();
  // The buttress roots follow the upper arch before splitting around
  // the two niches. Smaller runners feed into the water by each jetty.
  for(const s of sides){
    for(let j=0;j<6;j++){
      const curve=new CatmullRomCurve3([[3,28,18],[8,24,19],[11,17,19],[15,13,21],
        [17,8,24],[14,4,25],[17,1,31],[16,-.5,38]].map(([x,v,z],k)=>
        new Vector3(s*(x+.91*Math.cos(k+j*1.4)),v+.41*j,z+1.2*Math.sin(j+k))));
      const tube=new TubeGeometry(curve,62,j===0?1.28:.34+j*.04,9,false).toNonIndexed();
      a.prim(tube,0,0,0,1,1,1,j%2?0x845542:0x714036,0,0,0,0);
      for(let n=1;n<28;n++){
        const {x,y,z}=curve.getPoint(n/29);
        a.prim(UNIT.ico,x,y+.48,z,.92,.53,1.2,n%3?0x748c42:moss,.27,n);
        if(n%4===0)lights.prim(UNIT.ico,x,y+.88,z+.61,.14,.25,.18,cyan);
      }
    }
    for(let j=0;j<34;j++){
      const x=s*(13.6+Math.sin(j)*1.21),z=34+j*1.26,y=h(x,z);
      const rock=acc(x,z);
      rock.prim(UNIT.ico1,x,y-.22,z,2.29,1.46,1.92,j%2?stone:chalk,.21,j);
      rock.prim(UNIT.ico,x,y+.29,z,2.04,.68,1.78,moss,.29,j);
    }
  }
  rose(proxy,18);
  arch(proxy,0,18,17,8,12,1.5);
  arch(proxy,0,18,11,6,5.4,1);
  for(const s of sides){
    proxy.box(8*s,13,18,2,25,2,chalk);
    for(let j=0;j<6;j++){
      const x=s*(4.42+j*.52);
      for(let k=0;k<7;k++)proxy.box(x,16+k,18,.38,.91,.25,(k+j)%3?cyan:pink);
    }
    for(let j=0;j<4;j++){
      proxy.box(s*(1.2+j*1.1),8.25-j,-12,.77,14-2*j,.26,cyan);
      if(s===1)arch(proxy,0,17+j*.2,11,6+j*.48,5.41+j*.71,.31);
    }
    proxy.box(s*20,15,14,6,29,6,stone);
    proxy.prim(UNIT.cone4,s*20,36,14,11,14,11,cyan,0,pi/4);
    for(let j=0;j<3;j++)proxy.box(s*20,6+j*9,17,2,5,.5,cyan);
  }
  const mirror=new Mesh(proxy.build(),memory);
  mirror.frustumCulled=false;
  mirror.renderOrder=2;
  group.add(mirror,new Mesh(lights.build(),luminousGlass));
  let prev:Match|null|undefined,clock=0,sequence=0,answered=-100;
  const struck=[-100,-100,-100];
  // Light each correctly rung bell with its own halo. A wrong note clears
  // the sequence while leaving the inscription and bell numbers visible.
  const halos=chimes.map((bell,i)=>{
    const halo=new GeoAcc();
    halo.prim(lead,0,0,0,1.38,1.38,1,cyan);
    const mesh=new Mesh(halo.build(),luminousGlass);
    mesh.name='Archive halo '+i;
    mesh.position.copy(bell.position);mesh.position.y-=.84;
    mesh.visible=false;
    group.add(mesh);
    return mesh;
  });
  return (seconds:number,m?:Match|null)=>{
    if(m!==prev){
      prev=m;
      struck.fill(-100);
      sequence=0;
      answered=-100;
      m?.ev.on('archiveBell',(i:number)=>{
        struck[i]=clock;
        sequence=sequence===i?sequence+1:i===0?1:0;
        if(sequence===3)answered=clock;
      });
    }
    clock=seconds;
    for(let i=0;i<3;i++){
      const age=Math.max(0,seconds-struck[i]);
      halos[i].visible=i<sequence;
      chimes[i].rotation.z=.77*Math.sin(age*9)*Math.exp(-age*1.3);
    }
    const age=Math.max(0,seconds-answered);
    greatBell.rotation.x=.46*Math.sin(age*3.7)*Math.exp(-age*.36);
    memory.opacity=answered>=0 ? .46 : .32*Math.min(1,Math.max(0,.8+Math.cos(seconds*.31)));
    mirror.visible=memory.opacity>.01;
  };
}
