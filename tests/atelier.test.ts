import { describe, expect, it } from 'vitest';
import * as T from 'three/webgpu';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { FIGURE } from '../src/render/creatures/Figure';
import { characterKit, characterLabel } from '../src/render/creatures/Species';
import { characterViewArm } from '../src/render/creatures/FirstPerson';
import type { CharacterId } from '../src/render/creatures/Fox';
import { Soldier } from '../src/sim/Soldier';
import { ActorBatch } from '../src/render/ActorBatch';
import { sharedMat } from '../src/world/Geo';

const cast = Object.keys(FIGURE) as CharacterId[];
const frame = () => ({dt:1/60,t:8,lie:0,prone:0,crouch:0,move:0,kick:0,reviving:false,ground:()=>0});

class ReviewRig extends CharacterRig {
  get pelvis(){return this.hips.position.y;}
  get shoulders(){return this.armU[1].position.x-this.armU[0].position.x;}
  get held(){return this.gun.visible;}
  get reaches(){return this.hand.map(p=>p.toArray());}
  sole(i:number) {
    const leg=this.boot[i], p=leg.geometry.getAttribute('position'), v=new T.Vector3();
    let bottom=Infinity;
    for(let j=0;j<p.count;j++) bottom=Math.min(bottom,v.fromBufferAttribute(p,j).applyMatrix4(leg.matrixWorld).y);
    return bottom;
  }
}

function build(id: CharacterId) {
  const s=new Soldier(1,id,0,characterLabel(id).cls);
  s.state='alive';
  s.lastShotT=s.lastHurtT=-99;
  return { s, rig:new ReviewRig(s,null,'nwc',false,id) };
}

describe('woodland character production',()=>{
  it('retains eight independent shoulder spans, pelvis heights and review gestures',()=>{
    const lengths=new Set(), widths=new Set(), gestures=new Set();
    for(const id of cast) {
      const {s,rig}=build(id);
      const input=frame();
      rig.update(s,input);
      lengths.add(rig.pelvis); widths.add(rig.shoulders);
      rig.showcase(input.t,'class');
      gestures.add(JSON.stringify(rig.reaches));
      expect(rig.held).toBe(false);
      rig.update(s,input);
      expect(rig.held).toBe(true);
      expect(s.pos.toArray()).toEqual([0,0,0]);
    }
    expect([lengths.size,widths.size,gestures.size]).toEqual([8,8,8]);
  });

  for (const id of cast) it(id+' retains valid rest, treatment and seating transforms at both rig levels',()=>{
    const {s,rig}=build(id);
    const f=frame();
    for(const lod of [0,1] as const) {
      rig.setLod(lod);
      rig.update(s,f); rig.showcase(f.t,'neutral');
      rig.root.updateMatrixWorld(true);
      for(const i of [0,1]) expect(Math.abs(rig.sole(i))).toBeLessThan(.055);
      for(const state of ['care','seat','step']) {
        s.vehicle=state==='seat'?{variant:'sidecar'} as NonNullable<Soldier['vehicle']>:null;
        s.seat=0;
        for(let i=0;i<60;i++) {
          f.t+=f.dt; s.walkPhase+=.07;
          rig.update(s,{...f,move:state==='step'?1:0,reviving:state==='care'});
        }
        rig.root.updateMatrixWorld(true);
        rig.root.traverse(o=>expect(o.matrixWorld.elements.every(Number.isFinite)).toBe(true));
        if(state==='seat')expect(rig.held).toBe(false);
      }
    }
    const k=characterKit(id,0);
    for (const g of [k.torso,k.head,k.foreArm,k.shin,k.boot,...k.tail,characterViewArm(id,1),characterViewArm(id,-1)]) {
      const surface=g.attributes.finish;
      expect(surface.count).toBe(g.attributes.position.count);
      expect(surface.itemSize).toBe(2);
      expect(surface.array.every(Number.isFinite)).toBe(true);
    }
  });

  it('retains the surface channel through a batch swap with a plain prop',()=>{
    const root=new T.Group(), batch=new ActorBatch(new T.Scene(),root);
    const plain=new T.Mesh(new T.BoxGeometry().toNonIndexed().deleteAttribute('uv'),sharedMat);
    plain.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(plain.geometry.attributes.position.count*3),3));
    const {s,rig}=build('stag');
    root.add(plain,rig.root);
    batch.adopt(root);
    for(const lod of [0,1,0] as const){
      rig.setLod(lod); rig.update(s,frame()); batch.sync();
      expect(batch.pools[0].mesh.geometry.hasAttribute('finish')).toBe(true);
      expect(batch.shown).toBeGreaterThan(12);
    }
    batch.dispose(); plain.geometry.dispose();
  });
});
