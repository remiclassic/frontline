import { Mesh, Raycaster, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { shieldArt } from '../src/render/MeleeArt';

it('keeps the crest facing forward and the grip centred in the left glove',()=>{
  for(const kind of ['buckler','kite'] as const){
    const shape=shieldArt(kind,0),mesh=new Mesh(shape);
    const depth=(x:number,y:number,side:number)=>{
      const ray=new Raycaster(new Vector3(x,y,side),new Vector3(0,0,-side));
      return ray.intersectObject(mesh)[0].point.z;
    };
    expect(depth(.003,.006,-1)).toBeLessThan(-.16);
    expect(depth(.003,.006,1)).toBeCloseTo(.03,2);
    for(const x of [-.076,.076]){
      // Clearance on either side of the grip for the curled fingers.
      expect(depth(x,.008,1)).toBeLessThan(-.095);
    }
    expect(shape.boundingBox!.min.y).toBeCloseTo(kind==='kite'?-.587:-.255);
    mesh.material.dispose();
  }
});

it('shares each shield mesh across rigs and keeps faction colours separate',()=>{
  for(const kind of ['buckler','kite'] as const){
    const blue=shieldArt(kind,0),red=shieldArt(kind,1);
    expect(shieldArt(kind,0)).toBe(blue);
    expect(red.attributes.position.array).toEqual(blue.attributes.position.array);
    expect(red.attributes.color.array).not.toEqual(blue.attributes.color.array);
    expect(blue.attributes.finish.count).toBe(blue.attributes.position.count);
  }
});
