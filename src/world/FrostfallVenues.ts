import { Color, Group, Mesh } from 'three/webgpu';
import { worldMat } from '../render/Look';
import type { Match } from '../sim/Match';
import { moveFrostParty,passengerDelay } from '../sim/FrostRail';
import type { WorldBuilder } from './WorldBuilder';
import { GeoAcc, release, UNIT } from './Geo';
import { frostBuildings } from './Frostfall';
import { freightLift, frostFixtures, frostVenues, type FrostFixture, type FrostHomeDisplay } from './FrostfallAddresses';
import { displaySettlement } from './FrostfallSettlement';

export * from './FrostfallAddresses';

const warm=new Color(2.85,1.55,.45),blue=new Color(.32,1.76,2.77);
const cinema=frostBuildings.find(b=>b.id==='cinema')!;
const byLot=new Map(frostBuildings.map(b=>[b.id,frostFixtures.filter(q=>q.lot===b.id)]));

/** One scene object per district-wide light circuit, settlement and home.
 * Rebuild only when the corresponding persistent options have changed. */
export class FrostfallVenueSession {
  private root=new Group();
  private lights?:Mesh;
  private decor?:Mesh;
  private film?:Mesh;
  private lanterns?:Mesh;
  private off=new Set<string>();
  private powered=(lot:string)=>true;
  private decorKey='';
  private litKey='';
  private elapsed=0;
  private lock=0;
  private playing=false;
  onProjector?:()=>void;
  onStory?:(lot:string)=>void;
  onSound?:(kind:FrostFixture['kind'])=>void;

