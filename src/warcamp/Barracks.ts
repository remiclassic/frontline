import {BarracksHall,barracksWash} from './BarracksFinish';
import * as T from 'three/webgpu';
import { GeoAcc, UNIT } from '../world/Geo';
import { standard } from '../world/CampDetails';
import { MAT_STONE, MAT_WOOD } from '../world/Colliders';
import { hash2 } from '../core/math';
import { transformSince } from '../render/creatures/Sculpt';
import { drillRifle } from '../render/MeleeArt';
import { site } from './Places';
import { hewn } from './Heroic';
import { Architecture, cutBlock, finish } from './IronwildArchitecture';
import { architectureKit, ironwildPalette } from './IronwildKit';
import { furnishings } from './IronwildProps';
import { canopy, pennon } from './IronwildCloth';
import type { Workshop, Inscribe } from './Settlement';

const {oak,heart,dark,ink,iron,steel,brass,gold,red}=ironwildPalette;
const sides=[-1,1],pi=Math.PI,cream=0xe2ad77;

export function buildBarracks(w:Workshop,sign:Inscribe){
  const p=site('barracks'),f=w.frame(p.x,p.z,p.yaw);
  const solid=(x:number,z:number,l:number,d:number,h:number,y=0,m=MAT_WOOD)=>
    w.col.addBox(...f.w(x,z),l/2,d/2,p.yaw,f.y0+y,f.y0+h,m);
  w.paths.push([...f.w(0,-5.29),4.54,5.11]);
  solid(0,-5.25,9.6,8.32,.315,-.14);
  for(let i=0;i<3;i++)solid(0,-.88+i*.42,4.74,.42,.315-i*.105,-.09,MAT_STONE);
  solid(0,-9.29,9.6,.26,4);
  solid(0,-5.29,10.6,9.7,6.4,3.9);
  for(const s of sides){
    solid(s*4.8,-5.29,.27,8,4);
    solid(s*3.69,-1.22,2.22,.3,4);
    solid(s*3.71,-.62,2.4,.91,1.25);
    for(const z of [-3.12,-5.56])solid(s*3.39,z,2.35,1.36,2.62);
    solid(s*3.45,-8.16,2.45,1.77,2.35);
  }
  solid(0,-8.37,2.36,1.06,1.21);
  solid(4.474,-.019,1.14,.34,2.16);
  if(!GeoAcc.geometryEnabled)return;
  sign(f,'Barracks',0,4,.254,3.06);
  const a=w.miniature?w.acc(p.x,p.z):new BarracksHall(),start=a.vertexCount;
  const kit=architectureKit(()=>a),{b,beam,disc,stone,rod,hangingLamp,windowBay,roof}=kit;
  const {crate,barrel,armor,shield}=furnishings(a,kit);
  const turn=(from:number,x:number,y:number,z:number,yaw:number)=>
    transformSince(a,from,new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z));
  const plaster=(x:number,y:number,z:number,l:number,h:number,d:number)=>
    b(x,y,z,l,h,d,cream,0,UNIT.box,0,finish.plaster);
  b(0,.074,-5.25,9.6,.4,8.31,iron);
  for(let i=0;i<19;i++)b(0,.267,-1.31-i*.436,9.54,.096,.425,i%3?0x654036:0x57362c);
  b(0,3.96,-5.24,9.88,.207,8.52,heart,0,UNIT.box,0,finish.plain,0);
  plaster(0,2,-9.29,9.5,3.95,.26);
  b(0,5.50,-5.01,10.78,2.968,9.57,cream,0,UNIT.prism,0,finish.plaster);
  roof(5.4,7.06,.54,.035,-9.95,9,12,true);

  // A projecting loft over the west bunks breaks the long roof plane.
  const dormer=a.vertexCount;
  plaster(0,5.01,-1.29,2.6,1.41,2.58);
  b(0,5.99,-1.29,2.74,.74,2.59,cream,0,UNIT.prism,0,finish.plaster);
  roof(1.61,6.42,.49,.24,-2.72,3,4,true);
  windowBay(0,5.3,.05);
  turn(dormer,-4.26,0,-3.52,-pi/2);

  const {garden}=kit;
  for(const s of sides){
    plaster(s*4.8,2,-5.29,.27,4,8);
    plaster(s*3.69,2,-1.22,2.22,4,.31);
    for(const z of [-1.22,-3.97,-6.55,-9.28]){
      beam(s*4.8,2.3,z,.234,3.85,.299);
      stone(s*4.8,.43,z,.645,.862,.721,Math.round(z*9));
      const bay=a.vertexCount;
      if(z>-9){
        windowBay(0,2.216,.156);
        b(0,2.978,.32,1.66,.155,.684,0x386074,0,UNIT.box,.18,finish.slate);
        for(let j=0;j<3;j++)stone(j*.886-.886,.398,.014,.894,.83,.46,j+4);
        turn(bay,s*4.8,0,z-1.33,s*pi/2);
      }
    }
    for(const h of [1,3.59])b(s*4.8,h,-5.26,.516,.241,8.54,heart);
    for(const x of [2.585,4.81]){
      beam(s*x,2.36,-.827,.271,4.12,.426);
      for(let i=0;i<3;i++)stone(s*x,.174+i*.35,-.752,.83-.08*i,.392,.991-.08*i,i+Math.round(x));
      for(const y of [1.12,3.12,4]){
        b(s*x,y,-.787,.64,.212,.765,brass,0,hewn(1,3,true,true));
        disc(s*x,y,-.386,.117,.09,gold);
      }
    }
    for(let i=0;i<2;i++)for(let j=0;j<2;j++)stone(s*(3.299+j*.749),.24+.45*i,-1,.764,.463,.59,i+j+5);
    windowBay(s*3.69,2.06,-.924);
    windowBay(s*1.76,5.04,-.105);
    for(const x of [1.16,2.37,3.41]){
      const h=2.78-.54*x;
      b(s*x,4.08+h/2,-.143,.215,h,.285,heart);
    }
    rod(s*.444,4.061,s*1.571,6.128,.074,.217,heart);
    rod(s*1.125,6.181,s*3.091,4.041,.209,.188,oak);
    rod(s*3.041,5.296,s*4.19,4.021,.005,.202,heart);
    garden(s*3.684,1.281,-.571,1.595,5);
    garden(s*3.65,3.342,-.536,1.889,8);
    pennon(a,kit,s*4.81,3.033,-.318,.579);
    hangingLamp(s*2.235,2.255,-.342);
    const [x,z]=f.w(s*2.235,-.342);
    w.world.pendants.push({x,y:f.y0+2.255,z,fire:false});
    for(const h of [1.17,2.94,3.777])beam(s*3.69,h,-.912,2.1,.172,.31);
    b(s*1.757,4.426,.16,1.45,.239,.451,oak);
    for(const t of sides)b(s*1.757+t*.665,4.43,.173,.092,.257,.478,gold);
  }
  for(const z of [-.301,-9.55]){
    beam(0,4,z,10.22,.369,.43);
    b(0,5.46,z,.366,2.991,.358,heart);
  }
  beam(0,3.661,-.489,5.64,.204,.379);
  pennon(a,kit,0,6.39,.528,1.295);
  for(const s of sides){
    b(1.56*s,4,.252,.164,.599,.194,brass);
    disc(1.559*s,4,.363,.132,.089,gold);
    rod(0,6.58,s*2.36,4.172,-9.793,.211,heart);
    // Return the foundation and the load-bearing frame around the yard.
    for(let j=0;j<5;j++)stone(s*(.469+j*.927),.352,-9.423,.935,.755,.441,j+2);
    b(s*1.648,2.332,-9.488,.294,3.156,.331,heart);
    rod(s*1.64,3.93,s*.56,2.794,-9.502,.209,heart);
    b(s*2.356,.906,-9.488,4.752,.215,.277,oak);
    b(s*4.947,2.37,-5.396,.29,3.252,.238,heart);
    for(const h of [.954,3.496])b(s*4.992,h,-5.245,.217,.205,8.274,dark);
    const back=a.vertexCount;
    windowBay(0,2.247,.196);
    turn(back,s*2.942,0,-9.29,pi);
  }
  standard(a,0,5.99,-9.817,pi,1.364,red);
  canopy(a,kit);

  for(let i=0;i<3;i++){
    const n=5+i%2,width=4.78+.096*i;
    const edge=(j:number)=>width*(j/n-.5)+(j&&j<n?.19*(hash2(j,i,18)-.5):0);
    for(let j=0;j<n;j++){
      const u=edge(j),v=edge(j+1);
      b((u+v)/2,.214-.105*i,-.88+.42*i,v-u-.009,.202,.45,
        j%3?0xa18b83:0x857882,0,cutBlock(i*5+j,false,true),0,finish.stone,0);
    }
  }
  for(const s of sides)for(let i=0;i<3;i++)
    stone(s*2.685,.145-.04*i,-.366+.356*i,.512,.644-.162*i,.421,i+7);
  barrel(-3.76,-.08,.381,.91);
  crate(3.49,.012,-.122);
  shield(3.926,.572,.41);

  // Street apron. Broken courses overlap the dirt at the edge of the path.
  for(let i=0;i<4;i++)for(let j=-3;j<=3;j++){
    const k=hash2(i,j,128),x=(j+.42*(i%2))*.754,z=.471+i*.466;
    if(Math.abs(x)>2.05&&k<.46)continue;
    b(x,.004,z,.735,.066+.018*k,.444,[0x84726d,0x9a8276,0x695f62][(j+3+i)%3],
      0,cutBlock(i+3*j,false,true),0,finish.stone,1);
  }
  for(const s of sides)for(let j=0;j<11;j++){
    const k=hash2(s,j,77),x=s*(2.61+k*2.598),z=.54+.22*Math.sin(8*j);
    stone(x,.022,z,.13+k*.23,.12+.12*k,.214,j);
    for(let t=-1;t<=1;t++)b(x+.084*t,.15,z,.092,.263+.2*k,.079,
      t?0x748334:0xa8ad36,-t*.497,UNIT.cone4,0,finish.plain,2);
  }
  function spears(x:number,y:number,z:number){
    for(const t of sides)b(x+t*.553,y+.856,z,.107,1.71,.19,heart);
    for(const h of [.15,1.46]){
      b(x,y+h,z,1.283,.158,.212,oak);
      for(const t of sides)disc(x+t*.538,y+h,z+.119,.094,.06,gold);
    }
    for(let i=0;i<4;i++){
      const u=x-.394+.257*i,h=y+1.953+.091*(i%2);
      b(u,(h+y)/2,z-.107,.063,h-y,.063,dark,0,UNIT.cyl6);
      b(u,h,z-.107,.108,.175,.108,brass,0,UNIT.cyl6);
      b(u,h+.237,z-.107,.198,.411,.176,steel,0,UNIT.cone4);
      b(u,h+.084,z-.107,.127,.115,.099,iron);
    }
  }
  spears(4.474,0,-.019);

  // Paired bunks. Keep the front rail low enough to see the folded quilts.
  for(const s of sides){
    const x=s*3.397;
    for(const z of [-3.12,-5.56]){
      for(const u of sides)for(const t of sides){
        const px=x+u*1.071,pz=z+t*.598;
        b(px,1.51,pz,.139,2.396,.139,oak,0,hewn(1,3,false,true));
        b(px,2.674,pz,.177,.117,.168,brass);
        for(const y of [.741,1.922])disc(px,y,pz+.078,.076,.06,gold);
      }
      for(const y of [.762,1.938]){
        b(x,y,z,2.278,.171,1.26,heart,0,hewn(0,5,false,true));
        b(x,y+.177,z,2.031,.204,1.105,0xe5bc88,0,cutBlock(4),0,finish.cloth);
        b(x+s*.714,y+.313,z,.501,.21,.895,0xffe0ac,.084*s,cutBlock(1),0,finish.cloth);
        b(x-s*.275,y+.261,z,1.405,.162,1.188,red,0,cutBlock(3),0,finish.cloth);
        b(x-s*.712,y+.357,z,.555,.159,1.174,0x992128,0,cutBlock(8),0,finish.cloth);
        for(const t of sides)b(x-s*.711+t*.166,y+.407,z,.048,.089,1.175,gold);
        b(x+s*1.063,y+.1,z,.086,.411,1.282,oak);
      }
      const end=x-s*1.076;
      for(let i=0;i<4;i++)b(end,1.02+.239*i,z-.396,.098,.063,.395,oak);
      b(end,1.47,z-.194,.084,1.362,.082,heart);
      for(const u of sides){
        b(x+u*.512,.504,z,.945,.333,.971,0x502d27);
        b(x+u*.512,.533,z+.493,.162,.098,.043,brass);
      }
      // An issued pack with a canvas roll and a pair of boots.
      const px=x-s*.558;
      b(px,.638,z+.905,.547,.618,.299,0x686542,0,cutBlock(2),0,finish.cloth);
      b(px,.953,z+.902,.25,.65,.25,0xbc8652,pi/2,UNIT.cyl);
      for(const t of sides){
        b(px+t*.167,.753,z+.973,.057,.604,.201,0x502d27);
        b(px+s*.574+t*.108,.518,z+.888,.189,.393,.2,dark,0,UNIT.cyl6);
        b(px+s*.574+t*.108,.407,z+.971,.202,.194,.36,0x502d27,0,cutBlock(1));
      }
    }
    // Side panelling, exposed joists and suspended lamps.
    for(let i=0;i<15;i++)b(s*4.635,1.01,-1.62-i*.517,.071,1.391,.501,i%3?heart:oak);
    for(const z of [-2.175,-4.388,-6.73,-8.86]){
      b(s*4.492,2.038,z,.207,3.614,.22,oak);
      rod(s*4.41,2.823,s*3.46,3.73,z,.196,heart);
      if(s===1)b(0,3.735,z,9.31,.293,.261,oak);
    }
    for(const z of [-4.388,-6.73]){
      b(s*1.692,3.413,z,.047,.572,.046,iron);
      hangingLamp(s*1.692,2.792,z);
    }
    // Matched lockers flank the assignment board.
    const u=s*1.921;
    b(u,1.698,-8.811,1.129,2.746,.559,heart);
    for(const t of sides){
      const v=u+t*.272;
      b(v,1.71,-8.511,.516,2.55,.108,0x52626a,0,UNIT.box,0,finish.iron);
      for(let j=0;j<3;j++)b(v,2.63-.081*j,-8.445,.301,.023,.03,ink);
      b(v,2.251,-8.439,.274,.12,.037,0xe1bb81);
      b(v-t*.173,1.594,-8.422,.047,.249,.055,brass);
    }
    b(u,3.087,-8.811,1.196,.123,.719,oak);
  }
  for(let i=0;i<21;i++)b(-4.4+i*.44,1.975,-9.116,.424,3.5,.043,i%3?0x654036:0x57362c);
  b(0,2.214,-8.981,2.404,1.596,.226,heart);
  b(0,2.203,-8.843,2.081,1.312,.071,0xe2b272,0,UNIT.box,0,finish.plaster);
  for(const s of sides){
    b(0,2.206+s*.715,-8.775,2.337,.14,.126,oak);
    b(s*1.094,2.206,-8.775,.142,1.555,.126,oak);
    for(const t of sides)disc(s*.976,2.21+t*.59,-8.807,.092,.079,brass);
  }
  for(let j=0;j<13;j++){
    const x=-.847+j*.133,y=2.18+.239*Math.sin(j*.853);
    rod(x,y,x+.133,2.18+.239*Math.sin((j+1)*.853),-8.791,.032,0x516c77);
    if(j%3===0)disc(x,y,-8.764,.095,.063,red);
    b(x,2.595+.04*Math.sin(j),-8.797,.127,.147,.025,0x89674a,.71);
  }
  function table(x:number,z:number,width:number){
    b(x,1.154,z,width,.178,.887,oak,0,hewn(0,4));
    for(const t of sides)for(const u of sides)b(x+t*(width*.5-.163),.723,z+u*.309,.164,.826,.182,heart);
    b(x,.641,z,width-.186,.156,.131,oak);
    for(const s of sides){
      const px=x+s*.731;
      b(px,1.352,z,.184,.231,.184,brass,0,UNIT.cyl);
      b(px,1.471,z,.146,.012,.146,dark,0,UNIT.cyl);
      b(px+s*.112,1.362,z,.07,.084,.062,brass);
    }
  }
  table(0,-8.37,2.36);
  for(let i=0;i<3;i++)b(-.386+i*.35,1.251+i*.004,-8.148,.389,.009,.291,0xe5c392);
  b(.493,1.324,-8.478,.153,.174,.153,ink,0,UNIT.cyl6);
  b(.55,1.501,-8.478,.054,.337,.048,cream,-.458,UNIT.ico);
  table(-3.553,-7.782,1.998);
  for(const z of [-7.141,-8.434]){
    b(-3.557,.718,z,1.9,.141,.377,oak);
    for(const t of sides)b(-3.557+t*.731,.503,z,.152,.367,.292,heart);
  }
  b(-3.469,2.266,-8.971,1.726,1.276,.191,dark);
  for(let i=0;i<5;i++){
    const x=-4.041+.287*i;
    b(x,2.323+.196*Math.sin(i*4),-8.852+i*.013,.37,.53,.031,0xd7a875,.139*Math.sin(i));
    disc(x,2.499+.196*Math.sin(i*4),-8.83+i*.013,.055,.035,red);
    for(let t=0;t<4;t++)b(x,2.37+.196*Math.sin(i*4)-.064*t,-8.831+i*.013,.208,.017,.008,heart);
  }
  b(2.915,.592,-7.692,1.086,.546,.81,oak);
  armor(2.915,-7.692,steel);
  crate(3.947,.316,-7.533);
  shield(3.536,.889,-7.028);
  for(const y of [.556,1.943])b(3.497,y,-8.787,1.88,.134,.25,heart);
  const rifle=drillRifle(false);
  for(let j=0;j<4;j++){
    const first=a.vertexCount;
    for(const [attr,key] of [['position','pos'],['normal','nor'],['color','col']] as const){
      const data=rifle.getAttribute(attr);
      for(let i=0;i<data.count;i++)a[key].push(data.getX(i),data.getY(i),data.getZ(i));
    }
    transformSince(a,first,new T.Matrix4().makeRotationFromEuler(new T.Euler(pi/2,pi/2,0,'YXZ'))
      .scale(new T.Vector3(1.34,1.34,1.34)).setPosition(2.79+j*.43,1.46,-8.612));
  }
  b(0,.327,-4.215,2.162,.025,6.09,red);
  for(const t of sides){
    b(t*.985,.344,-4.215,.056,.01,6.076,gold);
    b(0,.344,-4.215+t*2.953,2.015,.01,.051,gold);
  }
  const rug=a.vertexCount;
  standard(a,0,0,0,0,1.067,red);
  for(let i=rug;i<a.vertexCount;i++)a.pos[i*3+2]=i<rug+UNIT.box.attributes.position.count?-.06:a.pos[i*3+2]*.53;
  transformSince(a,rug,new T.Matrix4().makeRotationX(-pi/2).setPosition(0,.353,-3.57));

  // Keep the sign backing in the isolated model as well as the text batch.
  b(0,4,.139,3.391,.749,.142,dark);
  for(const t of sides){
    b(0,4+t*.321,.291,3.138,.06,.09,brass);
    b(2.57*t,2.72,-.569,.311,1.06,.272,heart);
    b(2.235*t,2.916,-.531,.091,.337,.099,iron);
    b(2.419*t,3.06,-.554,.458,.094,.089,brass);
    // Recess the lower panes between the projecting struts.
    for(const d of sides){
      const x=3.69*t+.278*d;
      b(x,2.06,-.706,.039,.957,.049,heart);
      b(x,2.158,-.661,.093,.091,.053,brass,.785);
    }
    b(2.61*t,3.988,-.038,.41,.42,.147,brass,0,hewn(1,2,true,true));
    disc(2.61*t,3.988,.055,.132,.098,iron);
    // Framed drawers and pull rings under the writing surface.
    for(const y of [.538,.864]){
      b(t*.814,y,-8.33,.481,.295,.723,heart);
      b(t*.814,y,-7.958,.414,.213,.065,oak);
      disc(t*.814,y,-7.902,.076,.063,brass);
    }
  }
  if(a instanceof Architecture){
    // Lift just the warm glass cores. Brass and cloth retain their pigments.
    for(let i=0;i<a.col.length;i+=3)if(a.col[i]===ironwildPalette.lit.r && a.col[i+1]===ironwildPalette.lit.g)a.col[i]=1.91;
    a.occlude(true);
    if(a instanceof BarracksHall)a.shadeQuarters();
  }
  turn(start,p.x,f.y0,p.z,p.yaw);
  if(a instanceof Architecture){
    const mesh=a.mesh();
    barracksWash(mesh,p,f.y0);
    mesh.name='Ironwild Barracks';
    w.world.scenery.add(mesh);
    if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(mesh.geometry);
  }
}
