import {expect,it,vi,onTestFinished} from 'vitest';
import {CharacterRig} from '../src/render/creatures/CharacterRig';
import {FieldCape} from '../src/render/creatures/FieldCape';
import {Soldier} from '../src/sim/Soldier';

it('keeps the sling constraint through an Engineer SMR handoff and clears it on kit change',()=>{
  const spy=vi.spyOn(FieldCape.prototype,'underSling');
  onTestFinished(()=>spy.mockRestore());
  for(const [cls,character] of [['engineer','otter'],['engineer','fox'],['leader','otter']] as const){
    const s=new Soldier(1,'fixture',0,cls);
    s.state='alive';
    const kit=new Soldier(2,'fixture',0,'engineer');
    kit.kit='technician';kit.equip();
    expect(kit.slots[0].def.id).toBe('smr');
    s.slots[0]=kit.slots[0];
    const rig=new CharacterRig(s,null,undefined,false,character);
    onTestFinished(()=>rig.disposeCape());
    for(const slot of [0,1,0]){
      spy.mockClear();
      s.cur=slot;
      rig.update(s,{t:1,dt:1/60,ground:()=>0,move:0,prone:0,crouch:0,lie:0,kick:0,reviving:false});
      expect(spy.mock.calls.length>0).toBe(cls==='engineer'&&character==='otter');
    }
    s.equip();spy.mockClear();
    rig.update(s,{t:2,dt:1/60,ground:()=>0,move:0,prone:0,crouch:0,lie:0,kick:0,reviving:false});
    expect(spy).not.toHaveBeenCalled();
  }
});
