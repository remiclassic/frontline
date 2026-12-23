import {readFileSync,existsSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
import {Mesh,Vector3} from 'three/webgpu';
import {Paw} from '../src/render/creatures/Paw';
import {fitHand,retargetHand,previewPose,handPoses,type HandSource} from '../src/dev/AuthoredHand';

const file='tmp/h92/hand.json';
// The licensed source stays local. Run tools/hand92/prepare.py before asset QA.
describe.skipIf(!existsSync(file))('Authored fox hand',()=>{
  const data=()=>JSON.parse(readFileSync(file,'utf8')) as HandSource;
  it.each(['Original','H1','H2','H3','Glove'])('retains every face, UV and corresponding tangent for %s',version=>{
    const src=data(),l=fitHand(src,-1,version).g,r=fitHand(src,1,version).g;
    expect(new Set(src.ids).size).toBe(984);
    expect(r.index!.count).toBe(5850);
    const edges=new Map<string,number>();
    for(let i=0;i<5850;i+=3){
      const t=src.indices.slice(i,i+3);
      if(l.index!.getX(i)!==t[0]||l.index!.getX(i+1)!==t[2]||l.index!.getX(i+2)!==t[1])throw Error('Winding');
      t.forEach((v,k)=>{
        const key=[src.ids[v],src.ids[t[(k+1)%3]]].sort().join(',');
        edges.set(key,1+(edges.get(key)??0));
      });
    }
    expect([...edges.values()].filter(n=>n===1)).toHaveLength(16);
    expect(Math.max(...edges.values())).toBe(2);
    for(const name of ['position','normal','tangent','uv','skinWeight','skinIndex']){
      const a=l.attributes[name],b=r.attributes[name];
      if(!a.array.every((v,i)=>{
        const mirror=(i%a.itemSize===0&&['position','normal','tangent'].includes(name))||(name==='tangent'&&i%4===3);
        return Math.abs(v-(mirror?-1:1)*b.array[i])<.0001;
      }))throw Error(name+' mirror');
    }
    expect(src.weights.every(w=>Math.abs(w.reduce((a,b)=>a+b)-1)<1e-5)).toBe(true);
    l.dispose();r.dispose();
  });
  it('preserves the imported wrist border on the G0 derivative',()=>{
    const src=data();
    const border=(faces:number[])=>{
      const edges=new Set<string>();
      for(let i=0;i<faces.length;i++){
        const k=[faces[i],faces[i%3===2?i-2:i+1]].sort().join(',');
        if(!edges.delete(k))edges.add(k);
      }
      return edges;
    };
    expect(src.distant!.length).toBeLessThanOrEqual(1620);
    expect(border(src.distant!)).toEqual(border(src.faces.flat()));
  });
  it.each([-1,1])('skin survives pose and wrist motion on side %i',side=>{
    const src=data(),{g,joints}=fitHand(src,side,'Glove'),arm=new Mesh();
    const paw=new Paw(side,arm,.295,.058,0x623827,true),mesh=paw.mesh;
    mesh.geometry=g;
    for(const pose of handPoses){
      for(const t of [0,.5,1,1.5]){
        paw.solve(arm,arm,arm,undefined,0,.016,true);
        mesh.quaternion.setFromAxisAngle(new Vector3(.6,.8,0),t*2);
        previewPose(mesh.skeleton.bones,side,pose,t);
        retargetHand(mesh,side,joints,false);
        const pts=src.ids.map((_,i)=>mesh.applyBoneTransform(i,new Vector3().fromBufferAttribute(g.attributes.position,i)));
        if(pose==='Precision pinch'){
          const pad=(bone:number)=>pts.filter((_,i)=>{
            const id=src.ids[i];return src.idx[id][0]===bone&&src.weights[id][0]>.49;
          });
          const thumb=pad(15),gap=(other:Vector3[])=>Math.min(...thumb.flatMap(a=>other.map(b=>a.distanceTo(b))));
          expect(gap(pad(3))).toBeLessThan(.004);
          expect(gap(pad(6))).toBeGreaterThan(.01);
        }
        const seen=new Map<number,Vector3>();
        for(let i=0;i<pts.length;i++){
          const pt=pts[i],other=seen.get(src.ids[i]);
          if(!(pt.length()<.17)||other&&pt.distanceTo(other)>1e-6)throw Error(pose+' seam or bound');
          seen.set(src.ids[i],pt);
        }
        let max=0;
        for(let i=0;i<src.indices.length;i++){
          const a=src.indices[i],b=src.indices[i%3===2?i-2:i+1];
          max=Math.max(max,pts[a].distanceTo(pts[b]));
        }
        expect(max,pose).toBeLessThan(.055);
      }
    }
    paw.dispose();g.dispose();
  });
});
