import {ironwildBrushV1 as brush} from '../IronwildBrushV1';
import {hewn} from '../Heroic';
import {architectureKit} from '../IronwildKit';
import {tavernKit} from '../IronwildTavern';
import {cutBlock} from '../IronwildArchitecture';
import * as THREE from 'three/webgpu';
import { transformSince } from '../../render/creatures/Sculpt';
import { GeoAcc, UNIT } from '../../world/Geo';
import { stampFurniture } from './Furniture';
import { TABLES, SEAT_HEIGHT, SEAT_OFFSET } from './InnPlan';
import { fox, InnArt, oak, beam, cedar, walnut, stone, brass, glass, gold, green, red, linen, iron, slate, both, pi, flowerBox, standard, landscape, hangingIvy } from './InnArt';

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
  const tavern=tavernKit(a,architectureKit(()=>a));
  // The short woven runner stops before the head of the dining aisle.
  a.box(0,.008,6.31,2.057,.013,6.882,0x6c302c);
  for(const side of both){
    a.box(.95*side,.017,6.31,.057,.006,6.86,0xc8a668);
    a.box(.864*side,.017,6.31,.026,.006,6.86,0xa57338);
  }
  for(let j=0;j<4;j++){
    a.box(0,.018,4.097+j*1.513,.284,.005,.284,0xb48952,0,pi/4);
    a.box(0,.023,4.097+j*1.513,.175,.004,.175,0x742c31,0,pi/4);
  }
  for(const [i,{x,z}] of TABLES.entries()){
    stampFurniture(a,'table',x,0,z,0,i%3);
    b.block(x,0,z,1.65,.8,.94);
    const textile=i%2?red:green;
    a.box(x,.811,z,.321,.021,.964,textile);
    if(z>5){
      a.box(x,.619,z+.488,.321,.404,.028,textile);
      a.box(x,.477,z+.508,.321,.038,.016,0xd4ac68);
      a.box(x,.628,z+.509,.108,.108,.019,linen,0,0,pi/4);
      for(const t of both)a.box(x+t*.783,.736,z+.416,.109,.17,.104,brass);
    }
    for(const s of both){
      const u=x+s*SEAT_OFFSET;
      stampFurniture(a,'chair',u,0,z,-s*pi/2,i%3);
      b.block(u,0,z,.68,SEAT_HEIGHT,.65);
      tray(a,x+.49*s,.8,z-.068,(i+(s<0?0:1))%3);
      tavern.mug(x+.436*s,.806,z+.31,i%3===2);
    }
    stampFurniture(a,i%3===1?'flowers':'candle',x,.827,z);
    b.lights.push([x,1.15,z]);
  }
  // Serving bar with recessed panels, brass foot rail and a row of copper pans.
  a.box(-.5,.483,-4.7,9,.966,.588,walnut);
  b.block(-.5,0,-4.7,9,1.081,.803);
  // Four framed panels leave a continuous serving ledge in front of the NPCs.
  for(let j=0;j<4;j++){
    const u=-3.77+j*2.18;
    a.box(u,.488,-4.388,2.079,.746,.077,cedar);
    a.box(u,.48,-4.331,1.705,.466,.079,j%2?0x8a5a37:0x996740);
    a.box(u,.478,-4.271,.244,.244,.047,beam,0,0,pi/4);
    a.box(u,.478,-4.24,.134,.134,.029,brass,0,0,pi/4);
    a.box(u,.668,-4.279,1.626,.048,.046,0xb17d4c);
  }
  for(const u of [-4.72,3.74]){
    a.prim(hewn(1,2),u,1.953,-4.696,.236,1.989,.266,beam);
    for(const sign of both)a.prim(hewn(0,1,false,true),u+.376*sign,2.675,-4.696,1.047,.176,.195,cedar,0,0,sign*.64);
  }
  a.prim(hewn(0,6),-.49,3.027,-4.697,9.66,.293,.475,beam);
  for(const u of [-2.693,1.893]){
    a.prim(hewn(1,3,false,true),u,2.956,-4.465,.183,.357,.295,oak);
    a.box(u,2.78,-4.697,.069,.322,.061,iron);
    b.lamp(a,u,2.364,-4.697,.887);
  }
  for(const y of [.13,.829])a.box(-.5,y,-4.337,8.979,.12,.107,beam);
  a.prim(hewn(0,4),-.5,1.013,-4.7,9.214,.145,.814,oak);
  a.prim(hewn(0,2,false,true),-.5,.918,-4.285,9.151,.096,.116,0x563926);
  a.box(-.5,1.018,-4.278,9.172,.039,.071,0xd7ac69);
  for(const x of [-4.82,-2.64,-.5,1.64,3.82]){
    a.prim(hewn(1,4),x,.483,-4.303,.196,.943,.18,beam);
    for(const h of [.17,.796])a.box(x,h,-4.302,.217,.104,.206,brass);
  }
  a.box(-.5,.247,-4.157,9.26,.044,.056,brass);
  for(let j=0;j<5;j++)a.box(-4.953+j*2.202,.193,-4.276,.099,.304,.281,brass);
  // The pass is organized from plated orders to drinks to tea. Keep
  // the Copper Acorn service pieces inside the existing countertop.
  for(let i=0;i<3;i++)tray(a,-3.75+i*.554,1.09,-4.59,i%3);
  b.lights.push([-.48,1.56,-4.49]);

  stampFurniture(a,'teapot',1.991,1.086,-4.621);
  stampFurniture(a,'flowers',2.687,1.086,-4.718);
  a.box(-2.734,3.073,-5.85,3.624,.079,.139,iron);
  for(let i=0;i<6;i++){
    const x=-4.11+i*.557,h=2.476+.147*Math.cos(i*2);
    a.box(x,(h+3.062)/2,-5.85,.05,3.062-h,.044,brass);
    a.prim(UNIT.cyl6,x,h,-5.85,.422,.139,.422,copper,pi/2);
    a.prim(UNIT.cyl6,x,h,-5.77,.325,.054,.325,brass,pi/2);
  }
  tavern.basket(1.002,1.09,-4.684);
  for(const [i,x] of [-.692,-.301,.164].entries())
    tavern.bottle(x,1.09,-4.766,[0x446339,0x8c3b26,0x417574][i]);
  tavern.basket(-1.612,1.089,-4.627);
  // Layered cabinets frame the working gap behind the bartenders.
  for(const u of [-3.373,1.463]){
    a.prim(hewn(0,2),u,2.653,-6.52,4.424,.231,.671,beam);
    for(const t of both)a.prim(hewn(1,3),u+t*2.041,1.34,-6.43,.209,2.68,.274,beam);
    for(let j=0;j<3;j++){
      a.box(u,1.401+j*.561,-6.801,3.946,.52,.065,0x875436);
      a.box(u,1.453+j*.561,-6.772,3.91,.372,.036,j===1?0xd19851:0xbf8343);
    }
    for(const s of both){
      const x=u+s*2.041;
      a.box(x,1.3,-6.672,.132,2.6,.343,cedar);
      hangingIvy(a,x+(x< -5?.31:0),2.604,-6.361,s<0?9:6);
    }
    for(let j=0;j<4;j++){
      const y=.56+j*.562;
      a.box(u,y,-6.64,4.122,.129,.398,cedar);
      a.prim(hewn(0,j,false,true),u,y-.028,-6.404,4.154,.126,.146,beam);
      if(j>0)a.box(u,y+.031,-6.341,4.048,.041,.038,oak);
      for(let k=0;k<8;k++){
        const x=u+(k-3.5)*.476;
        if((k+2*j)%4===0){
          for(let n=0;n<3;n++)a.prim(UNIT.cyl6,x,y+.086+n*.056,-6.597,.355,.044,.355,china);
        }else{
          const tint=[0x385337,0x88362c,0x386363,0x66402d,0x9c552c][(Math.floor(k/2)+3*j)%5];
          const h=.247+.053*Math.sin(k*3+j);
          a.prim(UNIT.cyl6,x,y+.057+h/2,-6.59,.241,h,.241,tint);
          a.prim(UNIT.cyl6,x,y+.133+h,-6.59,.121,.16,.121,tint);
          a.box(x,y+.188,-6.469,.159,.087,.023,k%3?linen:0xbf8c52);
        }
      }
    }
    b.block(u,0,-6.64,4.122,2.7,.398);
  }
  b.lamp(a,-.814,2.445,-6.492,.758);
  b.lamp(a,3.865,2.445,-6.492,.758);
  b.lights.push([.163,2.248,-4.382]);
  b.sign(a,.105,2.982,-4.428,4.048,.498,['The Golden Fox Kitchen']);
  b.sign(a,-6.59,1.746,-6.67,1.942,2.32,['TODAY’S MENU','Goldleaf stew','Honeycomb cakes','Bramble’s cider','Frostberry tea']);
  hearth(b,a);
  // A merchant's alcove for the housing inventory.
  for(const z of [-.7,2.825]){
    stampFurniture(a,'shelf',9.497,0,z,-pi/2);
    b.block(9.497,0,z,.46,1.8,1.4);
    stampFurniture(a,z<0?'globe':'castle',9.51,1.8,z,-pi/2);
  }
  b.sign(a,9.725,2.617,1,3.326,.466,['FURNISHINGS'],-pi/2);
  a.prim(hewn(2,6),7.492,.408,1,.125,.724,1.48,cedar);
  for(const t of both){
    a.prim(hewn(1,2),7.49,.385,1+.69*t,.159,.76,.158,beam);
    a.box(7.49,.65,1+.69*t,.169,.105,.171,brass);

  }
  fox(a,7.413,.411,1,.486,-pi/2);
  b.lamp(a,7.89,2.66,1,.83);
  a.box(7.89,3.104,1,.052,.369,.052,brass);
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
      spot(x,z,1.336,.819,.76*brush.contact.strength);
      for(const s of both)spot(x+s*SEAT_OFFSET,z,.538,.558,.84*brush.contact.strength);
    }
    for(const u of [-12,-7.85,-3.89,3.53,6.98,10])spot(u,Math.abs(u)>9?6.25:Math.abs(u)<4?6.393:6.038,.83,.806,.89*brush.contact.strength);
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
  // Taper the outer course into the existing path, keeping its centre flat.
  for(let row=0;row<5;row++){
    const z=10.548+.97*row;
    let left=row===4?-7.832:-11.96;
    for(let i=0;left<(row===4?6.547:10);i++){
      const width=Math.min((row===4?7.048:10.42)-left,1.748+.332*Math.sin(i*13+row*4));
      a.prim(cutBlock(i+row*5,false,true),left+width/2,-.259-(row===4?.014:0),z,width-.012,.116,row===4?.846+.102*Math.sin(i):.966,
        [0x8d8882,stone,0x827971,0xa59988][(i+row)%4]);
      if(row>0&&Math.abs(left)>2.74&&(i+row)%5===0)for(let j=-1;j<=1;j++)
        a.prim(UNIT.cone4,left+.059*j,-.162,z,.08,.184,.076,0x697b37,0,j,-j*.44);
      if(row===4&&Math.abs(left)>3.6){
        a.prim(UNIT.ico,left,-.232,z+.438,.34,.159,.273,stone);
        a.prim(UNIT.ico,left+.195,-.237,z+.339,.174,.124,.194,0x786e5f);
      }
      left+=width;
    }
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
