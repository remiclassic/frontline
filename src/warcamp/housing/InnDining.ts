import * as THREE from 'three/webgpu';
import { transformSince } from '../../render/creatures/Sculpt';
import { GeoAcc, UNIT } from '../../world/Geo';
import { stampFurniture } from './Furniture';
import { TABLES, SEAT_HEIGHT, SEAT_OFFSET } from './InnPlan';
import { InnArt, oak, beam, cedar, walnut, stone, brass, glass, gold, green, red, linen, iron, slate, both, pi, flowerBox, standard, landscape, hangingIvy } from './InnArt';

const copper=0xc8642d, china=0xfdeac3;
const glow=new THREE.Color(3.9,.652,.102);
function tray(a:GeoAcc,x:number,y:number,z:number,kind:number){
  a.prim(UNIT.cyl,x,y+.019,z,.394,.038,.394,china);
  if(kind===0){
    a.prim(UNIT.cyl,x,y+.074,z,.313,.097,.313,copper);
    a.prim(UNIT.cyl,x,y+.126,z,.307,.023,.307,0x7c3618);
    for(let i=0;i<6;i++)a.prim(UNIT.ico,x+.093*Math.sin(i),y+.135,z+.091*Math.cos(i),.076,.051,.091,[0x9eb742,0xff9f37,china][i%3]);
  }else if(kind===1){
    a.prim(UNIT.ico1,x,y+.108,z,.354,.171,.216,0xb95f2e);
    for(let i=-1;i<=1;i++)a.box(x+i*.072,y+.187,z,.017,.01,.106,linen,0,.323);
  }else{
    a.prim(UNIT.cyl,x,y+.071,z,.32,.064,.32,0xc16b32);
    a.prim(UNIT.cyl,x,y+.103,z,.281,.038,.281,0x9e233b);
    for(const u of both)for(let i=-1;i<=1;i++)a.box(x+i*.054,y+.123,z,.027,.014,.244,gold,0,u*.541);
  }
}
function hearth(b:InnArt,a:GeoAcc){
  const x=6.628,z=-6.47;
  a.box(x,1.7,z,3.196,3.398,.974,stone);
  b.block(x,0,z,3.19,3.39,1.142);
  a.box(x,.761,z+.51,2.025,1.629,.117,0x341c1b);
  for(const sign of both){
    for(let j=0;j<4;j++)
      a.box(x+sign*1.259,.208+.415*j,z+.401,.51,.382,.865,[0x916959,stone,0xac8972][j%3]);
    a.box(x+sign*1.261,1.689,z+.41,.676,.146,.969,linen);
  }
  a.box(x,1.852,z+.336,3.292,.214,1.239,beam);
  a.box(x,.103,z+.836,3.407,.206,.96,stone);
  b.block(x,0,z+.988,3.271,.398,.633);
  for(const s of both)a.prim(UNIT.cyl,x,.379,z+.893+s*.082,.234,1.77,.234,walnut,0,s*.199,pi/2);
  for(let i=-3;i<=3;i++){
    const h=.428+.239*Math.cos(2*i)+.163*Math.sin(i);
    a.prim(UNIT.cone,x+i*.208,.617+h/2,z+.815,.436,h,.327,glow,0,i,Math.sin(i)*.238);
    a.prim(UNIT.ico,x+i*.201,.624,z+.967,.334,.516,.352,glass);
  }
  b.lights.push([x,.82,z+1.41]);
  standard(a,x,3.366,z+.564,.839);
  for(const s of both)b.lamp(a,x+s*1.217,2.244,z+.826,.705);
}

/** The dining room and its terrace share identical table coordinates with
 * the social simulation and the player's seat interactions. */
