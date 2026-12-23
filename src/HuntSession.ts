import { ThornbackSignals } from './render/ThornbackSignals';
import { MountainView } from './render/MountainView';
import type { MountainMinion } from './sim/MountainPack';
import { ValleyView } from './render/ValleyView';
import type { Game } from './Game';
import type { Match } from './sim/Match';
import { BeastView } from './render/BeastView';
import { BEASTS, concludeHunt, loadHunter, saveHunter, useTonic, type BeastId, type HuntReport } from './core/Hunts';
import { aidTown, type Commission } from './core/Migration';
import { regions, saveRealm } from './core/Realm';
import { kingdom, specialty } from './core/Kingdom';
import { MAPS } from './world/maps';
import { armorFor, consumeProvision, medicineHealing, workshopHarvest, worksOf } from './core/Economy';
import { recipes } from './core/Recipes';
import { recordStitchHunt } from './core/StitchFeats';
import { DEFAULT_BATTLE, type BattleConfig } from './config';

export type HuntOrder = {id:BeastId; commission?:Commission};
export function huntingGround(id:BeastId):BattleConfig {
  const {map,minutes}=BEASTS[id];
  return {...DEFAULT_BATTLE,map,minutes,mode:'tdm',teamSize:4,vehicles:false,events:false,
    switching:'off',time:id==='frostfang'?'morning':'afternoon',weather:id==='frostfang'?'rain':'clear'};
}

/** One session per match. Settle when the verdict is issued, even if the player
 * leaves during the short celebration before the report appears. */
