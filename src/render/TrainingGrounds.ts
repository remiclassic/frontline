import * as THREE from 'three/webgpu';
import { clamp, damp, lerp, smoothstep } from '../core/math';
import { GeoAcc, release, sharedMat, UNIT } from '../world/Geo';
import { venueMat } from './Look';
import { trainingBuilding } from './TrainingBuildings';
import { trainingBoat, trainingSite } from './TrainingSites';
import { trainingResidents } from './TrainingResidents';
import { grounds, trainingValley, type District } from './TrainingValley';
import type { GameRenderer } from './Renderer';

const districts = Object.keys(grounds) as District[];
const poles: Record<District, [number,number,number][]> = {
  Basics: [[0,5.6,-13.7],[-13.7,5.6,0],[13.7,5.6,0]],
  Roles: [[1.9,16,-3.65]], Medical: [[0,8.9,-1.7]], Squad: [[0,10,-1.9]],
  Logistics: [[3.4,8.1,1.75]], Vehicles: [[-3.4,10.4,-2.9]], Tools: [],
};

function model(a:GeoAcc) {
  const mesh=new THREE.Mesh(a.build(),venueMat);
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

/** A wind wave travels down each streamer, with the pinned edge fixed to the pole. */
function pennant(parent:THREE.Object3D, at:[number,number,number], color:number, mast=false) {
  const [x,y,z]=at;
  if(mast) {
    const a=new GeoAcc();
    a.prim(UNIT.cyl6,x,y+1.06,z,.16,2.78,.16,0x713822);
    a.prim(UNIT.ico,x,y+2.54,z,.48,.64,.48,0xffc456);
    parent.add(model(a));
  }
  const geo=new THREE.PlaneGeometry(1,1,12,2), pos=geo.attributes.position;
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,color}));
  mesh.position.set(x,y+(mast?2.33:-.2),z);
  parent.add(mesh);
  return (time:number)=>{
    for(let i=0;i<pos.count;i++){
      const u=(i%13)/12, v=Math.floor(i/13)*.5;
      const wave=Math.sin(6*time-u*6+x);
      pos.setXYZ(i,u*(4.1-(v===.5?.8:0)), -1.52*v+u*(.25*wave-.13),u*(.55*wave+.4));
    }
    pos.needsUpdate=true;
  };
}

function chimney(parent:THREE.Object3D) {
  const shape=new THREE.IcosahedronGeometry(.6,0);
  const puffs=Array.from({length:7},()=>{
    const puff=new THREE.Mesh(shape,new THREE.MeshBasicMaterial({transparent:true,color:0xfff2d6,depthWrite:false}));
    parent.add(puff);
    return puff;
  });
  return (t:number)=>puffs.forEach((puff,i)=>{
    const u=(t*.27+i/puffs.length)%1;
    puff.position.set(-3.15+u*u*4,10.92+6*u,.35+.41*Math.sin(u*8));
    puff.rotation.y=t*.56+i;
    puff.scale.setScalar(.76+1.32*u);
    puff.material.opacity=.47*(1-u);
  });
}

function spotlight() {
  const group=new THREE.Group();
  const spread=new THREE.MeshBasicMaterial({color:0xffdb76,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false});
  for (let i=0;i<4;i++) {
    const arc=new THREE.Mesh(new THREE.RingGeometry(.977,1,32,1,.13+i*Math.PI/2,1.31),spread);
    arc.rotation.x=-Math.PI/2;
    group.add(arc);
  }
  return group;
}

type Point = {x:number; y:number};
const spacing = (p:Point,q:Point) => Math.hypot(p.x-q.x,p.y-q.y);

/** A temporary scene on the game's own WebGPU/WebGL canvas. The world, match
 * camera and postprocessing pipeline stay intact while the map has the screen. */
export class TrainingGrounds {
  private root=new THREE.Group();
  private scene=new THREE.Scene();
  private camera=new THREE.OrthographicCamera(-50,50,40,-40,1,390);
  private sun=new THREE.DirectionalLight(0xffe7bd,3.1);
  private cast:ReturnType<typeof trainingResidents>;
  private animated:Array<(t:number)=>void>=[];
  private marks=spotlight();
  private marker=new THREE.Vector3();
  private canvas=document.getElementById('game') as HTMLCanvasElement;
  private anchor=document.createComment('Warcamp canvas');
  private panel?:HTMLElement;
  private pins:HTMLButtonElement[]=[];
  private selected:District='Basics';
  private hover?:District;
  private closeUp=false;
  private yaw=0;
  private pitch=0;
  private facing=0;
  private tilt=0;
  private zoom=0;
  private amount=0;
  private center=new THREE.Vector3();
  private target=new THREE.Vector3();
  private pointers=new Map<number,Point>();
  private start:Point={x:0,y:0};
  private moved=false;
  private clock=0;
  private elapsed=0;
  private dirty=true;
  private size=new THREE.Vector2();
  private events?:AbortController;

