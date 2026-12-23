import * as THREE from 'three/webgpu';
import { release } from '../../world/Geo';
import { clamp,damp,lerp,smoothstep } from '../../core/math';
import { bounds,home,scale,limit,pan,zoomAt,valenView,type Point,type Pose } from '../../ui/ascendant/view';
import { buildRealms, sites, localAnchors } from './Realms';
import {destination,destinations,regionalSites} from './Regions';
import { westernSites, buildWestern } from './Western';
import { campFloor, campMetre } from './Warcamp';
import { CROWN_GATE } from '../../warcamp/Places';
import { ocean, skyIslands } from './Sea';
import { lands, signedDistance } from './Coasts';
import { fieldStandards, passageBirds } from './Passage';

const anchors:typeof sites={...sites,...localAnchors,...westernSites,warcamp:sites.valen};
const keys=(Object.keys(home()) as (keyof Pose)[]);
// Centre, height and framing in the playable Warcamp's metres.
const campViews={
  warcamp:{z:-5,y:11,elevation:.79,width:122,height:99},
  citadel:{z:-19,y:18.7,elevation:.44,width:69,height:54},
  plaza:{z:-3,y:8,elevation:.61,width:40,height:26},
  gate:{z:CROWN_GATE.z-2,y:9,elevation:.48,width:33,height:21},
};
export type CampView=keyof typeof campViews;

/** A single world in the game's renderer. Valen's towns, ships, roads and
 * mountains stay in the scene at every altitude, including the opening shot. */
