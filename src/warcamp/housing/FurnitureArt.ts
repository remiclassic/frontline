import * as T from 'three/webgpu';
import { GeoAcc, UNIT } from '../../world/Geo';
import { pilotLamp } from '../../render/PilotLamp';
import { fin, loft, mix, plate, shade, transformSince, type V3 } from '../../render/creatures/Sculpt';
import type { Furniture } from './FurnitureCatalog';
import { drawRack, type RackDisplay } from './WeaponRack';

const dark=0x391f20, oak=0x995333, walnut=0x5d3024, cut=0xc67b42, clay=0xbf5e37;
const ink=0x1e2331, iron=0x3a3741, gilt=0xe6a344, gold=0xffdc81, brass=0xb56c32;
const bone=0xffebbf, pearl=0xfffae3, slate=0x555362, rock=0x81766f, teal=0x247069;
const half=Math.PI*.5, turn=Math.PI*2, sides=[-1,1];
const cushion=(dye:number)=>mix(dye,0x462333,.29);

/** Draw directly into an existing batch. The fit encloses all the trim, even
 * curled horns and flower petals, so edits cannot exceed the declared bounds. */
export function drawFurniture(a:GeoAcc,item:Furniture,dye:number,on:boolean,x=0,y=0,z=0,yaw=0,rack?:RackDisplay){
  const start=a.vertexCount;
  const m=new Maker(a,item,dye,on);
  if(item.id==='rack')drawRack(a,dye,rack);
  else if(item.id==='pilotlamp')pilotLamp(a,on,dye);
  else m.build();
  const bounds=new T.Box3(),v=new T.Vector3();
  for(let i=start*3;i<a.pos.length;i+=3)bounds.expandByPoint(v.fromArray(a.pos,i));
  const size=bounds.getSize(v),center=bounds.getCenter(new T.Vector3());
  const world=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z);
  // Leave a slim edge at each contact. Keep working surfaces at their exact height.
  const sx=Math.min(1,item.w/size.x),sz=Math.min(1,item.d/size.z);
  // A blown-out candle keeps the same wax height.
  const height=item.id==='candle'&&!on ? .304+.109*.5 : size.y;
  world.scale(v.set(sx,item.h/height,sz));
  world.multiply(new T.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z));
  transformSince(a,start,world);
}

