import { patterns, type Paint } from '../core/Lacquer';

// A reusable four-colour printing block. Channels 0–2 are the chosen
// pigments and channel 3 is the darker ground mixed from the first one.
export const tileSize=128;
const blocks=new Map<string,Uint8Array>();
type Point=[number,number];
const tau=Math.PI*2;
function block(motif:string,twin:boolean){
  const grid=new Uint8Array(tileSize*tileSize);
  let cx=64,cy=64,scale=1;
  const arc=(t:number,r:number):Point=>[r*Math.sin(t),-r*Math.cos(t)];
  function stroke(a:Point,b:Point,w:number,ink:number){
    const x=cx+a[0]*scale,y=cy+a[1]*scale,u=(b[0]-a[0])*scale,v=(b[1]-a[1])*scale,r=w*scale/2;
    const left=Math.max(0,Math.floor(x+Math.min(0,u)-r)),right=Math.min(127,x+Math.max(0,u)+r);
    const top=Math.max(0,Math.floor(y+Math.min(0,v)-r)),bottom=Math.min(127,y+Math.max(0,v)+r);
    for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
      const t=Math.max(0,Math.min(1,((i-x)*u+(j-y)*v)/(u*u+v*v||1)));
      if((i-x-t*u)**2+(j-y-t*v)**2<=r*r)grid[j*tileSize+i]=ink;
    }
  }
  const dot=(p:Point,r:number,c:number)=>stroke(p,p,r*2,c);
  function line(c:number,w:number,...path:Point[]){
    for(let j=1;j<path.length;j++)stroke(path[j-1],path[j],w,c);
  }
  function fill(c:number,...points:Point[]){
    const path=points.map(([x,y])=>[cx+scale*x,cy+scale*y]);
    for(let y=0;y<tileSize;y++){
      const hits:number[]=[];
      for(let i=0;i<path.length;i++){
        const a=path[i],b=path[(i+1)%path.length];
        if((a[1]>y)!==(b[1]>y))hits.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));
      }
      hits.sort((a,b)=>a-b);
      for(let i=0;i<hits.length;i+=2){
        const l=Math.max(0,Math.ceil(hits[i])),r=Math.min(tileSize,Math.ceil(hits[i+1]));
        if(l<r)grid.fill(c,y*tileSize+l,y*tileSize+r);
      }
    }
  }
  const star=(n:number,r:number,s:number,c:number,phase=0)=>
    fill(c,...Array.from({length:2*n},(_,i)=>arc(phase+i*Math.PI/n,i%2?s:r)));
  const jewel=(x:number,y:number,r:number,c:number)=>fill(c,[x-r,y],[x,y-r],[x+r,y],[x,y+r]);
  const centre:Point=[0,0];
  function stamp(){
    switch(motif){
      case 'petal':
        for(let j=0;j<6;j++){
          const t=j*tau/6;
          dot(arc(t,20),12,1);dot(arc(t,21),7,2);line(3,3,centre,arc(t,20));
        }
        dot(centre,11,3);dot(centre,7,2);break;
      case 'wave':
        for(const y of [-11,3,17])line(y===3?2:1,6,[-32,y+3],[-21,y+7],[-5,y-4],[8,y-8],[21,y-2],[31,y-6]);
        dot([10,-27],5,2);dot([-18,-18],3,1);break;
      case 'star':
        star(8,36,15,1);star(8,21,8,3);star(4,20,6,2);dot(centre,3,1);break;
      case 'scale':
        for(const y of [12,-5,-22])for(const x of [-16,16]){
          line(1,6,[x-14,y],[x-10,y+11],[x,y+17],[x+10,y+11],[x+14,y]);
          jewel(x,y+5,5,2);
        }break;
      case 'vine':
        line(1,5,[-26,31],[-20,15],[5,-3],[10,-19],[27,-32]);
        for(const [x,y,s] of [[-17,11,-1],[-6,5,1],[7,-10,-1],[13,-20,1]]){
          fill(2,[x,y],[x+3*s,y+12*s],[x+21*s,y+15*s],[x+15*s,y+4*s]);
          dot([x-10*s,y+5*s],4,1);
        }break;
      case 'diamond':
        for(const [r,c] of [[36,1],[27,3],[20,2],[11,1]])jewel(0,0,r,c);
        for(const x of [-21,21])for(const y of [-21,21])jewel(x,y,6,2);
        break;
      case 'wing':case 'feather':
        for(const s of [-1,1])for(let j=0;j<4;j++){
          const h=7+j*7;
          if(motif==='wing')fill(j%2?2:1,[s*3,h],[s*3,h-7],[s*(34-3*j),h-37+j*3],[s*(28-3*j),h-17]);
          else fill(j%2?1:2,[0,h-6],[0,h-13],[s*(16+j),h-35],[s*(19-j),h-20]);
        }
        if(motif==='wing')jewel(0,-8,8,2);
        else line(1,4,[0,34],[0,-30]);break;
      case 'frost':
        for(let j=0;j<6;j++){
          const t=j*tau/6;
          line(1,5,centre,arc(t,33));line(2,4,arc(t-.36,26),arc(t,14),arc(t+.36,26));
        }
        dot(centre,6,2);break;
      case 'sun':
        star(12,36,16,1);dot(centre,17,3);dot(centre,13,2);dot([-4,-4],4,1);break;
      case 'moon':
        dot([-4,0],29,1);dot([8,-7],25,3);
        for(const [x,y,r] of [[14,-6,11],[3,-21,4],[26,11,5]])jewel(x,y,r,2);
        break;
      case 'check':
        for(let i=-2;i<2;i++)for(let j=-2;j<2;j++){
          const x=i*15,y=j*15;
          if((i+j)%2===0)fill(1,[x,y],[x+15,y],[x+15,y+15],[x,y+15]);
          else jewel(x+7,y+7,4,2);
        }break;
      case 'crown':
        fill(1,[-30,-20],[-12,-6],[0,-28],[12,-6],[30,-20],[23,14],[-23,14]);
        line(2,6,[-22,22],[22,22]);jewel(0,1,8,2);
        for(const x of [-30,30])dot([x,-23],5,2);break;
      case 'bee':
        for(const s of [-1,1]){
          dot([s*19,-12],13,1);dot([s*19,-12],8,0);
          line(1,3,[0,-15],[s*8,-29]);
        }
        fill(2,[0,30],[-14,7],[-10,-9],[10,-9],[14,7]);
        for(const y of [1,13])line(3,5,[-10,y],[10,y]);
        dot([0,-14],8,1);break;
      case 'leaf':
        fill(1,[-21,27],[-22,1],[-10,-20],[27,-31],[19,7],[2,24]);
        line(3,4,[-29,33],[17,-19]);
        for(const j of [-1,10])line(2,4,[j-13,-j-8],[j-12,11-j],[j+6,12-j]);
        break;
      case 'knot':
        for(const s of [-1,1])line(s>0?2:1,7,[0,0],[s*18,-19],[s*31,-8],[s*31,8],[s*18,19],[0,0]);
        line(1,6,[0,0],[-15,-18],[0,-30],[15,-18],[0,0],[15,18],[0,30],[-15,18],[0,0]);jewel(0,0,7,2);
        break;
    }
  }
  // A border of interlocking gilt and enamel. The second design for
  // each motif uses a staggered pair and a contrasting, woven selvedge.
  for(const s of [-1,1]){
    line(3,11,[-66,55*s],[66,55*s]);line(1,3,[-66,55*s],[66,55*s]);
    for(let x=-64;x<=64;x+=32)jewel(x,s*55,twin?7:4,2);
  }
  if(twin){
    for(const s of [-1,1]){
      cx=64+s*32;cy=64+12*s;scale=.67;
      star(6,48,43,1);star(6,44,39,3);stamp();
    }
  }else{
    for(const s of [-1,1]){
      line(1,4,[64*s,-29],[39*s,0],[64*s,29]);
      jewel(s*62,0,12,2);jewel(s*62,0,5,3);
    }
    dot(centre,41,1);dot(centre,38,3);stamp();
  }
  return grid;
}

export function printBlock(paint:Paint){
  const twin=patterns.find(p=>p.motif===paint.motif)?.id!==paint.id;
  const key=paint.motif+(twin?'2':'1');
  let ink=blocks.get(key);
  if(!ink)blocks.set(key,ink=block(paint.motif,twin));
  return ink;
}

export function pigments(paint:Paint){
  const [field,trim,accent]=paint.colors;
  const shadow=((field&0xfefefe)>>1)+((field&0xfcfcfc)>>2);
  return [field,trim,accent,shadow];
}

/** Shared sRGB swatch for the 3D texture and the wardrobe. */
export function patternPixels(paint:Paint):Uint8ClampedArray<ArrayBuffer>{
  const ink=printBlock(paint),colors=pigments(paint);
  const pixels=new Uint8ClampedArray(ink.length*4);
  for(let i=0;i<ink.length;i++){
    const hex=colors[ink[i]];
    pixels[i*4]=hex>>16;pixels[i*4+1]=hex>>8&255;pixels[i*4+2]=hex&255;pixels[i*4+3]=255;
  }
  return pixels;
}
