import type { ColliderWorld } from './Colliders';

// A bounded local search used only after a soldier repeatedly walks into scenery.
// The centre of each sample is checked against the same hull used by movement.
const R = 12, N = 2 * R + 1, MID = R * N + R, STEP = 0.72;
const queue = new Int16Array(N*N), parent = new Int16Array(N*N);
const probe = {x:0,z:0};
const moves = [1,-1,N,-N];

/** Return a walkable prefix toward a distant waypoint, without changing the global nav mask. */
export function localPassage(col:ColliderWorld, from:{x:number;y:number;z:number}, tx:number,tz:number) {
  parent.fill(-1);
  parent[MID]=MID;
  queue[0]=MID;
  let tail=1, closest=MID, best=(tx-from.x)**2+(tz-from.z)**2;
  const xAt=(k:number)=>from.x+(k%N-R)*STEP;
  const zAt=(k:number)=>from.z+(Math.floor(k/N)-R)*STEP;
  for(let i=0;i<tail;i++){
    const k=queue[i];
    const d=(tx-xAt(k))**2+(tz-zAt(k))**2;
    if(d<best){best=d;closest=k;}
    if(d<0.28)break;
    for(const move of moves){
      const j=k+move;
      if(parent[j]!==-1 || Math.abs(j%N-k%N)>1)continue;
      probe.x=xAt(j);probe.z=zAt(j);
      if(col.resolveCircle(probe,0.43,from.y,1.7)){
        parent[j]=-2;continue;
      }
      parent[j]=k;queue[tail++]=j;
    }
  }
  if(closest===MID)return;
  const reversed:number[]=[];
  let previous=closest;
  for(let k=closest;k!==MID;k=parent[k]){
    if(k===closest || k-previous!==parent[k]-k)reversed.push(zAt(k),xAt(k));
    previous=k;
  }
  return reversed.reverse();
}
