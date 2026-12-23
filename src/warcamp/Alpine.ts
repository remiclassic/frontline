import {buildGrotto,clearGrotto,sprayLens} from './Grotto';
import { alpineFalls } from './AlpineFalls';
import * as THREE from 'three/webgpu';
import { cameraPosition, dot, max, mix, normalWorld, normalize, positionWorld, pow, smoothstep, vec3, vertexColor } from 'three/tsl';
import { mulberry32 } from '../core/math';
import type { Game } from '../Game';
import { dayMinutes } from '../render/Daylight';
import { LOOK, worldMat } from '../render/Look';
import { GeoAcc, UNIT, release } from '../world/Geo';
import { tri, type V3 } from '../render/creatures/Sculpt';
import { CAMP_MAP } from './Settlement';
import type { Weather } from '../config';

// Flattened bases, rising columns and wind-sheared tops. The first three
// banks are positioned above the far range with a gap over the sun pass.
function cumuluses(){
  const rng=mulberry32(732);
  const p:number[]=[],c:number[]=[];
  const hull=new THREE.IcosahedronGeometry(1,1), verts=hull.getAttribute('position');
  const masses=[[-56,.282,.31,.22],[-40,.342,.18,.13],[-27,.374,.345,.215],
    [-14,.55,.24,.18],[3,.61,.28,.108],[29,.393,.31,.218],[43,.313,.19,.087],[54,.292,.33,.2]];
  for(let k=0;k<11;k++)masses.push([76+k*21,.17+rng()*.22,.19+rng()*.27,.07+rng()*.29]);
  for(const [angle,base,span,h] of masses) {
    const s=Math.sin(angle*Math.PI/180),co=Math.cos(angle*Math.PI/180);
    const depth=1280+rng()*350;
    for(let i=0;i<29;i++){
      const u=i/14-1, crest=.12+.88*Math.pow(1-Math.abs(u),.63);
      const off=depth*(.94+rng()*.1);
      const height=h*crest*(.56+rng()*.49);
      const width=span*(.098+.19*crest+rng()*.15);
      const level=base+.025*rng()+.032*u*Math.sin(angle)+.038*crest;
      for(let j=0;j<verts.count;j++){
        const v=verts.getY(j),w=verts.getZ(j);
        const x=u*span+width*verts.getX(j)+v*.017, z=1-w*width*.74;
        const y=level+height*(.26+Math.max(-.55,v)*.68)+width*.038*w;
        p.push(off*(co*x+s*z),off*y,off*(s*x-co*z));
        c.push(v*.38+.49+crest*.11,w*.5+.5,0);
      }
    }
  }
  hull.dispose();
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geom.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  geom.computeVertexNormals();
  const mat=new THREE.MeshBasicNodeMaterial({fog:false});
  const ray=normalize(positionWorld.sub(cameraPosition));
  const light=max(dot(ray,LOOK.sunDir),0);
  const slope=dot(normalWorld,LOOK.sunDir);
  const rim=pow(max(dot(ray,normalWorld).add(1),0),3);
  const warmth=pow(light,7).mul(LOOK.sunVis).mul(LOOK.night.oneMinus());
  const top=smoothstep(.31,.91,vertexColor().r.mul(.8).add(slope.mul(.38)).add(.13));
  const shade=vec3(1.04,.93,1.15).mul(LOOK.cloudShade);
  const honey=mix(shade,LOOK.cloudCol.mul(1.6),top);
  mat.colorNode=honey.add(LOOK.sunCol.mul(warmth).mul(rim.mul(2.8).add(.26)).mul(vec3(1,.74,.68)))
    .add(LOOK.sunCol.mul(pow(light,105)).mul(LOOK.sunVis).mul(vec3(2.2,1.28,.74)))
    .mul(LOOK.storm.mul(-.53).add(1)).add(LOOK.lightning);
  const mesh=new THREE.Mesh(geom,mat);
  mesh.frustumCulled=false;
  mesh.renderOrder=9;
  return mesh;
}

