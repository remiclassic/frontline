import * as T from 'three/webgpu';
import {foxDigits} from '../render/creatures/Paw';
import {finishGlove} from './FoxGlove';

const smooth=T.MathUtils.smoothstep;
// Neutral pose is authored in mm, with the thumb already opposed. Convert
// each weighted section back to the original rig's bind space once.
const pivot=new T.Vector3(-17,27,22);
const rest=new T.Quaternion().setFromEuler(new T.Euler(.30,.55,-.20,'YXZ'));
const neutral=new T.Matrix4().makeRotationFromQuaternion(rest);
const offset=pivot.clone().sub(new T.Vector3(-6,37,9).applyQuaternion(rest));
neutral.setPosition(offset);
const jointLocal=(x:number,y:number,z:number)=>new T.Vector3(x,y,z).sub(pivot).applyQuaternion(rest.clone().invert());
const mcp=jointLocal(-37,45,-9),ip=jointLocal(-46,44,-29);
const jointShift=[new T.Vector3(),mcp.clone().add(new T.Vector3(0,0,29)),ip.clone().add(new T.Vector3(0,0,44.08))];

export function handV9(side:number,colour:number){
  const pts:number[][]=[],faces:number[][]=[];
  function add(x:number,y:number,z:number,tone:number,b=0,w=0,next=b+1){
    const weights=Array(16).fill(0);
    weights[b]=1-w;if(w)weights[next]=w;
    return pts.push([x,y,z,tone,...weights])-1;
  }
  function bridge(a:number[],b:number[]){
    a.forEach((v,i)=>{const k=(i+1)%a.length;faces.push([v,a[k],b[k],b[i]]);});
  }
  const rows=[
    [72,4,32,39,.7],[54,5,28,37,.86],[40,7,28,40,1],
    [24,10,29,46,1.06],[6,13,28,50,1.1],[-10,15,24,49,1.14],[-22,16,17,46,.85]
  ];
  // Rim runs from the little finger up the palm and back down the dorsum.
  // Leave a 3 x 3 opening extending over the radial edge of the hand.
  const grid=rows.map(([z,c,w,h,t],r)=>{
    const g:number[][]=[[],[],[],[],[]];
    for(let j=0;j<=4;j++)for(let i=0;i<=2;i++){
      if(i===1&&j>0&&j<4&&r!==0&&r!==6)continue;
      if((r===3||r===4)&&i===0&&j>=3)continue;
      const v=(j-2)/2,u=i-1,f=smooth(r,1,6);
      const cup=f*(8*v*v+3*v),heel=i===0&&j<=2?[0,1,4,7,6,3,0][r]:0;
      const seam=i===2&&r===5;
      g[j][i]=add(c+u*w*(1-.29*v*v)-cup-heel,v*h,
        z+f*(7*v*v-3*v-3*u),t*(1+.13*u-.09*v*v)*(seam?1.27:1));
    }
    return g;
  });
  const loop=(r:number,j:number)=>{
    const g=grid[r];return [g[j][0],g[j+1][0],g[j+1][1],g[j+1][2],g[j][2],g[j][1]];
  };
  for(let j=0;j<4;j++)faces.push(loop(0,j).reverse());
  const rims=grid.map(g=>[...g.map(row=>row[0]),g[4][1],...g.map(row=>row[2]).reverse(),g[0][1]]);
  for(let r=1;r<7;r++)rims[r].forEach((v,i)=>{
    if(r>=3&&r<=5&&i>=2&&i<5)return;
    const k=(i+1)%12;faces.push([rims[r-1][i],rims[r-1][k],rims[r][k],v]);
  });
  let edge=[...rims[2].slice(2,6),rims[3][5],rims[4][5],...rims[5].slice(2,6).reverse(),rims[4][2],rims[3][2]];
  // Thenar fan, saddle web, MCP, proximal phalanx, IP and flattened pulp.
  // Last two columns control the transition off the palm and onto each joint.
  const sections=[
    [-23,33,14,32,30,.98,.24,0],[-31,40,5,27,25,1.1,.61,0],
    [-35,44,-4,20,19,1.05,.94,.22],[-37,45,-9,19,18,1.16,1,.56],
    [-40,45,-15,16,16,.93,1,.86],[-44,45,-23,15,15,1.03,1,1],
    [-46,44,-29,16,15,1.14,1,1.36],[-48,43,-33,15,14,.94,1,1.65],
    [-51,41,-40,13,14,1.06,1,2],[-53,39,-46,12,13,1.15,1,2],
    [-54,38,-50,9,11,1.11,1,2],[-55,37,-53,4,5,1,1,2]
  ];
  sections.forEach(([cx,cy,cz,w,h,t,influence,joint],r)=>{
    const inv=new T.Matrix4();
    inv.elements.forEach((v,k)=>inv.elements[k]=v+(neutral.elements[k]-v)*influence);
    inv.invert();
    const ring=edge.map((_,i)=>{
      const a=(7-i)*Math.PI/6,x=Math.cos(a),y=Math.sin(a);
      const web=Math.max(0,x-y*.5)*(1-smooth(r,0,3));
      const p=new T.Vector3(cx+.84*w*x+7*web,cy+h*y,cz-.53*w*x+.19*h*y-10*web).applyMatrix4(inv);
      const k=Math.floor(joint);
      p.sub(jointShift[k].clone().lerp(jointShift[Math.min(2,k+1)],joint-k));
      const shade=t*(1+.09*y-.12*web);
      return influence<1?add(p.x,p.y,p.z,shade,0,influence,13):
        add(p.x,p.y,p.z,shade,13+Math.floor(joint),joint%1);
    });
    bridge(edge,ring);edge=ring;
  });
  faces.push(edge);
  foxDigits.slice(0,4).forEach(([bx,by,bz,len,rad],j)=>{
    let prev=loop(6,3-j);
    const base=1+3*j;
    for(const [u,w,t] of [[.12,1.07,1.13],[.28,.98,1],[.41,.94,.91],[.47,1.05,1.12],
      [.52,1.035,1.18],[.56,.95,.89],[.67,.87,1],[.745,.94,1.12],[.79,.9,.93],
      [.89,.84,1.05],[.965,.8,1.13],[1,.64,1.08],[1.02,.33,.98]]){
      const ring=prev.map((_,i)=>{
        const a=(7-2*i)*Math.PI/6,x=Math.cos(a),y=Math.sin(a);
        const radius=1000*rad*w*[.97,1,.94,.88][j],tip=smooth(u,.77,1);
        const crest=x>0?Math.exp(-((u-.47)**2)/.004):0;
        const bone=u<.61?base:base+1;
        return add(bx*1000+x*radius*(1.29-.28*tip)+crest*2-tip*1.5,
          by*1000+y*radius*1.02+(1.5-j)*u,
          bz*1000-len*1000*u-2*x*(1-u),t*(1+.15*x-.07*y*y+.1*crest),
          bone,u<.61?smooth(u,.35,.62):smooth(u,.65,.88));
      });
      bridge(prev,ring);prev=ring;
    }
    faces.push(prev);
  });
  return finishGlove(pts,faces,side,colour);
}

