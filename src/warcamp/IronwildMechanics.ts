import {GeoAcc,UNIT} from '../world/Geo';
import {quad,type V3} from '../render/creatures/Sculpt';
import {LOOK} from '../render/Look';
import {Architecture,finish} from './IronwildArchitecture';
import {lodgeArt} from './LodgeArt';
import {hewn} from './Heroic';

type Art=ReturnType<typeof lodgeArt>;
const brass=0xd19446,edge=0xffcf73,steel=0x647083,iron=0x323041,copper=0xb15b36,pi=Math.PI;
const sides=[-1,1];
export interface Gear {
  radius:number; bore:number; thickness:number; teeth:number; spokes:number;
  hub:number; hubDepth:number; bevel:number; toothWidth:number; spokeWidth:number;
  seed:number; reinforced:boolean;
}

// Revolve a chamfered section around Z. Open bore, dark inner wall and a cut lip.
export function rim(a:GeoAcc,x:number,y:number,z:number,r:number,bore:number,h:number,c:number,k:number,n=20){
  const path=[[bore,-h/2],[r,-h/2],[r,h/2-k],[r-k,h/2],[bore+k,h/2],[bore,h/2-k]];
  const point=(i:number,j:number):V3=>{
    const [u,v]=path[j%path.length],t=i*pi*2/n;
    return [x+u*Math.cos(t),y+u*Math.sin(t),z+v];
  };
  for(let i=0;i<n;i++)for(let j=0;j<path.length;j++)
    quad(a,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),j===2||j===4?edge:j===5?iron:c);
}

export function gear(art:Art,g:Gear){
  const {a,b,bar,kit:{disc},tier}=art;
  const {radius:r,bore,teeth,thickness:d,hub,hubDepth}=g;
  const pitch=2*pi*r/teeth,root=r-pitch*.49;
  const radial=(t:number,u:number)=>[Math.cos(t)*u,Math.sin(t)*u] as const;
  let n=a.vertexCount;
  for(let i=0;i<g.spokes;i++){
    const t=i*2*pi/g.spokes;
    b(...radial(t,bore*.52),0,bore*1.07,g.spokeWidth,d*.7,copper,t,hewn(0,i,true,true),0,finish.copper);
  }
  disc(0,0,0,hub*2,hubDepth,iron);
  disc(0,0,hubDepth*.45,hub*1.72,d*.56,brass);
  disc(0,0,hubDepth*.65,hub*.95,d*.6,steel);
  rim(a,0,0,0,root,bore,d,brass,g.bevel,teeth*2);
  tier(n,0);n=a.vertexCount;
  for(let i=0;i<teeth;i++){
    const t=i*2*pi/teeth;
    // A wide buried root tapers to leave running clearance at the pitch circle.
    const first=a.vertexCount;
    bar(...radial(t,r-pitch*.29),0,pitch*.58,g.toothWidth*pitch,d*.92,(i+g.seed)%5?brass:0xc28442,t,finish.brass);
    for(let j=first*3;j<a.pos.length;j+=3){
      const c=Math.cos(t),s=Math.sin(t),u=a.pos[j]*c+a.pos[j+1]*s,v=a.pos[j+1]*c-a.pos[j]*s;
      if(u>r-.1*pitch){a.pos[j]+=s*v*.31;a.pos[j+1]-=c*v*.31}
    }
  }
  tier(n,1);n=a.vertexCount;
  if(g.reinforced)for(let i=0;i<g.spokes;i++){
    const t=i*2*pi/g.spokes;
    bar(...radial(t,bore*.65),d*.35,bore*.72,g.spokeWidth*.32,d*.16,brass,t,finish.brass);
    disc(...radial(t,(root+bore)/2),d*.51,pitch*.185,d*.147,iron);
  }
  tier(n,2);
}

const train=[[1.84,16],[2.86,8]] as const;
export function transmission(art:Art){
  const {bar,b,kit:{disc}}=art;
  for(const [x,count] of train){
    bar(x,1.56,-7.35,.254,.93,.34,iron);
    for(const s of sides)bar(x+s*.162,1.43,-7.37,.123,.79,.28,steel,s*.47);
    b(x,1.19,-7.35,.74,.16,.6,copper,0,hewn(0,2,true,true));
    disc(x,1.99,-7.26,count*.026,.43,brass);
    disc(x,1.99,-7,.143,.6,steel);
  }
}