export function restaurant(b:InnArt,a:GeoAcc){
  // West dining wall and timber wainscot. The same frame holds the inn's
  // colours, two alpine scenes and the edge lights for the staircase.
  for(let j=0;j<19;j++)a.box(-7.827,.512,-6.586+j*.554,.17,1.025,.53,j%2?oak:cedar);
  a.box(-7.784,1.048,-1.45,.168,.13,10.841,beam);
  a.box(-7.785,.093,-1.45,.177,.159,10.841,beam);
  for(const z of [-6.722,-3.933,-1.042,1.968,3.866]){
    a.box(-7.842,1.68,z,.241,3.369,.196,beam);
    a.box(-7.842,1.186,z,.266,.083,.224,brass);
    a.box(-7.729,2.543,z,.619,.084,.109,cedar);
    b.lamp(a,-7.477,2.19,z,.842);
  }
  landscape(a,-7.826,2.043,-2.404,1.888,pi/2,true);
  landscape(a,-7.826,2.043,-5.432,1.795,pi/2);
  const banner=a.vertexCount;
  standard(a,0,2.986,0,1.137);
  transformSince(a,banner,new THREE.Matrix4().makeRotationY(pi/2).setPosition(-7.765,0,.433));
  landscape(a,9.792,2.028,-4.124,2.097,-pi/2,true);
  landscape(a,9.792,2.028,4.46,1.471,-pi/2);
  for(const z of [-5.998,-2.256,3.428]){
    a.box(9.797,1.682,z,.256,3.367,.252,beam);
    a.box(9.644,2.593,z,.602,.086,.103,oak);
    b.lamp(a,9.446,2.222,z,.822);
  }
  for(const z of [-4.044,-.56,2.436]){
    a.box(.975,3.227,z,17.736,.179,.206,cedar);
    for(const x of [-6,-2,2,6])a.box(x,3.146,z,.32,.094,.304,brass);
  }
  // Two brass hoops above the aisle. Their pools and the cooktop share
  // the building's baked light channel.
  for(const x of [-3.494,3.494]){
    b.block(x,2.456,-.56,1.756,.628,1.756);
    a.prim(UNIT.cyl6,x,2.926,-.56,.061,.706,.061,iron);
    for(let j=0;j<8;j++){
      const angle=j*pi/4,u=x+.79*Math.sin(angle),v=-.56+.79*Math.cos(angle);
      a.box(u,2.553,v,.693,.136,.081,brass,0,angle);
      a.box(u,2.483,v,.683,.043,.093,beam,0,angle);
      if(j%2===0){
        a.box((u+x)/2,2.556,(v-.56)/2,.071,.081,.757,iron,0,angle);
        a.prim(UNIT.cyl6,u,2.727,v,.095,.241,.095,china);
        a.prim(UNIT.ico,u,2.914,v,.096,.211,.112,glass);
      }
    }
    b.lights.push([x,2.667,-.56]);
  }
  for(const [i,{x,z}] of TABLES.entries()){
    stampFurniture(a,'table',x,0,z,0,i%3);
    b.block(x,0,z,1.65,.8,.94);
    a.box(x,.811,z,.273,.021,.944,i%2?red:green);
    for(const s of both){
      const u=x+s*SEAT_OFFSET;
      stampFurniture(a,'chair',u,0,z,-s*pi/2,i%3);
      b.block(u,0,z,.68,SEAT_HEIGHT,.65);
      tray(a,x+.49*s,.8,z-.068,(i+(s<0?0:1))%3);
      a.prim(UNIT.cyl,x+.436*s,.891,z+.253,.144,.182,.144,brass);
      a.prim(UNIT.cyl,x+.436*s,.983,z+.253,.127,.016,.127,walnut);
    }
    stampFurniture(a,i%3===1?'flowers':'candle',x,.827,z);
    b.lights.push([x,1.15,z]);
  }
  // Serving bar with recessed panels, brass foot rail and a row of copper pans.
  a.box(-.5,.483,-4.7,9,.966,.588,walnut);
  b.block(-.5,0,-4.7,9,1.081,.803);
  for(let j=0;j<19;j++)a.box(-4.731+.47*j,.452,-4.401,.451,.885,.077,j%2?cedar:oak);
  for(const y of [.13,.829])a.box(-.5,y,-4.337,8.979,.12,.107,beam);
  a.box(-.5,1.013,-4.7,9.214,.145,.814,oak);
  a.box(-.5,.247,-4.157,9.26,.044,.056,brass);
  for(let j=0;j<5;j++)a.box(-4.953+j*2.202,.193,-4.276,.099,.304,.281,brass);
  for(let i=0;i<5;i++)tray(a,-3.75+i*.598,1.09,-4.59,i%3);
  for(const s of both)b.lamp(a,-.5+s*4.098,1.344,-4.56,.701);
  stampFurniture(a,'teapot',1.991,1.086,-4.621);
  stampFurniture(a,'flowers',2.687,1.086,-4.718);
  a.box(-2.734,3.073,-5.85,3.624,.079,.139,iron);
  for(let i=0;i<6;i++){
    const x=-4.11+i*.557,h=2.476+.147*Math.cos(i*2);
    a.box(x,(h+3.062)/2,-5.85,.05,3.062-h,.044,brass);
    a.prim(UNIT.cyl,x,h,-5.85,.422,.139,.422,copper,pi/2);
    a.prim(UNIT.cyl,x,h,-5.77,.325,.054,.325,brass,pi/2);
  }
  for(const u of [-3.373,1.463]){
    for(const s of both){
      const x=u+s*2.041;
      a.box(x,1.3,-6.672,.132,2.6,.343,cedar);
      hangingIvy(a,x+(x< -5?.31:0),2.604,-6.361,s<0?9:6);
    }
    for(let j=0;j<4;j++){
      const y=.56+j*.562;
      a.box(u,y,-6.64,4.122,.129,.398,cedar);
      for(let k=0;k<10;k++){
        const x=u+(k-4.5)*.393, c=[copper,slate,green,red,linen][(j*3+k)%5];
        if((j+k)%3){
          a.prim(UNIT.cyl,x,y+.218,-6.64,.225,.294,.225,c);
          a.prim(UNIT.cyl,x,y+.413,-6.64,.113,.107,.113,c);
          if(k%2===0)a.prim(UNIT.cyl,x,y+.224,-6.64,.232,.086,.232,china);
        }else for(let n=0;n<4;n++)a.prim(UNIT.cyl,x,y+.085+n*.046,-6.628,.335,.039,.335,china);
      }
    }
    b.block(u,0,-6.64,4.122,2.7,.398);
  }
  b.lamp(a,-.814,2.445,-6.492,.758);
  b.lamp(a,3.865,2.445,-6.492,.758);
  b.lights.push([.163,2.248,-4.382]);
  b.sign(a,.105,2.877,-6.687,3.456,.521,['The Golden Fox Kitchen']);
  b.sign(a,-6.59,1.746,-6.67,1.942,2.32,['TODAY’S MENU','Goldleaf stew','Honeycomb cakes','Bramble’s cider','Frostberry tea']);
  hearth(b,a);
  // A merchant's alcove for the housing inventory.
  for(const z of [-.7,2.825]){
    stampFurniture(a,'shelf',9.497,0,z,-pi/2);
    b.block(9.497,0,z,.46,1.8,1.4);
    stampFurniture(a,z<0?'globe':'castle',9.51,1.8,z,-pi/2);
  }
  b.sign(a,9.725,2.617,1,3.326,.466,['FURNISHINGS'],-pi/2);
  stampFurniture(a,'desk',7.891,0,1,-pi/2);
  b.block(7.891,0,1,.8,.8,1.55);
  stampFurniture(a,'books',7.916,.8,.52,-pi/2);
  stampFurniture(a,'candle',7.924,.8,1.529,-pi/2);
  for(const t of both)hangingIvy(a,9.618,2.897,1+t*1.742,7,-pi/2);
  for(const [x,z] of [[-7.263,3.05],[9.281,4.918],[-7.227,-3.824]]){
    stampFurniture(a,'plant',x,0,z);
    b.block(x,0,z,.523,.826,.523);
  }
}