  constructor(private gr:GameRenderer,private reduced:boolean,private choose:(district:District)=>void) {
    const compact=gr.q.shadow===0;
    this.scene.background=new THREE.Color(0xb9d9e8);
    this.scene.fog=new THREE.FogExp2(0xafc4ce,.0015);
    const sun=this.sun;
    sun.position.set(-66,93,46);
    sun.castShadow=true;
    sun.shadow.mapSize.setScalar(compact?1024:2048);
    Object.assign(sun.shadow.camera,{left:-70,right:70,top:73,bottom:-73,near:10,far:235});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias=-.00038;
    sun.shadow.normalBias=.091;
    const sky=new THREE.HemisphereLight(0xfff9ed,0x95a1c0,1.46);
    const rim=new THREE.DirectionalLight(0xd3ecff,.64);
    rim.position.set(38,32,-60);
    this.scene.add(this.root,sky,sun,sun.target,rim);
    this.animated.push(trainingValley(this.root,compact));
    for(const district of districts) {
      const [x,z,angle]=grounds[district];
      const a=new GeoAcc();
      if(district==='Roles'||district==='Tools'||district==='Logistics')trainingBuilding(district,a);
      else trainingSite(district,a);
      const building=model(a);
      building.position.set(x,0,z);
      building.rotation.y=angle;
      building.name=district;
      this.root.add(building);
      if(district==='Tools')this.animated.push(chimney(building));
      for(const pole of poles[district])this.animated.push(pennant(building,pole,
        district==='Medical'?0x18aaa5:district==='Vehicles'?0x3c78eb:0xc72429,
        district==='Roles'||district==='Logistics'));
    }
    const hull=new GeoAcc();
    trainingBoat(hull);
    const boat=model(hull);
    this.root.add(boat);
    this.animated.push(pennant(boat,[1.1,8.7,0],0xc0392d),t=>{
      boat.position.set(37,-.6+.115*Math.sin(1.7*t),24+.21*Math.sin(.7*t));
      boat.rotation.set(.035*Math.sin(t*1.2),.11+.024*Math.sin(.67*t),.018*Math.cos(t));
    });
    this.cast=trainingResidents(this.root);
    this.root.add(this.marks);
  }