export class HuntSession {
  readonly view:BeastView;
  readonly valley?:ValleyView;
  readonly mountain?:MountainView;
  readonly signals?:ThornbackSignals;
  update(dt:number){this.view.update(dt);this.valley?.update();this.mountain?.update(dt);this.signals?.update();}
  dispose(){this.view.dispose();this.valley?.dispose();this.mountain?.dispose();this.signals?.dispose();}
  report?:HuntReport;
  constructor(g:Game, m:Match, order:HuntOrder,practice=false) {
    const beast=m.hunt!,id=beast.id,b=BEASTS[id],pos=beast.pos;
    this.view=new BeastView(g.gr.scene,g.terrain,beast);
    if(practice)return;
    if(beast.valley){
      this.valley=new ValleyView(g.gr.scene,m);
      this.signals=new ThornbackSignals(g,m);
    }
    if(beast.mountain){
      this.mountain=new MountainView(g,m);
      const frost=beast.mountain.frost,sound=g.audio;
      let cry=0;
      const nearby=(a:MountainMinion)=>a.pos.distanceToSquared(m.player.pos)<52**2;
      m.ev.on('mountainWindup',(a:MountainMinion)=>{
        if(!nearby(a)||m.time<cry&&!a.leader)return;
        sound.packCall(a.pos,frost,a.leader,false);
        cry=m.time+.25;
      });
      m.ev.on('mountainImpact',({target})=>{
        const q=target.pos;
        if(q.distanceToSquared(m.player.pos)<42**2)sound.play('thud','sfx',.78,frost?1:.63,q.x,q.y+.7,q.z,9,48);
      });
      m.ev.on('mountainDown',(a:MountainMinion)=>{
        if(nearby(a))sound.packCall(a.pos,frost,a.leader,true);
      });
      m.ev.on('mountainSite',({pos:q})=>{
        sound.smash(q.x,q.y+1,q.z,false);
        sound.play('bronze','sfx',1,frost?1.62:.73,q.x,q.y+1,q.z,25,110,.15);
        sound.award();
      });
      m.ev.on('beastState',()=>{
        if(beast.state!=='stagger')return;
        sound.play('bronze','sfx',.72,1.44,pos.x,pos.y+1,pos.z,20,106);
        sound.play('bronze','sfx',.59,2.16,pos.x,pos.y+1,pos.z,20,106,.16);
      });
    }
    const color=b.colors[0];
    const hunter=loadHunter(),w=worksOf(hunter),dose=g.storyField?undefined:consumeProvision(hunter);
    let packed=!g.storyField&&hunter.tonic,medicine=false;
    const armor=()=>!g.storyField&&!!armorFor(hunter,m.player.cls);
    m.provisions={armor:armor(),meal:null};
    m.ev.on('spawn',s=>{if(s===m.player&&m.provisions)m.provisions.armor=armor();});
    if(dose&&(dose.id!=='tea'||id==='frostfang')){
      if(saveHunter(dose.next,hunter)){
        m.provisions.meal=dose.id;
        medicine=dose.id==='medicine';
        g.ui.note(recipes.find(r=>r.id===dose.id)!.name+' · Active this hunt');
      }else g.ui.note('Provision unavailable · Check storage');
    }
    m.ev.on('hurt',({target}:{target:Match['player']})=>{
      if(target!==m.player||target.hp<=0||target.hp>50||m.over)return;
      if(medicine){
        medicine=false;
        const heal=medicineHealing[w.buildings.clinic];
        target.hp+=heal;
        g.audio.resupply();
        g.ui.note('Herbal medicine · +'+heal+' health');
        return;
      }
      if(!packed)return;
      packed=false;
      if(useTonic()){
        target.hp+=30;
        g.audio.resupply();
        g.ui.note('Trail tonic · +30 health');
      }else g.ui.note('Trail tonic unavailable · Check inventory');
    });
    m.ev.on('beastState',()=>{
      if(beast.state==='windup'||beast.state==='fallen'){
        g.audio.beast(id,pos,beast.state==='fallen');
      }
    });
    m.ev.on('beastBreak',({part}:{part:number})=>{
      g.effects.debris(pos.x,pos.y+2,pos.z,color,10);
      if(pos.distanceToSquared(m.player.pos)<65*65)
        g.effects.accent('star',pos.x,pos.y+2,pos.z,1.07,0xffe0a5);
      g.audio.smash(pos.x,pos.y+2,pos.z,false);
      g.ui.note(b.parts[part]+(beast.guard?' broken':' broken · Staggered'));
    });
    m.ev.on('beastImpact',()=>{
      g.audio.play('thud','sfx',1.3,.48,pos.x,pos.y,pos.z,18,150);
      g.effects.debris(pos.x,pos.y+.25,pos.z,id==='frostfang'?0xcdeaff:0x977150,9);
      if(pos.distanceToSquared(m.player.pos)<55*55)
        g.effects.accent('ring',pos.x,pos.y+.095,pos.z,2.2,id==='frostfang'?0xcdeaff:0xe5ba7d,0,1,0);
    });
    m.ev.on('matchEnd',()=>{
      if(this.report||g.storyField)return;
      const h=loadHunter(), won=m.winner===m.player.team;
      const reward=workshopHarvest(concludeHunt(h,id,won,m.time,beast.armor));
      this.report={...reward,valley:this.signals?.report,mountain:beast.mountain?.report,saved:saveHunter(reward.next,h)};
      if(!recordStitchHunt(this.report))g.ui.note('Hunt saved, but armour challenge progress could not be saved. Check storage.');
      const c=order.commission;
      if(won&&c&&c.id===id){
        const next=aidTown(c),good=specialty[c.town];
        if(next&&saveRealm(c.slot,next,c.realm)){
          const gained=kingdom(next).stock[good]-kingdom(c.realm).stock[good];
          const rewards=[
            next.stores>c.realm.stores?'+1 store':'',
            gained?'+'+gained+' '+good:'',
            c.realm.kingdom?.towns[c.town].shortage?'Shortage lifted':'',
          ].filter(Boolean);
          this.report.campaign=MAPS[regions[c.town]].name+' resupplied · '+(rewards.join(' · ')||'Stores full');
        }else this.report.campaign='Campaign reward unsaved. Check storage and the latest turn.';
      }
    });
  }
}
