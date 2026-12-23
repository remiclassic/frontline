import * as THREE from 'three/webgpu';
import {GeoAcc,UNIT} from '../world/Geo';
import {tri,type V3} from '../render/creatures/Sculpt';
import {mulberry32} from '../core/math';
import {grottoSection,grottoFloor} from './GrottoPath';

// Keep the ridge skyline while clearing the low faces that used to cross the river.
export function clearGrotto(a:GeoAcc){
  for(let i=0;i<a.pos.length;i+=3){
    const x=a.pos[i],z=a.pos[i+2];
    if(x>91&&x<145&&z< -125&&z> -205)a.pos[i+1]=Math.max(12,a.pos[i+1]);
  }
}
export function buildGrotto(){
  const a=new GeoAcc(),rand=mulberry32(7189);
  let last:V3[]=[];
  for(let j=0;j<=32;j++){
    const z=-137-j,{x,r,h}=grottoSection(z);
    const ring:V3[]=[];
    for(let k=0;k<=16;k++){
      const q=(k-8)*Math.PI/16;
      const edge=r+1.35+rand()*.72;
      const pt:V3=[x+Math.sin(q)*edge,k===0||k===16?-2.2:Math.cos(q)*(h-1)+1.6+rand()*.8,z];
      ring.push(pt);
      if(!k)continue;
      const paint=[0x233949,0x243448,0x254252,0x1d2f44,0x304855][Math.floor(rand()*5)];
      const light=.54+.65*Math.abs(Math.sin(q))+.5*Math.max(0,1-j/7);
      if(j){
        tri(a,last[k-1],last[k],pt,paint,light);
        tri(a,last[k-1],pt,ring[k-1],paint,light*.85);
      }else{
        const lip=(v:V3):V3=>[x+(v[0]-x)*4,v[1]*3.7,z-6];
        tri(a,pt,ring[k-1],lip(pt),0x535461);
        tri(a,lip(pt),ring[k-1],lip(ring[k-1]),0x414655);
      }
      if(j===32)tri(a,ring[k-1],pt,[x,0,z-.8],paint);
    }
    last=ring;
    if(j>=19){
      const floor=(u:number,v:number):V3=>[
        u+.28*Math.sin(v*5+u*3),grottoFloor(u,v)+.038*Math.sin(u*3+v),v+.21*Math.cos(u*5-v*4)
      ];
      for(let u=108;u<126;u++){
        const tint=rand()>.5?0x485864:0x455462;
        tri(a,floor(u,z),floor(u+1,z),floor(u,z-1),tint);
        tri(a,floor(u+1,z),floor(u+1,z-1),floor(u,z-1),tint,.92);
      }
    }
    for(const side of [-1,1]){
      const u=x+side*(r+1.45),base=Math.max(0,grottoFloor(u,z));
      a.prim(UNIT.ico,u,base+.18,z,1.9,1+rand()*2,2.4,0x375260,rand(),rand());
      if(j%3===1&&rand()>.17){
        for(let n=0;n<6;n++){
          const size=.3+rand()*1.4;
          a.prim(UNIT.cone4,u-side*.76,base+.55+size*.38,z+rand()-.5,.22+size*.18,size,.34,
            [0x45bbbd,0x87fbea,0x409aa9][n%3],rand()-.5,rand(),side*rand()*.64);
        }
      }
      const t=rand()*1.8+.55;
      a.prim(UNIT.cone4,x+side*(.6+rand()*r*.83),h+.2-t*.28,z,.58,t,.72,0x203244,Math.PI,rand());
    }
  }
  for(let j=0;j<20;j++){
    const z=-145-j,{x,r}=grottoSection(z);
    a.prim(UNIT.ico,x-r-.77,.33,z,2.1,3+rand()*2,3.5,0x293f51,0,rand(),.11);
  }
  // Rough stone shoulders seal the edges of the opening against the cliff.
  for(const side of [-1,1])for(let j=0;j<28;j++){
    const u=121+side*(7.6+rand()*12);
    a.prim(UNIT.ico,u,rand()*11,-141-rand()*7,5+rand()*3,12+rand()*8,8,0x484655,0,rand(),side*.18);
  }
  // Fractured basalt backing with a fan of luminous quartz.
  for(let j=0;j<34;j++){
    const u=108+rand()*18,v=-171-rand();
    a.prim(UNIT.ico,u,rand()*10,v,3+rand()*4,4+rand()*6,5.2,
      [0x192636,0x223446,0x293950,0x203548][j%4],.11,rand()*.3,rand()-.5);
  }
  for(let j=0;j<37;j++){
    const u=117+(rand()-.5)*5,v=-168.8+rand()*.7;
    const height=(1+rand()*4)*(1-Math.abs(u-117)*.22);
    const tilt=(117-u)*.29;
    a.prim(UNIT.cyl6,u,1.1+height*.46,v,.22+height*.105,height,.36,0x197b88,.06,rand(),tilt);
    a.prim(UNIT.cone4,u-Math.sin(tilt)*height*.52,1.1+height*(.46+.52*Math.cos(tilt)),v+.1,
      .32+height*.12,.85,.52,j%2?0x65e1d2:0xacfff2,.06,0,tilt);
  }
  for(let j=0;j<88;j++){
    const u=110+rand()*14,v=-168.3+rand()*1.1;
    a.prim(UNIT.ico,u,1.23,v,.52+rand(),.6+rand(),.83,j%2?0x304858:0x315768,rand(),rand());
  }
  // A forgotten campsite at the back of the grotto.
  for(const [u,v] of [[112,-165],[122,-167],[122.6,-165.8]]){
    a.box(u,1.63,v,1,1,1,0x75462c);
    for(const offset of [-.39,.39])a.box(u,1.63+offset,v,1.06,.1,1.07,0xc28d50);
    for(const side of [-1,1]){
      a.box(u+.4*side,1.63,v+.51,.082,.9,.06,0x422d29);
      a.box(u+.11*side,2.39,v+.1,.028,.46,.028,0x542e1a);
    }
    a.box(u,1.63,v+.51,.096,1.1,.068,0xc28d50,0,0,.78);
    a.prim(UNIT.cyl,u,2.39,v,.32,.45,.32,0xffd277);
    a.prim(UNIT.cone,u,2.75,v,.52,.3,.52,0x905132);
    for(let j=0;j<8;j++)a.prim(UNIT.ico,u+rand()*1.6-.8,1.15,v+rand()*2-1,.36,.28,.44,0x847259);
  }
  const mesh=new THREE.Mesh(a.build(),new THREE.MeshBasicNodeMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.name='Behind the falls';
  return mesh;
}

export function sprayLens(){
  const lens=document.createElement('div'),rand=mulberry32(826);
  lens.style.cssText='position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:2;opacity:0;background:radial-gradient(ellipse,transparent 30%,#b7f3ff48);';
  const drops:HTMLElement[]=[];
  for(let i=0;i<65;i++){
    const drop=document.createElement('i'),size=3+rand()**3*23;
    drop.style.cssText='position:absolute;left:'+rand()*100+'%;top:'+(rand()*105-7)+'%;width:'+size+'px;height:'+size*(1+rand()*.58)+'px;border-radius:55% 48% 53% 60%;background:radial-gradient(ellipse at 33% 18%,#fff 1%,#e3ffff70 9%,transparent 25%),radial-gradient(ellipse at 50% 72%,#dcffff68,transparent 62%);box-shadow:inset 1px 2px 2px #183a5855,inset -1px -2px 2px #fff9,0 2px 3px #00294733;';
    lens.append(drop);drops.push(drop);
  }
  let wet=0,time=0;
  return {
    tick(dt:number,x:number,z:number,reduced:boolean){
      const target=Math.max(0,1-Math.hypot(Math.max(0,Math.abs(x-120)-5),z+134)/8);
      if(!target&&!wet)return;
      wet+=(target-wet)*(1-Math.exp(-dt*(target>wet?6:1.35)));
      if(!target&&wet<.02){wet=0;lens.remove();return;}
      if(!lens.isConnected)document.body.append(lens);
      lens.style.opacity=String(wet*(reduced ? .38 : .94));
      if(reduced)return;
      time+=dt;
      drops.forEach((d,i)=>{
        const age=(time*(.29+i%7*.055)+i*.618)%1;
        d.style.opacity=String(Math.min(1,age*12,(1-age)*4));
        d.style.transform='translateY('+age**3*(12+i%6*16)+'px)';
      });
    },
    dispose(){lens.remove()}
  };
}
