import * as T from 'three/webgpu';
import type { Game } from '../Game';
import { TAU, clamp } from '../core/math';
import { CROWN_SKILLS, type CrownUse } from '../sim/CrownPowers';
import type { Match } from '../sim/Match';
import type { Terrain } from '../world/Terrain';
import { release } from '../world/Geo';

const frost=0x59f5e2, pale=0xcaffff, gold=0xffd66c, sun=0xff8b32;

/** A mint rim distinguishes friendly magic even during the Sovereign's
 * own crimson ring. Bake the terrain-following inlay only once per cast. */
function inlay(terrain:Terrain,use:CrownUse){
  const {pos,id}=use,R=CROWN_SKILLS[id].radius,warm=id==='cinderfall';
  const lift=pos.y-terrain.heightAt(pos.x,pos.z)+.095;
  const vertices:number[]=[],colors:number[]=[],indices:number[]=[],color=new T.Color();
  const point=(a:number,r:number,ink:number,alpha=1,h=0)=>{
    const x=pos.x+Math.sin(a)*r,z=pos.z+Math.cos(a)*r;
    vertices.push(x,terrain.heightAt(x,z)+lift+h,z);
    color.setHex(ink);
    colors.push(color.r,color.g,color.b,alpha);
  };
  const band=(r0:number,r1:number,ink:number,from:number,to:number,rise=0)=>{
    for(let i=0;i<=96;i++){
      const n=vertices.length/3,a=TAU*i/96;
      point(a,r0,ink,from);point(a,r1,ink,to,rise);
      if(i)indices.push(n-2,n-1,n,n,n-1,n+1);
    }
  };
  band(R-.72,R,frost,0,.5);
  band(R-.082,R,pale,.98,.94);
  band(R,R,frost,.46,0,.68);
  band(R-.33,R-.28,warm?gold:frost,.96,.93);
  if(warm){
    band(0,R*.52,sun,.34,.06);
    band(R*.5,R*.526,gold,.95,.15);
  }
  for(let i=0;i<24;i++){
    const a=TAU*i/24,j=vertices.length/3;
    point(a,R-.21,pale);
    point(a-.044,R-.49,frost);
    point(a,R-(i%3?.68:1.14),warm?gold:pale);
    point(a+.044,R-.49,frost);
    indices.push(j,j+1,j+2,j,j+2,j+3);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  geometry.setIndex(indices);
  return geometry;
}

function seal(){
  const mesh=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,toneMapped:false
  }));
  mesh.visible=false;
  return mesh;
}

/** Two independent seals and one shared pool for the falling embers and
 * the guardian's circlet. The two abilities can overlap at full charge. */