// Common pitch radius per tooth and counter-rotation keep both shafts in phase.
export function rotors(){
  // Sample one clock and one distance for both shafts to prevent phase drift
  // when the camera crosses a quality threshold between their centers.
  let level=2;
  return train.map(([x,count],i)=>{
    const a=new Architecture(),art=lodgeArt(a);
    gear(art,{radius:.0425*count+.062,bore:i?.2:.472,teeth:count,thickness:.14,
      spokes:i?4:6,hub:i?.103:.17,hubDepth:.25,bevel:.014,toothWidth:.495,
      spokeWidth:i?.064:.095,seed:i,reinforced:true});
    if(i){
      const n=a.vertexCount;
      art.bar(.107,0,.243,.32,.076,.064,steel);
      art.kit.disc(.236,0,.344,.083,.214,copper);
      art.tier(n,1);
    }
    a.occlude(true);
    a.indirect((_x,y,z)=>.45+.29*Math.max(0,y+.24)+.38*z);
    const mesh=a.mesh(),g=mesh.geometry;
    mesh.name='Yard shaft '+count;
    mesh.castShadow=false;
    mesh.position.set(x,1.99,-6.77);
    mesh.rotation.z=i?pi/8:0;
    mesh.onBeforeRender=(_r,_s,camera)=>{
      mesh.getWorldPosition(center);
      center.x+=2.35-x;
      const distance=camera.position.distanceToSquared(center);
      const low=!LOOK.cloudsOn.value;
      level=distance>(level===0?361:441)?0:low||distance>(level===2?100:81)?1:2;
      g.setDrawRange(0,distance>1024?0:g.userData.ranges[level]);
      if(!low&&level){
        mesh.rotation.z=(i?pi/8:0)+(i?-2:1)*Number(document.timeline.currentTime??performance.now())*.00032;
        mesh.updateMatrixWorld(true);
      }
    };
    const center=mesh.position.clone();
    return mesh;
  });
}