export function poseV9(mesh:T.SkinnedMesh,side:number){
  const bones=mesh.skeleton.bones;
  const base=bones[13],mid=bones[14],tip=bones[15];
  const grip=smooth(base.rotation.y*side,.31,1.1);
  const open=1-smooth(base.rotation.y*side,.15,.31);
  mid.position.copy(mcp).multiplyScalar(.001);mid.position.x*=side;
  tip.position.subVectors(ip,mcp).multiplyScalar(.001);tip.position.x*=side;
  base.position.set(-.017*side,.027,.022);
  // Fold across the palm as the knuckles close. The extended index
  // leaves room for a trigger or a small object between the pads.
  const curl=bones[1].rotation.y*side;
  const fist=smooth(curl,.67,.99)*grip;
  const precision=(1-smooth(curl,.39,.48))*smooth(bones[2].rotation.y*side,.75,.91)*grip;
  base.rotation.set(.30-.17*grip-.19*fist+.57*open+.20*precision,
    side*(.55+.38*grip-.32*open-.445*precision),side*(-.2+.33*grip+.24*fist),'YXZ');
  const wrap=grip*(1-precision);
  mid.rotation.set(-.26*wrap,side*(.08-.23*wrap-.1*open+.13*precision),0,'YXZ');
  tip.rotation.y=side*(.10-.49*wrap-.10*open+.09*precision);
  for(let j=0;j<4;j++){
    const root=bones[1+3*j],second=bones[2+3*j];
    const relaxed=(1-grip)*(1-open);
    // Make room for the handle inside the curled fingers. Keep the
    // trigger finger and precision poses independent of the power grip.
    const power=wrap*(1-fist)*smooth(second.rotation.y*side,1.05,1.34);
    root.rotation.y+=side*(relaxed*(j*.018-.045)-power*(.13+.04*j));
    second.rotation.y+=side*(relaxed*(j*.028-.104)-.15*power);
  }
  mesh.updateMatrixWorld(true);
}
