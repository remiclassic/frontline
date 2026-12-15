import { describe, expect, it } from 'vitest';
import { Color, PerspectiveCamera, type BufferGeometry } from 'three/webgpu';
import { DEFAULT_LOOK } from '../src/core/Career';
import { artisanCosmetic } from '../src/core/ArtisanLook';
import { emptyFit, stitchId, stitchLook, stitches, tryStitch, type Stitch } from '../src/core/Stitches';
import { characterKit, characterMid, CLASS_CHARACTER } from '../src/render/creatures/Species';
import { ViewModel } from '../src/render/ViewModel';

const fitting=(s:Stitch)=>stitchLook(DEFAULT_LOOK,tryStitch(s,emptyFit()),[]);
const sets=stitches.filter(s=>s.slot===undefined);
const species=Object.values(CLASS_CHARACTER);
function valid(g:BufferGeometry){
  const count=g.attributes.position.count;
  return count>0&&count%3===0&&!!g.boundingSphere&&Number.isFinite(g.boundingSphere.radius)&&
    ['position','normal','color','finish'].every(k=>g.attributes[k].count===count&&g.attributes[k].array.every(Number.isFinite));
}
function dyed(g:BufferGeometry,color:number){
  const target=new Color(color),c=g.attributes.color;
  for(let i=0;i<c.count;i++)if(Math.abs(c.getX(i)-target.r)+Math.abs(c.getY(i)-target.g)+Math.abs(c.getZ(i)-target.b)<1e-5)return true;
  return false;
}

