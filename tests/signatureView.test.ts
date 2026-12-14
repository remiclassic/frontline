import { expect, test } from 'vitest';
import { type Mesh, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { CLASS_IDS } from '../src/config';
import { BEAST_IDS } from '../src/core/Hunts';
import { SignatureView } from '../src/render/SignatureView';
import type { Match } from '../src/sim/Match';
import { signatureFor } from '../src/sim/Signatures';
import { Soldier } from '../src/sim/Soldier';

const skills=[...CLASS_IDS.map(cls=>signatureFor(cls)), ...BEAST_IDS.map(id=>signatureFor('rifleman',id))];

function cast(skill:ReturnType<typeof signatureFor>,third:boolean) {
  const p=new Soldier(1,'You',0,'rifleman');
  p.state='alive'; p.isPlayer=true; p.showBody=third;
  const signature={id:skill.id,owner:p,spawn:p.spawnCount,start:0,pos:p.pos.clone(),yaw:0,
    targets:[],until:skill.duration,readyAt:skill.cooldown};
  return {player:p,time:.5,signature} as unknown as Match;
}

test('all signatures draw above the touch bar with the normal shoulder camera and in first person',()=>{
  const scene=new Scene(), view=new SignatureView(scene), cam=new PerspectiveCamera(78,844/390,.05,400);
  const ink=scene.children[0] as Mesh;
  const positions=ink.geometry.getAttribute('position'), colors=ink.geometry.getAttribute('color');
  for (const third of [true,false]) {
    if (third) cam.position.set(.65,2.15,3.1);
    else cam.position.set(0,1.62,0);
    cam.updateMatrixWorld();
    for (const skill of skills) {
      const m=cast(skill,third), v=new Vector3();
      view.update(m,cam,1,false,false);
      const count=ink.geometry.drawRange.count/6*4;
      expect(count).toBeLessThan(positions.count);
      let visible=0;
      for (let i=0;i<count;i++) {
        v.fromBufferAttribute(positions,i);
        if (!Number.isFinite(v.lengthSq())) throw Error(skill.id+' has invalid vertices');
        v.project(cam);
        // At 844 × 390 the centre of the touch ability bar starts around y=318.
        if (Math.abs(v.z)<1 && Math.abs(v.x)<1 && Math.abs(v.y)<1 && (v.y>-.60 || Math.abs(v.x)>.32)
            && colors.getW(i)>.08) visible++;
      }
      expect(visible,skill.id+(third?' shoulder':' first person')).toBeGreaterThan(4);
    }
  }
  view.dispose();
  expect(scene.children).toHaveLength(0);
});

test('reduced motion freezes the effect and replay, scope, expiry and respawn clear it',()=>{
  const scene=new Scene(), view=new SignatureView(scene), cam=new PerspectiveCamera(78,16/9,.05,400);
  const ink=scene.children[0] as Mesh, m=cast(signatureFor('medic'),true);
  view.update(m,cam,1,false,false);
  const full=ink.geometry.drawRange.count;
  view.update(m,cam,.35,true,false);
  expect(ink.geometry.drawRange.count).toBeLessThan(full);
  const positions=()=>Array.from(ink.geometry.getAttribute('position').array).slice(0,ink.geometry.drawRange.count*2);
  const before=positions();
  m.time=.8;
  view.update(m,cam,.35,true,false);
  expect(positions()).toEqual(before);
  expect(ink.visible).toBe(true);
  view.update(m,cam,1,false,true);
  expect(scene.children.every(layer=>!layer.visible)).toBe(true);
  cam.fov=30;
  view.update(m,cam,1,false,false);
  expect(scene.children.every(layer=>!layer.visible)).toBe(true);
  m.time=1.51;
  expect(SignatureView.inUse(m)).toBe(false);
  m.time=.5;
  expect(SignatureView.inUse(m)).toBe(true);
  m.player.spawnCount++;
  expect(SignatureView.inUse(m)).toBe(false);
  view.dispose();
});
