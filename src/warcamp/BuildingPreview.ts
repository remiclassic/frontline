import type { Game } from '../Game';
import { buildingBenefit, worksOf } from '../core/Economy';
import { works, type Project } from '../core/Hearth';
import { BEAST_IDS, loadHunter } from '../core/Hunts';
import { recipes } from '../core/Recipes';
import { warIcon } from '../ui/WarTableIcons';
import { guildSite } from './GuildWorks';
import type { Homecoming } from './Homecoming';
import { CROWN_GATE, site } from './Places';
import type { WorksView } from './WorksView';
import './buildingPreview.css';

// Street-facing coordinates. Keep the same lens at all three levels so the
// size change is visible. Company projects occupy the lower shop fronts.
const views:Record<string,[side:number,distance:number,depth:number,width:number,height:number,companyHeight?:number]>={
  armory:     [-4,14,2,13,12],
  barracks:   [3,14,2,13,13,9],
  workshop:   [1.12,8,2,11,12,8.5],
  hall:       [4,17,2,14,15],
  market:     [-2,10,3,11,9,7],
  tailor:     [2,10,3,11,9],
  infirmary:  [1,9,3,10,9],
  training:   [3,12,1,12,9],
  gate:       [-2,21,0,22,18.5],
  fire:       [-3,10,0,11,6],
};
const levels=['Base','Level 1','Level 2'];

/** Swap just the selected upgrade in the live scenery. All other buildings,
 * the displayed coach and the collection in the lodge stay in place. */
export class BuildingPreview {
  private company=false;
  private showRoof=false;
  private id='';
  private name='';
  private current=0;
  private level=0;
  private draw?:(level:number)=>void;
  private restoreCamera?:()=>void;
  constructor(private g:Game,private guild:WorksView,private home:Homecoming){}

  begin(id:string,company:boolean){
    this.close();
    const hunter=loadHunter();
    if(company){
      const d=this.g.camp?.hearth.data;
      if(!d||!Object.hasOwn(works,id))return false;
      const key=id as Project;
      this.name=works[key].name;
      this.current=d.levels[key];
      this.showRoof=Object.entries(hunter.works?.buildings??{}).some(([id,tier])=>tier>0&&guildSite(id)===key);
      const specimens=BEAST_IDS.filter(beast=>hunter.records[beast].wins>0);
      this.draw=level=>this.home.sync({...d,levels:{...d.levels,[key]:level}},specimens,hunter.frontier?.trophy);
    }else{
      const recipe=recipes.find(r=>r.kind==='build'&&r.id===id);
      if(!recipe)return false;
      const {buildings,vehicle}=worksOf(hunter);
      this.name=recipe.name;
      this.current=buildings[id];
      this.draw=level=>this.guild.refresh({buildings:{...buildings,[id]:level},vehicle});
    }
    this.company=company;
    this.id=id;
    this.choose(this.current||1);
    return true;
  }
  choose(level:number){
    if(!this.draw||!Number.isInteger(level)||!levels[level])return;
    this.level=level;
    this.draw(level);
  }
  panel(){
    const benefit=!this.level?'No upgrade bonus':this.company?
      works[this.id as Project].gains[this.level-1]:buildingBenefit(this.id,this.level);
    return `<div class="bp-strip">
      <div class="bp-name">${warIcon(this.company?'company':'siege','wc-gold')}
        <div><span>${this.company?'Company':'Guild'} · ${this.current?'Current level '+this.current:'No upgrades yet'}</span><h2 id="wc-title">${this.name}</h2></div>
      </div>
      <div class="bp-benefit" role="status"><span>Preview · ${levels[this.level]}</span><p>${benefit}</p></div>
      <div class="bp-levels" role="group" aria-label="Preview upgrade levels">${levels.map((name,i)=>
        `<button data-camp="showtier:${i}" aria-pressed="${this.level===i}">${name}</button>`).join('')}</div>
      <button class="bp-back" data-camp="back">${warIcon('back','wc-gold')}Back</button>
    </div>`;
  }
  frame(){
    if(!this.draw)return;
    const cam=this.g.gr.camera;
    if(!this.restoreCamera){
      const pos=cam.position.clone(),rotation=cam.quaternion.clone(),fov=cam.fov,view=cam.view&&{...cam.view};
      this.restoreCamera=()=>{
        cam.position.copy(pos);
        cam.quaternion.copy(rotation);
        cam.fov=fov;
        cam.view=view;
        cam.updateProjectionMatrix();
      };
    }
    const key=this.company?this.id:guildSite(this.id);
    // The interaction marks for the gate and hearth are off their centres.
    const {x,z,yaw}=key==='gate'?CROWN_GATE:
      key==='fire'?{x:site(key).x,z:0,yaw:Math.PI/2}:site(key);
    const [side,distance,depth,width,height,front]=views[key],h=this.company&&!this.showRoof&&front?front:height;
    const y=this.g.terrain.heightAt(x,z),c=Math.cos(yaw),s=Math.sin(yaw);
    cam.position.set(x+c*side+s*distance,y+h*.62,z-s*side+c*distance);
    cam.lookAt(x-s*depth,y+h*.45,z-c*depth);
    const W=innerWidth,H=innerHeight,clear=document.getElementById('wc-panel')!.getBoundingClientRect().top;
    const span=Math.max(h*H/Math.max(1,clear),width*H/W)*1.15;
    cam.fov=Math.atan(span/(2*distance))*360/Math.PI;
    cam.setViewOffset(W,H,0,(H-clear)*.5,W,H);
  }
  close(){
    this.draw?.(this.current);
    this.draw=undefined;
    this.restoreCamera?.();
    this.restoreCamera=undefined;
  }
}
