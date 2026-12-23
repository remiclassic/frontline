import * as THREE from 'three/webgpu';
import { GeoAcc, sharedMat, UNIT } from '../world/Geo';
import { port, buoy, flagship, type Journey } from '../sim/Journey';
import { TEAMS } from '../config';

const ochre=0xe6ab45, rope=0x593723, deck=0xb17b48, teal=0x153941, cream=0xffeacc;
function boards(a:GeoAcc,x:number,y:number,z:number,length:number,width:number){
  for(let i=0;i<width;i++)a.box(x,y,z-width/2+i+.5,length,.026,.973,i%3===1?deck:0xc18b54);
  for(let j=-length/2+3;j<length/2;j+=5)for(const side of [-1,1])
    a.box(x+j,y+.017,z+side*(width/2-.3),.1,.025,.09,rope);
}

export function ferryHull(color:number){
  const a=new GeoAcc();
  for(let k=0;k<5;k++){
    const w=3.2+k*.45;
    a.box(0,-.52+k*.39,0,w,.42,11.8+.29*k,k===3?ochre:color);
  }
  a.box(0,1.3,0,5,.24,13.2,rope);
  for(let i=-4;i<=4;i++)a.box(i*.54,1.414,0,.527,.024,12.95,i%2?deck:0xbe8d56);
  // Open rails amidships, cargo lashings aft and a raised helm on the bow.
  a.box(0,1.93,-3.98,1.4,1,.48,teal).box(0,2.48,-3.98,1.53,.13,.58,ochre);
  a.prim(UNIT.cyl,0,2.27,-3.68,.49,.11,.49,rope,Math.PI/2);
  for(let i=0;i<4;i++)a.box(0,2.27,-3.59,.058,.73,.065,ochre,0,0,Math.PI*i/4);
  a.prim(UNIT.cyl,0,2.27,-3.51,.17,.1,.17,teal,Math.PI/2);
  a.box(-2.22,3.14,6,.12,3.44,.12,rope).box(-2.22,4.23,6.62,.065,.9,1.28,teal)
    .box(-2.22,4.27,6.62,.08,.13,1.28,ochre);
  for(const s of [-1,1]){
    a.box(s*2.48,1.48,0,.12,.18,13.1,ochre);
    for(const end of [-1,1]){
      a.box(s*2.46,2.16,end*4.49,.11,.12,3.93,teal);
      for(const z of [2.64,4.5,6.36])a.box(s*2.46,1.8,end*z,.107,.73,.107,ochre);
      a.prim(UNIT.ico,s*2.46,2.32,end*6.36,.3,.34,.3,cream);
    }
    for(let j=-3;j<=3;j++){
      a.prim(UNIT.cyl,s*2.51,.67,j*1.84,.25,1,.25,rope);
      a.prim(UNIT.cyl,s*2.51,.89,j*1.84,.27,.09,.27,cream);
    }
    for(let i=0;i<3;i++)a.box(s*1.25,.49,6.51,1.6,.12,.12,ochre);
  }
  return new THREE.Mesh(a.build(),sharedMat);
}

export class PortView {
  private pier:THREE.Mesh;
  private lamp:THREE.Mesh;
  private hull:THREE.Mesh;
  constructor(private group:THREE.Group,private route:Journey) {
    const a=new GeoAcc(),x=port.x,z=port.z,y=port.y,paint=TEAMS[0].vehicle;
    for(const b of flagship())a.box(b.x,b.y,b.z,b.w,b.h,b.d,b.paint);
    boards(a,x,y,z,46,15);
    for(const s of [-1,1]){
      for(let j=-2;j<=2;j++)a.box(x+j*1.5,y+1.86,z+3+s*2.17,1.25,.68,.08,0x78aab1);
      a.box(x,y+2.45,z+3+s*2.17,8.38,.12,.3,cream);
      a.box(x,y+4.9,z+3.35+s*1.27,3.45,.9,.1,0x88b9bb);
      a.box(x,y-1.3,z+s*7.54,46,.34,.2,ochre);
      a.box(x,y-.34,z+s*7.54,46,.19,.2,cream);
      for(let j=-20;j<=20;j+=2){
        a.prim(UNIT.cyl,x+j,y-.83,z+s*7.57,.44,.23,.44,ochre,Math.PI/2);
        a.prim(UNIT.cyl,x+j,y-.83,z+s*7.71,.31,.1,.31,teal,Math.PI/2);
      }
      for(let j=0;j<6;j++)a.box(x+s*(23.5+j),y-1.56-.1*j,z,.99,2.78-.25*j,14.8-2*j,j===4?ochre:paint);
      a.box(x,y+7.3,z+3.35+s*1.75,.19,.2,3.6,rope);
      a.box(x,y+7.66,z+3.35+s*3.4,.31,.72,.31,cream);
      for(let j=-4;j<=4;j++)a.box(x-14+j,y+.026,z+s*5,.75,.02,.18,cream);
      a.box(x-14+s*3,y+.03,z,.3,.02,3.4,cream);
    }
    a.box(x-14,y+.03,z,6,.02,.3,cream);
    a.box(x,y+.86,z+3.93,3.23,.04,.93,0xc2b07b);
    a.box(x+.5,y+10.8,z+5.72,.1,2.3,4.72,paint);
    a.box(x+.5,y+10.7,z+5.72,.15,.41,4.79,ochre);
    a.box(x+.5,y+10.8,z+4.68,.16,2.31,.4,ochre);
    for(const j of [-1,1])a.box(x+j*2.6,y+4.9,z+3,1.1,2.4,1.1,rope).box(x+j*2.6,y+6.15,z+3,1.25,.27,1.25,ochre);
    this.hull=new THREE.Mesh(a.build(),sharedMat);
    this.hull.castShadow=this.hull.receiveShadow=true;
    const l=new GeoAcc();
    l.prim(UNIT.cyl,0,.25,0,2.2,.78,2.2,ochre).prim(UNIT.cyl,0,1.24,0,.34,2,.34,teal)
      .prim(UNIT.ico,0,2.3,0,.82,.82,.82,0xffdf65);
    this.lamp=new THREE.Mesh(l.build(),sharedMat);
    this.pier=new THREE.Mesh(new GeoAcc().box(0,0,0,.05,.05,.05,rope).build(),sharedMat);
    this.pier.visible=false;this.pier.castShadow=this.pier.receiveShadow=true;
    group.add(this.hull,this.pier,this.lamp);
  }
  update(time:number,built=this.route.built){
    this.lamp.position.set(buoy.x,Math.sin(2.13*time)*.12,buoy.z+4);
    this.lamp.visible=!built;
    if(built&&!this.pier.userData.finished){
      const a=new GeoAcc();
      for(const b of this.route.fittings.slice(flagship().length))a.box(b.x,b.y,b.z,b.w,b.h,b.d,b.paint);
      this.pier.geometry.dispose();this.pier.geometry=a.build();
      this.pier.userData.finished=true;
    }
    this.pier.visible=built;
  }
}
