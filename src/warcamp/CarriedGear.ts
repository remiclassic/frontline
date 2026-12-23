import {Mesh} from 'three/webgpu';
import {arsenalIds} from '../core/BlackArsenal';
import type {CharacterRig} from '../render/creatures/CharacterRig';
import {brassKey} from '../render/Keepsakes';
import {release,sharedMat} from '../world/Geo';
import {BlackGear} from './BlackGear';
import {RelicGear} from './RelicArt';
import {ArsenalRaven} from './ArsenalRaven';
import {MoonMoth} from './MoonMoth';
import {QuartermasterMouse} from './CampCompanions';

export type GearSockets=Pick<CharacterRig,'beltSocket'|'leftShoulder'|'rightShoulder'|'headSocket'|'gearSpecies'|'outerCloak'>;
const salvage=['kettle','anchor','fang','casing'] as const;

/** Visuals only. Attached to the posed skeleton so hiding a rig also hides its finds. */
export class CarriedGear{
  private black:BlackGear;
  private relic:RelicGear;
  private mouse?:QuartermasterMouse;
  private raven?:ArsenalRaven;
  private moth?:MoonMoth;
  private key?:Mesh;
  private time=0;
  private current:readonly string[]=[];
  constructor(private actor:GearSockets){
    this.black=new BlackGear({actor});
    this.relic=new RelicGear({actor});
  }
  set(ids:readonly string[]=[]){
    if(!Array.isArray(ids))ids=[];
    if(ids.length===this.current.length&&ids.every((id,i)=>this.current[i]===id))return;
    this.current=[...ids];
    this.black.set(arsenalIds.filter(id=>ids.includes(id)));
    this.relic.set(salvage.filter(id=>ids.includes(id)));
    if(ids.includes('key')){
      if(!this.key){
        this.key=new Mesh(brassKey(),sharedMat);
        this.key.name='Quartermaster’s key';
        this.key.position.set(.215,.049,.175);
        this.key.scale.setScalar(1.48);
        this.actor.beltSocket.add(this.key);
      }
    }else if(this.key){
      this.key.removeFromParent();
      release(this.key);
      this.key.geometry.dispose();
      this.key=undefined;
    }
    // Secure the mouse to the field harness. No independent pathfinding,
    // collision or extra player position needs to be sent over the network.
    if(ids.includes('mouse')){
      if(!this.mouse){
        this.mouse=new QuartermasterMouse();
        const root=this.mouse.root;
        root.position.set(-.215,.032,-.17);
        root.rotation.y=-2.55;
        root.scale.setScalar(.006);
        this.actor.beltSocket.add(root);
      }
    }else{this.mouse?.dispose();this.mouse=undefined;}
    if(ids.includes('raven'))this.raven??=new ArsenalRaven();
    else{this.raven?.dispose();this.raven=undefined;}
    if(ids.includes('moth')&&!this.raven)this.moth??=new MoonMoth();
    else{this.moth?.dispose();this.moth=undefined;}
    this.update(0);
  }
  update(dt:number,reduced=false){
    if(!this.current.length)return;
    this.time+=dt;
    this.black.tick(dt,reduced);
    this.relic.tick(dt,reduced);
    if(this.key)this.key.rotation.set(-.18,.62,reduced?0:.1*Math.sin(this.time*4));
    if(!reduced)this.mouse?.animate(dt,0);
    const shoulder=this.actor.leftShoulder;
    const root=(this.raven??this.moth)?.root;
    if(!root||!shoulder.parent)return;
    if(root.parent!==shoulder.parent)shoulder.parent.add(root);
    root.position.copy(shoulder.position);
    if(this.raven){
      root.position.x-=.107;
      root.position.y+=.12;
      root.position.z+=.04;
      root.rotation.set(0,.55,0,'YXZ');
      this.raven.tick(dt,false,reduced);
    }else if(this.moth){
      root.scale.setScalar(1.24);
      root.position.x-=.067;
      root.position.y+=.117;
      root.position.z+=.056;
      root.rotation.set(.49,.38,.24);
      this.moth.tick(dt,false,reduced);
    }
  }
  dispose(){this.set([]);}
}
