import * as THREE from 'three/webgpu';
import {mulberry32, TAU, vnoise, polyDist} from '../../core/math';
import {GeoAcc, UNIT} from '../../world/Geo';
import {tri,type V3} from '../creatures/Sculpt';
import {ground,lands,margin,point,skerries,type Land} from './Coasts';
import {batch, mountain, plate, tree} from './Relief';
import {landmark,village} from './Landmarks';
import {addWardens} from './Wardens';
import {channels, bridges} from './Channels';
import {wingDivides} from './Wings';
import {makeStrait} from './Sea';
import {destinations,regionalSites,type Destination} from './Regions';

export const sites:Record<string,V3>=Object.fromEntries(lands.map(l=>[l.id,[l.site[0],l.height,l.site[1]]]));
sites['abyssal-sea']=[155,0,81.6];

export const localAnchors:Record<string,V3>={};
for(const p of destinations){
  if(!p.position){localAnchors[p.id]=sites[p.region];continue}
  const [x,z,altitude]=p.position;
  const land=lands.find(l=>l.id===p.region);
  localAnchors[p.id]=[x,altitude??(land&&p.kind!=='ship'?ground(land,x,z):0),z];
}

const models:Partial<Record<Destination['kind'],string>>={
  keep:'northborn', forge:'ashkin', ruin:'sunken-vale', port:'wreckers-coast',
  observatory:'southern-expanse', temple:'jadewind',
};
function outpost(a:GeoAcc,p:Destination){
  const [x,y,z]=localAnchors[p.id];
  // A sunken stone footing follows the local elevation on uneven slopes.
  a.prim(UNIT.cyl,x,y-.41,z,3,.97,2.65,0x786654);
  a.prim(UNIT.cyl,x,y+.08,z,3.08,.13,2.74,0xc9af7c);
  const model=models[p.kind];
  if(model)landmark(a,model,x,y+.16,z,.56);
  else if(p.kind==='ice'){
    for(let i=-2;i<=2;i++){
      const h=2.8-Math.abs(i)*.86;
      a.prim(UNIT.cone4,x+i*.48,y+.12+h/2,z+Math.sin(i)*.34,.84,h,.88,i%2?0x7ad8fb:0xd6f9ff,0,.55,-i*.22);
    }
  }else{
    village(a,x,y+.15,z-.23,1.1);
    if(p.kind==='rail'){
      for(let i=-5;i<=5;i++)a.box(x+i*.24,y+.17,z+.85,.13,.09,.63,0x633e27);
      for(const dz of [.67,1.03])a.box(x,y+.25,z+dz,2.78,.09,.07,0x51505b);
    }
  }
  a.box(x-1,y+1.12,z+.51,.062,2,.062,0x52301d);
  a.box(x-.67,y+1.91,z+.51,.64,.37,.048,p.landmark==='Proposed site'?0x169d99:0xbc3224);
}

