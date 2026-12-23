import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { FieldCache, FieldWeapon } from '../sim/FieldCaches';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import { fin, loft, ring } from './creatures/Sculpt';
import { buildModel } from './viewmodel/Equipment';
import { fieldArms } from './viewmodel/FieldArms';

/** Cases face the nearby objective. The lid pivots about the far edge,
 * leaving a velvet-lined tray and a bright outline behind the hovering find. */
function caseArt(id:FieldWeapon) {
  const {body,dark,trim,color}=fieldArms[id];
  const base=new GeoAcc(),lid=new GeoAcc(),beacon=new GeoAcc();
  const oak=0x774731, lining=0x231e2c, iron=0x352937;
  base.box(0,.09,0,1.31,.32,.60,oak);
  base.box(0,.254,0,1.3,.028,.60,lining);
  for(const s of [-1,1]){
    base.box(0,.30,s*.274,1.32,.139,.061,body);
    base.box(0,.368,s*.274,1.32,.018,.061,trim);
    base.box(s*.631,.28,0,.055,.18,.531,body);
    base.box(s*.631,.369,0,.055,.017,.531,trim);
    base.box(0,.109,s*.302,1.31,.023,.012,dark);
    for(const u of [-1,1]){
      base.box(s*.612,.053,u*.266,.13,.173,.114,iron);
      base.box(s*.612,.133,u*.266,.133,.031,.119,trim);
      base.box(s*.415,.21,u*.305,.117,.34,.035,dark);
      base.box(s*.415,.21,u*.324,.072,.34,.011,trim);
      for(const h of [.086,.337])base.prim(UNIT.ico,s*.415,h,u*.334,.029,.029,.023,iron);
    }
    lid.box(s*.415,.077,.3,.117,.166,.632,dark);
    lid.box(s*.415,.078,.3,.067,.171,.639,trim);
    lid.box(s*.59,-.012,.3,.029,.019,.467,trim);
  }
  base.box(0,.25,.311,.152,.152,.04,dark,0,0,Math.PI/4);
  base.box(0,.25,.336,.103,.103,.016,trim,0,0,Math.PI/4);
  base.prim(UNIT.ico,0,.25,.354,.082,.11,.054,color);
  lid.box(0,.081,.3,1.317,.15,.61,body);
  lid.box(0,0,.3,1.263,.024,.546,lining);
  for(const z of [.066,.534])lid.box(0,-.013,z,1.18,.018,.029,trim);
  lid.box(0,.012,.615,.144,.107,.043,trim);
  for(let j=-1;j<=1;j++)lid.box(j*.11,-.017,.30,j?.06:.121,.024,j?.06:.121,body,0,Math.PI/4);

  // A faceted floating signal. It remains visible against snow and at night,
  // with a dark rim, a bright heart and sparks that taper to the case.
  const fire=id==='emberwake', glow=new T.Color(color).multiplyScalar(1.45);
  loft(beacon,[[1.14,.004],[1.39,.135],[1.55,.007]].map(([y,r])=>ring('y',[0,y,0],r,r,4)),
    (_,n)=>n.y>0?color:body,{capStart:true,capEnd:true});
  for(let i=0;i<4;i++){
    const t=(i+.5)*Math.PI/2,c=Math.cos(t),s=Math.sin(t);
    fin(beacon,[c*.104,1.408,s*.104],[c*.059,1.27,s*.059],[c*.17,fire?1.585:1.39,s*.17],.052,0xfff2c9);
    beacon.prim(UNIT.ico,c*.096,1.39,s*.096,.091,.17,.091,glow);
    beacon.prim(UNIT.ico,c*.244,1.21+i*.068,s*.244,.041,.078,.041,glow);
  }
  const {mesh,mag,magPos}=buildModel(id);
  const display=mergeGeometries([mesh.geometry,mag!.geometry.translate(...magPos.toArray())]);
  display.translate(0,0,fire?.294:.257).rotateY(-Math.PI/2).rotateZ(.09);
  mesh.geometry.dispose();
  mag!.geometry.dispose();
  return {base:base.build(),lid:lid.build(),beacon:beacon.build(),display};
}

export class FieldCacheView {
  private readonly root=new T.Group();
  private readonly signal=new T.MeshBasicMaterial({vertexColors:true});
  private readonly art=new Map<FieldWeapon,ReturnType<typeof caseArt>>();
  private readonly entries:{cache:FieldCache;lid:T.Mesh;display:T.Mesh;beacon:T.Mesh}[]=[];

  constructor(scene:T.Scene,caches:readonly FieldCache[]) {
    this.root.name='Field caches';
    scene.add(this.root);
    for(const cache of caches) {
      const {id,x,y,z,yaw}=cache;
      const art=this.art.get(id)??caseArt(id);
      this.art.set(id,art);
      const base=new T.Mesh(art.base,sharedMat),lid=new T.Mesh(art.lid,sharedMat);
      const display=new T.Mesh(art.display,sharedMat),beacon=new T.Mesh(art.beacon,this.signal);
      base.name=id+' case';
      display.name=id;
      base.position.set(x,y,z);
      base.rotation.y=yaw;
      lid.position.set(0,.38,-.30);
      base.castShadow=lid.castShadow=base.receiveShadow=lid.receiveShadow=true;
      base.add(lid,display,beacon);
      this.root.add(base);
      this.entries.push({cache,lid,display,beacon});
    }
    this.update(0);
  }
  update(time:number,reducedMotion=false) {
    for(const {cache,lid,display,beacon} of this.entries){
      const ready=cache.readyAt<=time;
      display.visible=beacon.visible=ready;
      lid.rotation.x=ready?-1.96:0;
      if(!ready)continue;
      const t=reducedMotion?0:time;
      display.position.y=.849+.046*Math.sin(t*2.4);
      display.rotation.y=.24*Math.sin(t*1.47);
      beacon.rotation.y=t*.92;
      beacon.position.y=.026*Math.sin(t*3);
    }
  }
  dispose(){
    this.root.removeFromParent();
    release(this.root);
    for(const art of this.art.values())for(const g of Object.values(art))g.dispose();
    this.signal.dispose();
  }
}
