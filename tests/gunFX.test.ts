import { expect,it } from 'vitest';
import { existsSync,readFileSync } from 'node:fs';
import { arsenal } from '../src/core/Arsenal';
import { gunProfile,shotSurface,surfaces } from '../src/world/GunSurfaces';
import { ColliderWorld,MAT_WOOD,MAT_SAND,MAT_METAL,MAT_STONE } from '../src/world/Colliders';

it('covers every ranged arsenal entry and every imported flash and casing family',()=>{
  const meshes=JSON.parse(readFileSync('public/gunfx/meshes.json','utf8'));
  const sheets=new Set(),cases=new Set();
  for(const item of arsenal){
    const p=gunProfile(item.id);
    if(item.family==='melee'){expect(p).toBeUndefined();continue;}
    expect(p).toBeDefined();
    const file='public/gunfx/muzzle_'+p!.atlas+'_0'+p!.variant+'_3x3.webp';
    expect(existsSync(file)).toBe(true);
    sheets.add(file);
    if(p!.shell){
      expect(meshes['GunShells_'+p!.shell].p.length).toBeGreaterThan(9);
      cases.add(p!.shell);
    }
  }
  expect(sheets.size).toBe(14);
  expect(cases.size).toBe(6);
  for(const id of ['emberwake','shatterbell','cannon'])expect(gunProfile(id)?.shell).toBe('');
});
it('uses hit type before stale collider metadata and keeps surface tags cosmetic',()=>{
  const col=new ColliderWorld().addCyl(0,0,1,0,1,MAT_WOOD);
  const hit=(type:string,mat=col.mat)=>shotSurface(type,mat,0,0,0,col);
  expect(hit('world')).toBe('plank');
  col.trunk=true;
  expect(hit('world')).toBe('naturalwood');
  expect(hit('world',MAT_METAL)).toBe('metal');
  expect(hit('world',MAT_STONE)).toBe('concrete');
  expect(hit('world',MAT_SAND)).toBe('sand');
  for(const tag of Object.keys(surfaces) as (keyof typeof surfaces)[]){
    col.surface=tag;
    expect(hit('world')).toBe(tag);
    expect(hit('water')).toBe('water');
    expect(hit('vehicle')).toBe('metal');
    expect(hit('soldier')).toBe('flesh');
    expect(hit('none')).toBeUndefined();
  }
  expect(col.mat).toBe(MAT_WOOD);
});
