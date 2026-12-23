import { progressStore } from './CaptainStorage';
import type { Look } from './Career';
import type { ArtisanOutfit } from './ArtisanLook';
import type { Match } from '../sim/Match';
import type { NightDifficulty } from '../sim/ZombieSurvival';
import { CrownPowers } from '../sim/CrownPowers';

export const hollowKey='frontline.hollow.v1';
export const nightTrials=[
  {wave:1, kind:'lantern', goal:'Light the last lantern', power:'Soul Siphon', effect:'Your kills restore 5 HP.'},
  {wave:3, kind:'thief', goal:'Slay the Bell Thief', power:'Death Knell', effect:'Fallen Howlers and Brutes stun the pack around them.'},
  {wave:4, kind:'bell', goal:'Hold the bell for 6 s', power:'Second Heart', effect:'Survive one fatal hit per run with 50 HP.'},
] as const;

export type UndeadSkin='dawnwoken'|'graveking';

/** A single layer over the player's resolved outfit. The underlying wardrobe
 * and the equipment shared with the rest of the squad stay intact. */
export function undeadLook(look:Look,style:UndeadSkin):ArtisanOutfit {
  return {...look,helmet:style,uniform:style,shoulders:style,gloves:style,
    boots:style,cape:style,scarf:style,leggings:style,pack:'standard'};
}

export function dawnwokenLook(look:Look){return undeadLook(look,'dawnwoken');}

// Existing records have just the equipped flag. Nightmare ownership always
// comes from the escape history, including victories before this skin shipped.
type RecordData={powers:number; escapes:NightDifficulty[]; equipped:boolean; legendary?:boolean};
type Store=Pick<Storage,'getItem'|'setItem'>;
export function validHollow(value:unknown):value is RecordData {
  const v=value as RecordData;
  return !!v && Number.isInteger(v.powers) && v.powers>=0 && v.powers<=nightTrials.length &&
    Array.isArray(v.escapes) && v.escapes.length<=3 && new Set(v.escapes).size===v.escapes.length &&
    v.escapes.every(d=>d==='story'||d==='normal'||d==='nightmare') &&
    (!v.escapes.length || v.powers===nightTrials.length) &&
    typeof v.equipped==='boolean' && (!v.equipped || v.escapes.length>0) &&
    (v.legendary===undefined || v.legendary===false ||
      (v.legendary===true && v.equipped && v.escapes.includes('nightmare')));
}

/** Save each trial immediately, including runs abandoned before the results
 * screen. Only a successful extraction can add a difficulty to the record. */
export class HollowNight {
  private data:RecordData={powers:0,escapes:[],equipped:false};
  saved=true;
  get powers(){return this.data.powers;}
  get unlocked(){return this.data.escapes.length>0;}
  get equipped(){return this.data.equipped;}
  get skin():UndeadSkin|null{return !this.equipped?null:this.data.legendary?'graveking':'dawnwoken';}
  owns(skin:UndeadSkin){return skin==='dawnwoken'?this.unlocked:skin==='graveking'&&this.escaped('nightmare');}
  escaped(level:NightDifficulty){return this.data.escapes.includes(level);}

  constructor(private store?:Store) {
    try {
      const raw=(store??progressStore()).getItem(hollowKey);
      if(raw===null)return;
      const value=JSON.parse(raw);
      if(validHollow(value))this.data=value;
      else this.saved=false;
    } catch { this.saved=false; }
  }

  private save(changingOutfit=false) {
    try {
      const store=this.store??progressStore();
      // A second tab finishing an earlier trial must not erase a victory.
      const previous=store.getItem(hollowKey);
      if(previous){
        const other=JSON.parse(previous);
        if(validHollow(other)){
          this.data.powers=Math.max(this.powers,other.powers);
          for(const level of other.escapes)if(!this.escaped(level))this.data.escapes.push(level);
          if(!changingOutfit && this.saved){
            this.data.equipped=other.equipped;
            this.data.legendary=other.legendary;
          }
        }
      }
      const raw=JSON.stringify(this.data);
      store.setItem(hollowKey,raw);
      this.saved=store.getItem(hollowKey)===raw;
    } catch { this.saved=false; }
  }

  toggle(skin:UndeadSkin='dawnwoken') {
    if(!this.owns(skin))return false;
    this.data.equipped=this.skin!==skin;
    this.data.legendary=this.equipped && skin==='graveking';
    this.save(true);
    return true;
  }

  bind(m:Match,borrow=true) {
    const n=m.zombies;
    if(!n)return;
    if(borrow && this.owns('graveking'))n.crown=new CrownPowers(m);
    n.powers=n.startPowers=this.powers;
    m.ev.on('nightTrial',()=>{
      if(n.completed>this.powers || !this.saved){
        this.data.powers=Math.max(this.powers,n.completed);
        this.save();
      }
    });
    m.ev.on('matchEnd',()=>{
      if(!m.over || m.winner!==m.player.team || n.phase!=='escape' || n.progress<1 ||
        (n.difficulty==='nightmare' && !n.bossDefeated) ||
        n.cleared!==n.waves || n.completed!==nightTrials.length || m.player.state!=='alive')return;
      if(!this.escaped(n.difficulty)){
        n.skinEarned=!this.unlocked;
        n.legendaryEarned=n.difficulty==='nightmare';
        this.data.escapes.push(n.difficulty);
      }
      this.save();
    });
  }
}
