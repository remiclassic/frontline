import {Color,Group,Mesh,type BufferGeometry} from 'three/webgpu';
import type {FrostCity} from '../sim/FrostCity';
import {callFor,effectSite,type EventProp,type EventStop} from '../sim/FrostEvents';
import {GeoAcc,UNIT,sharedMat,release} from '../world/Geo';

const brass=0xc58d4e,iron=0x253141,wood=0x814e35,rust=0xa83f2b,teal=0x286963,linen=0xe0d3ad;
const lamp=new Color(3.18,1.54,.36),ready=new Color(.38,2.41,2.02),both=[-1,1];
type State='request'|'other'|'working'|'cold';

function wheel(a:GeoAcc,x:number,y:number,z:number,r:number){
  a.prim(UNIT.cyl,x,y,z,r,.19,r,iron,0,0,Math.PI/2);
  a.prim(UNIT.cyl,x,y,z,.68*r,.21,.68*r,brass,0,0,Math.PI/2);
  a.prim(UNIT.cyl6,x,y,z,.28*r,.24,.28*r,wood,0,0,Math.PI/2);
}
function parcel(a:GeoAcc,x:number,y:number,z:number,tint:number){
  a.box(x,y+.222,z,.59,.44,.494,tint);
  a.box(x,y+.454,z,.632,.07,.525,wood);
  a.box(x,y+.26,z,.611,.47,.073,linen);
  a.box(x,y+.26,z,.072,.472,.512,linen);
  a.box(x-.312,y+.243,z,.019,.117,.14,rust);
}

/** The player stands on the marked surface, with these props just to
 * one side. A street never needs rebuilding when a service opens. */
function installation(kind:EventProp,state:State){
  const a=new GeoAcc(),on=state==='working',lost=state==='cold';
  const light=lost?iron:on?ready:state==='other'?new Color(.88,1.5,2.87):lamp;
  if(kind==='kettle'||kind==='parcel'){
    for(const i of both){
      wheel(a,i*.47,.357,-.21,.692);
      a.box(i*.412,.416,.812,.074,.777,.082,iron,-.16);
      a.box(i*.414,.824,.898,.088,.082,.833,wood,.15);
    }
    a.box(0,.682,0,.987,.136,1.741,teal);
    a.box(0,.766,0,1.049,.099,1.786,wood);
    if(kind==='kettle'){
      a.prim(UNIT.cyl,0,1.033,-.292,.816,.431,.819,iron);
      a.prim(UNIT.cyl,0,1.269,-.292,.906,.097,.915,brass);
      a.prim(UNIT.cyl,0,1.326,-.292,.816,.043,.819,lost?iron:0xe98832);
      for(const i of both){
        a.box(i*.46,1.123,-.292,.164,.074,.172,brass);
        for(let j=0;j<3;j++)a.prim(UNIT.cyl,i*.175,.874+j*.071,.501,.286,.123,.286,j%2?teal:linen);
      }
      a.box(.157,1.467,-.22,.051,.522,.041,wood,.279,0,-.411);
    }else{
      parcel(a,0,.816,-.31,rust);
      parcel(a,0,.816,.34,teal);
      if(!lost)parcel(a,0,1.311,.051,brass);
    }
  }else if(kind==='truck'){
    a.box(0,.487,0,1.226,.281,2.926,iron);
    for(const i of both){
      for(const j of both)wheel(a,.652*i,.362,j*.911,.722);
      a.box(i*.623,.933,.657,.119,.479,1.492,wood);
      a.box(i*.392,.729,-1.503,.211,.18,.066,on?lamp:linen);
      a.box(i*.528,1.494,-.562,.095,.825,.095,iron);
    }
    a.box(0,.944,-.832,1.255,.655,1.297,rust);
    a.box(0,1.511,-.791,1.211,.593,.811,0x43606d);
    a.box(0,1.854,-.791,1.323,.154,.992,iron);
    a.box(0,1.948,-.791,1.349,.09,.993,linen);
    for(let j=0;j<5;j++)a.box((j-2)*.105,.93,-1.494,.061,.336,.055,iron);
    if(on){
      parcel(a,0,.728,.428,teal);
      parcel(a,0,.728,1.014,brass);
      parcel(a,0,1.228,.711,wood);
    }
  }else if(kind==='pump'){
    for(const i of both){
      a.prim(UNIT.cyl,.305*i,.381,0,.422,.823,.422,teal);
      a.prim(UNIT.cyl,.305*i,.618,0,.51,.12,.51,brass);
    }
    a.prim(UNIT.cyl6,0,.752,0,.451,1.07,.455,iron,0,0,Math.PI/2);
    a.prim(UNIT.cyl,0,1.013,0,.214,.724,.211,brass);
    for(let j=0;j<5;j++)a.box(0,1.361,0,.909,.078,.078,rust,0,j*Math.PI/5);
    for(let j=0;j<10;j++){
      const t=j*Math.PI/5;
      a.box(.421*Math.sin(t),1.361,.421*Math.cos(t),.284,.084,.085,rust,0,t);
    }
  }else if(kind==='dynamo'||kind==='medical'){
    a.box(0,.13,0,1.186,.26,1.48,iron);
    a.box(0,.728,0,1.04,1.081,1.322,kind==='dynamo'?teal:linen);
    a.box(0,1.31,0,1.094,.136,1.374,iron);
    if(kind==='dynamo'){
      for(let i=-3;i<=3;i++)a.box(-.542,.517,i*.115,.078,.325,.063,iron);
      for(const j of both){
        a.prim(UNIT.cyl,-.538,1.022,j*.252,.279,.071,.285,brass,0,0,Math.PI/2);
        a.prim(UNIT.cyl,-.599,1.022,j*.252,.214,.062,.212,linen,0,0,Math.PI/2);
        a.box(-.632,1.032,j*.252,.016,.136,.026,iron,on?.79:-.79);
      }
    }
    if(kind==='medical'||on)for(const j of both)for(const k of both)
      a.box(j*.556,.779,0,.045,k>0?.669:.204,k>0?.204:.669,rust);
    for(const j of both)a.prim(UNIT.cyl6,j*.169,1.574,0,.245,.51,.244,j>0?brass:rust);
  }else{
    a.prim(UNIT.cyl,0,.281,0,.612,.55,.611,iron);
    a.prim(UNIT.cyl6,0,.891,0,.166,1.62,.168,wood);
    for(const s of both){
      a.box(.24*s,1.23,0,.583,.079,.092,brass,0,0,s*.674);
      a.prim(UNIT.cyl6,.452*s,1.218,0,.237,.427,.241,on?lamp:rust);
      a.prim(UNIT.cone,.452*s,1.51,0,.382,.201,.381,iron);
    }
    a.prim(UNIT.cyl6,0,1.926,0,.623,.78,.623,lost?iron:on?lamp:0x975235);
    for(let i=0;i<6;i++)a.box(.304*Math.sin(i*1.047),1.929,.304*Math.cos(i*1.047),.062,.827,.061,brass);
    a.prim(UNIT.cone,0,2.47,0,.949,.494,.949,iron);
  }
  // Amber is an unanswered call, blue is the competing request, teal
  // marks public aid and a dark signal marks an abandoned stop.
  const x=kind==='lantern'?0:.443,z=kind==='lantern'?0:.537;
  if(kind!=='lantern')a.prim(UNIT.cyl6,x,1.651,z,.071,2.391,.078,brass);
  a.prim(UNIT.cyl6,x,2.839,z,.386,.432,.386,light);
  for(const s of both)a.prim(UNIT.cyl6,x,2.841+s*.248,z,.51,.082,.511,iron);
  if(!lost)a.prim(UNIT.cone,x,3.209,z,.581,.311,.572,brass);
  return a.build();
}

