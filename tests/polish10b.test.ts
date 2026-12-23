import {describe,expect,it} from 'vitest';
import * as T from 'three/webgpu';
import {ActorBatch} from '../src/render/ActorBatch';
import {sharedMat} from '../src/world/Geo';
import {scoreStep} from '../src/audio/WoodlandScore';
import {FieldDialogue} from '../src/core/FieldDialogue';
import type {Match} from '../src/sim/Match';

describe('Woodland production polish',()=>{
  it('moves repeated parts between render paths without duplicates and releases both buffers',()=>{
    const scene=new T.Scene(),root=new T.Group(),batch=new ActorBatch(scene,root);
    const geo=new T.BoxGeometry().toNonIndexed();
    const parts=Array.from({length:500},()=>new T.Mesh(geo,sharedMat));
    root.userData.inkActor=true;
    root.add(...parts);
    batch.adopt(root);
    batch.sync();
    expect(batch.groups.size).toBe(0);
    batch.instanceCrowds=true;
    parts[0].position.x=14;
    batch.sync();
    const mesh=batch.groups.get(geo)!.mesh!,mat=new T.Matrix4();
    mesh.getMatrixAt(0,mat);
    expect(mat.elements[12]).toBe(14);
    expect(mesh.count).toBe(500);
    expect(batch.pools[0].mesh.getVisibleAt(0)).toBe(false);
    batch.tint(parts[0],0x337788);
    for(const p of parts.slice(6))p.visible=false;
    batch.sync();
    expect(mesh.visible).toBe(false);
    expect(batch.shown).toBe(6);
    expect(batch.pools[0].mesh.getVisibleAt(0)).toBe(true);
    parts[6].visible=true;
    batch.sync();
    expect(mesh.count).toBe(6);
    expect(batch.shown).toBe(7);
    batch.dispose();
    geo.dispose();
    expect(scene.children).toHaveLength(0);
  });

  it('rests between patrol phrases and ends the two result cues',()=>{
    expect(scoreStep('active',0).some(n=>n.voice==='drum')).toBe(true);
    expect(scoreStep('menu',0)).not.toEqual(scoreStep('atlas',0));
    expect(scoreStep('field',48)).toEqual([]);
    expect(scoreStep('field',96)).toEqual(scoreStep('field',0));
    for(const cue of ['win','loss','quiet'] as const)expect(scoreStep(cue,48)).toEqual([]);
  });

  it('reserves the radio for orders, remembers a returning friend and ignores distant speakers',()=>{
    const events=new Map(),spoken:string[]=[];
    const ev={on:(name:string,fn:Function)=>events.set(name,fn),
      emit:(name:string,data:{text:string})=>{spoken.push(data.text);events.get(name)(data)}};
    const player={state:'alive',suppress:0},friend={...player,id:0,companion:{history:['valley']},dist2:()=>1};
    const m={time:4,player,squad:[player,friend],battle:{},ev};
    const d=new FieldDialogue(m as unknown as Match);
    events.get('radio')({});
    d.update(false);
    expect(spoken).toHaveLength(0);
    m.time=11;d.update(false);
    expect(spoken[0]).toMatch(/tea/);
    events.get('enterVehicle')({s:player});
    expect(spoken).toHaveLength(1);
    friend.dist2=()=>5000;
    m.time=80;d.update(true);
    expect(spoken).toHaveLength(1);
  });
});