describe('The Forty Stitches on the woodland rigs',()=>{
  for(const lod of [0,1] as const){
    it('builds and caches every complete outfit at detail '+lod,()=>{
      const shapes:BufferGeometry[][]=[];
      for(const design of sets){
        const look=fitting(design);
        const kit=characterKit('fox',lod,'nwc',false,look);
        const meshes=[kit.head,kit.torso,kit.foreArm,kit.thigh,kit.shin,kit.boot,...kit.cape];
        expect(meshes.every(valid),design.id).toBe(true);
        expect(dyed(kit.foreArm,design.colors[2]),design.id).toBe(true);
        expect(dyed(kit.cape[0],design.colors[1]),design.id).toBe(true);
        const again=characterKit('fox',lod,'nwc',false,look);
        expect(again.head).toBe(kit.head);
        expect(again.torso).toBe(kit.torso);
        expect(again.cape[0]).toBe(kit.cape[0]);
        for(const previous of shapes){
          const different=meshes.some((m,i)=>{
            const a=m.attributes.position.array,b=previous[i].attributes.position.array;
            return a.length!==b.length||a.some((v,j)=>v!==b[j]);
          });
          expect(different,design.id).toBe(true);
        }
        shapes.push(meshes);
      }
      expect(shapes).toHaveLength(40);
    },30000);

    it('combines stand-alone rewards on every species at detail '+lod,()=>{
      for(const id of species){
        for(const start of [1,5,9]){
          const group=stitches.filter(s=>s.slot!==undefined&&Number(s.id.slice(1))>=start&&Number(s.id.slice(1))<start+4);
          expect(group).toHaveLength(4);
          const fit=group.reduce((fit,s)=>tryStitch(s,fit),emptyFit());
          const look=stitchLook(DEFAULT_LOOK,fit,[]);
          const kit=characterKit(id,lod,'nwc',false,look);
          expect([kit.head,kit.torso,kit.foreArm,kit.thigh,kit.shin,kit.boot,...kit.cape].every(valid),id).toBe(true);
          expect(artisanCosmetic('gloves',look.gloves)?.name).toBe(group[2].name);
          expect(artisanCosmetic('scarf',look.helmet)).toBeUndefined();
          expect(look.badge).toBe(DEFAULT_LOOK.badge);
          expect(look.pack).toBe(DEFAULT_LOOK.pack);
        }
      }
    },30000);
  }

  it('keeps the far silhouette and palette in four rigid parts within the species budget',()=>{
    for(const id of species){
      const bare=characterMid(id);
      for(const s of stitches){
        const {torso,leg,arms}=characterMid(id,'nwc',fitting(s));
        const g=[torso,leg,leg,arms];
        expect(g.every(valid),id+' '+s.id).toBe(true);
        expect(g.reduce((n,m)=>n+m.attributes.position.count/3,0)).toBeLessThanOrEqual(id==='stag'?360:300);
        if(s.slot===undefined||s.slot===0||s.slot===3)expect(dyed(torso,s.colors[0])).toBe(true);
        if(s.slot===undefined||s.slot===1)expect(dyed(arms,s.colors[2])).toBe(true);
        if(s.slot===undefined||s.slot===2)expect(dyed(leg,s.colors[0])).toBe(true);
        else expect(leg).toBe(bare.leg);
        if(s.slot===1)expect(torso).toBe(bare.torso);
        if(s.slot===0||s.slot===3)expect(arms).toBe(bare.arms);
      }
      const fit=stitchLook(DEFAULT_LOOK,['40','S06','S11','S08'],['40']);
      const mix=characterMid(id,'nwc',fit);
      expect(dyed(mix.torso,sets[39].colors[0])).toBe(true);
      expect(dyed(mix.torso,stitches.find(s=>s.id==='S08')!.colors[0])).toBe(true);
      expect(dyed(mix.arms,stitches.find(s=>s.id==='S06')!.colors[2])).toBe(true);
      expect(dyed(mix.leg,stitches.find(s=>s.id==='S11')!.colors[0])).toBe(true);
      const complete=characterMid(id,'nwc',{...fit,helmet:stitchId('40')});
      expect(mix.torso).toBe(complete.torso);
      expect(characterMid(id,'nwc',DEFAULT_LOOK).torso).toBe(bare.torso);
    }
  },30000);

  it('uses the actual set IDs for the forty loops and closes the final knot',()=>{
    const cloth=(ids:string[])=>{
      const look=stitchLook(DEFAULT_LOOK,[null,null,null,'40'],[...ids,'40']);
      return characterKit('owl',0,'nwc',false,look).cape[0];
    };
    const ids=sets.slice(0,39).map(s=>s.id);
    const first=cloth(ids.slice(0,30)),second=cloth(ids.slice(1,31));
    expect(first.attributes.position.count).toBe(second.attributes.position.count);
    const pos=first.attributes.position.array;
    expect(pos.some((v,j)=>v!==second.attributes.position.array[j])).toBe(true);
    const almost=cloth(ids.slice(0,38)),done=cloth(ids);
    // Closing the last open loop saves the four triangles used by the
    // knot, so compare actual gold thread coverage, not raw vertex counts.
    const gold=new Color(sets[39].colors[2]);
    const thread=(g:BufferGeometry)=>{
      const c=g.attributes.color;
      let count=0;
      for(let i=0;i<c.count;i++)if(Math.abs(c.getX(i)-gold.r)+Math.abs(c.getY(i)-gold.g)+Math.abs(c.getZ(i)-gold.b)<1e-5)count++;
      return count;
    };
    expect(thread(done)).toBeGreaterThan(thread(almost));
    expect(done).toBe(cloth(ids));
    expect(done).not.toBe(first);
  });

  it('transfers cuff embroidery to both first-person sleeves on class changes',()=>{
    const vm=new ViewModel(new PerspectiveCamera(),0,DEFAULT_LOOK);
    try{
      for(const [i,id] of species.entries()){
        const s=sets[i*5+1],style=stitchId(s.id);
        vm.setCharacter(id,{...DEFAULT_LOOK,uniform:style,gloves:style});
        for(const arm of vm.arms){
          const g=arm.forearm.geometry;
          expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
          expect(dyed(g,s.colors[2]),id).toBe(true);
          expect(dyed(g,s.colors[1]),id).toBe(true);
        }
      }
    }finally{vm.dispose();}
  });
});