/** Pool the visible bases, cache models by their appearance and dispose
 * all geometry with the expedition. No resource growth across call cycles. */
export class FrostEventView {
  private group=new Group();
  private models=new Map<string,BufferGeometry>();
  private pool:Mesh[]=[];
  private pulse:Mesh;
  private used=0;
  private last=-1;

  constructor(parent:Group){
    this.group.name='Frostfall · community calls';
    const a=new GeoAcc();
    a.prim(UNIT.cone4,0,0,0,.361,.391,.36,lamp,Math.PI);
    this.pulse=new Mesh(a.build(),sharedMat);
    this.pulse.visible=false;
    this.group.add(this.pulse);
    parent.add(this.group);
  }
  private place(stop:EventStop,state:State){
    const key=stop.prop+state;
    let model=this.models.get(key);
    if(!model){model=installation(stop.prop,state);this.models.set(key,model);}
    let mesh=this.pool[this.used];
    if(!mesh){
      mesh=new Mesh(model,sharedMat);
      mesh.receiveShadow=true;
      this.pool.push(mesh);this.group.add(mesh);
    }else mesh.geometry=model;
    this.used++;
    mesh.visible=true;
    mesh.position.set(stop.x+1.71,stop.y+.055,stop.z);
  }
  draw(city:FrostCity,motion:boolean){
    const a=city.active;
    if(this.last!==city.revision){
      this.last=city.revision;
      this.used=0;
      for(const e of city.effects){
        const q=callFor(e.kind)!;
        if(!e.lost&&(q.kind==='pumps'||q.kind==='vigil')){
          for(const s of q.stops)if(!s.wait)this.place(s,'working');
        }else this.place(effectSite(e),e.lost?'cold':'working');
      }
      const def=callFor(a?.kind);
      this.pulse.visible=!!def;
      if(a&&def){
        const i=a.phase??0;
        if(def.kind==='vigil'||def.kind==='pumps'){
          for(const prior of def.stops.slice(0,i)){
            if(prior.x!==a.x||prior.z!==a.z)this.place(prior,'working');
          }
        }
        this.place(def.stops[i],'request');
        if(a.alternative)this.place(a.alternative,'other');
      }
      for(let i=this.used;i<this.pool.length;i++)this.pool[i].visible=false;
    }
    if(a&&this.pulse.visible){
      const t=motion?city.clock:0;
      this.pulse.position.set(a.x,a.y+2.77+.141*Math.sin(2.9*t),a.z);
      this.pulse.rotation.y=t*1.74;
    }
  }
  dispose(){
    this.group.removeFromParent();
    release(this.group);
    for(const geometry of this.models.values())geometry.dispose();
    this.pulse.geometry.dispose();
    this.models.clear();this.pool.length=0;this.group.clear();
  }
}