type Range=[Parameters<typeof mountain>[6],number[][]];
const ranges:Range[]=[
  ['alpine',[[464,203,4,6],[498,178,5,8],[523,200,5,7],[547,156,6,8],[573,160,5,9],[606,142,7,12],[632,166,6,10],[669,163,5,8],[692,177,4,7],[736,154,4,5],[578,198,3,5],[487,219,4,5],[839,191,3,4.7],[871,215,3,4.5],[970,174,2,3.6],[999,146,3,4.7],[1103,195,4,5.8]]],
  ['glacier',[[490,119,2,4],[548,78,3,5],[526,98,2,2],[726,51,2.7,4],[861,69,1.4,2],[817,53,1.6,1.7],[991,78,1.8,2.7],[1178,99,2.5,3],[1212,67,2.4,4.3],[1236,71,2.9,3.5]]],
  ['volcano',[[1335,138,7.1,11.7],[1344,374,6.6,11.2],[1275,414,4.4,7.2],[1431,418,3.7,5.8]]],
  ['black',[[1210,145,3,6],[1246,137,5,8],[1276,145,5,10],[1300,166,6,8],[1368,156,5,8],[1397,160,5,6.7],[1427,184,3.8,5],[1272,185,4,6.4],[1316,198,4.7,7],[1237,381,5,7],[1306,347,4.5,6.3],[1220,429,5.3,8],[1181,456,4,6],[1452,386,4.4,7.1],[1480,423,4,6],[1371,441,4.8,7.4],[1384,386,3.3,6]]],
  ['durn',[[792,514,4.7,7],[832,494,6,8.8],[879,486,6,9.2],[913,483,4.5,7.7],[963,500,6.7,10.3],[1006,495,5.3,8.7],[1038,507,5.5,8.5],[1071,540,4,5.5],[1028,542,4.7,6.5],[899,546,4,5],[861,533,5,8],[832,536,3.9,6],[764,513,3.9,5.9],[1383,566,3.4,5.5],[1137,576,3,5.1]]],
  ['mesa',[[549,610,3.4,5.6],[584,558,3.3,5.8],[627,559,4.8,6.1],[675,577,2.9,5],[762,594,2.9,5.6],[804,608,2.7,4.8],[735,655,4.1,5.8],[647,660,3,4.8],[597,663,2.6,4.3],[575,655,2.2,3.1],[705,707,3,5.2]]],
];
const peaks=ranges.flatMap(([,points])=>points.map(([u,v,r])=>[...point(u,v),r]));
const rivers:Record<string,number[][][]>={
  heartlands:[[[945,250],[952,306],[971,331],[1013,356],[1023,402],[998,464]],[[755,315],[862,330],[900,363],[888,400],[899,442]]],
  'great-tundra':[[[940,159],[905,191],[910,220],[886,264]]],
  northborn:[[[700,193],[677,218],[640,216],[621,262]]],
  eldren:[[[1156,190],[1134,242],[1181,274],[1162,351]]],
  jadewind:[[[1204,642],[1193,715],[1244,740],[1230,838]],[[1193,714],[1162,729],[1163,782]]],
  'sunken-vale':[[[1001,569],[985,632],[1012,680],[972,703],[962,766]],[[1002,662],[1047,653],[1074,716]]],
  'black-marsh':[[[1246,479],[1211,539],[1241,598],[1207,630]],[[1393,483],[1404,538],[1347,563],[1330,674]],[[1216,550],[1258,549],[1305,529],[1348,564]]],
  ashkin:[[[1347,373],[1335,424],[1293,439],[1257,472]],[[1361,394],[1417,423],[1452,442],[1492,437]]],
};
const roads:Record<string,number[][][]>={
  heartlands:[[[814,389],[869,367],[956,411],[1060,392]],[[951,272],[924,309],[955,410]]],
  'southern-expanse':[[[563,643],[604,612],[673,599],[728,617],[764,677]]],
};