class Maker {
  constructor(private a:GeoAcc,private item:Furniture,private dye:number,private on:boolean){}
  private block=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rz=0,ry=0,rx=0)=>
    this.a.box(x,y,z,w,h,d,c,rx,ry,rz);
  private pot=(x:number,y:number,z:number,w:number,h:number,c:number,d=w)=>
    this.a.prim(UNIT.cyl,x,y,z,w,h,d,c);
  private gem=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rz=0)=>
    this.a.prim(UNIT.ico,x,y,z,w,h,d,c,0,0,rz);
  private disk=(x:number,y:number,z:number,w:number,d:number,c:number,h=w)=>
    this.a.prim(UNIT.cyl16,x,y,z,w,d,h,c,half);
  private light(x:number,y:number,z:number,w:number,h:number,d:number,c:number){
    // HDR vertex colours keep every candle and prism in the single furniture draw.
    this.a.prim(UNIT.ico1,x,y,z,w,h,d,this.on?new T.Color(c).multiplyScalar(3.5):new T.Color(0x67574a));
  }
  private rod(from:V3,to:V3,width:number,c:number){
    const x=to[0]-from[0],y=to[1]-from[1],z=to[2]-from[2];
    this.a.prim(UNIT.cyl6,from[0]+x*.5,from[1]+y*.5,from[2]+z*.5,width,Math.hypot(x,y,z),width,c,
      Math.atan2(Math.hypot(x,z),y),Math.atan2(x,z));
  }
  /** Lathe a section specified as [height, radius, optional X offset, optional Z offset]. */
  private lathe(x:number,y:number,z:number,profile:number[][],paint:number,segments=8){
    const rings=profile.map(([v,r,u=0,t=0])=>Array.from({length:segments},(_,i):V3=>{
      const angle=i*turn/segments;
      return [x+u+Math.sin(angle)*r,y+v,z+t-Math.cos(angle)*r];
    }));
    loft(this.a,rings,paint,{capStart:true,capEnd:true});
  }
  /** Upholstery with softly clipped fabric edges. */
  private pad(x:number,y:number,z:number,w:number,h:number,d:number,c:number){
    const ring=(at:number,s:number):V3[]=>{
      const r=w*s*.5,t=d*s*.5,k=Math.min(r,t)*.16;
      return [[x-r+k,at,z-t],[x+r-k,at,z-t],[x+r,at,z-t+k],[x+r,at,z+t-k],
        [x+r-k,at,z+t],[x-r+k,at,z+t],[x-r,at,z+t-k],[x-r,at,z-t+k]];
    };
    loft(this.a,[ring(y-h*.5,.94),ring(y-h*.22,1),ring(y+h*.22,1),ring(y+h*.5,.91)],
      (_,n)=>n.y>.5?shade(c,1.08):n.y<-.2?shade(c,.67):c,{capStart:true,capEnd:true});
  }
  private jewel(x:number,y:number,z:number,width:number){
    this.block(x,y,z,width,width,.022,gilt,Math.PI/4);
    this.block(x,y,z+.014,width*.62,width*.62,.018,this.dye,Math.PI/4);
    this.gem(x,y,z+.032,width*.37,width*.42,.036,gold);
  }
  private legs(w:number,d:number,h:number,thick=.096){
    const b=this.block;
    for(const i of sides)for(const j of sides){
      const x=i*(w*.5-thick*.76),z=j*(d*.5-thick*.76);
      b(x,h*.5,z,thick,h,thick,walnut);
      b(x,.046,z,thick*1.3,.092,thick*1.3,oak);
      b(x,.099,z,thick*1.26,.026,thick*1.26,gilt);
      b(x,h*.86,z,thick*1.32,h*.24,thick*1.32,oak);
    }
  }
  private bed(){
    const {w,d,h,id}=this.item,b=this.block,royal=id==='canopy',dy=this.dye;
    const y=royal?1.36:h-.1;
    b(0,.27,0,w-.08,.24,d-.08,walnut);
    b(0,.33,0,w-.04,.041,d-.04,gilt);
    b(0,.4,0,w-.02,.09,d-.02,oak);
    this.pad(0,.514,0,w-.13,.2,d-.19,bone);
    b(0,.5+y*.25,-d*.5+.07,w-.09,y*.73,.11,walnut);
    this.pad(0,.72*y,-d*.5+.135,w-.28,y*.43,.135,cushion(dy));
    b(0,y*.95,-d*.5+.11,w-.12,.07,.2,cut);
    this.jewel(0,y*.84,-d*.5+.2,.105);
    for(const i of sides){
      for(const j of sides){
        const x=i*(w*.5-.083),z=j*(d*.5-.083),top=royal?h-.125:j===1?.59:y;
        b(x,top*.5,z,.13,top,.13,oak);
        for(const p of [.1,top-.03])b(x,p,z,.146,.048,.146,gilt);
        this.gem(x,top+.055,z,.159,.19,.159,gold);
        if(royal){
          b(x,1.32,z,.182,1.83,.19,cushion(dy));
          b(x,1.18,z,.2,.13,.2,gilt);
        }
      }
      if(royal){
        b(0,2.18,i*(d*.5-.076),w,.27,.11,dy);
        b(0,2.06,i*(d*.5-.076),w,.035,.12,gold);
        b(i*(w*.5-.07),2.18,0,.12,.27,d,dy);
      }
    }
    if(royal)b(0,2.32,0,w,.08,d,walnut);
    for(const i of id==='bed'?[0]:sides)this.pad(i*w*.208,.663,-d*.287,id==='bed'?w*.66:w*.39,.178,.45,pearl);
    this.pad(0,.599,.318,w-.1,.137,d-.774,dy);
    this.pad(0,.657,-d*.14+.071,w-.07,.091,.23,shade(dy,1.23));
    for(const p of [.21,.28])b(0,.67,d*.5-p,w-.2,.014,.026,gold);
    for(const i of [-1,0,1])b(i*w*.22,.673,d*.5-.47,.144,.014,.144,i?gilt:gold,0,.785);
  }
  private seating(){
    const {id,w,d,h}=this.item,b=this.block,dy=this.dye;
    const soft=id==='sofa'||id==='armchair'||id==='thornseat',briar=id==='thornseat';
    if(id==='stool'){
      this.lathe(0,0,0,[[0,.235],[.054,.235],[.12,.085],[.19,.057],[.26,.088],[.37,.074]],walnut);
      this.pot(0,.22,0,.165,.03,gilt);
      this.pot(0,.365,0,w,.068,cut);
      this.pot(0,.424,0,w-.028,.072,dy);
      return;
    }
    this.legs(w,d,.344,.083);
    b(0,.323,0,w-.043,.12,d-.041,oak);
    b(0,.35,d*.5-.022,w-.084,.026,.033,gilt);
    if(id==='bench'){
      for(const i of [-1,0,1])b(0,.416,i*.197,w,.088,.187,i?cut:oak);
      for(const i of sides)b(i*.65,.423,0,.082,.083,d,dy);
      return;
    }
    if(soft){
      const back=briar?1.05:h;
      this.pad(0,(back+.41)*.5,-d*.38,w-.09,back-.41,.221,cushion(dy));
      for(const i of id==='sofa'?sides:[0]){
        const x=i*w*.202,s=id==='sofa'?w*.398:w-.307;
        this.pad(x,.39,.071,s,.138,d-.184,shade(dy,1.12));
        this.pad(x,.716,-d*.277,s,briar?.647:.478,.16,dy);
        for(const j of sides)this.gem(x+j*s*.24,.776,-d*.182,.036,.036,.03,gold);
      }
      for(const i of sides){
        const x=i*(w*.5-.08);
        this.pad(x,.471,0,.153,.341,d,cushion(dy));
        this.pad(x,.641,0,.177,.091,d,shade(dy,1.19));
        this.jewel(x,.491,d*.46,.063);
        if(briar)this.lathe(x,.613,-.31,[[0,.088],[.43,.074,i*.043],[.66,.049],[.837,.005,-i*.071]],bone,6);
      }
      if(briar)this.jewel(0,1.039,-d*.274,.123);
      return;
    }
    this.pad(0,.418,0,w-.026,.084,d-.027,dy);
    for(const i of sides){
      const x=i*(w*.5-.063);
      b(x,.695,-d*.5+.052,.078,.65,.081,walnut);
      this.gem(x,1.022,-d*.5+.052,.094,.127,.094,gilt);
    }
    for(let k=0;k<3;k++)b(0,.652+k*.14,-d*.5+.058,w-.085,.101,.064,k===2?cut:oak);
    if(id==='garden')for(let k=-2;k<=2;k++)b(.232*k,.79,-d*.5+.019,.071,.412,.034,teal);
    this.jewel(0,.923,-d*.5+.101,.071);
  }
  private drawer(x:number,y:number,z:number,w:number,h:number,door=false){
    const b=this.block;
    b(x,y,z,w,h,.062,oak);
    b(x,y,z+.034,w-.067,h-.063,.025,cut);
    b(x,y,z+.049,w-.102,h-.099,.019,door?cushion(this.dye):mix(this.dye,walnut,.68));
    for(const i of w>.88?sides:[0]){
      const u=x+i*w*.27;
      b(u,y,z+.064,.08,.08,.028,brass,.785);
      this.gem(u,y,z+.099,.076,.076,.092,gold);
    }
  }
  private table(){
    const {w,d,h,id}=this.item,b=this.block,desk=id==='desk',work=id==='forge';
    const y=work?.854:h;
    this.legs(w,d,y-.1);
    b(0,y-.15,0,w-.111,.146,d-.111,walnut);
    b(0,y-.068,0,w,.035,d,brass);
    const boards=Math.round(d/.17);
    for(let i=0;i<boards;i++)b(0,y-.03,(i+.5-boards*.5)*d/boards,w,.06,d/boards-.004,i%2?oak:cut);
    for(const i of sides){
      b(i*(w*.5-.127),y-.068,0,.078,.136,d+.014,this.dye);
      this.gem(i*(w*.5-.127),y-.073,d*.5+.012,.043,.043,.027,gold);
      if(desk)this.drawer(i*.331,y-.188,d*.5-.077,.65,.19);
    }
    if(work){
      b(0,1.113,-.4,w-.1,.574,.068,walnut);
      b(0,1.118,-.35,w-.185,.441,.045,oak);
      b(0,1.342,-.32,w-.095,.052,.088,gilt);
      for(let i=-3;i<=3;i++){
        const x=i*.191;
        b(x,1.111,-.303,.04,.283,.053,i%2?cut:this.dye);
        b(x,1.223,-.303,i%2?.157:.08,.074,.064,i%2?slate:iron);
      }
      b(.58,.9,.115,.431,.092,.331,iron);
      b(.58,.97,.115,.174,.063,.239,rock);
      b(-.576,.89,.19,.413,.073,.189,cut);
    }
  }
  private cabinet(){
    const {id,w,d,h}=this.item,b=this.block,library=id==='shelf',china=id==='cupboard';
    this.legs(w,d,.155,.084);
    if(!library&&!china)b(0,h*.506,-.026,w-.15,h-.177,d-.124,walnut);
    for(const i of sides){
      const x=i*(w*.5-.074);
      b(x,h*.51,0,.096,h-.117,d-.066,oak);
      b(x,h*.51,d*.5-.027,.036,h-.26,.032,cut);
      for(const y of [.16,h-.13])b(x,y,0,.113,.052,d-.036,gilt);
    }
    for(const y of [.115,h-.046])b(0,y,0,w,.092,d,id==='counter'?rock:oak);
    b(0,h-.09,0,w-.032,.024,d-.012,gilt);
    if(library||china){
      const bottom=china?.737:.179,count=china?3:4,gap=(h-.106-bottom)/count;
      b(0,h*.511,-d*.458,w-.137,h-.19,.024,dark);
      if(china)b(0,.434,-.026,w-.165,.536,d-.13,walnut);
      for(let k=0;k<count;k++){
        const y=bottom+k*gap;
        b(0,y,.051,w-.186,.046,d-.105,cut);
        if(china){
          for(let j=-1;j<=1;j++){
            const x=j*.328;
            this.disk(x,y+.17,.12,.292,.064,bone);
            this.a.prim(UNIT.cyl,x,y+.17,.157,.234,.021,.234,this.dye,half);
            this.a.prim(UNIT.cyl,x,y+.17,.17,.184,.013,.184,pearl,half);
            b(x,y+.17,.188,.065,.065,.023,gilt,.785);
          }
        }else{
          const paints=[this.dye,0x476750,0x2c4455,0x774834,0xd49347,0x782837];
          for(let i=0;i<10;i++){
            const x=(i-4.5)*.107,s=.212+((i*3+k*5)%7)*.019;
            b(x,y+s*.5+.022,.111,.092,s,.214,paints[(k+i*5)%6]);
            b(x,y+s-.025,.221,.078,.019,.012,gold);
            if(i%3===1)b(x,y+.082,.221,.063,.024,.012,bone);
          }
        }
      }
      if(china)this.drawer(0,.437,.249,w-.258,.522);
    }else if(id==='wardrobe'){
      for(const i of sides){
        this.drawer(i*.301,1.039,d*.5-.066,.575,1.685,true);
        this.jewel(i*.301,1.533,d*.5+.009,.196);
      }
    }else{
      const n=id==='nightstand'?2:3,gap=(h-.262)/n;
      for(let i=0;i<n;i++)this.drawer(0,.158+gap*(i+.5),d*.5-.066,w-.26,gap-.019);
    }
  }
  private trunk(){
    const b=this.block;
    b(0,.242,0,1.05,.469,.606,walnut);
    for(let i=0;i<3;i++)b(0,.118+i*.12,0,1.071,.11,.624,i===1?oak:cut);
    this.a.prim(UNIT.cyl,0,.45,0,.389,1.034,.614,this.dye,0,0,half);
    for(const i of sides){
      const x=i*.387;
      this.a.prim(UNIT.cyl,x,.45,0,.44,.084,.65,brass,0,0,half);
      b(x,.235,0,.084,.47,.644,brass);
      for(const y of [.082,.373])this.gem(x,y,.327,.044,.044,.032,gold);
    }
    for(const y of [.04,.45])b(0,y,0,1.097,.055,.648,iron);
    b(0,.414,.329,.156,.207,.056,gilt);
    this.disk(0,.424,.365,.058,.041,dark);
  }
  private potPlant(){
    const {id,w,d}=this.item,b=this.block,dy=this.dye;
    const flowers=(x:number,y:number,z:number,s:number)=>{
      for(let i=0;i<6;i++){
        const angle=turn*i/6;
        const u=x+Math.cos(angle)*s*.128,v=y+s*(.128+.087*(i%3)),t=z+Math.sin(angle)*s*.114;
        this.rod([x,y,z],[u,v,t],s*.017,0x416336);
        this.gem((x+u)*.5,v-.067*s,t,.134*s,.065*s,.102*s,i%2?0x739033:0x346440,(i-2)*.365);
        this.gem(u,v,t,s*.119,s*.103,s*.124,[0xff9139,0xe34842,0xffedb7][i%3]);
        this.gem(u,v+.03*s,t+.021*s,.056*s,.05*s,.062*s,gold);
      }
    };
    if(id==='planter'){
      b(0,.168,0,w-.049,.321,d-.051,walnut);
      for(let i=0;i<3;i++)b(0,.074+.102*i,0,w-.034,.09,d-.032,i%2?oak:dy);
      for(const s of sides)b(s*.464,.161,0,.063,.322,d,brass);
      for(let i=-1;i<=1;i++)flowers(.392*i,.313,0,1.1);
      return;
    }
    if(id==='flowers'||id==='vase'){
      const vase=id==='vase',r=vase?.152:.099;
      this.lathe(0,0,0,[[0,r*.66],[.053,r*.72],[.137,r],[.227,r*.83],[.274,r*.48],[.317,r*.52]],dy);
      this.pot(0,.175,0,r*1.97,.028,gilt);
      this.pot(0,.306,0,r*1.26,.033,gilt);
      this.pot(0,.325,0,r,.014,dark);
      if(!vase)flowers(0,.291,0,.792);
      return;
    }
    if(id==='bonsai'){
      this.pot(0,.042,0,.359,.084,dy,.241);
      this.pot(0,.079,0,.377,.02,gilt,.257);
      this.pot(0,.093,0,.337,.018,dark,.219);
      this.lathe(.032,.091,0,[[0,.042],[.088,.027,-.095],[.176,.019,.027],[.314,.011,-.033]],walnut,6);
      for(const [x,y,r] of [[-.134,.257,.19],[.16,.312,.211],[-.084,.394,.165],[.041,.46,.22]]){
        this.rod([0,y-.099,0],[x,y,0],.022,oak);
        this.gem(x,y,0,r,.077,r*.78,0x325940);
        this.gem(x-.031,y+.027,.004,r*.93,.082,r,0x59813d);
      }
      return;
    }
    this.lathe(0,0,0,[[0,.161],[.061,.162],[.32,.234],[.359,.212]],dy);
    this.pot(0,.316,0,.491,.056,clay);
    this.pot(0,.277,0,.447,.026,gilt);
    this.pot(0,.358,0,.407,.028,dark);
    if(id==='plant'){
      for(let i=0;i<13;i++){
        const t=turn*i/13,r=i%2?.263:.182,h=i%2?.682:.852;
        const x=Math.cos(t)*r,z=Math.sin(t)*r;
        const v:V3=[x*.68,h,z*.68],offset:V3=[z*.33,0,-x*.33];
        const l:V3=[v[0]-offset[0],v[1]-.05,v[2]-offset[2]],p:V3=[v[0]+offset[0],v[1]-.05,v[2]+offset[2]];
        const c=[0x3e7738,0x95b43e,0x538431][i%3];
        fin(this.a,l,p,[0,.327,0],.023,c);
        fin(this.a,p,l,[x,h-.13,z],.023,shade(c,1.23));
      }
    }else{
      const top=1.57;
      this.lathe(0,.324,0,[[0,.062],[top*.29,.05,-.091],[top*.71,.026,.052]],walnut,6);
      for(let i=0;i<7;i++){
        const t=i*2.4,rad=i?.312:0;
        const x=Math.cos(t)*rad,y=top*(i?.746+.074*(i%3):1.09),z=Math.sin(t)*rad;
        this.rod([-.06,top*.57,0],[x,y,z],.05,oak);
        this.gem(x,y,z,.593,.69,.581,[0x3d7148,0x77a938,0x90a736][i%3]);
        this.gem(x+.014,y-.072,z+.26,.153,.164,.151,i%2?0xffb32f:0xd74129);
        this.gem(x*1.662,y-.155,z*1.683,.161,.142,.159,0xf34d2c);
      }
    }
  }
  private crockery(){
    const {id}=this.item,dy=this.dye,b=this.block;
    if(id==='books'){
      for(let i=0;i<3;i++){
        const c=[teal,oak,dy][i],y=.035+.072*i,r=[.062,-.151,.025][i];
        b(0,y,0,.322,.056,.225,bone,0,r);
        for(const s of sides)b(0,y+s*.031,0,.331,.012,.239,c,0,r);
        b(.118*Math.sin(r),y,.118*Math.cos(r),.333,.068,.027,c,0,r);
        b(-.086,y,.139,.026,.069,.013,gilt,0,r);
      }
    }else if(id==='globe'){
      this.lathe(0,0,0,[[0,.174],[.039,.174],[.094,.059],[.121,.041]],walnut);
      this.pot(0,.053,0,.313,.019,gilt);
      this.a.prim(UNIT.ico1,0,.303,0,.357,.357,.357,0x3d879b);
      this.rod([-.087,.095,0],[.093,.526,0],.022,gilt);
      for(let i=0;i<5;i++){
        const t=i*1.25;
        this.gem(Math.cos(t)*.116,.304+(i%2?.053:-.042),Math.sin(t)*.122,.164,.169,.141,0x749643,.5*i);
      }
      this.a.prim(UNIT.cyl16,0,.303,0,.384,.022,.384,dy,0,0,-.386);
      this.gem(.095,.531,0,.041,.061,.041,gold);
    }else{
      this.pot(0,.018,0,.517,.036,oak,.347);
      this.lathe(0,.036,-.022,[[0,.069],[.067,.109],[.14,.102],[.179,.056],[.195,.067]],dy);
      this.pot(0,.235,-.022,.148,.029,gilt);
      this.gem(0,.268,-.022,.062,.052,.062,bone);
      this.rod([.053,.098,-.022],[.176,.17,-.022],.056,dy);
      this.rod([.166,.161,-.022],[.193,.225,-.022],.044,gilt);
      this.rod([-.065,.192,-.022],[-.174,.169,-.022],.031,brass);
      this.rod([-.174,.169,-.022],[-.078,.092,-.022],.032,brass);
      for(const i of sides){
        this.pot(i*.146,.085,.067,.096,.094,bone);
        this.pot(i*.146,.128,.067,.101,.014,gilt);
        this.pot(i*.146,.138,.067,.081,.011,oak);
      }
    }
  }
  private hearth(){
    const b=this.block,dy=this.dye;
    b(0,.104,0,1.61,.208,.723,slate);
    b(0,.663,-.264,1.414,.986,.136,ink);
    b(0,1.088,-.055,1.423,.217,.51,rock);
    b(0,1.246,-.025,1.456,.135,.543,dy);
    this.jewel(0,1.219,.251,.119);
    b(0,1.381,0,1.609,.139,.72,oak);
    b(0,1.324,0,1.575,.033,.729,gilt);
    for(const i of sides){
      for(let k=0;k<4;k++)b(i*.556,.315+.221*k,-.071,.344,.212,.565,k%2?rock:slate);
      b(i*.301,.241,.164,.089,.184,.167,iron);
      b(0,.333,.012,.722,.123,.107,walnut,i*.176);
    }
    if(this.on)for(let i=-2;i<=2;i++){
      this.light(i*.11,.492,.032,.221,.548-.09*Math.abs(i),.213,0xff7921);
      this.light(i*.09,.459,.105,.119,.339-.058*Math.abs(i),.155,0xffde4a);
    }
    b(0,.397,.231,.772,.038,.041,iron);
    for(let i=-2;i<=2;i++)b(i*.171,.368,.232,.043,.246,.041,iron);
  }
  private crystal(y:number,size:number,c:number){
    for(const j of [-1,0,1]){
      const x=size*.241*j,s=size*(j?.723:1);
      const body=(this.on||this.item.action!=='light')?c:slate;
      this.lathe(x,y,j*.084*size,[[0,s*.143],[s*.618,s*.151,j*s*.101],[s*.91,.003,j*s*.117]],body,6);
      this.gem(x,y+.129*size,size*.132,.258*size,.312*size,.17*size,this.dye);
    }
  }
  private lights(){
    const {id}=this.item,b=this.block,dy=this.dye;
    if(id==='candle'){
      this.pot(0,.023,0,.22,.046,dy);
      this.pot(0,.057,0,.126,.04,gilt);
      this.pot(0,.162,0,.084,.183,bone);
      this.pot(0,.26,0,.014,.034,iron);
      if(this.on)this.light(0,.304,0,.058,.109,.059,0xffb840);
      return;
    }
    if(id==='frostlamp'){
      this.pot(0,.043,0,.36,.086,dy);
      this.pot(0,.098,0,.33,.041,gilt);
      this.crystal(.109,.47,0x92dffd);
      this.light(0,.243,.032,.133,.261,.133,0x70ecff);
      return;
    }
    if(id==='amber'||id==='pearl'){
      const water=id==='pearl',base=water?teal:slate,r=water?.29:.421;
      this.lathe(0,0,0,[[0,r],[.104,r],[.16,r*.59],[.51,r*.432],[.618,r*.781],[.749,r]],base);
      this.pot(0,.151,0,r*1.45,.077,dy);
      this.pot(0,.572,0,r*1.28,.052,brass);
      this.pot(0,.743,0,r*2.09,.082,gilt);
      for(let k=0;k<8;k++){
        const angle=k*turn/8;
        this.gem(Math.sin(angle)*r,.807,Math.cos(angle)*r,r*.41,r*.913,r*.42,dy);
      }
      if(!water)this.crystal(.774,.565,0xe8812a);
      this.light(0,.936,0,r*1.47,water?.437:.338,r*1.47,water?0xa8eeff:0xff9625);
      return;
    }
    const wall=id==='sconce',garden=id==='beacon',r=wall?.118:garden?.192:.154;
    const y=wall?.326:garden?1.42:1.279;
    if(wall)b(0,.317,-.153,.209,.532,.068,dy);
    else{
      this.lathe(0,0,0,[[0,r*1.284],[.086,r*1.171],[.141,r*.596],[.251,r*.398],
        [y-.369,r*.289],[y-.22,r*.739]],garden?slate:walnut);
      for(const v of [.19,y-.332])this.pot(0,v,0,r*1.052,.062,gilt);
    }
    for(const i of sides){
      b(0,y+i*.208,0,r*2.273,.068,r*2.273,brass);
      b(0,y+i*.164,0,r*2.102,.024,r*2.102,gold);
      for(const j of sides)b(i*r*.883,y,j*r*.883,.029,.392,.029,iron);
    }
    this.light(0,y,0,r*2.03,.424,r*2.03,0xffba43);
    this.a.prim(UNIT.cone4,0,y+.317,0,r*4.13,.201,r*4.13,dy,0,.785);
    this.gem(0,y+.428,0,.071,.128,.071,gilt);
  }
  private fountain(){
    const dy=this.dye;
    this.lathe(0,0,0,[[0,.519],[.114,.519],[.168,.435],[.316,.587]],rock,12);
    this.pot(0,.309,0,1.18,.092,dy);
    this.pot(0,.362,0,1.083,.04,0x5497b9);
    this.lathe(0,.338,0,[[0,.214],[.154,.074],[.263,.094],[.393,.372]],slate);
    this.pot(0,.737,0,.759,.064,gilt);
    this.pot(0,.766,0,.688,.031,0x589bd2);
    for(let j=0;j<6;j++){
      const t=j*turn/6;
      this.rod([.35*Math.sin(t),.759,.35*Math.cos(t)],[.415*Math.sin(t),.349,.415*Math.cos(t)],.042,0x9ce1ef);
    }
    this.lathe(0,.774,0,[[0,.135],[.273,.055],[.351,.145]],rock);
    this.gem(0,1.124,0,.169,.213,.169,gold);
  }
  private carpet(){
    const {id,w,d}=this.item,b=this.block,winter=id==='winterrug';
    const base=winter?0x325589:cushion(this.dye),edge=winter?0x93ddf3:gilt;
    const s=Math.min(w,d);
    b(0,.004,0,w-.106,.008,d,base);
    b(0,.009,0,w-.202,.004,d-.118,edge);
    b(0,.012,0,w-.246,.005,d-.166,this.dye);
    b(0,.015,0,w-.349,.004,d-.269,base);
    for(const i of sides){
      for(let k=-6;k<=6;k++)b(i*(w*.5-.038),.006,k*d/13,.078,.008,d*.035,bone);
      for(const j of sides)b(i*(w*.5-.244),.018,j*(d*.5-.216),s*.063,.004,s*.063,edge,0,.785);
      for(let k=-3;k<=3;k++)b(k*w*.093,.018,i*(d*.5-.223),.053,.004,.053,bone,0,.785);
    }
    if(winter){
      for(let k=0;k<3;k++)b(0,.018,0,s*.659,.003,.037,edge,0,k*Math.PI/3);
      for(let k=0;k<6;k++)b(s*.297*Math.cos(k*turn/6),.021,s*.297*Math.sin(k*turn/6),.089,.003,.089,pearl,0,.785);
    }else{
      for(const i of [-1,0,1]){
        const q=i?.159:.279;
        b(i*w*.246,.018,0,s*q,.004,s*q,edge,0,.785);
        b(i*w*.246,.02,0,s*q*.79,.004,s*q*.79,this.dye,0,.785);
        b(i*w*.246,.022,0,s*q*.44,.004,s*q*.44,gold,0,.785);
      }
    }
  }
  private drapes(){
    const {w,h,id}=this.item,b=this.block,dy=this.dye;
    b(0,h-.065,-.026,w,.056,.052,brass);
    b(0,h-.182,.007,w-.187,.227,.094,cushion(dy));
    b(0,h-.274,.057,w-.191,.036,.034,gold);
    for(const i of sides){
      this.gem(i*(w*.5-.035),h-.066,-.024,.137,.138,.157,gilt);
      const span=this.on?w*.197:w*.462,x=(w*.466-span*.5)*i;
      for(let k=0;k<6;k++){
        const u=x+i*(k-2.5)*span/6,z=k%2?.014:-.016;
        b(u,h*.478,z,span*.175,h*.894,.073,k%2?dy:cushion(dy));
        b(u,.056,z+.042,span*.175,.034,.027,id==='stormsilk'?0xa7deec:gold);
        if(id==='stormsilk')this.gem(u,h-.186,.081,.086,.159,.035,0x8bdffc,.333*i);
      }
      if(this.on){
        b(x,h*.412,.022,span+.021,.081,.122,gilt);
        this.gem(x,h*.399,.093,.106,.142,.067,pearl);
      }
    }
  }
  private frame(color:number){
    const {w,h}=this.item,b=this.block;
    b(0,h*.5,-.032,w,h,.051,walnut);
    b(0,h*.5,-.004,w-.063,h-.063,.027,gilt);
    b(0,h*.5,.012,w-.107,h-.107,.021,color);
    for(const i of sides)for(const j of sides)b(i*(w*.5-.047),h*.5+j*(h*.5-.047),.021,.058,.058,.036,this.dye,.785);
  }
  private frameArt(){
    const {id,w,h}=this.item,b=this.block,dy=this.dye;
    if(id==='mirror'){
      this.frame(0x7fa8c3);
      for(const i of sides)b(i*.093,h*.5,.037,i===1?.078:.033,.823,.02,0xc2e2ef,-.391);
      this.jewel(0,h-.082,.047,.101);
    }else if(id==='painting'){
      this.frame(0xec9154);
      this.disk(.323,.633,.036,.229,.024,gold);
      for(let k=0;k<5;k++){
        const x=(k-2)*.216,y=.531+.163*Math.sin(2.278*k),z=.056+k*.008;
        fin(this.a,[x-.247,.239,z],[x+.247,.239,z],[x,y,z],.014,k%2?slate:0x755273);
        fin(this.a,[x-.056,y-(y-.239)*.24,z+.01],[x+.056,y-(y-.239)*.24,z+.01],[x,y,z+.01],.012,bone);
      }
      b(0,.156,.076,w-.167,.177,.038,0x477895);
      for(const i of sides)for(let k=0;k<4;k++){
        const u=(.321+.082*k)*i,v=.274+.063*Math.sin(k*6.9);
        fin(this.a,[u-.082,.072,.103],[u+.082,.072,.103],[u,v*1.67,.103],.022,k%2?teal:0x244535);
      }
    }else if(id==='study'){
      this.frame(0x213638);
      for(const i of sides){
        this.gem(.193*i,.571,.056,.452,.263,.062,dy,.543*i);
        this.gem(.145*i,.363,.052,.244,.196,.052,gilt,-.711*i);
        this.disk(.221*i,.599,.087,.116,.017,gold);
        this.disk(.221*i,.599,.101,.066,.012,ink);
        this.rod([0,.589,.061],[.091*i,.742,.063],.017,gold);
        this.rod([.134*i,.361,.063],[.293*i,.224,.063],.019,dy);
      }
      this.gem(0,.455,.091,.093,.389,.063,bone);
      b(0,.134,.038,.277,.059,.021,gilt);
    }else if(id==='map'){
      this.frame(0xeac995);
      for(let k=0;k<5;k++){
        const x=(k-2)*.249,y=.59+Math.cos(k*1.621)*.118;
        this.gem(x,y,.028,.359,.261,.046,k%2?0xa8a46a:0xbd985e);
        b(x,y-.141,.061,.308,.029,.018,0x468ca2,.55*Math.sin(k*1.789));
        this.gem(x,y-.133,.085,.059,.075,.055,dy);
      }
      this.jewel(-.525,.239,.036,.154);
      for(let k=0;k<3;k++)b(.252,.161+k*.047,.041,.584-.092*k,.011,.019,oak);
    }else{
      this.frame(ink);
      for(const i of [-1,0,1]){
        const x=i*.229;
        b(x,.436,.053,.133,.217,.037,i?teal:dy);
        b(x,.441,.071,.029,.207,.012,bone);
        this.disk(x,.294,.078,.167,.042,gilt);
        this.disk(x,.294,.104,.12,.019,i?gold:pearl);
        b(x,.294,.125,.052,.052,.024,brass,.785);
      }
      b(0,.156,.035,.413,.039,.025,gilt);
    }
  }
  private hanging(){
    const {id,w,h}=this.item,b=this.block,dy=this.dye;
    const cloth=id!=='shield',point=id==='pennant';
    const outline=(s:number,z:number,c:number)=>{
      const marks=point?[[0,.166],[-.374,0],[-.374,.917],[.374,.917],[.374,0]]:
        [[0,0],[.418,.236],[.418,.91],[-.418,.91],[-.418,.236]];
      const verts:V3[]=marks.map(([u,v])=>[u*w*s,((v-.44)*s+.44)*h,z]);
      if(point)verts.reverse();
      plate(this.a,verts,[0,0,1],.028,c);
    };
    outline(1,-.022,gilt);
    outline(.937,.008,dy);
    if(cloth){
      b(0,h*.92,-.021,w,.047,.061,brass);
      for(const i of sides){
        this.gem(i*(w*.5-.021),h*.92,-.021,.087,.095,.098,gold);
        b(i*w*.33,h*.884,.015,.054,.122,.037,oak);
      }
    }
    if(id==='banner'){
      for(const s of sides){
        fin(this.a,[0,h*.357,.045],[0,h*.647,.045],[s*w*.252,h*.576,.045],.029,gold);
        fin(this.a,[s*w*.079,h*.59,.049],[s*w*.217,h*.539,.049],[s*w*.286,h*.739,.049],.03,gold);
        b(s*w*.083,h*.528,.074,.097,.029,.018,dark,s*.517);
        for(let j=0;j<4;j++)this.gem(s*w*(.079+.051*j),h*(.222+.033*j),.049,.043,.108,.02,gold,s*.418);
      }
      this.gem(0,h*.403,.078,.062,.057,.027,dark);
    }else if(point){
      this.jewel(0,h*.478,.059,.209);
      for(const s of sides)for(let k=0;k<4;k++)
        this.gem(s*w*(.112+.041*k),h*(.329+.085*k),.059,.097,.212,.038,gold,-s*.63);
    }else{
      this.gem(0,.473,.061,.367,.422,.143,gold);
      b(0,.581,.076,.377,.091,.114,brass);
      b(.026,.692,.053,.056,.173,.061,gilt,-.366);
      this.gem(-.104,.73,.056,.234,.103,.082,gold,-.386);
    }
  }
  private clock(){
    const dy=this.dye,b=this.block;
    b(0,.332,-.041,.26,.581,.071,walnut);
    b(0,.292,.005,.15,.502,.051,dy);
    b(0,.279,.044,.028,.326,.029,gold);
    this.disk(0,.144,.063,.174,.044,gilt);
    this.disk(0,.716,0,.71,.12,oak);
    this.disk(0,.716,.064,.65,.046,gilt);
    this.disk(0,.716,.097,.561,.029,pearl);
    for(let i=0;i<12;i++){
      const t=i*turn/12;
      b(.236*Math.sin(t),.716+.236*Math.cos(t),.118,.019,.048,.023,walnut,-t);
    }
    b(.082,.764,.139,.193,.028,.018,ink,.527);
    b(-.059,.76,.14,.149,.037,.018,ink,-.59);
    this.disk(0,.716,.147,.069,.025,dy);
  }
  private lute(){
    const b=this.block;
    this.gem(0,.363,0,.724,.712,.32,oak);
    this.disk(0,.369,.083,.604,.079,cut,.641);
    this.disk(0,.39,.127,.169,.029,dark);
    b(0,.854,.061,.11,.702,.094,walnut);
    b(0,1.16,.067,.161,.196,.114,this.dye);
    b(0,.227,.139,.252,.043,.027,brass);
    for(let i=-2;i<=2;i++)b(i*.021,.681,.155,.007,.907,.007,bone);
    for(const i of sides)for(let j=0;j<3;j++)this.gem(i*.092,1.102+j*.059,.084,.075,.042,.056,gold);
  }
  private armour(){
    const b=this.block,dy=this.dye;
    this.pot(0,.052,0,.649,.104,walnut);
    this.pot(0,.109,0,.579,.043,gilt);
    this.pot(0,.784,0,.092,1.387,oak);
    b(0,1.108,0,.809,.082,.104,oak);
    for(const i of sides){
      b(i*.118,.553,-.128,.233,.948,.14,dy,-i*.123);
      b(i*.174,.119,-.128,.233,.041,.147,gilt,-i*.123);
      for(let j=0;j<3;j++){
        this.gem(i*(.319+.014*j),1.194-.078*j,.019,.282,.214,.411,j%2?gilt:slate,-i*.473);
      }
    }
    this.lathe(0,.627,0,[[0,.274],[.153,.213],[.453,.326],[.569,.301],[.641,.152]],slate);
    this.pot(0,.721,0,.528,.068,walnut);
    this.pot(0,.813,0,.482,.037,gilt);
    this.pot(0,1.253,0,.356,.047,gilt);
    this.jewel(0,1.036,.302,.141);
    this.lathe(0,1.321,0,[[0,.177],[.163,.187],[.239,.134],[.275,.046]],iron);
    this.pot(0,1.424,0,.391,.037,gold);
    b(0,1.372,.181,.047,.135,.044,gilt);
    this.gem(0,1.597,-.058,.071,.208,.463,dy);
  }
  private plaque(){
    const {id,h}=this.item,b=this.block,dy=this.dye;
    const horn=id==='thornback',scale=id==='tidebreaker';
    const y=h*.5,r=horn?.81:scale?1.03:.763,z=horn?-.143:-.072;
    this.disk(0,y,z,r,.092,walnut);
    this.disk(0,y,z+.048,r-.063,.038,gilt);
    this.disk(0,y,z+.081,r-.126,.041,cushion(dy));
    b(0,.122,z+.101,.422,.096,.046,brass);
    b(0,.123,z+.128,.326,.039,.023,gold);
    if(horn){
      for(const i of sides){
        // Twin curved casts wrapped with brass at the base.
        this.lathe(i*.081,.172,-.067,[[0,.104],[.097,.123,i*.147,.101],
          [.282,.109,i*.317,.182],[.509,.074,i*.431,.183],[.673,.036,i*.486,.124],[.798,.004,i*.45,.081]],bone);
        this.gem(i*.142,.23,.026,.254,.181,.282,gilt,i*.586);
        this.gem(i*.23,.294,.102,.251,.088,.218,brass,i*.636);
      }
      this.jewel(0,.491,-.011,.146);
    }else if(scale){
      for(let k=0;k<3;k++)for(let j=0;j<=k;j++){
        const x=(j-k*.5)*.207,v=.38+k*.171,t=.041+k*.029;
        const pts:V3[]=[[x,v-.132,t],[x+.129,v-.038,t],[x+.095,v+.097,t],[x-.095,v+.097,t],[x-.129,v-.038,t]];
        plate(this.a,pts,[0,0,1],.022,[0x45b4ba,0x4288a2,0x96e1de][k]);
        b(x,v,t+.014,.071,.071,.018,bone,.785);
      }
    }else{
      this.rod([-.173,.184,.071],[.151,1.132,.071],.032,gold);
      for(let j=0;j<8;j++){
        const x=-.096+.032*j,v=.397+.089*j;
        for(const s of sides){
          const span=(.208-.013*j)*(s===1?.826:1);
          fin(this.a,[x,v,.053],[x+.028,v+.127,.053],[x+s*span,v+.147-s*.057,.053],.044,
            [0x91d0e2,0x7764b9,0xbb90f4,0x8c82ef][j%4]);
        }
      }
    }
  }
  private monument(){
    const {id,w}=this.item,b=this.block,dy=this.dye;
    const titan=id==='worldbreaker',ice=id==='frostfang';
    const c=ice?0x386b99:titan?0x46274c:slate,light=ice?0x99f5ff:titan?0xff613c:0xffb544;
    this.pot(0,.052,0,w,.104,iron);
    this.pot(0,.11,0,w*.908,.046,gilt);
    this.pot(0,.213,0,w*.839,.169,dy);
    this.pot(0,.316,0,w*.923,.079,brass);
    this.jewel(0,.214,w*.416,.091);
    if(ice){
      this.pot(0,.389,0,.611,.089,slate);
      this.crystal(.432,.891,0x6bc8ef);
      this.gem(0,.769,.122,.134,.161,.125,light);
      return;
    }
    for(const i of sides){
      this.gem(i*.142,.494,.027,.319,.316,.401,rock);
      this.gem(i*.354,.869,.043,.246,.55,.299,c,i*.297);
      this.gem(i*.399,.707,.091,.261,.292,.292,rock);
      this.gem(i*.319,1.061,-.034,.353,.319,.411,c,.38*i);
      this.gem(i*.313,1.142,.056,.211,.304,.205,light,-.31*i);
      this.gem(i*.313,1.177,.026,.221,.271,.254,rock,-.31*i);
      if(titan)this.lathe(i*.159,1.124,0,[[0,.113],[.194,.079,i*.113],[.479,.006,i*.086]],gilt,6);
    }
    this.gem(0,.857,0,.688,.727,.535,c);
    this.gem(0,.897,.211,.372,.421,.191,brass);
    this.gem(0,.897,.251,.22,.323,.176,light);
    this.gem(0,1.207,.046,.391,.371,.389,rock);
    b(0,1.176,.212,.241,.052,.053,ink);
    for(const i of sides)b(i*.051,1.176,.244,.058,.027,.023,light,.194*i);
    if(titan)this.gem(0,1.412,0,.184,.593,.218,light);
  }
  private miniature(){
    const dy=this.dye,b=this.block;
    if(this.item.id==='cup'){
      this.pot(0,.028,0,.245,.056,walnut);
      this.pot(0,.073,0,.207,.048,dy);
      this.lathe(0,.095,0,[[0,.087],[.046,.059],[.079,.031],[.124,.034],[.185,.109],[.352,.113]],gilt);
      this.pot(0,.448,0,.245,.028,gold);
      this.pot(0,.465,0,.194,.014,brass);
      for(const i of sides){
        this.rod([i*.102,.409,0],[i*.192,.388,0],.027,gold);
        this.rod([i*.192,.388,0],[i*.164,.297,0],.023,gold);
        this.rod([i*.164,.297,0],[i*.083,.279,0],.024,gold);
      }
      this.jewel(0,.346,.116,.052);
    }else{
      b(0,.027,0,.526,.054,.408,walnut);
      b(0,.053,0,.506,.021,.394,teal);
      b(0,.133,0,.403,.145,.277,rock);
      b(0,.203,0,.379,.033,.301,bone);
      b(0,.117,.147,.089,.119,.025,oak);
      for(const i of sides)for(const j of sides){
        const x=i*.182,z=j*.125;
        this.pot(x,.163,z,.109,.217,bone);
        this.pot(x,.253,z,.125,.047,brass);
        this.a.prim(UNIT.cone,x,.317,z,.138,.139,.138,dy);
        b(x,.202,z+.052,.022,.055,.016,ink);
      }
      this.pot(0,.278,0,.164,.152,bone);
      this.a.prim(UNIT.cone,0,.394,0,.216,.152,.216,slate);
      this.gem(0,.474,0,.039,.076,.041,gold);
    }
  }
  build(){
    switch(this.item.id){
      case 'bed':case 'double':case 'canopy':return this.bed();
      case 'sofa':case 'armchair':case 'chair':case 'bench':case 'stool':case 'garden':case 'thornseat':return this.seating();
      case 'table':case 'desk':case 'lowtable':case 'forge':return this.table();
      case 'wardrobe':case 'nightstand':case 'dresser':case 'cupboard':case 'shelf':case 'counter':return this.cabinet();
      case 'chest':return this.trunk();
      case 'plant':case 'planter':case 'flowers':case 'vase':case 'bonsai':case 'tree':return this.potPlant();
      case 'books':case 'globe':case 'teapot':return this.crockery();
      case 'fireplace':return this.hearth();
      case 'lamp':case 'beacon':case 'candle':case 'sconce':case 'amber':case 'pearl':case 'frostlamp':return this.lights();
      case 'fountain':return this.fountain();
      case 'rug':case 'winterrug':return this.carpet();
      case 'curtains':case 'stormsilk':return this.drapes();
      case 'mirror':case 'painting':case 'study':case 'map':case 'medals':return this.frameArt();
      case 'banner':case 'shield':case 'pennant':return this.hanging();
      case 'clock':return this.clock();
      case 'lute':return this.lute();
      case 'stand':return this.armour();
      case 'thornback':case 'stormwing':case 'tidebreaker':return this.plaque();
      case 'frostfang':case 'stonemaw':case 'worldbreaker':return this.monument();
      case 'cup':case 'castle':return this.miniature();
      default:throw new RangeError('Missing mesh for '+this.item.id);
    }
  }
}
