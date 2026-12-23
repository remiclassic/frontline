import type { TeamDef } from '../config';
import { GeoAcc, UNIT } from '../world/Geo';
import { loft, shade, type V3 } from './creatures/Sculpt';

const iron=0x343238, rubber=0x242226, brass=0xcd944b, oak=0x975e36, leather=0x613b29;
const red=0xe54a27, ivory=0xffe2a2, steel=0x686466, sides=[-1,1], quarterTurn=Math.PI/2;

// All fixed equipment joins the chassis batch. Dimensions use the same local
// axes as VehicleView, with the nose pointing down negative Z.
export function fleetDetails(a:GeoAcc,id:string,team:TeamDef) {
  const paint=team.vehicle, stripe=team.accent;
  const tube=(from:V3,to:V3,d:number,c:number)=>{
    const [x,y,z]=from, dx=to[0]-x, dy=to[1]-y, dz=to[2]-z;
    a.prim(UNIT.cyl6,x+dx/2,y+dy/2,z+dz/2,d,Math.hypot(dx,dy,dz),d,c,
      Math.atan2(Math.hypot(dx,dz),dy),Math.atan2(dx,dz));
  };
  const plate=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>{
    const b=Math.min(w,h,d*1.6)*.18;
    const face=(offset:number,inset:number):V3[]=>{
      const u=w/2-inset,v=h/2-inset;
      return [[-u+b,v],[u-b,v],[u,v-b],[u,-v+b],[u-b,-v],[-u+b,-v],[-u,-v+b],[-u,v-b]]
        .map(([dx,dy]):V3=>[x+dx,y+dy,z+offset]);
    };
    loft(a,[face(-d/2,b*.6),face(-d/2+b,0),face(d/2-b,0),face(d/2,b*.6)],c,{capStart:true,capEnd:true});
  };
  const port=(x:number,y:number,z:number,d:number,c:number,dir=-1)=>{
    for(const [offset,size,tone] of [[0,1,iron],[.16,.84,brass],[.23,.67,c]])
      a.prim(UNIT.cyl,x,y,z+dir*d*offset,d*size,d*.23,d*size,tone,quarterTurn);
  };
  const caseBox=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>{
    plate(x,y,z,w,h,d,c);
    for(const side of sides){
      const u=x+side*w*.31;
      a.box(u,y,z,.058,h+.018,d+.018,leather)
        .box(u,y+.035,z+d/2,.093,.094,.038,brass)
        .box(u,y+.035,z+d/2+.022,.049,.05,.018,iron);
    }
  };
  const rail=(x:number,y:number,start:number,end:number,h:number)=>{
    for(const z of [start,end]){
      tube([x,y,z],[x,y+h,z],.053,iron);
      a.prim(UNIT.cyl6,x,y+.03,z,.109,.089,.109,brass);
    }
    tube([x,y+h,start],[x,y+h,end],.064,brass);
  };
  const vents=(x:number,y:number,z:number,w:number,h:number,n:number)=>{
    plate(x,y,z,w,h,.092,rubber);
    for(let i=1;i<=n;i++)a.box(x,y-h/2+h*i/(n+1),z,w*.88,.034,.128,steel,.26);
  };

  if(id==='truck'||id==='medic'||id==='recovery'){
    const medic=id==='medic', truck=id==='truck', tone=medic?0xe5dac0:paint;
    const cab=truck?-2.35:medic?-1.95:-1.47, rear=truck?3.41:medic?2.81:2.88;
    const front=truck?-3.12:medic?-2.72:-2.23;
    for(const s of sides){
      // Inset doors, sill steps and windscreen hardware.
      plate(s*1.126,1.298,cab,.171,.57,1.39,tone);
      a.box(s*1.216,1.25,cab,.026,.085,1.12,stripe)
        .box(s*1.242,1.464,cab+.395,.067,.062,.26,iron)
        .box(s*1.254,.753,cab+.39,.361,.093,.77,iron);
      for(let i=0;i<4;i++)a.box(s*1.27,.807,cab+.12+i*.177,.28,.029,.079,steel);
      for(const y of [1.15,1.455])a.box(s*1.22,y,cab-.54,.062,.108,.076,brass);
      tube([s*.18,1.58,front-.085],[s*.86,1.76,front-.085],.035,iron);
      tube([s*.34,1.511,front-.082],[s*.43,1.647,front-.082],.039,iron);
      plate(s*.88,2.689,cab-.996,.28,.116,.146,iron);
      a.box(s*.88,2.69,cab-1.074,.175,.066,.022,0xffb13f);
      port(s*.966,.825,rear,.222,red,1);
      if(truck){
        for(const z of [-.62,1.88,2.76]) {
          a.box(s*1.249,1.411,z,.078,.522,.085,oak);
          for(const y of [1.25,1.59])a.prim(UNIT.cyl6,s*1.297,y,z,.071,.04,.071,brass,0,0,quarterTurn);
        }
        caseBox(s*.844,1.665,3.071,.59,.392,.448,0x657047);
        tube([s*1.198,2.375,3.242],[s*1.198,2.805,2.778],.072,iron);
        plate(s*1.04,.611,3.126,.562,.577,.092,rubber);
      } else if(medic){
        // Keep the treatment bay and the rear mount open.
        rail(s*1.13,1.571,1.423,2.521,.223);
        caseBox(s*1.205,1.44,-.284,.298,.454,.827,0xf2e6ca);
        a.box(s*1.361,1.44,-.284,.023,.281,.091,0x228c73)
          .box(s*1.362,1.44,-.284,.024,.091,.281,0x228c73);
        for(const z of [-1.61,2.41]){
          a.prim(UNIT.cyl,s*.898,2.822,z,.323,.103,.323,iron)
            .prim(UNIT.cyl,s*.898,2.935,z,.236,.177,.236,0x50b7d6)
            .prim(UNIT.cyl,s*.898,3.022,z,.204,.038,.204,ivory);
        }
      } else {
        for(const z of [.683,1.634,2.396]){
          plate(s*1.143,1.423,z,.143,.42,.645,shade(paint,.77));
          a.box(s*1.224,1.5,z,.037,.064,.221,brass);
        }
        tube([s*.55,1.426,.27],[s*.18,2.31,1.81],.155,iron);
        tube([s*.39,1.81,.942],[s*.18,2.31,1.81],.17,steel);
        a.prim(UNIT.cyl,s*.202,2.749,2.711,.473,.122,.473,iron,0,0,quarterTurn)
          .prim(UNIT.cyl6,s*.271,2.749,2.711,.188,.063,.188,brass,0,0,quarterTurn);
      }
    }
    if(id==='recovery'){
      a.prim(UNIT.cyl,0,1.883,.114,.589,1.19,.589,iron,0,0,quarterTurn);
      for(let i=-5;i<=5;i++)a.prim(UNIT.cyl,i*.084,1.883,.114,.633,.067,.633,steel,0,0,quarterTurn);
      for(const z of [.73,1.64,2.39])a.box(0,2.08+(z-1.24)*.471,z,.445,.439,.121,iron,-.44);
      tube([0,1.5,2.72],[0,1.266,2.72],.092,brass);
      tube([0,1.266,2.72],[.161,1.348,2.72],.092,brass);
    }
    if(medic)plate(0,2.872,.81,.954,.154,.786,0xcfc6ad);
    if(truck)plate(0,.839,3.427,1.318,.22,.184,iron);
  }

  if(id==='tank'||id==='apc'){
    const tank=id==='tank', nose=tank?-3.87:-3.392, rear=tank?3.62:3.145;
    const y=tank?1.29:1.42, angle=tank?.5:.55;
    // Sloped glacis with recessed optics, tow eyes and segmented side skirts.
    a.box(0,y,nose,2.52,.51,.137,shade(paint,.82),angle);
    vents(0,y,nose-.107,.97,.353,4);
    for(const s of sides){
      port(s*1.058,y,nose-.133,.349,ivory);
      a.box(s*1.058,y+.205,nose-.169,.477,.061,.342,iron,.14)
        .box(s*.821,y-.269,nose-.166,.253,.199,.15,brass)
        .box(s*.821,y-.269,nose-.249,.128,.09,.047,iron);
      for(const z of [-2.39,-1.248,-.603,.603,1.248,2.39]){
        a.prim(UNIT.cyl6,s*(tank?2.099:1.945),1.25,z,.082,.057,.082,brass,0,0,quarterTurn);
      }
      rail(s*(tank?1.57:1.622),1.413,-2.56,-1.211,.166);
      port(s*(tank?.92:.633),1.165,rear,.212,red,1);
      if(tank){
        for(let i=0;i<6;i++){
          const z=-2.8+i*1.12;
          a.prim(UNIT.cyl,s*2.041,.52,z,.584,.065,.584,iron,0,0,quarterTurn)
            .prim(UNIT.cyl6,s*2.079,.52,z,.297,.082,.297,brass,0,0,quarterTurn);
        }
        for(const end of [-1,1])for(let i=0;i<5;i++)
          a.box(s*1.617,.156+i*.193,end*3.555,.734,.157,.093,steel);
        vents(s*.563,1.202,3.629,.82,.339,4);
      } else {
        caseBox(s*1.066,1.617,2.329,.615,.403,.829,0x726342);
        a.box(s*.413,1.344,3.196,.203,.063,.083,iron);
        for(const h of [.735,1.232])a.box(s*.579,h,3.178,.212,.077,.053,brass);
      }
    }
  }

  if(id==='atv'||id==='sidecar'){
    const bike=id==='sidecar', x=bike?-.45:0, track=bike?.236:.466;
    const z=bike?-.383:-.615;
    plate(x,bike?.849:.956,z,bike?.538:.643,.309,.648,paint);
    a.prim(UNIT.cyl,x,bike?1.017:1.12,z,.18,.052,.18,brass);
    for(const s of sides){
      const u=x+s*track;
      // Air-cooled cylinders, fin stacks and twin exhausts.
      a.prim(UNIT.cyl,u,.566,.068,.373,.124,.373,iron,0,0,quarterTurn)
        .prim(UNIT.cyl6,u+s*.073,.566,.068,.251,.062,.251,brass,0,0,quarterTurn);
      for(let i=0;i<4;i++)a.box(u,.496+i*.064,-.217,.162,.032,.21,steel);
      tube([u,.515,.207],[u+s*.094,.622,.511],.088,iron);
      tube([u+s*.094,.622,.511],[u+s*.094,.72,.985],.137,steel);
      port(u+s*.094,.72,.985,.136,rubber,1);
      if(!bike){
        rail(s*.345,.881,-1.267,-.974,.217);
        tube([s*.335,.491,-1.116],[s*.448,.84,-1.312],.074,iron);
        a.box(s*.558,.425,0,.242,.072,.628,iron);
        for(let i=-2;i<=2;i++)a.box(s*.57,.466,i*.116,.218,.021,.062,steel);
        for(const axle of [-.82,.82]){
          const dz=axle>0?1:-1;
          plate(s*.639,.816,axle,.504,.159,.79,paint);
          a.box(s*.639,.907,axle,.087,.039,.687,brass);
          port(s*.645,.796,axle+dz*.392,.148,dz>0?red:ivory,dz);
        }
      } else {
        tube([x+s*.128,.426,-1.001],[x+s*.128,1.101,-.734],.089,iron);
        for(let i=0;i<4;i++)a.prim(UNIT.cyl,x+s*.128,.55+i*.057,-.954+i*.023,.126,.026,.126,brass,.39);
        caseBox(x+s*.248,.832,.872,.21,.281,.399,oak);
        rail(.45+s*.369,.828,-.342,.581,.098);
      }
    }
    if(bike){
      port(.45,.737,-.935,.206,ivory);
      plate(.45,.725,-.589,.669,.359,.537,paint);
      caseBox(.45,.835,.932,.667,.303,.327,0x666142);
      a.box(.45,.964,-.398,.76,.044,.061,brass);
    } else {
      for(const z of [-1.253,-1.123,-.992])tube([-.35,1.095,z],[.35,1.095,z],.041,iron);
      tube([-.448,.84,-1.312],[.448,.84,-1.312],.081,iron);
      plate(0,.951,.286,.571,.206,.936,leather);
    }
  }

  if(id==='boat'||id==='amphibian'){
    const boat=id==='boat', stern=boat?3.253:2.333;
    const y=boat?.873:1.129, x=boat?1.188:1.071;
    for(const s of sides){
      // Follow the narrowing bow with a timber cap and raised grab rails.
      const tip:V3=[s*(boat?.056:.771),y+.093,boat?-3.881:-2.596];
      const base:V3=[s*x,y,boat?-2.734:-1.929];
      tube(base,tip,.112,oak);
      const raised=(p:V3):V3=>[p[0],p[1]+.255,p[2]];
      tube(base,raised(base),.047,iron);
      tube(tip,raised(tip),.047,iron);
      tube(raised(base),raised(tip),.058,brass);
      rail(s*x,boat?.921:1.511,boat?1.724:.978,boat?2.973:2.122,.245);
      port(s*.879,boat?.609:1.217,stern,.195,red,1);
      const buoyZ=boat?.925:.43, buoyX=boat?1.326:1.268;
      for(let i=0;i<4;i++){
        const t=i*quarterTurn;
        a.box(s*buoyX,(boat?.5:1.25)+Math.cos(t)*.242,buoyZ+Math.sin(t)*.242,.148,.158,.085,ivory,t);
      }
      if(boat){
        for(const z of [-2.148,-1.52,-.71,1.721,2.663]){
          tube([s*1.224,.868,z],[s*1.224,1.057,z],.05,brass);
        }
        for(const z of [-1.622,2.344]){
          a.prim(UNIT.cyl,s*1.279,.651,z,.241,.597,.241,iron)
            .prim(UNIT.cyl,s*1.279,.674,z,.258,.103,.258,brass);
        }
        port(s*.592,2.622,-.128,.257,ivory);
        tube([s*.865,1.32,-.105],[s*.866,2.48,.114],.078,iron);
        caseBox(s*.825,1.035,2.749,.541,.36,.507,oak);
      } else {
        port(s*.786,1.212,-2.407,.288,ivory);
        a.box(s*1.208,1.27,-.865,.08,.066,.279,brass);
        tube([s*1.025,1.52,-1.567],[s*1.011,2.752,-1.608],.078,iron);
        tube([s*.127,1.497,-1.655],[s*.871,1.627,-1.655],.041,iron);
        caseBox(s*.677,1.421,2.256,.505,.325,.348,0x58613f);
        port(s*.67,.718,2.29,.431,rubber,1);
      }
    }
    if(boat){
      for(let i=-4;i<=4;i++)a.box(i*.224,.837,-2.445,.213,.027,.813,i%2?oak:0xaf7748);
      // Taper foredeck boards with the stem instead of projecting past the hull.
      for(let i=0;i<6;i++){
        const w=1.956-i*.317;
        a.box(0,.843,-2.949-i*.157,w,.054,.149,i%2?oak:0xb87c4d);
      }
      a.prim(UNIT.cyl,0,.962,-3.058,.325,.213,.325,iron)
        .prim(UNIT.cyl,0,1.079,-3.058,.379,.067,.379,brass);
      for(const s of sides){
        tube([s*.912,1.02,1.73],[s*.912,2.467,1.641],.097,oak);
        tube([s*.91,2.134,1.64],[s*.91,2.487,1.262],.074,brass);
        for(let i=0;i<3;i++){
          const z=-1.33+i*1.658;
          a.prim(UNIT.cyl,s*1.263,.435,z,.31,.081,.31,brass,0,0,quarterTurn)
            .prim(UNIT.cyl,s*1.314,.435,z,.225,.042,.225,iron,0,0,quarterTurn);
        }
      }
      plate(0,.617,3.423,.855,.88,.615,paint);
      vents(0,.727,3.741,.647,.392,4);
      a.prim(UNIT.cyl,0,3.21,1.406,.379,.28,.379,brass)
        .prim(UNIT.cyl,0,3.382,1.406,.243,.176,.243,ivory);
      port(0,.684,-3.899,.216,ivory);
    } else {
      plate(0,1.115,-2.093,1.277,.164,.777,paint);
      vents(0,1.092,-2.503,.823,.212,3);
    }
  }
  if(id==='heli'){
    plate(0,1.342,-3.531,1.242,.524,.561,paint);
    port(0,1.285,-3.813,.362,ivory);
    a.prim(UNIT.cyl,0,3.083,-.2,.721,.165,.721,iron)
      .prim(UNIT.cyl,0,3.182,-.2,.467,.106,.467,brass);
    for(const s of sides){
      port(s*.78,2.79,-1.112,.534,rubber);
      port(s*.78,2.79,1.237,.549,rubber,1);
      for(const z of [-.771,.622])
        a.prim(UNIT.cyl,s*.78,2.79,z,.716,.091,.716,steel,quarterTurn);
      for(let i=-2;i<=2;i++)a.box(s*1.135,2.794,-.126+i*.164,.059,.306,.055,iron,-.31);
      tube([s*1.05,.107,-2.442],[s*1.05,.314,-2.863],.142,iron);
      for(const z of [-1.497,.898]){
        tube([s*1.05,.14,z],[s*.682,.756,z-.318],.103,steel);
        a.box(s*1.05,.14,z,.162,.185,.19,brass);
      }
      rail(s*1.154,1.312,-2.486,-1.321,.112);
      tube([s*.45,1.616,-3.442],[s*.89,2.542,-2.517],.088,iron);
      plate(s*.781,2.114,5.586,.156,.183,.589,stripe);
      tube([s*.172,2.219,3.903],[s*.705,2.117,5.547],.051,iron);
    }
    for(const z of [2.643,3.734,4.771])plate(0,2,z,.591,.588,.107,steel);
  }

  if(id==='plane'){
    // Radial engine heads and cooling fins around the propeller shaft.
    for(let i=0;i<9;i++){
      const t=i*2*Math.PI/9;
      const at=(r:number,z:number):V3=>[r*Math.sin(t),1.36+r*Math.cos(t),z];
      tube(at(.26,-2.897),at(.621,-2.897),.171,iron);
      for(const r of [.449,.523,.597])tube(at(r,-2.897),at(r+.033,-2.897),.213,steel);
      tube(at(.602,-2.568),at(.756,-2.257),.101,oak);
    }
    port(0,1.36,-2.885,.496,brass);
    for(const s of sides){
      for(const y of [1.11,3.09]){
        tube([s*.669,y,-.067],[s*4.38,y,-.067],.118,oak);
        for(const x of [.83,3.58])for(const z of [-1.35,-.42])
          a.box(s*x,y,z,.163,.239,.172,iron);
        for(const x of [1.13,1.98,2.92,4.064])a.box(s*x,y,-.856,.046,.172,1.539,0xb88958);
        a.prim(UNIT.cyl,s*3.21,y,-.833,.872,.202,.872,stripe)
          .prim(UNIT.cyl,s*3.21,y,-.833,.587,.219,.587,ivory)
          .prim(UNIT.cyl,s*3.21,y,-.833,.269,.236,.269,paint);
      }
      tube([s*.83,1.156,-.424],[s*3.58,3.047,-.424],.035,iron);
      tube([s*3.58,1.156,-.424],[s*.83,3.047,-.424],.035,iron);
      tube([s*.89,.421,-1.436],[s*.432,1.104,-.427],.087,steel);
      tube([s*.54,1.821,-1.211],[s*.54,1.821,1.137],.087,leather);
      tube([s*.109,1.314,2.102],[s*1.341,1.903,2.956],.048,brass);
      plate(s*1.364,1.704,2.944,.163,.61,.733,paint);
    }
  }

  if(id==='train'){
    for(const z of [-3.072,-1.113]){
      a.prim(UNIT.cyl,0,2.946,z,.633,.239,.633,iron)
        .prim(UNIT.cyl,0,3.09,z,.553,.113,.553,brass);
    }
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6;
      a.prim(UNIT.cyl6,.847*Math.sin(t),1.99+.847*Math.cos(t),-3.96,.084,.112,.084,brass,quarterTurn);
    }
    for(const s of sides){
      tube([s*.932,2.306,-3.79],[s*.932,2.306,-.164],.083,brass);
      for(const z of [-3.53,-2.358,-1.162])tube([s*.818,2.301,z],[s*.999,2.301,z],.145,iron);
      a.prim(UNIT.cyl,s*1.219,.825,-2.949,.433,1.193,.433,iron,quarterTurn);
      port(s*1.219,.825,-3.564,.397,brass);
      for(const z of [-3,-1,1,3])a.prim(UNIT.cyl6,s*1.342,.65,z,.238,.105,.238,iron,0,0,quarterTurn);
      for(const z of [.161,1.469,2.718,3.798]){
        a.box(s*1.194,3.342,z,.173,.174,.181,oak);
        tube([s*1.189,3.086,z],[s*1.189,3.459,z+(z>2?-.35:.35)],.064,oak);
      }
      rail(s*1.276,2.17,.32,3.606,.153);
      port(s*.942,1.942,4.076,.264,red,1);
      caseBox(s*.82,1.465,3.868,.599,.386,.47,oak);
    }
    plate(0,.799,4.133,.783,.218,.31,iron);
  }

  if(id==='airship'){
    // Longitudinal seams follow the envelope profile between its brass bands.
    for(let i=0;i<8;i++){
      const angle=(i+.5)*Math.PI/4;
      const points:V3[]=envelope.map(([z,r])=>[2.746*r*Math.sin(angle),5.42+2.506*r*Math.cos(angle),z]);
      for(let j=1;j<points.length;j++)tube(points[j-1],points[j],.043,leather);
    }
    for(const s of sides){
      for(const z of [-2.164,2.164]){
        tube([s*1.113,2.774,z],[s*1.948,4.039,z],.107,oak);
        tube([s*1.113,2.774,-z],[s*1.948,4.039,z],.041,iron);
        a.prim(UNIT.cyl6,s*1.113,2.863,z,.193,.189,.193,brass);
      }
      for(const z of [-1.725,-.607,.607,1.725]){
        a.prim(UNIT.cyl,s*1.255,.562,z,.369,.112,.369,brass,0,0,quarterTurn)
          .prim(UNIT.cyl,s*1.321,.562,z,.253,.072,.253,0x393e4b,0,0,quarterTurn);
      }
      rail(s*1.17,1.018,.054,1.935,.395);
      port(s*.797,.647,-2.734,.357,ivory);
      plate(s*2.455,5.425,5.861,.457,.249,1.416,brass);
      tube([s*.239,6.431,5.644],[s*2.343,5.448,6.036],.058,iron);
      caseBox(s*.858,1.209,2.416,.549,.376,.355,oak);
    }
    port(0,5.42,-6.894,.912,ivory);
  }
}

