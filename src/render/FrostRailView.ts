import { Color, Group, Mesh } from 'three/webgpu';
import { loft, type V3 } from './creatures/Sculpt';
import { GeoAcc, sharedMat, UNIT } from '../world/Geo';
import { frostRailStops, frostPower } from '../world/Frostfall';
import { RailLayer,railZone } from '../world/FrostRailLayer';
import { Finish as T, FrostFinishes } from '../world/FrostFinishes';

const enamel=0x953c2c,ink=0x1d2938,gold=0xe3a043,glass=0x314559,ivory=0xbfac8d,steel=0x647584;
const light=new Color(2.81,1.62,.54),green=new Color(.31,2.42,1.57),red=new Color(3,.18,.09);
const both=[-1,1];
function carriage(panels:FrostFinishes){
  const a=new GeoAcc(),lit=new GeoAcc();
  const profile=(v:number,k:number):V3[]=>[
    [-1.18*k,.55,v],[1.18*k,.55,v],[1.37*k,1.07,v],[1.37*k,2.83,v],
    [1.21*k,3.22,v],[.84*k,3.47,v],[-.84*k,3.47,v],[-1.21*k,3.22,v],[-1.37*k,2.83,v],[-1.37*k,1.07,v]];
  loft(a,[profile(-8,.88),profile(-7.53,1),profile(7.53,1),profile(8,.88)],
    (p,n)=>p.y>3.19?steel:p.y>1.41?ivory:p.y<.7?ink:enamel,{capEnd:true,capStart:true});
  a.box(0,.46,0,2.22,.35,15.82,ink);
  for(const s of both){
    for(const t of both){
      for(const q of [-1,1])a.prim(UNIT.cyl,s*.91,.45,t*5.43+q*.89,.75,.32,.75,ink,0,0,Math.PI/2);
      a.box(s*.55,2.17,t*8.01,.96,1.07,.095,glass);
      panels.face(T.Window,s*.55,2.17,t*8.071,.94,1.042,t,1,1.5);
      a.box(s*.55,1.86,t*8.094,.79,.051,.042,ink,0,0,-s*.32);
      a.box(s*.55,1.63,t*8.101,.086,.21,.078,steel);
      a.prim(UNIT.cyl,s*.84,.93,8.07*t,.42,.23,.42,steel,Math.PI/2);
      a.prim(UNIT.cyl,s*.84,.93,8.18*t,.31,.045,.31,gold,Math.PI/2);
      lit.prim(UNIT.cyl,s*.84,.93,8.2*t,.32,.07,.32,light,Math.PI/2);
      a.box(s*1.39,1.98,t*4.5,.13,2.56,1.95,enamel);
      for(const j of both){
        a.box(s*1.49,2.17,t*4.5+j*.41,.064,1.06,.66,glass);
        panels.side(T.Window,s*1.535,2.17,t*4.5+j*.41,.63,1.028,s);
        a.box(s*1.47,1.46,t*4.5+j*.05,.063,1.67,.065,gold);
      }
    }
    a.box(0,3.03,s*8.02,1.64,.39,.088,ink);
    panels.face(T.Headcode,0,3.03,s*8.082,1.59,.357,s,2.2);
    panels.face(T.Iron,0,2.16,s*8.022,2.39,1.27,s,1.53,1.97);
    a.box(0,2.794,s*8.095,2.38,.069,.16,enamel);
    a.box(0,1.498,s*8.085,2.36,.077,.16,gold);
    panels.face(T.Coach,0,1.11,s*8.024,2.31,.96,s,.51,1.26);
    panels.face(T.Grille,0,.89,s*8.052,.73,.31,s);
    lit.box(0,3.237,s*8.09,1.08,.04,.052,light);
    a.box(0,.64,s*8.14,2.48,.28,.31,steel);
    panels.face(T.Iron,0,.64,s*8.306,2.44,.25,s,.61,1.29);
    a.box(0,.57,s*8.459,.55,.32,.41,ink);
    a.box(s*1.37,1.41,0,.081,.1,15.24,gold);
    panels.side(T.Coach,1.4*s,1.024,0,6.92,.84,s,.65,1.11);
    for(const v of [-6.54,6.54])panels.side(T.Coach,1.4*s,1.024,v,1.95,.84,s,.71,1.13);
    panels.side(T.Iron,1.384*s,2.947,0,14.98,.36,s,.73,.49);
    for(const j of [-4,-2,-1,0,1,2,4]){
      const z=j*1.48;
      a.box(s*1.39,2.21,z,.086,1.23,1.3,glass);
      panels.side(T.Window,1.441*s,2.21,z,1.26,1.19,s,.7,1.27);
      a.box(s*1.44,2.21,z,.051,1.23,.062,steel);
      lit.box(s*1.453,2.53,z,.069,.32,1.21,light);
    }
    panels.side(T.Grille,1.419*s,1.02,-2.2,1.52,.42,s);
    lit.box(s*1.42,3.03,0,.055,.081,14.97,green);
  }
  return [a.build(),lit.build()];
}