/** A single contact-shade pass anchors the tables and chair feet even
 * when dynamic shadows are disabled on a low graphics preset. */
export function contactShade(footprints?:{x:number;z:number;w:number;d:number}[]){
  const p:number[]=[],c:number[]=[];
  const spot=(x:number,z:number,w:number,d:number,opacity:number)=>{
    const point=(i:number,r:number,alpha:number)=>{
      p.push(x+w*Math.sin(i*pi/6)*r,.007,z+d*Math.cos(i*pi/6)*r);
      c.push(.024,.012,.009,alpha);
    };
    for(let i=0;i<12;i++){
      point(i,0,opacity);point(i,.62,opacity*.85);point(i+1,.62,opacity*.85);
      point(i,.62,opacity*.85);point(i,1,0);point(i+1,.62,opacity*.85);
      point(i+1,.62,opacity*.85);point(i,1,0);point(i+1,1,0);
    }
  };
  if(footprints){
    for(const {x,z,w,d} of footprints)spot(x,z,w*.69+.13,d*.69+.13,.58);
  }else{
    for(const {x,z} of TABLES){
      spot(x,z,1.336,.819,.57);
      for(const s of both)spot(x+s*SEAT_OFFSET,z,.593,.595,.631);
    }
    for(const u of [-12,-7.85,-3.89,3.53,6.98,10])spot(u,5.93,.686,.662,.67);
    spot(7.891,1,.846,1.382,.63);
    spot(-.5,-4.69,6,1.081,.58);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,4));
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
}