export class Globe {
  private scene=new THREE.Scene();
  private camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,850);
  private main=new THREE.Group();
  private ocean=new THREE.Group();
  private sun=new THREE.DirectionalLight(0xffe7bd,3.1);
  private ring=new THREE.Group();
  private campTop:number;
  private shadowSpan=110;
  private tickWorld:(t:number)=>void;
  private west:ReturnType<typeof buildWestern>;
  private tickWater:(t:number)=>void;
  private tickBirds:(t:number)=>void;
  private readStandards:()=>void;
  private flight?:{start:Pose; summit:number; ascent:number; descent:number; time:number};
  private elapsed=0;
  private clock=0;
  private current=home();
  private marker=new THREE.Vector3();
  private ray=new THREE.Raycaster();
  private viewport=new THREE.Vector2();
  private width=0;
  private height=0;
  private dirty=true;
  target=home();
  selected='';
  hover='';
  labels=true;
  framed=true;
  private mountedFrame=false;
  private fittingValen=false;
  private fittingCamp?:CampView;

  constructor(private renderer:THREE.WebGPURenderer,private compact:boolean,private reduced:boolean){
    const material=new THREE.MeshLambertMaterial({vertexColors:true});
    const unlit=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
    this.tickWorld=buildRealms(this.main,material,unlit,compact);
    this.west=buildWestern(this.main,material,compact);
    this.main.updateMatrixWorld();
    this.campTop=new THREE.Box3().setFromObject(this.main.getObjectByName('warcamp')!).max.y;
    this.tickWater=ocean(this.ocean,material,unlit,compact);
    // These are scenery, outside the pickable geography and its cached shadows.
    this.tickBirds=passageBirds(this.scene,material,compact);
    this.readStandards=fieldStandards(this.scene,unlit,anchors,westernSites);
    this.readStandards();
    const sky=new THREE.HemisphereLight(0xfff9ed,0x95a1c0,1.46);
    const rim=new THREE.DirectionalLight(0xd3ecff,.64);
    rim.position.set(38,32,-60);
    const sun=this.sun;
    sun.castShadow=true;
    sun.target.position.set(86,0,55);
    sun.position.set(-66,93,46).multiplyScalar(1.55).add(sun.target.position);
    sun.shadow.mapSize.setScalar(compact?1024:2048);
    Object.assign(sun.shadow.camera,{left:-110,right:110,top:110,bottom:-110,near:1,far:340});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias=-.0003;
    sun.shadow.normalBias=.082;
    // The land doesn't change during navigation. Cache its shadow map.
    sun.shadow.autoUpdate=false;
    sun.shadow.needsUpdate=true;
    const gold=new THREE.MeshBasicMaterial({color:0xffd66a,side:THREE.DoubleSide,toneMapped:false});
    for(let i=0;i<4;i++){
      const arc=new THREE.Mesh(new THREE.RingGeometry(.97,1,27,1,.12+i*Math.PI/2,1.33),gold);
      arc.rotation.x=-Math.PI/2;
      this.ring.add(arc);
    }
    this.scene.add(this.main,this.ocean,this.ring,sun,sun.target,sky,rim);
    this.scene.background=new THREE.Color(0x041521);
  }

  get size(){return {width:this.width,height:this.height}}
  get pose(){return this.current}
  get campBookmark(){return this.fittingCamp}
  get showFrame(){return this.mountedFrame}
  invalidate(){this.dirty=true}
  restoreRenderer(renderer:THREE.WebGPURenderer){
    this.renderer=renderer;
    this.sun.shadow.needsUpdate=true;
    this.invalidate();
  }

  get territories(){return this.current.zoom>=2.18}
  get region(){
    if(this.current.zoom<2.75||this.inValen)return '';
    const {x,z}=this.current;
    let nearest='',distance=14;
    for(const p of destinations){
      const [u,,v]=localAnchors[p.id],d=Math.hypot(x-u,z-v);
      if(d<distance){distance=d;nearest=p.region}
    }
    return nearest;
  }
  private nearby(point:Point){
    const region=this.region;
    if(!region)return '';
    let id='',distance=Math.min(110,scale(this.size)*this.current.zoom*1.75);
    for(const site of regionalSites(region)){
      const p=this.site(site.id);
      const d=Math.hypot(p.x-point.x,p.y-point.y);
      if(d<distance){distance=d;id=site.id}
    }
    return id;
  }
  get inValen(){
    const {x,z}=this.current;
    return this.territories&&Math.abs(x-64.6)<15&&Math.abs(z-45.9)<15;
  }
  private releaseView(){
    if(this.flight){
      this.flight=undefined;
      this.target={...this.current};
    }
    this.fittingValen=false;
    this.fittingCamp=undefined;
  }
  private fly(target:Pose){
    this.releaseView();
    this.target=target;
    this.hover='';
    // Approach north by the short arc, even after several complete orbits.
    this.current.yaw=Math.atan2(Math.sin(this.current.yaw),Math.cos(this.current.yaw));
    // Long journeys need room for both endpoints. Climb before covering
    // distance, then settle over the destination at its own scale.
    const start={...this.current};
    const distance=Math.hypot(target.x-start.x,target.z-start.z);
    const summit=Math.max(1,86/Math.max(distance,.01));
    if(!this.reduced&&summit<.78*Math.min(start.zoom,target.zoom)){
      const duration=(zoom:number)=>.26+.24*Math.log(zoom/summit);
      this.flight={start,summit,ascent:duration(start.zoom),descent:duration(target.zoom),time:0};
    }
    this.invalidate();
  }
  private travel(step:number){
    const f=this.flight!;
    const {start,summit,ascent,descent}=f;
    const t=f.time+=step;
    const v=this.current,end=this.target;
    if(t>=ascent+descent){
      Object.assign(v,end);
      this.flight=undefined;
      return;
    }
    const up=smoothstep(0,ascent,t),down=smoothstep(ascent,ascent+descent,t);
    v.zoom=summit*Math.pow(start.zoom/summit,1-up)*Math.pow(end.zoom/summit,down);
    // Weight travel by the visible ground span to avoid sideways rushes
    // on the way out of a tightly framed street.
    const drift=t<ascent?.5*up*summit/v.zoom:1-.5*(1-down)*summit/v.zoom;
    for(const axis of ['x','y','z'] as const)v[axis]=lerp(start[axis],end[axis],drift);
    v.elevation=lerp(lerp(start.elevation,1.12,up),end.elevation,down);
    v.yaw=lerp(start.yaw,end.yaw,up);
  }
  reset(){
    this.readStandards();
    this.selected='';
    this.framed=true;
    this.fly(home());
  }
  valen(){
    this.framed=false;
    this.selected='';
    this.fly(valenView(this.size));
    this.fittingValen=true;
  }
  private campView(view:CampView):Pose{
    const aim=campViews[view], [x,y,z]=anchors.warcamp;
    const pixels=Math.min(this.width/aim.width,this.height/aim.height);
    const zoom=Math.min(bounds.maxZoom,pixels/(scale(this.size)*campMetre));
    return {x,y:y+(aim.y-campFloor)*campMetre,z:z+aim.z*campMetre,yaw:0,elevation:aim.elevation,zoom};
  }
  visitCamp(view:CampView){
    this.framed=false;
    this.fly(this.campView(view));
    this.fittingCamp=view;
    this.selected='warcamp';
  }
  focus(id:string){
    if(id==='valen'){
      this.valen();
    }else if(id==='warcamp'){
      this.visitCamp('warcamp');
    }else{
      const [x,y,z]=anchors[id];
      const town=id in westernSites||!!destination(id);
      this.framed=false;
      const zoom=town?10.8:id==='abyssal-sea'?3.85:4.25;
      // View the northern tram stop over Durn's tall foreground ridge.
      const region=destination(id)?.region??id;
      const elevation=region==='durn'?1.24:id in westernSites?.59:town?.81:.96;
      this.fly({x,y:y+(town?.78:1.1),z,yaw:0,elevation,zoom});
    }
    this.selected=id;
  }

  orbit(dx:number,dy:number){
    this.releaseView();
    this.hover='';
    this.target.yaw+=dx;this.target.elevation+=dy;
    this.framed=false;limit(this.target);this.invalidate();
  }
  move(dx:number,dy:number){
    this.releaseView();
    this.hover='';
    pan(this.target,dx,dy,scale(this.size)*this.target.zoom);
    this.framed=false;limit(this.target);this.invalidate();
  }
  magnify(factor:number,from?:Point,to?:Point,onCrown=false){
    this.releaseView();
    const center={x:this.width/2,y:this.height/2};
    if(this.framed&&factor<=1&&!to)return;
    this.hover='';
    const pose=this.target,previous=pose.zoom;
    zoomAt(this.size,pose,factor,onCrown&&factor>1?center:from??center,to);
    // The badge sits above the tower. Wheel toward the actual courtyard,
    // even when the small-screen marker is offset into the western sea.
    if(onCrown&&factor>1){
      const aim=this.campView('warcamp');
      for(const axis of ['x','y','z'] as const)pose[axis]=lerp(aim[axis],pose[axis],previous/pose.zoom);
    }
    // Recover the full chart by scrolling out, including after a town focus.
    if(pose.zoom<previous&&pose.zoom<1.85){
      if(pose.zoom===1){this.reset();return}
      const keep=(pose.zoom-1)/Math.min(.85,previous-1);
      const origin=home();
      for(const key of ['x','y','z','yaw','elevation'] as const)pose[key]=lerp(origin[key],pose[key],keep);
    }
    this.framed=false;this.invalidate();
  }

  // Project the ground directly through the actual camera for labels and
  // inverse picking. The floating isles require a second, elevated plane.
  project(x:number,y:number,z:number){
    const p=this.marker.set(x,y,z).project(this.camera);
    return {x:(1+p.x)*this.width/2,y:(1-p.y)*this.height/2};
  }
  site(id:string){return this.project(...anchors[id])}
  warcampPin(){
    const [x,,z]=anchors.warcamp;
    return this.project(x,this.campTop,z-28.408*campMetre);
  }
  private district(x:number,z:number){
    if(!this.territories)return 'valen';
    const [cx,,cz]=anchors.warcamp;
    if(Math.hypot(x-cx,z-cz)<1.4)return 'warcamp';
    let nearest='valen',dist=6.2;
    for(const [id,[u,,v]] of Object.entries(westernSites)){
      const d=Math.hypot(x-u,z-v);
      if(d<dist){nearest=id;dist=d}
    }
    return nearest;
  }
  hit(point:Point){
    const {width:w,height:h}=this;
    this.ray.setFromCamera(new THREE.Vector2(2*point.x/w-1,1-2*point.y/h),this.camera);
    // A low camera can be below the sky isles. Project along the entire
    // viewing line for map coordinates, and clip actual picking to the lens.
    const local=this.nearby(point);
    if(local)return local;
    const ray=this.ray.ray;
    const at=(height:number)=>ray.at((height-ray.origin.y)/ray.direction.y,this.marker);
    const pool=at(0);
    if(Math.hypot(pool.x-155,pool.z-81.6)<8.4)return 'abyssal-sea';
    for(const [x,z,y,r] of skyIslands){
      const p=at(y);
      if(Math.hypot(x-p.x,z-p.z)<r)return 'shattered-isles';
    }
    let result='',nearest=Infinity;
    for(const l of lands){
      const p=at(l.height),d=signedDistance(l.shore,p.x,p.z);
      if(d>-.7&&-d<nearest){result=l.id;nearest=-d}
    }
    if(result==='valen'){const {x,z}=at(anchors.warcamp[1]);return this.district(x,z)}
    return result;
  }
  /** Test the actual faceted surface on click, including peaks, towers
   * and coastlines whose silhouettes project beyond their footprints. */
  pick(point:Point){
    const approx=this.hit(point);
    if(approx in localAnchors)return approx;
    const hit=this.ray.intersectObjects(this.main.children,true)[0];
    if(!hit)return approx;
    const {x,z}=hit.point;
    for(let node:THREE.Object3D|null=hit.object;node;node=node.parent){
      if(node.name==='warcamp')return 'warcamp';
      const port=destination(node.name);
      if(port)return port.region===this.region?port.id:port.region;
      if(node.name==='valen')return this.district(x,z);
      if(node.name in westernSites)return this.territories?node.name:'valen';
      if(node.name in sites)return node.name;
    }
    let best=approx,d=-.65;
    for(const l of lands){
      const delta=signedDistance(l.shore,x,z);
      if(delta>d){d=delta;best=l.id}
    }
    return best==='valen'?this.district(x,z):best;
  }

  // A chart-wide shadow texel can be several houses wide. Cache a tighter
  // map for the approach, then one which resolves the flags and roof tiles.
  private lightCamp(){
    const [x,y,z]=anchors.warcamp;
    const v=this.current,d=Math.hypot(x-v.x,z-v.z);
    const span=v.zoom>=58&&d<1.7?2.35:v.zoom>=17&&d<4?8:110;
    if(span===this.shadowSpan)return;
    this.shadowSpan=span;
    const sun=this.sun,shadow=sun.shadow;
    if(span===110)sun.target.position.set(86,0,55);
    else sun.target.position.set(x,y,z);
    sun.position.set(-66,93,46).multiplyScalar(1.55*span/110).add(sun.target.position);
    Object.assign(shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:.1,far:340*span/110});
    shadow.camera.updateProjectionMatrix();
    shadow.normalBias=.082*span/110;
    shadow.needsUpdate=true;
  }
  prime(){
    this.renderer.getSize(this.viewport);
    this.tick(0,this.viewport.x,this.viewport.y);
  }
  tick(dt:number,width:number,height:number){
    if(!width||!height)return false;
    const r=this.renderer;
    r.getSize(this.viewport);
    if(this.viewport.x!==width||this.viewport.y!==height){
      r.setSize(width,height,false);
      this.dirty=true;
    }
    if(this.width!==width||this.height!==height){
      this.width=width;this.height=height;this.dirty=true;
      if(this.fittingValen)this.target=valenView(this.size);
      if(this.fittingCamp)this.target=this.campView(this.fittingCamp);
    }
    this.elapsed+=dt;
    const v=this.current,t=this.target;
    const moving=!!this.flight||keys.some(key=>Math.abs(v[key]-t[key])>.0002);
    if(!moving&&!this.dirty&&(this.reduced||this.elapsed<1/(this.compact?20:30)))return false;
    const needsProjection=moving||this.dirty;
    const step=Math.min(.12,this.elapsed);
    this.elapsed=0;this.dirty=false;
    if(this.flight)this.travel(step);
    else {
      // Interpolate the centre in projected space so a pinned target
      // stays in frame during a direct zoom.
      const f=!moving||this.reduced?1:damp(0,1,10,step);
      // Bound the ratio per second so flying from the world to the avenue
      // passes through Valen instead of skipping the first few dozen scales.
      const pace=Math.exp(6*step);
      const zoom=f===1?t.zoom:clamp(lerp(v.zoom,t.zoom,f),v.zoom/pace,v.zoom*pace);
      const progress=Math.abs(v.zoom-t.zoom)<1e-8?f:(zoom-v.zoom)/(t.zoom-v.zoom);
      for(const axis of ['x','y','z'] as const)v[axis]=lerp(v[axis]*v.zoom,t[axis]*t.zoom,progress)/zoom;
      v.yaw=lerp(v.yaw,t.yaw,f);
      v.elevation=lerp(v.elevation,t.elevation,f);
      v.zoom=zoom;
    }
    const lens=scale(this.size)*v.zoom;
    const cam=this.camera;
    cam.right=width/(2*lens);cam.top=height/(2*lens);cam.left=-cam.right;cam.bottom=-cam.top;
    // Preserve depth precision for the thin cobbles and embroidered cloth.
    const range=clamp(314/v.zoom,10,314);
    // Only switch to local scale when the valley fills the viewport.
    const [cx,,cz]=anchors.warcamp;
    const local=smoothstep(29,59,v.zoom)*smoothstep(2.13,1.24,Math.hypot(cx-v.x,cz-v.z));
    cam.far=range*2.5;
    this.ray.far=cam.far;
    cam.position.setFromSphericalCoords(range,Math.PI/2-v.elevation,v.yaw);
    cam.position.x+=v.x;cam.position.y+=v.y;cam.position.z+=v.z;
    cam.lookAt(v.x,v.y,v.z);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    this.mountedFrame=this.framed&&keys.every(key=>Math.abs(v[key]-t[key])<.01);
    const pin=this.hover||this.selected;
    this.ring.visible=!!pin&&!(pin==='valen'&&this.territories)&&!(pin==='warcamp'&&v.zoom>21)&&pin!==this.region;
    if(this.ring.visible){
      const [x,y,z]=anchors[pin];
      this.ring.position.set(x,y+(pin==='warcamp'?.14:.41),z);
      this.ring.scale.setScalar(pin==='warcamp'?1.7:pin==='abyssal-sea'||pin==='site-great-whirlpool'?8.4:pin in westernSites||pin in localAnchors?2.24:3.26);
      this.ring.rotation.y=this.clock*.24;
    }
    if(!this.reduced)this.clock+=step;
    this.west.update(this.clock,lens,local);
    this.lightCamp();
    this.tickWorld(this.clock);
    this.tickWater(this.clock);
    this.tickBirds(this.clock);
    r.info.reset();
    r.render(this.scene,cam);
    return needsProjection;
  }
  dispose(){
    const materials=new Set<THREE.Material>(),geometry=new Set<THREE.BufferGeometry>();
    this.west.dispose();
    release(this.scene);
    this.scene.traverse(o=>{
      if(o instanceof THREE.Mesh){
        geometry.add(o.geometry);
        if(o instanceof THREE.InstancedMesh)o.dispose();
        for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
      }
    });
    for(const g of geometry)g.dispose();
    for(const m of materials)m.dispose();
    this.sun.shadow.dispose();this.scene.clear();
  }
}