  mount(panel:HTMLElement, selected:District) {
    this.panel=panel;
    this.pins=Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-zone]'));
    this.canvas.before(this.anchor);
    panel.prepend(this.canvas);
    this.canvas.style.visibility='hidden';
    this.dirty=true;
    this.selected=selected;
    const {signal}=this.events=new AbortController();
    const down=(e:PointerEvent)=>{
      if((e.target as Element).closest('button') || e.button!==0)return;
      const p={x:e.clientX,y:e.clientY};
      panel.setPointerCapture(e.pointerId);
      this.start=p;
      this.pointers.set(e.pointerId,p);
      this.moved=this.pointers.size>1;
      panel.classList.add('dragging');
    };
    panel.addEventListener('pointerdown',down,{signal});
    panel.addEventListener('pointermove',e=>{
      const prev=this.pointers.get(e.pointerId), p={x:e.clientX,y:e.clientY};
      if(!prev){
        if(e.pointerType!=='touch') {
          const btn=(e.target as Element).closest<HTMLButtonElement>('button');
          const next=btn ? btn.dataset.zone as District|undefined : this.hit(e);
          if(this.hover!==next)this.dirty=true;
          this.hover=next;
          panel.classList.toggle('aiming',!!this.hover);
          for(const pin of this.pins)pin.classList.toggle('tg-over',pin.dataset.zone===this.hover);
        }
        return;
      }
      if(!this.moved && spacing(this.start,p)<5)return;
      this.moved=true;
      const other=Array.from(this.pointers).find(([id])=>id!==e.pointerId)?.[1];
      if(other)this.magnify((spacing(other,p)-spacing(other,prev))*.008);
      else {
        const limit=this.closeUp?1.15:.22;
        this.facing=clamp(this.facing-(p.x-prev.x)*.006,-limit,limit);
        this.tilt=clamp(this.tilt+(p.y-prev.y)*.004,-.18,.26);
      }
      this.pointers.set(e.pointerId,p);
    },{signal});
    const end=(e:PointerEvent)=>{
      if(!this.pointers.delete(e.pointerId))return;
      if(!this.pointers.size)panel.classList.remove('dragging');
      if(e.type==='pointerup'&&!this.moved){
        const site=this.hit(e);
        if(site)this.visit(site);
      }
    };
    for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)panel.addEventListener(type,end,{signal});
    panel.addEventListener('pointerleave',()=>{
      this.hover=undefined;
      this.dirty=true;
      panel.classList.remove('aiming');
      this.pins.forEach(pin=>pin.classList.remove('tg-over'));
    },{signal});
    panel.addEventListener('wheel',e=>{
      if(e.ctrlKey||e.metaKey)return;
      e.preventDefault();
      if(!this.closeUp && e.deltaY<0){
        const site=this.hit(e);
        if(site)this.choose(site);
      }
      this.magnify(clamp(-e.deltaY*(e.deltaMode?.08:.0027),-.48,.48));
    },{passive:false,signal});
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&this.closeUp&&!(e.target instanceof HTMLInputElement)){
        e.stopPropagation();e.preventDefault();
        this.control('home');
        this.pins.find(p=>p.dataset.zone===this.selected)?.focus({preventScroll:true});
      }
    },{signal});
    this.present();
  }

  private hit(e:MouseEvent) {
    const r=this.panel!.getBoundingClientRect();
    const ray=new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height),this.camera);
    let nearest:District|undefined, distance=1;
    for(const key of districts) {
      const [x,z,,radius]=grounds[key];
      const d=ray.ray.distanceToPoint(this.marker.set(x,3,z))/(radius*.94);
      if(d<distance) {distance=d;nearest=key;}
    }
    if(ray.ray.distanceToPoint(this.marker.set(37,2,24))<6)return 'Vehicles';
    return nearest;
  }
  private visit(site:District) {
    this.choose(site);
    this.focus(site);
  }
  focus(site:District) {
    this.select(site);
    this.facing=0;
    this.tilt=0;
    this.zoom=1;
    this.present();
  }
  select(zone:District) {this.selected=zone;this.dirty=true;}
  private magnify(delta:number) {
    // The first scroll or pinch should move far enough to justify hiding the labels.
    this.zoom=clamp(this.zoom+delta,0,1.45);
    if(!this.closeUp&&delta>0)this.zoom=Math.max(.5,this.zoom);
    if(this.zoom<.28)this.zoom=this.facing=this.tilt=0;
    this.present();
  }
  private present() {
    this.closeUp=this.zoom>0;
    const map=this.panel!;
    const active=document.activeElement;
    const moveFocus=this.closeUp&&(this.pins.some(pin=>pin===active)||active?.matches('[data-view=focus]'));
    map.classList.toggle('tg-near',this.closeUp);
    for(const pin of this.pins)pin.hidden=this.closeUp;
    const home=map.querySelector<HTMLButtonElement>('[data-view=home]')!;
    map.querySelector<HTMLButtonElement>('[data-view=in]')!.disabled=this.zoom>=1.45;
    map.querySelector<HTMLButtonElement>('[data-view=out]')!.disabled=this.zoom===0;
    if(moveFocus)home.focus({preventScroll:true});
    if(!this.closeUp&&active?.closest('.tg-nav'))this.pins.find(p=>p.dataset.zone===this.selected)?.focus({preventScroll:true});
    this.dirty=true;
  }
  control(action:string){
    const i=districts.indexOf(this.selected);
    if(action==='home') {this.zoom=this.facing=this.tilt=0;this.present();}
    else if(action==='next'||action==='prev') this.visit(districts[(i+(action==='next'?1:-1)+districts.length)%districts.length]);
    else if(action==='in')this.magnify(.5);
    else if(action==='out')this.magnify(-.5);
    else if(action==='focus')this.focus(this.selected);
    else if(action==='rotate-left'||action==='rotate-right'){
      if(this.zoom<1)this.zoom=1;
      this.present();
      this.facing=clamp(this.facing+(action==='rotate-left'?-.32:.32),-1.15,1.15);
    }
  }

  private frameCamera(dt:number,w:number,h:number) {
    const aspect=w/h,[x,z]=grounds[this.selected];
    const t=this.reduced?10:dt;
    this.amount=damp(this.amount,this.zoom,6.8,t);
    const k=smoothstep(0,1,this.amount);
    const maxYaw=.22+.93*k;
    this.yaw=damp(this.yaw,clamp(this.facing,-maxYaw,maxYaw),8,t);
    this.pitch=damp(this.pitch,this.tilt,8,t);
    const angle=lerp(.88,.58,k)+this.pitch*(.33+.67*k);
    const span=Math.max(104,aspect*73)*(1+.3*Math.abs(this.yaw)*(1-k));
    const aimX=this.selected==='Vehicles'?x+5:x;
    const aimY=this.selected==='Roles'?5.5:this.selected==='Basics'?1.8:3.6;
    this.target.set(aimX*k,aimY*k,lerp(0,z,k));
    this.center.lerp(this.target,1-Math.exp(-10*t));
    const width=lerp(span,Math.max(43,aspect*29),k)/(1+Math.max(0,this.amount-1)*.68);
    const camera=this.camera;
    camera.left=-width/2; camera.right=width/2;
    camera.top=width/(2*aspect); camera.bottom=-camera.top;
    camera.position.setFromSphericalCoords(162,Math.PI/2-angle,this.yaw).add(this.center);
    camera.lookAt(this.center);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if(!this.closeUp) {
      for(const pin of this.pins){
        const zone=pin.dataset.zone as District;
        const [px,pz,,,offset]=grounds[zone];
        const p=this.marker.set(px,0,pz+offset).project(camera);
        // Keep adjacent nameplates apart when the valley is tilted on a phone.
        const narrow=w<530;
        const min=narrow&&px>20?80:16;
        const max=narrow&&px<-20?19:zone==='Vehicles'?82:84;
        pin.style.left=clamp((1+p.x)*50,min,max)+'%';
        pin.style.top=clamp((1-p.y)*50,10,zone==='Vehicles'?79:89)+'%';
      }
    }
    this.panel!.style.setProperty('--bearing',(-this.yaw)+'rad');
  }

  render(dt:number) {
    const panel=this.panel;
    if(!panel)return false;
    const {renderer}=this.gr;
    const w=panel.clientWidth,h=panel.clientHeight;
    if(!w||!h)return false;
    renderer.getSize(this.size);
    if(this.size.x!==w||this.size.y!==h){
      renderer.setSize(w,h,false);
      this.dirty=true;
    }
    this.elapsed+=dt;
    const limit=.22+.93*smoothstep(0,1,this.amount);
    const moving=Math.abs(this.zoom-this.amount)+Math.abs(clamp(this.facing,-limit,limit)-this.yaw)+Math.abs(this.tilt-this.pitch)>.0005
      || this.center.distanceToSquared(this.target)>.0005;
    if(!this.dirty&&!moving&&(this.reduced||this.elapsed<1/30))return true;
    const step=Math.min(.16,this.elapsed);
    this.elapsed=0;
    this.dirty=false;
    if(!this.reduced)this.clock+=step;
    this.frameCamera(step,w,h);
    this.cast.update(this.clock);
    for(const animate of this.animated)animate(this.clock);
    const [x,z,,r]=grounds[this.closeUp?this.selected:this.hover??this.selected];
    this.marks.position.set(x,.22,z);
    this.marks.scale.setScalar(r+.38);
    this.marks.rotation.y=this.clock*.15;
    renderer.info.reset();
    renderer.render(this.scene,this.camera);
    this.canvas.style.visibility='';
    panel.classList.add('tg-ready');
    return true;
  }

  unmount() {
    if(!this.panel)return;
    this.events?.abort();
    this.anchor.replaceWith(this.canvas);
    this.canvas.style.visibility='';
    this.panel=undefined;
    this.pins=[];
    this.pointers.clear();
    this.hover=undefined;
    this.gr.resize();
  }
  dispose(){
    this.unmount();
    this.cast.dispose();
    release(this.root);
    const assets=new Set<THREE.BufferGeometry|THREE.Material>();
    this.root.traverse(o=>{
      if(o instanceof THREE.InstancedMesh)o.dispose();
      if(o instanceof THREE.Mesh) {
        assets.add(o.geometry);
        if(o.material!==sharedMat && o.material!==venueMat)assets.add(o.material);
      }
    });
    for(const asset of assets)asset.dispose();
    this.sun.shadow.dispose();
    this.scene.clear();
  }
}