export function machineShop(art:Art){
  const {a,b,bar,line,pin,turn,kit:{disc}}=art;
  const oak=0x935334,heart=0x512c23;
  function bench(x:number,z:number){
    bar(x,.613,z,1.98,.87,1.43,heart);
    for(const s of sides){
      b(x,1.098,z+s*.432,2.32,.179,.88,s>0?oak:0x75422d,0,hewn(0,s+2));
      for(const t of sides){
        b(x+s*.962,.56,z+t*.71,.241,1.12,.23,oak,0,hewn(1,2,false,true));
        b(x+s*.962,1.065,z+t*.777,.242,.217,.246,iron,0,hewn(1,0,true,true));
        if(t>0)pin(x+s*.96,1.063,z+.908);
      }
      for(let j=0;j<3;j++){
        const y=.31+j*.27;
        bar(x+s*.422,y,z+.717,.788,.232,.119,j%2?0x804033:0x9b5830);
        bar(x+s*.422,y,z+.805,.26,.051,.084,brass,0,finish.brass);
      }
    }
  }

  // Ink geometry sits on the same inclined plane as the timber and rollers.
  function drawing(x:number,y:number,z:number,angle:number,blue:boolean){
    const n=a.vertexCount,ink=blue?0xffe9b7:0x753b27;
    bar(0,0,0,1.46,1.32,.122,heart);
    bar(0,0,.065,1.32,1.17,.018,blue?0x224c86:0xf2cb84,0,finish.cloth);
    for(const s of sides){
      bar(s*.711,0,.051,.094,1.36,.123,oak);
      b(0,s*.584,.129,.129,1.551,.129,blue?oak:0xf6d79d,pi/2,UNIT.cyl);
      for(const t of sides)b(.677*t,s*.584,.129,.158,.093,.158,brass,pi/2,UNIT.cyl,0,finish.brass);
      bar(.594*s,0,.081,.012,1,.006,ink);
      bar(0,.49*s,.081,1.2,.012,.006,ink);
    }
    const stroke=(u:number,v:number,U:number,V:number)=>line(u,v,U,V,.084,.012,ink);
    for(const r of [.079,.254,.319]){
      for(let j=0;j<24;j++){
        const t=j*pi/12,q=t+pi/12;
        stroke(-.083+r*Math.cos(t),r*Math.sin(t),-.083+r*Math.cos(q),r*Math.sin(q));
        if(r>.3&&j%2===0)bar(-.083+.358*Math.cos(t),.358*Math.sin(t),.084,.078,.045,.01,ink,t);
      }
    }
    stroke(-.541,0,.356,0);stroke(-.083,-.443,-.083,.443);
    for(let j=0;j<9;j++)bar(.452,.368-j*.084,.086,j%3?.092:.188,.016,.009,ink);
    for(const s of sides)stroke(-.467,.4*s,.302,.4*s);
    if(!blue){
      bar(.442,-.091,.145,.105,.943,.043,brass,-.184,finish.brass);
      for(let i=0;i<10;i++)bar(.414+.014*i,-.094+.074*i,.172,.048,.012,.012,iron,-.184);
      for(const s of sides)line(-.403,.161,-.396+.129*s,-.296,.168,.035,steel);
      disc(-.403,.161,.184,.105,.063,brass);
    }
    for(let i=n*3;i<a.pos.length;i+=3){
      for(const v of [a.pos,a.nor]){
        const h=v[i+1],d=v[i+2];
        v[i+1]=h*Math.cos(angle)-d*Math.sin(angle);
        v[i+2]=h*Math.sin(angle)+d*Math.cos(angle);
      }
    }
    turn(n,x,y,z);
  }

  function hoist(){
    const z=-4.88;
    b(0,3.422,z,8.04,.314,.366,oak,0,hewn(0,3));
    for(const s of sides){
      b(s*3.438,2.97,z,1.478,.202,.256,heart,s*.72,hewn(0,2,false,true));
      for(const x of [.75,3.67]){
        bar(s*x,3.418,z,.163,.38,.423,iron,0,finish.iron);
        pin(s*x,3.412,z+.228);
      }
    }
    for(const x of [.607,1.114]){
      bar(x,3.22,z,.128,.65,.434,steel,0,finish.iron);
      disc(x,2.998,z+.143,.431,.195,iron);
      rim(a,x,2.998,z+.262,.221,.129,.075,brass,.016,12);
      disc(x,2.998,z+.292,.112,.101,edge);
    }
    b(.86,2.998,z,.269,.55,.269,copper,pi/2,UNIT.cyl);
    for(let i=0;i<6;i++)b(.69+i*.066,2.998,z,.285,.035,.285,brass,pi/2,UNIT.cyl);
    for(let i=0;i<6;i++){
      const n=a.vertexCount;
      rim(a,0,0,0,.063,.036,.029,steel,.004,8);
      turn(n,.861,2.866-.081*i,z+.119,i%2?1.16:0);
    }
    disc(.86,2.398,z+.119,.156,.142,brass);
    let u=.86,v=2.35;
    for(let i=0;i<=10;i++){
      const t=pi*.5+i*.154*pi,X=.86+.123*Math.cos(t),Y=2.192+.123*Math.sin(t);
      line(u,v,X,Y,z+.119,.101-i*.007,brass);u=X;v=Y;
    }
  }
  function station(){
    for(const s of sides)bench(s*2.173,-7.172);
    transmission(art);
    drawing(-2.054,1.632,-6.971,-.887,false);
    for(const s of sides)bar(-2.054+s*.543,1.49,-7.385,.094,.69,.112,heart);
    const x=-2.997;
    bar(x,1.565,-7.136,.093,.761,.12,brass);
    disc(x,1.951,-7.136,.265,.231,copper);
    for(const yaw of [0,1.145,-1.14]){
      const n=a.vertexCount;
      rim(a,0,0,0,.385,.346,.033,brass,.007,16);
      turn(n,x,1.951,-7.136,yaw);
    }
    pin(x,2.35,-7.136);
  }
  function cabinets(){
    // Raised tool boards on the back of the paired storage cases.
    for(const s of sides){
      const n=a.vertexCount;
      for(const t of sides){
        bar(.583*t,.459,.4,1.094,.673,.113,0x305550);
        bar(.583*t,.477,.479,.226,.136,.064,brass);
        bar(1.093*t,1,-.305,.134,2,.177,oak);
        for(const u of sides)bar(.576*t+.398*u,.439,.471,.074,.799,.047,iron);
      }
      for(let j=0;j<3;j++)bar(0,1.243+j*.287,-.337,2.187,.279,.083,j%2?heart:oak);
      bar(0,1.475,-.239,2.26,.067,.141,brass);
      for(let j=0;j<6;j++){
        const u=-.88+j*.346;
        bar(u,1.416,-.141,.064,.49+.07*(j%3),.066,oak,.08*j-.23);
        if(j%2)bar(u,1.684,-.14,.267,.108,.109,steel);
        else for(const t of sides)bar(u+t*.065,1.677,-.14,.084,.196,.067,steel,-t*.431);
      }
      for(const t of sides){
        b(.184*t,1.112,.272,.139,.314,.212,iron,0,hewn(1,2,true,true));
        bar(.163*t,1.279,.272,.144,.053,.278,steel);
      }
      b(0,1.078,.272,.071,.763,.071,brass,pi/2,UNIT.cyl);
      bar(.378,1.078,.272,.048,.378,.046,steel);
      for(let j=0;j<3;j++)b(-.658,1.023+.12*j,.104,.135,.523,.135,j%2?brass:steel,pi/2,UNIT.cyl);
      turn(n,2.21*s,0,-4.37,-s*pi/2);
    }
  }
  return {station,drawing,hoist,cabinets,bench};
}