function decorate(a:GeoAcc,glow:GeoAcc,land:Land,compact:boolean){
  const {id,site:[u,v]}=land;
  const rand=mulberry32(Math.floor(u*177));
  const watercourses=channels(a,glow,rivers[id]??[],id==='ashkin'?'lava':'river');
  const paths=channels(a,a,roads[id]??[],'road');
  bridges(a,land,paths,watercourses);
  const tracks=[...paths,...watercourses];
  landmark(a,id,u,land.height,v,land.scale);
  const extras=regionalSites(id).filter(p=>p.position&&p.kind!=='ship');
  for(const p of extras)outpost(a,p);
  const xs=land.shore.map(v=>v[0]),zs=land.shore.map(v=>v[1]);
  const hamlets:number[][]=[];
  const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
  const num=Math.ceil((maxX-minX)*(maxZ-minZ)*(compact?.65:1.18));
  for(let i=0;i<num;i++){
    const x=minX+rand()*(maxX-minX),z=minZ+rand()*(maxZ-minZ);
    const d=margin(land,x,z),h=ground(land,x,z);
    if(d<-.7||Math.hypot(x-u,z-v)<3*land.scale)continue;
    if(extras.some(p=>Math.hypot(x-p.position![0],z-p.position![1])<2.08))continue;
    if(d<.55){
      if(rand()<.44&&id!=='shattered-isles')a.prim(UNIT.ico,x,.18,z,1+rand()*1.7,.74+rand()*h*1.21,1+rand()*1.7,land.rock,.02,rand()*TAU);
      continue;
    }
    if(peaks.some(([p,q,r])=>Math.hypot(x-p,z-q)<.71*r)||polyDist(tracks,x,z)<.67)continue;
    if(hamlets.some(([p,q])=>Math.hypot(x-p,z-q)<1.72))continue;
    if(d>1.43&&hamlets.length<8&&rand()<.08&&(id==='heartlands'||id==='northborn'||id==='southern-expanse'||id==='jadewind')&&hamlets.every(([p,q])=>Math.hypot(x-p,z-q)>5)){
      hamlets.push([x,z]);village(a,x,h-.07,z,.89+rand()*.4);
    }else if(vnoise(x*.35,z*.35,30)+rand()*.59<land.trees+.32&&land.trees){
      tree(a,x,h-.19,z,(.83+rand()*1.56)*(id==='eldren'?1.45:1),id,rand());
    }else if(rand()<.11){
      a.prim(UNIT.ico,x,h-.02,z,.53+rand()*.63,.31+rand()*.77,.49+rand()*.41,land.rock,0,rand()*TAU);
    }
  }
}

