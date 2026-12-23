import { expect, test } from 'vitest';
import { Box3, Vector3 } from 'three/webgpu';
import { cottageInterior } from '../src/world/CottageInterior';
import { districtHouse } from '../src/world/DistrictHouses';
import { SceneryBatch } from '../src/render/SceneryBatch';

test('all twelve shop plans keep their rooms, roofs and windows in the far batch', () => {
  const eaves=new Set<number>();
  for(let kind=0;kind<12;kind++) {
    const a=new SceneryBatch();
    const top=districtHouse(a,0,0,0,0,6.5,4.4,kind,'valley');
    eaves.add(top);
    const g=a.build(), [far,mid,near]=g.userData.ranges;
    expect(far).toBeLessThan(mid);
    expect(mid).toBeLessThanOrEqual(near);
    expect(near).toBe(a.vertexCount);
    expect(near/3).toBeLessThan(1500);
    const pos=g.attributes.position,colors=g.attributes.color;
    let lit=false, ridge=top, left=0, right=0;
    for(let i=0;i<far;i++) {
      if(colors.getX(i)>1.55)lit=true;
      ridge=Math.max(ridge,pos.getY(i));
      left=Math.min(left,pos.getX(i));
      right=Math.max(right,pos.getX(i));
    }
    expect(lit).toBe(true);
    expect(ridge).toBeGreaterThan(top+1);
    expect(right-left).toBeGreaterThanOrEqual(6.5);
    for(const data of [a.pos,a.nor,a.col])expect(data.every(Number.isFinite)).toBe(true);
    g.dispose();
  }
  expect([...eaves].filter(y=>y>8)).toHaveLength(3);
  expect([...eaves].filter(y=>y<7)).toHaveLength(9);
  expect(eaves.size).toBe(12);
});

test.each([1,2,5,6])('Green Valley oriel %i keeps glazed returns at a distance',kind=>{
  const a=new SceneryBatch();
  districtHouse(a,0,0,0,0,6.5,4.4,kind,'valley');
  const g=a.build(), {position,normal,color}=g.attributes;
  const normals=new Set<number>();
  for(let i=0;i<g.userData.ranges[0];i++){
    if(position.getY(i)<3.6 || position.getY(i)>6.5 || position.getZ(i)<1)continue;
    if(color.getX(i)>1.55||color.getZ(i)>.6)normals.add(Math.sign(normal.getX(i)));
  }
  expect(normals).toEqual(new Set([-1,0,1]));
  expect(g.boundingBox!.max.z).toBeLessThan(2);
  g.dispose();
});

test.each(['dust','coast','ashwick','alpine','frostbite','frost','kingsfall'])(
  '%s trade houses keep the counter clear and retain their main form at low detail',region=>{
    for(let kind=0;kind<12;kind++){
      const a=new SceneryBatch();
      const top=districtHouse(a,0,0,0,0,6.5,4.4,kind,region);
      const g=a.build(), [far,mid,near]=g.userData.ranges;
      expect(far).toBeLessThan(mid);
      expect(near).toBe(a.vertexCount);
      expect(near/3).toBeLessThan(2500);
      expect(far/3).toBeLessThan(1100);
      expect(g.boundingBox!.min.y).toBeGreaterThan(2.5);
      expect(g.boundingBox!.max.z).toBeLessThan(2);
      const positions=g.attributes.position;
      let ridge=0;
      for(let i=0;i<far;i++)ridge=Math.max(ridge,positions.getY(i));
      expect(ridge).toBeGreaterThan(top+.46);
      g.dispose();
    }
  });

test.each([[5.6,4.75,2.77,2.2],[7,6,3.3,1.5],[8.5,7.5,4.82,1.5]])(
  'cottage trim fits the %im shell without closing either door or the side windows',(w,d,h,dw)=>{
    const a=new SceneryBatch(), plot={y0:0,w:(x:number,z:number):[number,number]=>[x,z]};
    cottageInterior(a,plot,w,d,h,dw,2.2,d>=6?d*.2:0,0x80372b,37);
    const g=a.build(), points=g.attributes.position, size=new Box3(), p=new Vector3();
    expect(g.userData.ranges[0]).toBe(0);
    expect(points.count/3).toBeLessThan(580);
    const hw=w/2-.35,hd=d/2-.35,glass=Math.min(.85,hd*.4);
    for(let i=0;i<points.count;i+=3) {
      size.makeEmpty();
      for(let j=0;j<3;j++)size.expandByPoint(p.fromBufferAttribute(points,i+j));
      const {min,max}=size;
      if(max.y<.11||min.y>2.2)continue;
      // Keep all standing-height triangles in the shallow wall trim zone.
      const side=min.x>=hw-.18||max.x<=-hw+.18;
      const front=max.z<=-hd+.18;
      expect(side||front).toBe(true);
      if(side&&max.y>1&&min.y<2.1)expect(min.z>=glass||max.z<=-glass).toBe(true);
      if(front)expect(min.x>=dw*.5||max.x<=-dw*.5).toBe(true);
    }
    g.dispose();
  });

test('opposite shop rows keep sills, chimneys and brackets on the same side of the local facade', () => {
  const a=new SceneryBatch(),b=new SceneryBatch();
  districtHouse(a,0,0,0,0,5.8,4.3,3,'valley');
  districtHouse(b,-45,1,27,Math.PI,5.8,4.3,3,'valley');
  expect(a.vertexCount).toBe(b.vertexCount);
  // Triangulation may choose either diagonal for rectangular panels, so
  // compare transformed point sets instead of triangle index order.
  const points=(p:number[],sign:number,x:number,y:number,z:number)=>{
    const unique=new Set<string>();
    for(let i=0;i<p.length;i+=3) {
      unique.add([sign*(p[i]-x),p[i+1]-y,sign*(p[i+2]-z)]
        .map(v=>Math.round(v*10000+1e-7)).join(','));
    }
    return unique;
  };
  expect(points(b.pos,-1,-45,1,27)).toEqual(points(a.pos,1,0,0,0));
});
