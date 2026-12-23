import * as T from 'three/webgpu';
import {clipSeconds,type MotionClip} from '../render/creatures/LibraryPose';
import type {CharacterId} from '../sim/CreatureMovement';
import {FIGURE} from '../render/creatures/Figure';
import type {Move} from './Road';
import {takes} from './takes';

export type Variant='M'|'F';
const cache=new Map<string,{id:string;data:Float32Array}>();
export function take(key:Move,variant:Variant){
  const id=`${variant}_${key}` as keyof typeof takes;
  if(!Object.hasOwn(takes,id))return;
  let track=cache.get(id);
  if(!track){
    const bytes=Uint8Array.from(atob(takes[id]),v=>v.charCodeAt(0));
    track={id,data:Float32Array.from(new Int16Array(bytes.buffer),n=>n/16000)};
    cache.set(id,track);
  }
  return track;
}
export function seconds(key:Move,v:Variant='M'){
  const track=take(key,v);
  return track?(track.data.length/45-1)/30:clipSeconds(key as MotionClip);
}
export const lengthOf=(key:Move)=>Math.min(1.65,Math.max(.55,seconds(key)));
const box=new T.BoxGeometry();
const mats=new Map<number,T.MeshStandardMaterial>();
export function block(parent:T.Object3D,color:number,x:number,y:number,z:number,w:number,h:number,d:number){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.83}));
  const obj=new T.Mesh(box,mats.get(color)!);
  obj.position.set(x,y,z);obj.scale.set(w,h,d);parent.add(obj);
  return obj;
}
export class HandProps {
  props=new Map<string,T.Group>();
  private basis=new T.Quaternion();
  private angle=new T.Euler();
  constructor(character:CharacterId,arms:T.Object3D[]){
    const mount=(name:string,side=1)=>{
      const group=new T.Group();group.visible=false;
      group.position.y=-FIGURE[character].fore-.04;
      arms[side].add(group);this.props.set(name,group);return group;
    };
    const gold=0xe1ae5c,iron=0x455166,wood=0x8c4c30;
    for(const [tag,side] of [['sword',1],['left',0]] as const){
      const g=mount(tag,side);
      block(g,wood,0,0,0,.043,.18,.043);
      block(g,gold,0,.085,0,.24,.04,.05);
      block(g,0xcbdae1,0,.43,0,.065,.68,.025);
      g.rotation.x=-1.44;
    }
    const shield=mount('shield',0);
    block(shield,iron,-.055,0,0,.072,.68,.49);
    block(shield,gold,-.1,0,0,.035,.58,.06);
    block(shield,gold,-.1,0,0,.035,.06,.41);
    for(const name of ['torch','lamp','axe','staff']){
      const g=mount(name);
      block(g,wood,0,0,0,.042,name==='staff'?1.55:.57,.042);
      if(name==='axe')block(g,iron,.06,.21,0,.22,.15,.055);
      if(name==='torch'||name==='lamp'){
        block(g,gold,0,.23,0,.13,.2,.13).material=new T.MeshStandardMaterial({emissive:0xffd886});
        for(const y of [.12,.35])block(g,iron,0,y,0,.16,.04,.16);
        const light=new T.PointLight(0xffad53,1.4,2.5);light.position.y=.22;g.add(light);
      }
      g.rotation.x=-1.24;
    }
    block(mount('food'),0xe48436,0,0,0,.13,.11,.12);
    block(mount('phone'),iron,0,0,0,.08,.19,.055);
    const spark=mount('spell');
    spark.add(new T.Mesh(new T.IcosahedronGeometry(.105),new T.MeshBasicMaterial({color:0x8bffff})));
    spark.add(new T.PointLight(0x4bfaff,2,3));
  }
  hide(){for(const prop of this.props.values())prop.visible=false;}
  show(key:Move,p:number){
    this.hide();
    const equip=(name:string)=>{
      const prop=this.props.get(name)!;
      prop.visible=true;
      // The paw supplies the contact point. Compensate for the forearm
      // bind axes so that a guard faces forward and a light stays upright.
      const place=(pitch:number,yaw=0,roll=0)=>{
        prop.parent!.getWorldQuaternion(this.basis).invert();
        prop.quaternion.setFromEuler(this.angle.set(pitch,yaw,roll,'YXZ')).premultiply(this.basis);
      };
      if(name==='shield')place(.08,-1.26,.08);
      if(name==='lamp'||name==='torch')place(-.15);
      if(name==='staff')place(key.includes('Attack')?-1.4*Math.sin(p*Math.PI):-.32,0,-.22);
      if(name==='axe')place(-.15-1.44*Math.sin(p*Math.PI)**2);
      if(name==='sword'||name==='left'){
        const sweep=key.includes('Attack')||key.includes('Dash')?Math.sin(p*Math.PI):0;
        place(-.45-1.2*sweep,(name==='left'?-1:1)*(.19+(p-.5)*sweep*2.4),key==='Sword_Block'?1.32:.16);
      }
    };
    if(key.includes('Shield'))equip('shield');
    else if(key.includes('Polearm'))equip('staff');
    else if(key.endsWith('_L')&&key.startsWith('Attack'))equip('left');
    else if(key.includes('Sword')||key.includes('1H')||key.includes('2H'))equip('sword');
    else if(key.includes('Spell'))equip('spell');
    else if(key.includes('Torch'))equip('torch');
    else if(key.includes('Lantern'))equip('lamp');
    else if(key==='Consume')equip('food');
    else if(key.includes('Phone'))equip('phone');
    else if(key.includes('Chopping'))equip('axe');
    if(key==='Spell_Simple_Shoot')this.props.get('spell')!.position.z=-2*p*p;
    else this.props.get('spell')!.position.z=0;
  }
}