// Distant terrain only. The outlying forts sit on a pair of spurs above
// the northern river, connected across the ravine by a vaulted aqueduct.
function outposts(terrain:Game['terrain']){
  const a=new GeoAcc(),rng=mulberry32(49183);
  const stone=0xb6a28c, shade=0x84736d, roof=0xa63026, gilt=0xf4b349;
  const glass=new THREE.Color(2.8,1.52,.39);
  function turret(x:number,y:number,z:number,r:number,h:number){
    a.prim(UNIT.cyl,x,y+h*.5-5,z,r,h+10,r,stone);
    a.prim(UNIT.cyl,x,y+h,z,r*1.16,h*.25,r*1.16,stone);
    a.prim(UNIT.cyl,x,y+h*.91,z,r*1.2,.53,r*1.2,gilt);
    a.prim(UNIT.cone,x,y+h*1.12+r*.69,z,r*1.32,r*1.48,r*1.32,roof);
    for(const s of [-1,1])a.box(x+s*r*.23,y+h,z+r*.51,.82,1.48,.37,glass);
    const peak=y+h*1.1+r*1.4;
    a.box(x,peak+1,z,.19,4,.18,gilt).box(x+2,peak+2.35,z,4,1.48,.21,roof);
  }
  for(const side of [-1,1]){
    const z=side>0?-169:-188;
    for(let i=0;i<31;i++){
      const x=side*(98+i*4.6), bulk=Math.max(.1,1-Math.abs(i-5)/21);
      const top=27+bulk*25+rng()*11;
      const d=z+Math.sin(i*.29)*11;
      a.prim(UNIT.ico,x,top*.5-7,d-14,46,top+17,40,0x594f60);
      a.prim(UNIT.cyl6,x,top*.5-7,d,13,top+11,15,i%2?0x776c71:0x655c65,0,rng()*.52);
      a.prim(UNIT.ico,x,top-2,d,20,6,21,0x52633b);
      for(let j=0;j<9;j++){
        const u=x+rng()*12-6,v=d-3+rng()*10;
        const h=4+rng()*10;
        a.prim(UNIT.cone4,u,top+h*.4,v,h*.32,h*1.28,h*.32,j%2?0x193e3d:0x264c40);
      }
    }
    for(let i=0;i<7;i++){
      const x=side*(31+i*10);
      a.box(x,25,z,2.95,50,6,shade);
      a.box(x,48.7,z,10.12,3.65,5.7,stone);
      a.box(x,51.2,z,10.12,1.38,6.1,shade);
      for(const s of [-1,1])for(let j=0;j<4;j++) {
        const t=(j+.5)*.34;
        a.box(x+s*(5-3.45*Math.cos(t)),42.75+4.8*Math.sin(t),z,1.4,2.12,5.76,stone,0,0,-s*t*.72);
      }
    }
    for(const [x,y,r,h] of [[39,48,7,11],[94,49,9,12],[110,56,11,19],[125,58,7,11],[136,58,8,14]]){
      turret(x*side,y,z-2,r,h);
    }
    a.box(side*114,55,z-4,48,17,12,stone);
    for(let i=0;i<17;i++)a.box(side*(91+i*2.8),64,z+1,1.68,2.8,2.05,stone);
    for(let i=0;i<5;i++){
      const x=side*(100+i*8),y=60+rng()*6;
      a.box(x,y,z-7,8,10,8,stone).prim(UNIT.prism,x,y+7,z-7,9,5,9,roof);
    }
    // A craggy skirt breaks up the vertical faces beneath the ridge castles.
    for(let k=0;k<88;k++){
      const x=side*(84+rng()*132),d=z+6+rng()*11;
      const h=15+rng()*26;
      a.prim(UNIT.ico,x,h*.29,d,13+rng()*22,h*1.59,18+rng()*8,k%3?0x5b5559:0x524c60,-.19,rng(),rng()*.45);
    }
    for(let k=0;k<560;k++){
      const u=side*(24+rng()*170),v=z+14+rng()*34;
      const base=terrain.heightAt(u,v);
      if(base<.6||Math.abs(u-116)<9)continue;
      const h=3.8+rng()*7.6,tip:V3=[u,base+h,v];
      const w=h*.264,color=k%2?0x255151:0x293f39;
      tri(a,[u-w,base-1,v],[u+w,base-1,v],tip,color);
      tri(a,[u,base-1,v+w],[u,base-1,v-w],tip,color,.78);
      if(k%9===0&&base>9)a.prim(UNIT.ico,u,base-2,v-2,12,10,13,0x535050);
    }
    // Preserve the placement sequence of the opposite ridge.
    for(let i=0;i<14*19;i++)rng();
  }
  clearGrotto(a);
  return new THREE.Mesh(a.build(),worldMat);
}

export class Alpine {
  private banks=cumuluses();
  private forts;
  private grotto=buildGrotto();
  private spray=sprayLens();
  private falls=alpineFalls();
  private sun=17.65;
  get hour(){return this.sun;}
  private weather:Weather='clear';
  private remaining=230;
  private wind=0;
  private held=false;
  private light={...CAMP_MAP.lighting,valley:true};
  constructor(private game:Game){
    this.forts=outposts(game.terrain);
    game.gr.scene.add(this.forts,this.banks,this.falls.mesh,this.grotto);
    this.apply(false);
  }
  /** Advance the camp clock while respecting the player's weather and time controls. */
  wake(hour:number){
    this.sun=hour;
    this.apply(false);
  }
  set(hour:number,weather:Weather,hold=true){
    this.sun=hour;this.weather=weather;this.held=hold;this.remaining=230;
    this.apply(false);
  }
  private apply(ease:boolean){
    const g=this.game;
    g.gr.setEnvironment('afternoon',this.weather,this.light,'rain',ease,this.sun);
    if(g.wx!==this.weather){g.wx=this.weather;g.audio.setRain(this.weather==='rain')}
  }
  tick(dt:number){
    const {gr,settings}=this.game;
    if(!this.held){
      if(settings.data.dayCycle)this.sun=(this.sun+dt*24/(dayMinutes*60))%24;
      if(settings.data.dynWeather&&(this.remaining-=dt)<0){
        this.remaining=135+Math.random()*80;
        this.weather=this.weather==='clear'?'overcast':this.weather==='overcast'?Math.random()<.5?'rain':'fog':'clear';
      }
      this.apply(true);
    }
    if(settings.data.fxWater)this.falls.clock.value+=dt*(settings.data.reducedMotion ? .32 : 1);
    const walker=this.game.camp?.walker;
    if(walker)this.spray.tick(dt,walker.x,walker.z,settings.data.reducedMotion);
    this.banks.visible=gr.fx.clouds;
    this.banks.position.copy(gr.camera.position);
    if(!settings.data.reducedMotion)this.wind+=dt*.0014;
    this.banks.rotation.y=this.wind;
  }
  dispose(){
    for(const m of [this.banks,this.forts]){
      m.removeFromParent();m.geometry.dispose();release(m);
    }
    this.spray.dispose();
    this.grotto.removeFromParent();this.grotto.geometry.dispose();this.grotto.material.dispose();
    this.banks.material.dispose();
    this.falls.mesh.removeFromParent();
    this.falls.mesh.geometry.dispose();
    this.falls.mesh.material.dispose();
  }
}
