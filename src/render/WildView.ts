import * as T from 'three/webgpu';
import type { Game } from '../Game';
import type { Match } from '../sim/Match';
import type { WildBeast } from '../sim/WildBeast';
import { release } from '../world/Geo';
import { BeastSignals, type BeastPose } from './BeastSignals';
import { BeastView } from './BeastView';
import { ExtractionView } from './wild/Extraction';
import { HarvestView } from './wild/Resources';
import { Swarm } from './wild/Swarm';
import { SkySeaView } from './wild/SkySea';
import { nightStalker, worldbreaker } from './wild/Ancients';
import { SpitterView } from './wild/Spitter';

function huntRig(b:WildBeast):b is WildBeast & BeastPose {
  return b.id==='thornback'||b.id==='frostfang'||b.id==='stonemaw'||b.id==='nightstalker'||b.id==='worldbreaker';
}

/** One view per expedition. No persistent references to the dynamic loot
 * list. Match ownership stays with the simulation, including on restart. */
export class WildView {
  private readonly root=new T.Group();
  private readonly swarm:Swarm;
  private readonly landmarks?:HarvestView;
  private readonly pads:ExtractionView[];
  private readonly rigs=new Map<number,BeastView|SkySeaView|BeastSignals|SpitterView>();
  private readonly live=new Set<number>();
  constructor(private game:Game,private match:Match) {
    const f=match.frontier;
    this.root.name=f?'Wild Frontiers':match.arenaWild?'Wild Hunt':'Frostfall wildlife';
    if(f)this.landmarks=new HarvestView(this.root);
    this.swarm=new Swarm(this.root,game.terrain);
    this.pads=f?.exits.map(e=>new ExtractionView(this.root,game.terrain,e,e.team===match.player.team))??[];
    game.gr.scene.add(this.root);
  }

  update(dt:number) {
    const m=this.match,f=m.frontier,{scene,camera}=this.game.gr;
    if(f){
      const pad=f.boarding>0?f.atExit(m.player.team,m.player.vehicle?.pos??m.player.pos):null;
      for(const view of this.pads)view.update(m.time,dt,f.evac,m.over,camera,view.exit===pad?f.boarding:0);
    }
    if(m.over)return;
    this.live.clear();
    const beasts=(f?.wild??m.frostfall?.wild??m.arenaWild)!.beasts;
    for(const b of beasts){
      if(!huntRig(b)&&b.id!=='stormwing'&&b.id!=='tidebreaker'&&b.id!=='broodmother'&&b.id!=='spitter')continue;
      this.live.add(b.uid);
      let rig=this.rigs.get(b.uid);
      if(!rig){
        const sculpt=b.id==='nightstalker'?nightStalker:b.id==='worldbreaker'?worldbreaker:undefined;
        rig=huntRig(b)?new BeastView(scene,this.game.terrain,b,sculpt):
          b.id==='spitter'?new SpitterView(scene,this.game.terrain,b):
          b.id==='broodmother'?new BeastSignals(scene,this.game.terrain,b):new SkySeaView(scene,this.game.terrain,b);
        this.rigs.set(b.uid,rig);
      }
      rig.update(dt);
    }
    for(const [uid,rig] of this.rigs)if(!this.live.has(uid)){
      rig.dispose();
      this.rigs.delete(uid);
    }
    this.swarm.update(dt,m.time,beasts,camera);
    if(f)this.landmarks?.update(m.time,f.sites,camera,m.player.pos,f.gathering,f.gather);
  }

  dispose(){
    this.root.removeFromParent();
    release(this.root);
    for(const rig of this.rigs.values())rig.dispose();
    this.rigs.clear();
    this.swarm.dispose();
    this.landmarks?.dispose();
    for(const pad of this.pads)pad.dispose();
  }
}