export function buildRealms(root:THREE.Group,mat:THREE.Material,water:THREE.Material,compact:boolean){
  const light=new GeoAcc(),surf=new GeoAcc(),stone=new GeoAcc();
  const ticks=[makeStrait(root,mat,water)];
  const rand=mulberry32(380);
  for(const land of lands){
    if(land.id==='valen')continue; // Western.ts supplies this region at full detail.
    const a=plate(land,compact,surf);
    decorate(a,light,land,compact);
    batch(root,a,mat,land.id);
  }
  const smoke=new THREE.IcosahedronGeometry(.57);
  wingDivides(stone);
  for(const [kind,points] of ranges){
    for(const [u,v,r,h] of points){
      const [x,z]=point(u,v);
      const apex=mountain(stone,light,x,z,r,h,kind);
      if(kind!=='volcano')continue;
      const count=r>5?7:3;
      for(let i=0;i<count;i++){
        const puff=new THREE.Mesh(smoke,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x778087}));
        root.add(puff);
        ticks.push(t=>{
          const f=(t*.136+i/count)%1;
          puff.position.copy(apex).addScalar(.05);
          puff.position.x+=3.3*f*f;puff.position.y+=f*6;
          puff.scale.setScalar(.66+1.7*f);puff.material.opacity=.54*(1-f);
        });
      }
    }
  }
  // Minor skerries, tidal shelves and islet forests beyond the large coastlines.
  for(const [x,z,r] of skerries){
    for(let j=0;j<5;j++){
      const b=j?x+(rand()-.5)*2.33*r:x,c=j?z+(rand()-.5)*1.79*r:z,rad=j===0?r:r*(.16+rand()*.37);
      const h=.32+rad*rand()*.67,spin=rand()*TAU;
      const crag=x>140&&z<50?0x504047:0x65646c;
      stone.prim(UNIT.ico,b,.1,c,rad*2.35,h*2.36,rad*1.96,crag,.09,spin);
      // An uneven, sloping reef meets the water around each rocky outcrop.
      const count=j?8:16;
      let last:V3[]|undefined;
      for(let k=0;k<=count;k++){
        const angle=TAU*k/count+spin,dx=Math.cos(angle),dz=Math.sin(angle);
        const size=rad*(.94+.13*Math.cos(5*angle)+.07*Math.sin(3*angle));
        const row=[[size*.61,.096],[size*.99,.058],[size+.16,.034],[size+.44,-.075]]
          .map(([d,y]):V3=>[b+dx*d,y,c+dz*d*.94]);
        if(last)for(let m=0;m<3;m++){
          const color=m===2?0x0b686f:m===1&&k%4?0x91ddd7:0x28989d;
          tri(surf,last[m],row[m],last[m+1],color);
          tri(surf,row[m],row[m+1],last[m+1],color);
        }
        last=row;
      }
      if(!j){
        stone.prim(UNIT.ico1,b,h*.81,c,rad*1.7,h*.53,rad*1.43,0x86a544,0,spin);
        if(x<63&&z>84||x>83&&z>105)stone.prim(UNIT.cone4,b,h*.86,c,rad*.78,h*2.37,rad*.74,0x84848a,.13,spin,.25);
        for(let k=0;k<5;k++){
          const t=k*TAU/5,dx=Math.cos(t)*rad,dz=Math.sin(t)*rad;
          stone.prim(UNIT.ico,b+dx*.79,h*.21,c+dz*.79,.39*rad,h*(.7+rand()),rad*.6,crag,.18,t);
          if(rand()<.74)tree(stone,b+dx*.43,h*.91,c+dz*.43,.84+rand(),x>115?'jadewind':'valen',rand());
        }
      }
    }
  }
  // Broken ribs, spars and tilted hulls in the shallows off Wreckers Coast.
  for(const [x,z,yaw,k] of [[64.5,110.8,-.42,.94],[69,112.8,.27,.64],[79.4,113.4,-.73,.74],[60.2,106.7,.43,.52]]){
    const spot=(u:number,y:number,v:number):V3=>[x+k*(Math.cos(yaw)*u+Math.sin(yaw)*v),y*k,z+k*(Math.cos(yaw)*v-Math.sin(yaw)*u)];
    stone.prim(UNIT.ico,...spot(0,-.18,0),4.7*k,1.4*k,1.65*k,0x4e3429,.16,yaw,-.21);
    for(let j=-4;j<=4;j++){
      for(const side of [-1,1]){
        if(rand()<.23)continue;
        stone.box(...spot(j*.43,.2-j*.075,side*(.62-.016*j*j)),.115*k,(.6+rand()*.9)*k,.11*k,0x835338,-side*.43,yaw,-.21);
      }
    }
    stone.box(...spot(-.66,1.39,.23),.14*k,3.75*k,.14*k,0x5a3924,.31,yaw,.59);
    stone.box(...spot(-1.18,2.34,.48),1.89*k,.104*k,.11*k,0xb3834e,.31,yaw,.43);
  }
  // Caught by the wind as it falls from the hanging arch.
  const sky=lands.find(l=>l.id==='shattered-isles')!;
  const south=Math.max(...sky.shore.map(p=>p[1]))+2;
  for(let j=-2;j<=2;j++){
    const w=156+j*.25;
    let z=south;
    while(z>sky.site[1]&&margin(sky,w,z)<.16)z-=.075;
    const h=ground(sky,w,z)+.16,c=j%2?0x46b9d3:0x9ae9ff;
    light.box(w,h-.095,z-.35,.29,.22,1.4,c);
    light.box(w,h*.5,z+.52,.29,h,.36,c,-.05);
    light.prim(UNIT.ico,w,.14,z+.72,.8+rand()*.42,.42+rand()*.25,.9,0xbdfeff);
    light.prim(UNIT.ico,w,.074,z+.82,1.4,.09,1.75,0x45bcc9);
  }
  batch(root,surf,water,'Breaking surf',false);
  batch(root,stone,mat,'Mountain ranges');
  batch(root,light,water,'Rivers and fire',false);
  addWardens(root,mat);
  return (t:number)=>{for(const tick of ticks)tick(t)};
}
