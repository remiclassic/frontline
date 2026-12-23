// Identical immutable geometry and movement rules in Node and browser practice.
// Loaders supply the checked-in survey and authored [x,z,kind,...] rows.
export function createSurvey(survey,trails){
  const height=(x,z)=>survey.heights[Math.round(z)+(survey.origin??145)][Math.round(x)+145];
  function footprint(box,x,z,r){
    const [a,b,w,h,,,c,s,radius]=box;
    const dx=x-a,dz=z-b;
    if(c===undefined)return Math.abs(dx)<w+r&&Math.abs(dz)<h+r;
    if(radius)return dx*dx+dz*dz<(radius+r)**2;
    const u=Math.max(0,Math.abs(dx*c-dz*s)-w),v=Math.max(0,Math.abs(dx*s+dz*c)-h);
    return u*u+v*v<r*r;
  }
  const tiles=new Map();
  for(const box of survey.colliders){
   const [x,z,hx,hz,,,c=1,s=0,r]=box;
   const w=r||Math.abs(c)*hx+Math.abs(s)*hz,h=r||Math.abs(s)*hx+Math.abs(c)*hz;
   for(let i=Math.floor((x-w-.3)/8);i<=Math.floor((x+w+.3)/8);i++)
   for(let j=Math.floor((z-h-.3)/8);j<=Math.floor((z+h+.3)/8);j++){
     const key=i*1000+j;
     if(!tiles.has(key))tiles.set(key,[]);
     tiles.get(key).push(box);
   }
  }
  function advance(p,dx,dz){
   if(!Number.isFinite(dx)||!Number.isFinite(dz))return;
   const k=Math.min(1,(4.6/30)/Math.max(.001,Math.hypot(dx,dz)));
   for(const axis of ['x','z']){
     const x=p.x+(axis==='x'?k*dx:0),z=p.z+(axis==='z'?k*dz:0);
     if(Math.max(Math.abs(x),Math.abs(z))>145)continue;
     const y=height(x,z);
     if(!Number.isFinite(y)||y<.2||Math.abs(y-p.y)>1.05)continue;
     const near=tiles.get(Math.floor(x/8)*1000+Math.floor(z/8))??[];
     if(near.some(box=>box[5]>y+.45&&box[4]<y+1.65&&footprint(box,x,z,.26)))continue;
     p.x=x;p.z=z;p.y=y;
   }
  }
  const action={herb:'harvest',fire:'cook',scrap:'salvage',frame:'repair',cairn:'dig',cache:'break',bell:'ring',watch:'discover'};
  const catalog=new Map([['gate',{accessible,actions:['ring'],x:1.25,y:4,z:24}]]);
  let i=0;
  for(const [x,z,k] of trails){
   if(!action[k])throw Error('Unknown trail type');
   catalog.set('site'+i++,{x,z,y:height(x,z),accessible,actions:[action[k]]});
  }
  if(i!==20)throw Error('Warcamp survey mismatch');
  
  const academy=(x,z)=>x< -26&&x> -58&&z< -43&&z> -72;
  // Reject reaching through the surveyed terrain or static architecture.
  // Coarse survey volumes are conservative. Keep official credits disabled.
  function accessible(from,to){
   const steps=Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.12);
   for(let n=1;n<steps;n++){
     const t=n/steps,x=from.x+t*(to.x-from.x),z=from.z+t*(to.z-from.z);
     const y=from.y+1.15+t*(to.y-from.y-.5);
     if(height(x,z)>y||obstruction(x,y,z))return false;
   }
   return true;
  }
  function obstruction(x,y,z){
   return (tiles.get(Math.floor(x/8)*1000+Math.floor(z/8))??[]).some(box=>
     box[5]>y-.14&&box[4]<y+.14&&footprint(box,x,z,.14));
  }
  // Mirror the solo stone's speed and gravity. Reconstruct all samples on the
  // host from a trusted launch point and bounded aim. Never accept a landing.
  function trajectory(at,yaw,pitch){
   if(!Number.isFinite(yaw)||!Number.isFinite(pitch)||Math.abs(pitch)>1.35||!academy(at.x,at.z))return;
   const path=[];
   for(let step=0;step<=45;step++){
     const t=step/30,x=at.x-(.78+t*9)*Math.sin(yaw),z=at.z-(.78+t*9)*Math.cos(yaw);
     if(!academy(x,z))return;
     const y=at.y+1.1+(3+Math.sin(pitch)*3.45)*t-7.5*t*t;
     const floor=height(x,z);
     if(obstruction(x,y,z))return;
     if(y<=floor+.14){
       if(path.length<2||obstruction(x,floor+.14,z))return;
       path.push([x,floor+.14,z]);
       return {path,x,z,y:floor};
     }
     path.push([x,y,z]);
   }
  }
  catalog.set('stone',{x:-32.6,y:height(-32.6,-51),z:-51,actions:['take','throw','release'],trajectory,accessible});
  return {advance,catalog,accessible,trajectory,height,obstruction};
}