function signal(c:Color){
  const a=new GeoAcc();
  a.prim(UNIT.cyl,0,0,0,.26,.19,.26,c);
  a.box(0,-.44,0,.052,.054,.41,c);
  return a.build();
}

/** The two working cars share their geometry. Static platforms, rails and
 * barriers belong to the world so they still work with power cut. Meshes
 * use the parent expedition's shared material and disposal traversal. */
export class FrostRailView {
  private readonly cars:Group[]=[];
  private readonly windows:Mesh[]=[];
  private readonly go:Mesh[]=[];
  private readonly halt:Mesh[]=[];
  private from=-1;
  private start=-Infinity;
  constructor(root:Group){
    const panels=new FrostFinishes();
    const [body,trim]=carriage(panels);
    const finish=panels.mesh('North Gate · carriage enamel');
    const decks={south:new RailLayer('south'),north:new RailLayer('north')};
    root.add(decks.south,decks.north);
    const deck=(z:number)=>railZone(z)==='north'?decks.north.content:decks.south.content;
    for(const stop of frostRailStops){
      const car=new Group(),lights=new Mesh(trim,sharedMat);
      car.name='North Gate shuttle · '+stop.name;
      car.position.set(13,3,stop.z);
      car.add(new Mesh(body,sharedMat),lights);
      if(finish)car.add(finish.clone());
      deck(stop.z).add(car);
      this.cars.push(car);
      this.windows.push(lights);
    }
    const on=signal(green),off=signal(red);
    for(const p of [...frostRailStops,frostPower]){
      const go=new Mesh(on,sharedMat),halt=new Mesh(off,sharedMat);
      go.position.set(p.x+(p===frostPower?-1.63:1.46),4.64,p.z);
      halt.position.copy(go.position);
      deck(p.z).add(go,halt);
      this.go.push(go);
      this.halt.push(halt);
    }
  }
  depart(from:number,time:number){
    this.from=from;
    this.start=time;
  }
  draw(powered:boolean,time:number,motion:boolean){
    const elapsed=time-this.start;
    for(let i=0;i<this.go.length;i++){
      this.go[i].visible=powered;
      this.halt[i].visible=!powered;
    }
    this.cars.forEach((car,i)=>{
      this.windows[i].visible=powered;
      // The player emerges on a new platform as the car pulls to a stop.
      // The source depot sends its next service in after the line clears.
      let shift=0;
      if(powered&&motion&&elapsed>=0){
        if(i===this.from&&elapsed<12)shift=32*Math.sin(Math.PI*elapsed/12)**2;
        else if(i!==this.from&&elapsed<2.6)shift=29*(1-elapsed/2.6)**2;
      }
      car.position.z=frostRailStops[i].z+(i?1:-1)*shift;
    });
  }
}
