import {expect,it,onTestFinished} from 'vitest';
import {Matrix4,Object3D,Vector3} from 'three/webgpu';
import {Soldier} from '../src/sim/Soldier';
import {CharacterRig} from '../src/render/creatures/CharacterRig';
import {STOW_END,DRAW_START} from '../src/render/ActionLayers';
import {carryPose} from '../src/render/CarriedWeapons';

for(const pitch of [-.2394,0,.2394]){
  it('keeps the prone Engineer SMR dock and grip aligned at pitch '+pitch,()=>{
    const s=new Soldier(1,'fixture',0,'engineer');
    s.kit='technician';s.equip();s.state='alive';s.prone=true;s.pitch=pitch;
    const rig=new CharacterRig(s,null);
    onTestFinished(()=>rig.disposeCape());
    const {layers}=rig.interaction;
    const {item}=rig.joints;
    let t=0;
    function frame(dt:number){
      t+=dt;
      rig.update(s,{t,dt:Math.min(dt,1/60),move:0,prone:1,crouch:0,lie:0,kick:0,reviving:false,ground:()=>0});
      rig.fieldLoadout(s,true);rig.root.updateMatrixWorld(true);
    }
    for(let i=0;i<40;i++)frame(1/60);
    expect(s.slots[0].def.id).toBe('smr');
    for(const slot of [1,0]){
      layers.switchItem(t);
      s.cur=slot;
      const phase=slot?STOW_END-.0001:DRAW_START+.0001;
      frame(phase*.32*s.handling.swap);
      expect(layers.heldSlot).toBe(0);
      expect(item.visible).toBe(true);
      const {character,depth}=rig.interaction.mounts!;
      const target=new Object3D();
      const joint=carryPose(0,'smr',item.geometry,character,depth,target);
      target.updateMatrix();
      const world=new Matrix4().multiplyMatrices(rig.joints[joint].matrixWorld,target.matrix);
      expect(Math.max(...world.elements.map((x,i)=>Math.abs(x-item.matrixWorld.elements[i])))).toBeLessThan(.0001);
      const hand=new Vector3(...rig.interaction.sockets[1]!.at).applyMatrix4(item.matrix);
      expect(hand.distanceTo(rig.joints.hands[1])).toBeLessThan(.035);
      frame(.5);
    }
  });
}
