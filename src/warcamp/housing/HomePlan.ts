import { DYES, FURNITURE, furniture, type Furniture } from './FurnitureCatalog';
import { validDays, type HomeDays } from './HomeDays';
import { ROOMS, BALCONY_DEPTH, BALCONY_Z, DOOR_Z, WINDOW_WIDTH, type InnRoom } from './InnPlan';

export const leases=[
  {name:'Recruit’s Quarters',cost:0,limit:20,desc:'A quiet corner above the kitchen. Comes with oak furniture and your first box of keepsakes.'},
  {name:'Orchard Apartment',cost:5,limit:24,desc:'Wide windows, a reading corner and room for a dinner party.'},
  {name:'Officer’s Residence',cost:10,limit:32,desc:'A writing desk, a private balcony and room to display your campaign colours.'},
  {name:'Crown Suite',cost:18,limit:40,desc:'A garden balcony, a double bed and a gallery for expedition treasures.'},
];
export const lease=(id:number)=>leases[ROOMS.findIndex(r=>r.id===id)];
export const plan=(id:number)=>ROOMS.find(r=>r.id===id)!;
export const finishNames=['Honey oak','Rosewood','Blue spruce','White birch'];
export const walls=[0xf3cb8d,0xd78a70,0x8cafa9,0xffe8c5];
export const floors=[0xad6b3c,0x824431,0x655451,0xc99465];
export type Piece={id:string,x:number,z:number,turn:number,dye:number,on:boolean};
export type Suite={level:number,wall:number,floor:number,items:Piece[]};
export type Housing={version:1,rooms:Record<number,Suite>,owned:Record<string,number>,recent:string[],life?:HomeDays};
export const piece=(id:string,x:number,z:number,turn=0,dye=0):Piece=>({id,x,z,turn,dye,on:true});
export const capacity=(id:number,level:number)=>lease(id).limit+level*6;
const even=(p:Piece)=>p.turn%2===0;
export const footprint=(p:Piece,f=furniture(p.id))=>({w:even(p)?f.w:f.d,d:even(p)?f.d:f.w});
export const facing=(turn:number)=>({x:[0,1,0,-1][turn],z:[1,0,-1,0][turn]});
const eps=.0001;
const near=(a:number,b:number)=>Math.abs(a-b)<eps;
export function furnished(r:InnRoom):Suite {
  const i=ROOMS.indexOf(r),left=r.x-r.w/2,right=r.x+r.w/2;
  const items=[
    piece(i===3?'double':'bed',left+1.12,-5.27,0,i),
    piece('chest',left+1,-3.44),piece('rug',r.x,-2,0,i),
    piece(i===2?'desk':'table',right-1.18,-5.27,0,i),piece('chair',right-1.18,-4.13,2,i),
    piece('lamp',right-.57,-6.29),piece('plant',left+.56,1.12),
    piece('banner',left+furniture('banner').d/2,-1.62,1,i),
    piece('candle',right-1.28,-5.27),piece('books',right-.71,-5.14),
    piece('shelf',right-.38,-1.46,3,i),
    piece('clock',right-.105,-2.97,3),
    piece('curtains',r.windows[0],-6.705,0,i),
    piece('curtains',r.windows.at(-1)!,-6.705,0,i),
  ];
  if(i>0) items.push(piece('wardrobe',right-1.1,1.35,2),piece('sofa',left+1.04,-1.36,1,i),
    piece('stand',r.x+1.55,-3.72,0,i),piece('map',right-.06,.24,3));
  if(i===1)items.push(piece('fireplace',r.x,-6.38),piece('painting',r.x,-6.735));
  if(i===2)items.push(piece('forge',left+2.03,1.13,2),piece('shield',left+.095,-4.72,1));
  if(i===3)items.push(piece('teapot',right-1.65,-5.27),piece('globe',right-.38,-1.46,3));
  if(r.balcony)items.push(piece(i===3?'tree':'plant',right-.74,BALCONY_Z),piece('bench',left+1.6,BALCONY_Z,2));
  return {level:0,wall:i,floor:i,items};
}
export function grantRoom(home:Housing,r:InnRoom){
  if(home.rooms[r.id])return false;
  const suite=home.rooms[r.id]=furnished(r);
  for(const p of suite.items)home.owned[p.id]=(home.owned[p.id]??0)+1;
  return true;
}
export function firstHome():Housing{
  const home:Housing={version:1,rooms:{},owned:{chair:2,plant:1,study:1,books:1,shelf:1,lamp:1,flowers:1},recent:['study','chair','plant','books','shelf','lamp','flowers']};
  grantRoom(home,ROOMS[0]);
  return home;
}
/** Called on the same Hearth draft as the signed crew list. Leave a damaged
 * room untouched. The collection also accepts a claim after a save repair. */