function streetLight(b:InnArt,a:GeoAcc,x:number,z:number){
  const y=-.24;
  a.box(x,y+.277,z,.503,.547,.499,stone);
  a.box(x,y+1.594,z,.172,2.6,.174,beam);
  for(const h of [.569,2.307,2.837])a.box(x,y+h,z,.222,.089,.226,brass);
  a.box(x,y+2.999,z,1.467,.161,.133,cedar);
  for(const s of both)b.lamp(a,x+s*.624,y+2.53,z,.806);
  b.block(x,y,z,.338,2.983,.339);
}
export function courtyard(b:InnArt,a:GeoAcc){
  // Planted paving and a shallow tiered fountain next to the garden bench.
  for(let row=0;row<3;row++)for(let i=0;i<19;i++){
    const x=-10.823+i*1.207+(row%2)*.439,z=10.54+.929*row;
    a.box(x,-.232,z,1.186,.058,.907,[0x998375,stone,0x99785a,0xb09b85][(i+row)%4]);
  }
  const x=13.811,z=7.896;
  for(const [h,w,d,c] of [[.094,3.987,.192,stone],[.269,3.794,.158,0x6096a6],[.603,.717,.852,stone],[1.073,1.961,.213,linen],[1.195,1.907,.106,0x6cb7c3],[1.407,.357,.597,brass]]){
    a.prim(UNIT.cyl16,x,h-.24,z,w,d,w,c);
  }
  a.prim(UNIT.ico1,x,1.674,z,.543,.583,.543,gold);
  b.block(x,-.24,z,1.46,1.684,1.46);
  for(let i=0;i<18;i++){
    const angle=i*pi/9,c=Math.cos(angle),s=Math.sin(angle);
    a.box(x+1.866*s,.03,z+1.866*c,.618,.259,.232,i%2?stone:linen,0,angle);
    if(i%3===0)a.prim(UNIT.cyl6,x+1.033*s,.53,z+1.033*c,.081,.896,.101,0x95d6dc,-.293,angle);
  }
  for(const [u,v] of [[10.9,8],[-9.839,7.712]]){
    stampFurniture(a,'bench',u,u>10?-.24:0,v,-pi/2,1);
    b.block(u,u>10?-.24:0,v,.62,SEAT_HEIGHT,1.65);
  }
  for(const u of [-10.726,9.127]){
    flowerBox(a,u,0,9.435,1.492);
    b.block(u,0,9.435,1.497,.512,.556);
  }
  streetLight(b,a,15.861,10.979);
  streetLight(b,a,-12.603,9.982);
  streetLight(b,a,19.131,4.362);
  // West-gate sign faces the approaching traveller. Both markers sit
  // outside the entire marked road width and the gym's public entry.
  for(const [u,v,yaw] of [[26.94,-17.745,pi/2],[27.25,-2.85,pi]]){
    streetLight(b,a,u,v);
    b.block(u,1.01,v,yaw===pi?3.12:.331,.927,yaw===pi?.331:3.12);
    b.sign(a,u+.133*Math.sin(yaw),1.635,v+.133*Math.cos(yaw),3.061,.568,[yaw===pi?'Golden Fox Inn   →':'←   Golden Fox Inn'],yaw);
    b.sign(a,u+.133*Math.sin(yaw),1.146,v+.133*Math.cos(yaw),2.481,.342,['Rooms & dining'],yaw);
  }
  // A cut-flower wagon along the walk from the gym.
  const u=15.275,v=5.207;
  a.box(u,.421,v,2.796,.39,1.071,cedar);
  for(const s of both)for(const t of both){
    const px=u+s*1.014,pz=v+t*.662;
    a.prim(UNIT.cyl,px,.123,pz,.771,.186,.771,beam,pi/2);
    a.prim(UNIT.cyl,px,.123,pz,.576,.192,.576,oak,pi/2);
    a.prim(UNIT.cyl,px,.123,pz,.155,.23,.155,brass,pi/2);
  }
  flowerBox(a,u,.619,v-.213,2.774);
  flowerBox(a,u,.619,v+.296,2.774);
  b.block(u,-.24,v,2.832,1.27,1.406);
}