export const envelope=[[-6.77,.035],[-6.13,.42],[-4.5,.76],[-2,.97],[0,1],[2,.97],[4.5,.76],[6.13,.42],[6.77,.035]];
/** Keep hubs, blade roots and tip markings in the existing spinning meshes. */
export function flightBlades(kind:'plane'|'airship'|'heli'|'tail') {
  const a=new GeoAcc(), main=kind==='heli', tail=kind==='tail', plane=kind==='plane';
  const length=main?5.5:tail?.85:plane?1.26:1.205;
  const width=main?.3:tail?.146:.189;
  const colour=main||tail?rubber:oak;
  const axes=plane?2:4;
  for(let i=0;i<axes;i++){
    const t=i*Math.PI*2/axes;
    const section=(r:number,w:number,h:number,offset:number):V3[]=>{
      return [[-w,0],[-w*.59,h],[w*.68,h],[w,0],[w*.58,-h],[-w*.59,-h]].map(([u,v]):V3=>{
        const x=r*Math.cos(t)-(u+offset)*Math.sin(t),y=r*Math.sin(t)+(u+offset)*Math.cos(t);
        return main?[x,v,y]:tail?[v,x,y]:[x,y,v];
      });
    };
    const root=section(length*.13,width*.33,.042,0);
    const tip=section(length*.909,width*.56,.029,width*.185);
    loft(a,[section(.033,width*.26,.053,0),root],steel,{capStart:true});
    loft(a,[root,section(length*.66,width*.56,.037,width*.081),tip],colour);
    loft(a,[tip,section(length,width*.409,.022,width*.205)],main||tail?brass:ivory,{capEnd:true});
  }
  const size=main?.617:tail?.25:.423;
  for(const [d,h,tone] of [[1,.43,iron],[.776,.674,brass],[.476,.807,steel]]){
    a.prim(UNIT.cyl,0,0,0,d*size,h*size,d*size,tone,main||tail?0:quarterTurn,0,tail?quarterTurn:0);
  }
  return a.build();
}