export function grantPilotLamp(d:{housing?:Housing}){
  if(d.housing&&!validHome(d.housing))return;
  const home=d.housing??=firstHome();
  if(home.owned.pilotlamp)return;
  home.owned.pilotlamp=1;
  home.recent=['pilotlamp',...home.recent.filter(k=>k!=='pilotlamp')].slice(0,12);
}

export function stock(home:Housing,crafted:Record<string,number>={},except?:number){
  const counts={...home.owned};
  for(const [key,n] of Object.entries(crafted))if(key!=='pilotlamp')counts[key]=(counts[key]??0)+n;
  for(const [id,room] of Object.entries(home.rooms))if(+id!==except){
    for(const p of room.items)counts[p.id]=(counts[p.id]??0)-1;
  }
  return counts;
}
export function support(items:Piece[],p:Piece){
  const {w,d}=footprint(p);
  return items.find(q=>{
    const f=furniture(q.id);
    if(!f.top)return false;
    const size=footprint(q,f);
    return Math.abs(q.x-p.x)*2+w<=size.w+eps&&Math.abs(q.z-p.z)*2+d<=size.d+eps;
  });
}
export function elevation(items:Piece[],p:Piece){
  const f=furniture(p.id);
  if(f.surface==='wall')return Math.min((f.id==='painting'?2.12:1.65)-f.h/2,3.08-f.h);
  if(f.surface==='table'){
    const base=support(items,p);
    return base?furniture(base.id).top!+.017:0;
  }
  return f.surface==='rug'?.012:.017;
}
// Coordinates refer to the building, even for the balcony. Wall fixtures
// snap to a wall plane. Small objects snap to tops in the same room.
export function snap(r:InnRoom,items:Piece[],p:Piece,grid:boolean):Piece {
  const f=furniture(p.id),step=grid?.25:.025;
  const round=(n:number)=>Math.round(n/step)*step;
  const q={...p,x:r.x+round(p.x-r.x),z:r.z+round(p.z-r.z)};
  if(f.surface==='wall'){
    const dx=p.x-r.x,dz=p.z-r.z;
    q.turn=Math.abs(dx)/r.w>Math.abs(dz)/r.d?(dx<0?1:3):(dz<0?0:2);
    if(even(q))q.z=r.z+(q.turn===0?-1:1)*(r.d-f.d)/2;
    else q.x=r.x+(q.turn===1?-1:1)*(r.w-f.d)/2;
  }
  if(f.surface==='table'&&!support(items,q)){
    const base=items.find(t=>furniture(t.id).top&&Math.abs(q.x-t.x)<footprint(t).w/2+.12&&Math.abs(q.z-t.z)<footprint(t).d/2+.12);
    if(base){q.x=base.x;q.z=base.z;}
  }
  return q;
}
function obstruction(r:InnRoom,items:Piece[],p:Piece,f:Furniture){
  const {w,d}=footprint(p,f);
  const a=Math.abs(p.x-r.x)+w/2,b=Math.abs(p.z-r.z)+d/2;
  const balcony=r.balcony&&Math.abs(p.z-BALCONY_Z)+d/2<=BALCONY_DEPTH/2+eps;
  if(a>r.w/2+eps||(!balcony&&b>r.d/2+eps))return 'Keep the whole piece inside the room or balcony.';
  if(f.surface==='wall'){
    const v=facing(p.turn);
    if(!near((r.x-p.x)*v.x+(r.z-p.z)*v.z,((even(p)?r.d:r.w)-f.d)/2))return 'Hang this on a wall.';
    if(p.turn===0&&f.action!=='curtains'&&r.windows.some(x=>Math.abs(p.x-x)<(WINDOW_WIDTH+w)/2))return 'Keep the window clear.';
  }
  if(f.surface==='table'&&!support(items,p))return 'Choose a clear table, desk or shelf.';
  if(f.surface!=='rug'&&Math.abs(p.x-r.door)<w/2+1.06&&
     (p.z+d/2>DOOR_Z-2.45||r.balcony&&p.z-d/2< -5.65))return 'Leave space to enter and use the doors.';
  if(f.surface==='floor'&&(r.balcony||p.z+d/2> -5.7)&&Math.abs(p.x-r.x)<w/2+.55)return 'Keep the central walkway clear.';
  const bottom=elevation(items,p);
  for(const q of items){
    if(q===p)continue;
    const g=furniture(q.id);
    if((f.surface==='rug')!==(g.surface==='rug'))continue;
    const other=footprint(q,g);
    if(Math.abs(q.x-p.x)*2>=other.w+w-eps||Math.abs(q.z-p.z)*2>=other.d+d-eps)continue;
    if(f.surface==='table'&&support(items,p)===q||g.surface==='table'&&support(items,q)===p)continue;
    const y=elevation(items,q);
    if(bottom+f.h>y+eps&&y+g.h>bottom+eps)return 'Overlaps '+g.name+'.';
  }
  return '';
}
// Flood the free floor with a walker-sized probe. Every usable object needs
// at least one reachable side, including after moving a large divider.
function access(r:InnRoom,items:Piece[]){
  const solids=items.filter(p=>furniture(p.id).surface==='floor').map(p=>({...p,...footprint(p)}));
  const seen=new Set<number>(),todo=[[0,0]],reached=new Set<number>();
  for(const [i,j] of todo){
    const n=i+j*100;
    if(seen.has(n))continue;
    seen.add(n);
    const x=r.door+i*.25,z=1.25-j*.25;
    if(Math.abs(x-r.x)>r.w/2-.35||z>1.45||z<(r.balcony?-8.9:-6.43)||Math.abs(z+7)<.58&&Math.abs(x-r.door)>.5)continue;
    if(solids.some(p=>Math.abs(x-p.x)<p.w/2+.345&&Math.abs(z-p.z)<p.d/2+.345))continue;
    for(let k=0;k<solids.length;k++){
      const p=solids[k];
      if(Math.abs(x-p.x)<p.w/2+1.04&&Math.abs(z-p.z)<p.d/2+1.04)reached.add(k);
    }
    if(reached.size===solids.length)return true;
    todo.push([i-1,j],[i+1,j],[i,j+1],[i,j-1]);
  }
  return false;
}
export function checkRoom(r:InnRoom,room:Suite,stock?:Record<string,number>){
  if(room.items.length>capacity(r.id,room.level))return 'Upgrade this home or store an item first.';
  const left=stock?{...stock}:null;
  for(const p of room.items){
    if(left&&!(left[p.id]-- >0))return 'No spare copy in storage.';
    const reason=obstruction(r,room.items,p,furniture(p.id));
    if(reason)return reason;
  }
  return access(r,room.items)?'':'Leave a path to each piece of furniture.';
}
const number=(n:number,max:number)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const catalogIds=()=>new Set(FURNITURE.map(f=>f.id));
export function validCounts(v:unknown):v is Record<string,number>{
  const ids=catalogIds();
  return !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([k,n])=>ids.has(k)&&number(n,9999));
}
export function validHome(v:unknown):v is Housing{
  const h=v as Housing;
  const ids=catalogIds();
  if(!h||h.version!==1||!h.rooms?.[201]||Array.isArray(h.rooms)||!validCounts(h.owned)||h.life!==undefined&&!validDays(h.life)||
    !Array.isArray(h.recent)||h.recent.length>12||!h.recent.every(k=>ids.has(k)))return false;
  return Object.entries(h.rooms).every(([k,s])=>{
    const r=plan(+k);
    return r&&String(r.id)===k&&s&&number(s.level,2)&&number(s.wall,walls.length-1)&&number(s.floor,floors.length-1)
      &&Array.isArray(s.items)&&s.items.length<=capacity(r.id,s.level)&&s.items.every(p=>p&&ids.has(p.id)
      &&number(p.turn,3)&&number(p.dye,DYES.length-1)&&typeof p.on==='boolean'&&Number.isFinite(p.x)&&Number.isFinite(p.z))
      &&!checkRoom(r,s);
  });
}