export class CrownEffects {
  private root=new T.Group();
  private seals={cinderfall:seal(),hollowCrown:seal()};
  private shards=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({transparent:true,opacity:.91,depthWrite:false,toneMapped:false}),144);
  private gem=new T.Object3D();
  private tint=new T.Color();

  constructor(private g:Game,private m:Match){
    this.root.name='Borrowed crown';
    this.shards.frustumCulled=false;
    this.shards.count=0;
    this.shards.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.root.add(this.seals.cinderfall,this.seals.hollowCrown,this.shards);
    g.gr.scene.add(this.root);
    m.ev.on('crownUse',(use:CrownUse)=>{
      const mesh=this.seals[use.id],fire=use.id==='cinderfall';
      mesh.geometry.dispose();
      mesh.geometry=inlay(g.terrain,use);
      g.audio.play('bronze','sfx',.43,fire?1.75:1.35);
      g.audio.play('bronze','sfx',.34,fire?1.33:1.81,undefined,undefined,undefined,18,320,.16);
      g.access.caption('borrow-'+use.id,fire?'Cinderfall · Fire raining':'Hollow Crown · Ward raised');
    });
    m.ev.on('crownFire',({pos}:CrownUse)=>{
      g.audio.play('thud','sfx',.53,.76,pos.x,pos.y,pos.z,17,60);
      if(!g.settings.data.reducedMotion)g.effects.accent('ring',pos.x,pos.y+.08,pos.z,3.4,gold,0,1,0);
    });
  }

  private shard(x:number,y:number,z:number,w:number,h:number,ink:number){
    const i=this.shards.count++;
    this.gem.position.set(x,y,z);
    this.gem.scale.set(w,h,w);
    this.gem.updateMatrix();
    this.shards.setMatrixAt(i,this.gem.matrix);
    this.shards.setColorAt(i,this.tint.setHex(ink));
  }

  private rain(use:CrownUse,age:number){
    const {x,y,z}=use.pos;
    // The first comet lands where the player aimed. The next three
    // spiral outward, hitting on the same beats as the damage pulses.
    for(let k=0;k<4;k++){
      const delta=age-(.22+.5*k);
      if(delta<-.33||delta>.42)continue;
      const cx=x+Math.sin(k*2.4)*k*.91,cz=z+Math.cos(k*2.4)*k*.91;
      if(delta<0){
        for(let i=0;i<9;i++){
          const d=-delta*27+.41*i;
          this.shard(cx-d*.35,y+d,cz+d*.18,.27-i*.028,.71-i*.057,i<2?0xfff4c8:i<5?gold:sun);
        }
      }else{
        const u=delta/.42;
        for(let i=0;i<18;i++){
          const a=TAU*i/18,r=Math.sqrt(u)*(1.03+.37*(i%3));
          this.shard(cx+r*Math.sin(a),y+.12+Math.sin(u*Math.PI)*(.53+.38*(i%4)),cz+r*Math.cos(a),
            .119*(1-u),.43*(1-u),i%3?gold:sun);
        }
      }
    }
    for(let i=0;i<40;i++){
      const r=1+(i*2.19)%3.8,u=(i*.61+age*1.73)%1;
      const w=.058*(1-u);
      this.shard(x+Math.sin(i*2.4)*r,y+.2+u*1.55,z+Math.cos(i*2.4)*r,w,3*w,i%2?sun:gold);
    }
  }

  private guard(use:CrownUse,age:number,ward:boolean){
    const {x,y,z}=use.pos;
    const u=age/.74;
    if(u<1)for(let i=0;i<40;i++){
      const a=TAU*i/40,r=Math.sqrt(u)*CROWN_SKILLS.hollowCrown.radius;
      const h=(i%5?.28:.75)*Math.sin(u*Math.PI);
      this.shard(x+Math.sin(a)*r,y+.13+h,z+Math.cos(a)*r,.1,h,i%5?frost:pale);
    }
    if(!ward||!this.g.pc?.thirdPerson)return;
    const p=this.m.player.pos;
    for(let i=0;i<12;i++){
      const a=age*2+i*TAU/12;
      this.shard(p.x+.84*Math.sin(a),p.y+.64+.2*Math.cos(a*2),p.z+.84*Math.cos(a),
        .044,i%3?.063:.152,i%3?frost:gold);
    }
  }

  update(){
    const powers=this.m.zombies?.crown;
    if(!powers)return;
    this.shards.count=0;
    const reduced=this.g.settings.data.reducedMotion;
    const time=this.m.time;
    const fire=powers.uses.cinderfall,crown=powers.uses.hollowCrown;
    this.seals.cinderfall.visible=!!fire && fire.until>time;
    this.seals.hollowCrown.visible=!!crown && time-crown.start<.95;
    if(fire&&fire.until>time){
      this.seals.cinderfall.material.opacity=clamp((fire.until-time)*3,0,1);
      if(!reduced)this.rain(fire,time-fire.start);
    }
    if(crown&&crown.until>time){
      const age=time-crown.start;
      this.seals.hollowCrown.material.opacity=clamp((.95-age)*2,0,1);
      if(!reduced)this.guard(crown,age,powers.state('hollowCrown').shield>0);
    }
    this.shards.visible=this.shards.count>0;
    if(this.shards.visible){
      this.shards.instanceMatrix.needsUpdate=true;
      if(this.shards.instanceColor)this.shards.instanceColor.needsUpdate=true;
    }
  }

  dispose(){
    this.root.removeFromParent();
    release(this.root);
    for(const mesh of [this.seals.cinderfall,this.seals.hollowCrown,this.shards]){
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
