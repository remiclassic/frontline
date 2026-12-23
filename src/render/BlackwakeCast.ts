import * as T from 'three/webgpu';
import { clamp, TAU } from '../core/math';
import type { WakeActor } from '../sim/Blackwake';
import { GeoAcc, UNIT } from '../world/Geo';
import { beam } from './BlackwakeStone';
import { ring } from './BlackwakeDepths';

const black=0x0b1420,steel=0x455167, bone=0xffe6b4, gold=0xe9aa54, red=0xd23239,scarlet=0xff422e;
const sides=[-1,1],pi=Math.PI;

/** Each captain has a unique silhouette and readable joints at battle scale.
 * Sockets face +Z, the bearing convention used by DungeonFloor. */
export function enemy(a:WakeActor,coat:T.Material,light:T.Material){
  const body=new T.Group(),core=new T.Group();
  const arms:T.Group[]=[],feet:T.Group[]=[],armor:T.Group[]=[];
  body.add(core);
  const head=new T.Group(),jaw=new T.Group();
  core.add(head);head.add(jaw);
  function part(base:T.Group,x:number,y:number,z:number){
    const o=new T.Group();base.add(o);o.position.set(x,y,z);return o;
  }
  function sculpt(o:T.Group,draw:(g:GeoAcc,l:GeoAcc)=>void){
    const g=new GeoAcc(),l=new GeoAcc();draw(g,l);
    if(g.vertexCount)o.add(new T.Mesh(g.build(),coat));
    if(l.vertexCount)o.add(new T.Mesh(l.build(),light));
  }
  const giant=a.kind==='undertow',choir=a.kind==='choir',hound=a.kind==='hound',boss=a.kind==='ferryman';
  const diver=a.kind==='diver',caller=a.kind==='caller',warden=a.kind==='warden';
  if(diver){
    // The Bell Diver carries a pair of corroded reservoirs. The porthole
    // iris falls away as the suit vents, exposing its blue glass beneath.
    head.position.set(0,3.04,.12);
    const copper=0xb55d34,patina=0x46706e;
    sculpt(core,(g,l)=>{
      g.prim(UNIT.ico1,0,2.07,-.14,2.84,2.63,2.33,0x343844);
      for(const [y,w,h,c] of [[1.19,2.13,.41,copper],[1.4,2.17,.12,gold],[2.69,2.51,.31,patina],[2.85,2.19,.12,gold]]){
        g.prim(UNIT.cyl16,0,y,0,w,h,w,c);
      }
      for(const s of sides){
        const x=.73*s;
        g.prim(UNIT.cyl,x,2.51,-1.09,.79,2.57,.79,patina);
        for(const y of [1.47,3.45])g.prim(UNIT.cyl,x,y,-1.09,.87,.16,.87,gold);
        beam(g,[x,3.68,-1.09],[1.46*s,3.41,-.61],.27,steel);
        beam(g,[1.46*s,3.41,-.61],[1.11*s,2.37,.61],.26,steel);
        for(let i=0;i<3;i++)g.prim(UNIT.ico1,s*.78,1.67+.32*i,.76,1.12,.67,.56,patina,0,s*.34,-s*.29);
      }
      for(let i=-2;i<=2;i++)l.box(i*.157,1.94,1.03,.084,.41,.13,0xff762b);
    });
    sculpt(head,(g,l)=>{
      g.prim(UNIT.ico1,0,.2,0,2.14,2.05,2.12,copper);
      ring(g,0,.17,.89,.69,.17,gold,18);
      g.prim(UNIT.cyl16,0,.17,.97,1.29,.21,1.29,black,pi/2);
      l.prim(UNIT.cyl16,0,.17,1.096,1.11,.07,1.11,0x58fcea,pi/2);
      for(let i=0;i<9;i++)g.prim(UNIT.ico,.69*Math.sin(i*TAU/9),.17+.69*Math.cos(i*TAU/9),1.01,.12,.12,.13,black);
      for(const s of sides){
        g.prim(UNIT.cyl,s,.26,0,.91,.31,.91,patina,0,0,pi/2);
        l.prim(UNIT.ico,s*1.04,.72,.21,.29,.31,.29,0xff7131);
      }
    });
    const visor=part(head,0,.17,1.19);armor.push(visor);
    sculpt(visor,(g,l)=>{
      g.prim(UNIT.cyl16,0,0,0,1.12,.133,1.12,steel,pi/2);
      for(let i=-1;i<=1;i++)l.box(0,i*.22,.083,.64,.12,.06,scarlet);
    });
    for(const s of sides){
      const arm=part(core,s*1.52,2.48,0),leg=part(body,s*.65,1.32,0);
      arms.push(arm);feet.push(leg);
      sculpt(arm,(g,l)=>{
        g.prim(UNIT.ico1,0,.05,0,1.43,1.21,1.35,patina);
        g.prim(UNIT.cyl,0,-.53,0,.83,1.21,.83,steel);
        for(let j=0;j<3;j++)g.prim(UNIT.cyl,0,-.57-.25*j,0,1.04,.12,1.04,copper);
        g.prim(UNIT.ico1,0,-1.43,.34,1.08,1.12,1.23,black);
        for(let j=-1;j<=1;j++)g.prim(UNIT.ico,j*.28,-1.57,.82,.31,.53,.47,copper);
        l.box(0,-1.19,.81,.39,.081,.15,scarlet);
      });
      sculpt(leg,g=>{
        g.prim(UNIT.cyl,0,-.43,0,1.16,1.27,1.16,steel);
        g.box(0,-1.03,.17,1.09,.54,1.41,patina);
        g.box(0,-1.26,.17,1.11,.17,1.46,black);
        for(let i=-1;i<=1;i++)g.prim(UNIT.ico1,i*.31,-1.09,.88,.29,.28,.27,copper);
        g.box(0,-.83,.61,1.08,.08,.54,gold);
        g.prim(UNIT.cyl,0,-.48,.46,.77,.44,.77,copper,pi/2);
      });
    }
  }else if(giant){
    head.position.set(0,1.48,.47);jaw.position.set(0,-.65,.4);
    const teal=0x226671,night=0x102742,cyan=0x3cffef;
    sculpt(core,g=>{
      g.prim(UNIT.ico1,0,1.7,-.55,4.77,3.62,4.38,teal);
      for(let i=0;i<7;i++){
        const z=-2.75+i*.54;
        g.prim(UNIT.cone,0,3.74-.12*Math.abs(i-4),z,.55,1.31,.78,0x199895,-.63);
        for(const s of sides)g.prim(UNIT.ico,1.33*s,2.84,z,.76,1.59,.76,night,-.46,0,-s*.47);
      }
    });
    sculpt(head,(g,l)=>{
      g.prim(UNIT.ico1,0,.92,.39,4.08,2.38,3.58,night);
      g.prim(UNIT.ico1,0,.46,.86,3.77,1.35,2.36,teal);
      g.prim(UNIT.ico1,0,-.07,1.09,3.21,1.6,1.49,black);
      for(const s of sides)for(let i=0;i<3;i++){
        const x=s*(.76+i*.49),y=1.1-i*.066,z=1.86-.16*i*i;
        g.prim(UNIT.ico1,x,y,z,.65,.66,.65,black);
        l.prim(UNIT.ico1,x,y+.015,z+.163,.51,.51,.51,cyan);
        g.prim(UNIT.ico,x,y+.034,z+.41,.11,.39,.094,black);
        g.prim(UNIT.ico1,s*(1.69+i*.11),.38,.91-i*.41,.64,1.29,.51,0x44848c,.16,0,-s*.32);
        g.prim(UNIT.ico,x,y+1.08,z-.67,.59,1.89,.71,0x548d96,-.62,0,-s*.43);
      }
      beam(g,[0,1.73,.19],[0,3.3,1.29],.19,teal);
      beam(g,[0,3.3,1.29],[0,2.91,2.55],.13,teal);
      l.prim(UNIT.ico1,0,2.76,2.58,.58,.74,.56,0xffdf48);
    });
    sculpt(jaw,g=>g.prim(UNIT.ico1,0,-.14,.87,3.3,.84,2.28,0x266576));
    for(const s of sides)sculpt(s>0?jaw:head,g=>{
      for(let i=-5;i<=5;i++){
        const z=Math.sqrt(1-i*i/29);
        const h=.63+.16*Math.cos(i*2.34)+Math.abs(i)*.049;
        g.prim(UNIT.cone,.26*i+(s>0?.065:-.051),s>0?.46:.11,(s>0?.94:1.21)+z*.93,.23,h,.28,bone,s>0?-.17:pi+.13,0,i*.035);
        g.prim(UNIT.ico,.257*i,s>0?.202:.43,(s>0?.89:1.18)+z*.96,.33,.17,.26,0x673649);
      }
    });
    for(let i=0;i<10;i++){
      const az=.64+(TAU-1.28)*i/9;
      const anchor=part(body,Math.sin(az)*1.47,.94,Math.cos(az)*1.47);
      anchor.rotation.y=az;
      const t=part(anchor,0,0,0);arms.push(t);
      sculpt(t,(g,l)=>{
        const p=(j:number):[number,number,number]=>[.34*Math.sin(j*.74),Math.sin(j*.6-2)*.82,j*.41];
        for(let j=0;j<6;j++){
          beam(g,p(j),p(j+1),.89-.108*j,j<3?0x313561:0x495493);
          g.prim(UNIT.ico1,...p(j),.9-.107*j,.9-.107*j,.9-.107*j,0x313561);
        }
        for(let j=1;j<6;j++){
          const [x,y,z]=p(j);
          l.prim(UNIT.ico,x,y+.48-.052*j,z,.13,.118,.21,cyan);
          for(const s of sides)g.prim(UNIT.ico,x+s*(.51-.062*j),y,z,.13,.27,.24,0x6771b4);
        }
        l.prim(UNIT.ico1,...p(6),.31,.53,.37,cyan);
      });
    }
  }else if(hound){
    head.position.set(0,1,.53);
    sculpt(core,g=>{
      g.prim(UNIT.ico1,0,.81,0,.94,.98,1.77,steel);
      for(const s of sides)g.prim(UNIT.ico,.31*s,1.01,0,.44,.67,1.22,black);
      g.prim(UNIT.cone,0,1.19,-.86,.42,1.17,.45,red,-.85);
      g.prim(UNIT.cyl,0,1,.42,.98,.28,.96,red,1.29);
      for(let j=0;j<6;j++){
        const a=j*.94;
        g.prim(UNIT.cone,.51*Math.sin(a),1+.46*Math.cos(a),.37,.13,.44,.13,gold,0,0,-a);
      }
    });
    sculpt(head,(g,l)=>{
      g.prim(UNIT.ico1,0,.22,.18,.89,.84,.93,black);
      g.prim(UNIT.ico,0,.02,.56,.66,.41,.82,steel);
      g.prim(UNIT.ico,0,.08,.89,.34,.21,.22,black);
      for(const s of sides)g.prim(UNIT.cone,.15*s,-.13,.71,.079,.31,.13,bone,pi);
      for(const s of sides){
        g.prim(UNIT.cone,.28*s,.68,.04,.31,.59,.31,0x78253c,-.45);
        l.prim(UNIT.ico,.24*s,.34,.51,.22,.17,.24,scarlet);
      }
    });
    for(const s of sides)for(const t of sides){
      const leg=part(body,s*.27,.77,t*.48);feet.push(leg);
      sculpt(leg,g=>g.prim(UNIT.ico,0,-.29,.04,.39,1.01,.49,black,-.15));
    }
  }else{
    const h=boss?1.5:choir?1.16:warden?1.06:caller?.98:.91;
    body.scale.setScalar(h);
    head.position.set(0,2.05,0);
    sculpt(core,(g,l)=>{
      if(choir){
        g.prim(UNIT.cone,0,1.07,0,1.71,2.4,1.48,0x572457);
        for(let j=-2;j<=2;j++)g.box(j*.22,1.14,.41,.14,1.66,.1,j%2?0xab485a:brassColor(j),-.19);
        for(let i=0;i<16;i++){
          const x=Math.cos(TAU*i/16),y=Math.sin(TAU*i/16);
          g.prim(UNIT.cone,.98*x,2.03+.98*y,-.56,.22,.74,.2,gold,0,0,TAU*i/16-pi/2);
          l.prim(UNIT.ico,.94*x,2.03+.94*y,-.38,.18,.23,.11,0xff9281,0,0,TAU*i/16);
        }
      }else{
        g.prim(UNIT.ico1,0,1.25,0,boss?1.74:1.09,1.49,1.1,boss?0x802831:steel);
        g.prim(UNIT.cyl,0,1.03,0,1.16,.23,1.12,black);
        g.box(0,1.06,.58,.42,.32,.1,gold);
        g.prim(UNIT.ico1,0,1.76,0,1.52,.53,1.23,red);
        g.prim(UNIT.prism,0,1.19,-.53,1.31,1.69,.23,0x82263a,.34);
        const tint=boss?0x526873:0x70818e;
        for(const s of sides){
          for(let j=0;j<3;j++){
            g.box(s*.24,1.43-j*.19,.56,.51,.17,.14,tint,-.14,.21*s,s*.18);
            g.prim(UNIT.ico,s*.4,1.46-j*.19,.633,.054,.054,.06,gold);
          }
          g.box(s*.35,.94,.51,.35,.26,.3,0x6c4134);
          g.box(s*.35,.98,.67,.27,.07,.04,gold);
          for(let j=0;j<4;j++)g.prim(UNIT.ico,s*(.09+.13*j),1.48+.072*j,.69,.14,.186,.14,gold);
        }
        g.prim(UNIT.cyl,0,1.31,.71,.32,.13,.32,gold,pi/2);
        l.prim(UNIT.cyl,0,1.31,.79,.24,.071,.24,scarlet,pi/2);
      }
    });
    sculpt(head,(g,l)=>{
      g.prim(UNIT.ico1,0,.14,0,1.08,1.08,1.09,choir?0x462444:black);
      g.prim(UNIT.cyl,0,.37,0,1.14,.24,1.11,boss?0xc98645:steel);
      for(const s of sides){
        g.prim(UNIT.cone,.39*s,.64,0,.38,boss?1.04:.61,.43,choir?gold:steel,.05,0,-.41*s);
        l.box(.19*s,.14,.52,.29,.081,.08,choir?0xffecac:scarlet,0,s*.26,s*.17);
      }
      g.prim(UNIT.cone,0,-.07,.44,.32,.61,.42,choir?bone:gold,pi);
      const plate=boss?0x765545:choir?0xac8357:0x4b5b69;
      for(const s of sides){
        g.box(s*.28,.26,.49,.52,.17,.19,plate,0,s*.36,s*.18);
        g.prim(UNIT.ico,s*.39,.25,.58,.086,.091,.079,gold);
        g.prim(UNIT.ico1,s*.31,-.074,.32,.35,.51,.26,plate,.07,.45*s,s*.42);
        for(let i=0;i<3;i++)g.box(s*(.11+i*.081),-.072,.49-i*.031,.036,.27,.071,black,.19,.35*s,-s*.17);
      }
      if(boss)for(let i=-2;i<=2;i++){
        g.prim(UNIT.cone,.17*i,.79,.01,.24,.98-Math.abs(i)*.12,.34,0xdf7042,-.39,0,-.27*i);
      }
    });
    for(const s of sides){
      const leg=part(body,s*.31,.89,0),arm=part(core,(boss?.81:.6)*s,1.74,0);arms.push(arm);feet.push(leg);
      if(!choir)sculpt(leg,g=>{
        g.prim(UNIT.ico1,0,-.34,0,.58,1.16,.69,black);
        g.box(0,-.65,.09,.51,.39,.72,steel);
        g.prim(UNIT.ico1,0,-.42,.32,.56,.48,.32,steel);
        g.box(0,-.79,.09,.54,.12,.74,black);
        g.box(0,-.49,.29,.47,.081,.44,0x9a6e3e);
      });
      sculpt(arm,(g,l)=>{
        g.prim(UNIT.ico1,0,-.34,.03,.51,1.22,.57,choir?0x9c304e:steel);
        g.prim(UNIT.ico1,0,-.75,.32,.55,.62,.65,black);
        g.prim(UNIT.cyl,0,-.49,.081,.58,.19,.58,choir?gold:steel,-.45);
        for(let j=0;j<4;j++)g.prim(UNIT.ico,-.195+j*.13,-.95,.47,.13,.21,.21,steel);
        g.prim(UNIT.ico1,-s*.21,-.67,.51,.23,.31,.22,steel);
        if(choir)for(let i=0;i<4;i++)g.prim(UNIT.cone,-.24+i*.15,-.87,.77,.089,.38,.11,bone,-.23);
        if(choir||s>0)l.prim(UNIT.ico1,0,-.65,.69,.31,.33,.33,choir?0xf797ff:scarlet);
      });
      if(boss){
        const pauldron=part(arm,s*.11,0,.08);armor.push(pauldron);
        sculpt(pauldron,g=>{
          g.prim(UNIT.ico1,0,-.12,0,1.14,.98,1.15,0x448080);
          g.prim(UNIT.cyl,0,-.29,0,1.05,.17,1.14,gold);
          for(let j=-1;j<=1;j++)g.prim(UNIT.cone,.21*s,.37,.28*j,.23,.86,.24,bone,.35*j,0,-s*.62);
        });
      }
    }
    if(caller){
      sculpt(head,(g,l)=>{
        g.prim(UNIT.cone,0,.71,0,1.79,.76,1.79,0x295d72);
        g.prim(UNIT.cyl,0,.42,0,1.67,.1,1.67,gold);
        for(const s of sides){
          g.prim(UNIT.cone,.65*s,-.16,0,.17,.96,.19,0x23798b,pi);
          l.prim(UNIT.ico,.65*s,-.59,.03,.22,.36,.24,0x79ffe4);
        }
      });
      sculpt(core,(g,l)=>{
        g.prim(UNIT.cone,0,1,0,1.79,1.67,1.34,0x23798b);
        ring(l,0,1.78,-.61,1.15,.081,0x4efde3);
      });
    }
    if(warden){
      const plate=part(core,0,1.18,.88);armor.push(plate);
      sculpt(plate,(g,l)=>{
        g.box(0,0,0,1.58,1.86,.24,0x253851);
        for(const s of sides){
          g.box(s*.71,0,.17,.17,1.91,.18,gold);
          l.box(0,s*.61,.16,1.31,.056,.08,0x91cafb);
          g.box(s*.21,0,.21,.15,.77,.16,gold,0,0,s*.77);
        }
        l.prim(UNIT.ico,0,.13,.31,.35,.37,.21,0x66ceff);
      });
    }
    if(boss){
      const plate=part(core,0,1.48,.51);armor.push(plate);
      sculpt(plate,g=>g.prim(UNIT.ico1,0,0,0,1.44,1.31,.74,0x417a77));
    }
  }
  return {body,height:giant?5.56:boss?5.12:diver?4.87:choir?4.04:hound?2.02:3.12,animate(t:number){
    const move=Number(a.moving),beat=t*(hound?15:boss?6:10);
    const punch=clamp(a.attack*4,0,1);
    core.position.y=Math.sin(t*3.22)*.043+Math.abs(Math.sin(beat))*.101*move+(choir?.21+.15*Math.sin(t*3):0);
    core.rotation.x=a.stun>0?.32:-punch*.16+move*.11;
    core.rotation.z=Math.sin(t*2.4)*.033+clamp(a.hit*6,0,1)*.1;
    head.rotation.x=.079*Math.cos(t*3.42)-punch*.18;
    jaw.rotation.x=.15+.16*Math.sin(t*3.21)+punch*.29;
    arms.forEach((arm,i)=>{
      if(giant){
        arm.rotation.x=.075*Math.cos(t*3.3+i)-punch*.51;
        arm.rotation.y=.21*Math.sin(t*3.45+i*.43);
      }else{
        arm.rotation.x=-.35+.18*Math.sin(beat+i*pi)*move-(choir?.9:.89*punch);
        arm.rotation.z=(i?1:-1)*(choir?1.39+.27*Math.sin(t*3):.13);
      }
    });
    feet.forEach((foot,i)=>foot.rotation.x=Math.sin(beat+(i%2+Math.floor(i/2))*pi)*move*.56);
    armor.forEach((part,i)=>part.visible=a.armor>i);
  }};
}
function brassColor(j:number){return j===0?0xffb751:0xa6795c}