  constructor(private m:Match,world:WorldBuilder){
    this.root.name='Frostfall · house lights and personal effects';
    world.scenery.add(this.root);
  }
  private replace(old:Mesh|undefined,a?:GeoAcc){
    if(old){
      old.removeFromParent();
      release(old);
      old.geometry.dispose();
    }
    if(!a?.pos.length)return;
    const mesh=new Mesh(a.build(),worldMat);
    this.root.add(mesh);
    mesh.updateMatrixWorld(true);
    return mesh;
  }
  upgrade(yard:readonly string[],home:FrostHomeDisplay|undefined,powered:(lot:string)=>boolean,
          found:readonly string[]=[]){
    this.powered=powered;
    const key=JSON.stringify([yard,home,home?.decor.includes('gallery')?found:[]]);
    if(this.decorKey!==key){
      this.decorKey=key;
      const a=new GeoAcc();
      displaySettlement(a,yard,home,found);
      this.decor=this.replace(this.decor,a);
    }
    this.refresh();
  }
  readonly lit=(id:string)=>!this.off.has(id)&&this.powered(id);
  private refresh(){
    if(!this.lit('cinema')&&this.playing)this.show(false);
    const lots=frostBuildings.filter(b=>this.lit(b.id)),key='on:'+lots.map(b=>b.id).join(',');
    if(key===this.litKey)return;
    this.litKey=key;
    const a=new GeoAcc();
    for(const b of lots){
      const {x,z,d,kind}=b;
      const light=kind==='lab'||kind==='relay'?blue:warm;
      a.box(x+2.36,9.43,z+d/2-.442,.16,.127,.088,warm);
      for(let i=0;i<b.levels;i++){
        const y=8+i*4;
        for(const j of [-1,1])a.box(x,y+3.49,z+j*(d/2-1.42),2.32,.09,.21,light);
        a.box(x+1.38,y+3.56,z,.19,.076,5.44,light);
        if(b.levels>1&&!freightLift(b.id))
          a.box(x+4.87,y+2.95,z-6.185,.74,.14,.07,light);
      }
    }
    this.lights=this.replace(this.lights,a);
  }
  private show(play:boolean){
    this.playing=play;
    this.elapsed=0;
    const a=new GeoAcc(),dots=new GeoAcc();
    if(play){
      const x=cinema.x-9.84,z=cinema.z-6.11;
      a.box(x,9.95,z,4.88,2.29,.03,new Color(.29,.57,.81));
      a.prim(UNIT.cyl16,x+1.29,10.44,z+.04,.93,.05,.93,warm,Math.PI/2);
      for(let i=-5;i<=5;i++){
        const h=.44+.71*Math.cos(i*3.33)**2;
        a.box(x+.44*i,8.8+h/2,z+.06,.446,h,.038,0x313745);
        for(let j=0;j<2;j++)a.box(x+.44*i-.1+.2*j,8.92+h*.46,z+.1,.081,.135,.03,warm);
        const u=x+i*.381,v=9.59+Math.sin(i)*.45;
        dots.prim(UNIT.ico,u,v,z+.15,.11,.155,.043,warm);
      }
    }
    this.film=this.replace(this.film,a);
    this.lanterns=this.replace(this.lanterns,dots);
  }
  update(dt:number){
    this.lock=Math.max(0,this.lock-dt);
    if(!this.playing||!this.lanterns)return;
    this.elapsed+=dt;
    this.lanterns.position.y=this.elapsed*.065;
    this.lanterns.position.x=Math.sin(this.elapsed*.8)*.24;
    if(this.elapsed>=15)this.show(false);
  }
  private lift(q:FrostFixture){
    const stops=byLot.get(q.lot)!.filter(t=>t.kind==='lift');
    // The left button goes down, the right button goes up. At the
    // terminal storeys either side calls the only available direction.
    const down=q.floor===stops.length-1||(q.floor>0&&this.m.player.pos.x<q.x);
    return stops[q.floor+(down?-1:1)];
  }
  use(pressed:boolean){
    const m=this.m,s=m.player,p=s.pos;
    if(s.state!=='alive'||s.vehicle||s.climbing||s.airborne||m.over)return '';
    const lot=frostBuildings.find(b=>Math.abs(p.x-b.x)<b.w/2&&Math.abs(p.z-b.z)<b.d/2);
    if(!lot)return '';
    let q:FrostFixture|undefined,d=1.94;
    for(const t of byLot.get(lot.id)!){
      if(t.kind==='drawer'||Math.abs(t.y-p.y)>1.2)continue;
      const dist=m.reachableSupply(s,t.x,t.y,t.z,d);
      if(dist<d){d=dist;q=t;}
    }
    if(!q)return '';
    const kind=q.kind,next=kind==='lift'?this.lift(q):undefined;
    const electrical=kind==='lift'||kind==='terminal'||kind==='projector'||kind==='switch';
    if(electrical&&!this.powered(lot.id))return q.name+' · Restore power first';
    const delay=next&&passengerDelay(m);
    if(delay)return delay;
    if(kind==='projector'&&!this.lit(lot.id))return 'Turn on the house lights at the entrance';
    let label=q.name;
    if(next)label='Lift '+(next.y>q.y?'↑':'↓')+' · '+(next.floor?'Floor '+(next.floor+1):'Ground')+
      (q.floor&&q.floor<lot.levels-1?' · Left ↓ / Right ↑':'');
    if(kind==='switch')label=(this.lit(lot.id)?'Turn off':'Turn on')+' house lights';
    if(kind==='projector'&&this.playing)label='Stop the film';
    if(pressed&&this.lock<=0){
      this.lock=.28;
      this.onSound?.(kind);
      if(next){
        if(moveFrostParty(m,next))
          m.notice(lot.name+' · '+(next.floor?'Floor '+(next.floor+1):'Ground'),true);
        else m.notice('Lift landing occupied · Wait for a clear space');
      }else if(kind==='switch'){
        if(this.off.has(lot.id))this.off.delete(lot.id);else this.off.add(lot.id);
        this.refresh();
      }else if(kind==='projector'){
        this.show(!this.playing);
        if(this.playing){
          this.onProjector?.();
          if(this.onStory)this.onStory(lot.id);else m.notice(frostVenues[lot.id].story,true);
        }
      }else if(this.onStory)this.onStory(lot.id);else m.notice(frostVenues[lot.id].story,true);
    }
    return '[E] '+label;
  }
  dispose(){
    this.root.removeFromParent();
    release(this.root);
    this.root.children.forEach(o=>(o as Mesh).geometry.dispose());
    this.root.clear();
  }
}
