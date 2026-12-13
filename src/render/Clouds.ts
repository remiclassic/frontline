import * as THREE from 'three/webgpu';
import { dot, mix, normalWorld, smoothstep, vec3, vertexColor, normalize, positionWorld, cameraPosition, max, pow } from 'three/tsl';
import { mulberry32 } from '../core/math';
import { LOOK } from './Look';

/** A chain of billows with low, nearly level bases and irregular rising crowns.
 * One opaque pass behind the landscape. The higher cirrus layer moves separately. */
export function cloudBanks() {
  const random = mulberry32(1227);
  const puff = new THREE.IcosahedronGeometry(1,1).getAttribute('position');
  const pos:number[]=[], colors:number[]=[];
  for(let i=0;i<26;i++){
    const angle = (i+random()*.67)*Math.PI/13;
    const x = Math.cos(angle), z = Math.sin(angle);
    const r=1330+random()*440, base=185+random()*470;
    const span=105+random()*220, rise=95+random()*168;
    const crest=(random()-.5)*.75;
    for(let j=0;j<12;j++){
      const u = j/5.5-1, bulk=Math.max(.06,1-Math.abs(u-crest));
      const dx = u*span, off=r+(random()-.5)*125;
      const h = rise*(.07+bulk)*(.46+random()*.72), w=span*(.09+random()*.26+bulk*.11);
      const lift=base+random()*27;
      for(let k=0;k<puff.count;k++){
        const t=puff.getX(k)*w+dx;
        const d=off-puff.getZ(k)*w*.83, y=puff.getY(k);
        pos.push(x*d-z*t, lift+h*(.38+Math.max(-.56,y)*.65), z*d+x*t);
        colors.push((y+1)*.42+bulk*.13,bulk*.085,0);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const m=new THREE.MeshBasicNodeMaterial({fog:false});
  const dir=normalize(positionWorld.sub(cameraPosition));
  const incidence=dot(normalWorld,LOOK.sunDir);
  const high=vertexColor().r.mul(.47).add(incidence.mul(.39)).add(.26);
  const rim=pow(max(dot(dir,LOOK.sunDir),0),10).mul(LOOK.sunVis);
  const light=mix(vec3(.73,.82,1).mul(LOOK.cloudShade), LOOK.cloudCol.mul(1.4), smoothstep(.18,.91,high));
  const sun=max(dot(dir,LOOK.sunDir),0);
  m.colorNode = light.mul(LOOK.storm.mul(-.46).add(1))
    .add(LOOK.sunCol.mul(rim).mul(.49)).add(LOOK.lightning.mul(.8))
    .add(LOOK.sunCol.mul(pow(sun,310)).mul(LOOK.sunVis).mul(1.73));
  const banks = new THREE.Mesh(geo,m);
  banks.frustumCulled=false;
  banks.renderOrder=9;
  return banks;
}
